import { and, eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../../db/index.js'
import { saves } from '../../db/schema.js'

/** No 0/O, 1/I/L so codes are easy to read off a screen and type. */
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const CODE_RE = new RegExp(`^[${CODE_ALPHABET}]{8}$`)
const MAX_BYTES = 256 * 1024

export function normalizeCode(raw: string) {
  const c = raw.toUpperCase().replace(/[^A-Z0-9]/g, '')
  return CODE_RE.test(c) ? c : null
}

function randomCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('')
}

const stateSchema = z
  .object({
    name: z.string().trim().min(1).max(60),
    scene: z.string().min(1).max(40),
    savedAt: z.string().max(40).optional(),
    rev: z.number().int().min(0).optional(),
  })
  .passthrough()

export type SaveBody = z.infer<typeof stateSchema>

export async function readState(request: Request): Promise<SaveBody | Response> {
  const text = await request.text()
  if (text.length > MAX_BYTES) return Response.json({ error: 'Save is too large' }, { status: 413 })
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 })
  }
  const parsed = stateSchema.safeParse((body as { state?: unknown })?.state)
  if (!parsed.success) return Response.json({ error: 'That doesn’t look like a Static Falls save' }, { status: 400 })
  return parsed.data
}

export async function createSave(state: SaveBody) {
  for (let i = 0; i < 5; i++) {
    const code = randomCode()
    const rows = await db
      .insert(saves)
      .values({ code, name: state.name, data: { ...state, code, rev: 1 } })
      .onConflictDoNothing()
      .returning({ code: saves.code })
    if (rows.length) return { code, rev: 1 }
  }
  throw new Error('Could not allocate a code')
}

export async function getSave(code: string) {
  const [row] = await db.select().from(saves).where(eq(saves.code, code)).limit(1)
  return row ?? null
}

const revOf = (data: unknown) => Number((data as { rev?: number })?.rev) || 0

/**
 * Overwrites the save only if the client last synced the revision that is stored now.
 * If another device has saved since, it returns 409 with the current revision so the
 * student can choose which copy to keep.
 */
export async function putSave(code: string, state: SaveBody) {
  const row = await getSave(code)
  if (!row) return { status: 404 as const }
  const current = revOf(row.data)
  if ((state.rev ?? 0) !== current) return { status: 409 as const, rev: current }
  const rev = current + 1
  const updated = await db
    .update(saves)
    .set({ name: state.name, data: { ...state, code, rev }, updatedAt: new Date() })
    .where(and(eq(saves.code, code), sql`coalesce((${saves.data}->>'rev')::int, 0) = ${current}`))
    .returning({ code: saves.code })
  if (!updated.length) return { status: 409 as const, rev: current + 1 }
  return { status: 200 as const, rev }
}
