/**
 * Where the game is running.
 *
 * The Netlify build has a save server (resume codes) and the Image CDN.
 * The standalone build (GitHub Pages, built with `vite.pages.config.ts`) is plain static files:
 * progress stays in the browser and moves between computers as a downloaded save file.
 * It never calls the Netlify site, so it still works where Netlify is blocked.
 */
export const STANDALONE = import.meta.env.VITE_STANDALONE === '1'

/** Cloud saves (resume codes) are only available on the Netlify build. */
export const CLOUD_SAVES = !STANDALONE

/** URL for a scene background such as `/img/street.png`. */
export function bgUrl(src: string, w = 1376) {
  if (STANDALONE) return import.meta.env.BASE_URL + src.replace(/^\//, '').replace(/\.png$/, '.webp')
  return `/.netlify/images?url=${encodeURIComponent(src)}&w=${w}&fm=webp&q=85`
}
