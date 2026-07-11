import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, beforeEach } from 'vitest'
import App from './App'
import { STORAGE_KEY } from './types/project'

describe('App editor actions', () => {
  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY)
  })

  it('adds a module from the palette', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /Text/i }))
    expect(screen.getByText('Label')).toBeInTheDocument()
  })

  it('loads an ELRS sample project', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.selectOptions(screen.getByLabelText('Load sample'), 'elrs-link')
    expect(screen.getByDisplayValue('ELRSLINK')).toBeInTheDocument()
  })
})
