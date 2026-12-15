import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Game } from '@/game/Game'
import '@/game/game.css'

/** Entry point for the standalone (GitHub Pages) build. See vite.pages.config.ts. */
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Game />
  </StrictMode>,
)
