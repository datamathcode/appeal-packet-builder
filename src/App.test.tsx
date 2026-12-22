import { render, screen } from '@testing-library/react'
import App from './App'

describe('App', () => {
  it('renders the header and the first affectUI card', () => {
    render(<App />)
    expect(
      screen.getByRole('heading', { level: 1, name: /appeal packet builder/i }),
    ).toBeInTheDocument()
    expect(screen.getByText(/issue #23/i)).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 3, name: /case basics/i }),
    ).toBeInTheDocument()
    expect(screen.getByText('Rebuilding')).toBeInTheDocument()
  })
})