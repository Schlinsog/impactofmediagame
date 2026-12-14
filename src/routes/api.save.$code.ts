import { createFileRoute } from '@tanstack/react-router'
import { getSave, normalizeCode, putSave, readState } from '@/server/saves'

/** GET /api/save/:code — load a save.  PUT /api/save/:code — update it. */
export const Route = createFileRoute('/api/save/$code')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const code = normalizeCode(params.code)
        if (!code) return Response.json({ error: 'Codes are 8 letters and numbers' }, { status: 400 })
        try {
          const row = await getSave(code)
          if (!row) return Response.json({ error: 'No save found for that code' }, { status: 404 })
          return Response.json(
            { state: row.data, updatedAt: row.updatedAt },
            { headers: { 'cache-control': 'no-store' } },
          )
        } catch (err) {
          console.error('load failed', err)
          return Response.json({ error: 'Could not load right now' }, { status: 500 })
        }
      },
      PUT: async ({ params, request }) => {
        const code = normalizeCode(params.code)
        if (!code) return Response.json({ error: 'Codes are 8 letters and numbers' }, { status: 400 })
        const state = await readState(request)
        if (state instanceof Response) return state
        try {
          const r = await putSave(code, state)
          if (r.status === 404) return Response.json({ error: 'No save found for that code' }, { status: 404 })
          if (r.status === 409)
            return Response.json({ error: 'This save was changed on another device', rev: r.rev }, { status: 409 })
          return Response.json({ ok: true, rev: r.rev })
        } catch (err) {
          console.error('save failed', err)
          return Response.json({ error: 'Could not save right now' }, { status: 500 })
        }
      },
    },
  },
})
