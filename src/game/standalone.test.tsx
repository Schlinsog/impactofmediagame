import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'

describe('standalone (GitHub Pages) build', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.resetModules()
    localStorage.clear()
  })

  it('uses local background files and never calls the save server', async () => {
    vi.stubEnv('VITE_STANDALONE', '1')
    const fetchSpy = vi.fn(() => Promise.reject(new Error('no network')))
    vi.stubGlobal('fetch', fetchSpy)
    const { bgUrl } = await import('./hosting')
    expect(bgUrl('/img/street.png')).toBe('/img/street.webp')

    const { Game } = await import('./Game')
    render(<Game />)
    expect(screen.queryByText('I have a resume code')).toBeNull()
    fireEvent.change(await screen.findByLabelText('Reporter name'), {
      target: { value: 'Ada Lovelace' },
    })
    vi.useFakeTimers()
    fireEvent.click(screen.getByRole('button', { name: /New game/ }))
    await act(async () => void vi.advanceTimersByTime(5000))
    vi.useRealTimers()
    expect(JSON.parse(localStorage.getItem('static-falls-save-v1') ?? '{}').name).toBe('Ada Lovelace')
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('keeps the Image CDN and resume codes on the Netlify build', async () => {
    const { bgUrl, CLOUD_SAVES } = await import('./hosting')
    expect(CLOUD_SAVES).toBe(true)
    expect(bgUrl('/img/street.png')).toMatch(/^\/\.netlify\/images\?url=/)
  })
})
