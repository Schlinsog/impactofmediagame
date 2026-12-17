import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { LessonPanel } from './LessonPanel'

const props = {
  lessonId: 'more-algorithms' as const,
  onAnswer: vi.fn(),
  onJournal: vi.fn(),
  onClose: vi.fn(),
  onComplete: vi.fn(),
}

describe('lesson video steps', () => {
  it('keeps Continue locked on a video the student has not watched yet', () => {
    render(<LessonPanel {...props} answers={{}} />)
    expect(screen.getByRole('button', { name: /Continue/ })).toBeDisabled()
  })

  it('lets a student who already watched the video continue after reopening the lesson', () => {
    render(<LessonPanel {...props} answers={{ 'video:oneil': 'seen' }} />)
    expect(screen.getByRole('button', { name: /Continue/ })).toBeEnabled()
  })
})
