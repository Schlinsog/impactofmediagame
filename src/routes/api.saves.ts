import { createFileRoute } from '@tanstack/react-router'
import { createSave, readState } from '@/server/saves'

/** POST /api/saves — store a new save and hand back its resume code. */
export const Route = createFileRoute('/api/saves')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const state = await readState(request)
        if (state instanceof Response) return state
        try {
          const saved = await createSave(state)
          return Response.json(saved, { status: 201 })
        } catch (err) {
          console.error('save failed', err)
          return Response.json({ error: 'Could not save right now' }, { status: 500 })
        }
      },
    },
  },
})
