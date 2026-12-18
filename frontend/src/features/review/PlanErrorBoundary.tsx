import { Component, type ReactNode } from 'react'

interface PlanErrorBoundaryProps {
  /** The plan cannot be drawn: said once, so the page can offer the download instead. */
  onError: () => void
  children: ReactNode
}

/**
 * PDF.js throws while drawing when the file is not a PDF, and the library's own error callbacks do not catch it.
 * Left alone, that exception takes down the whole page, answer included (decision 29: a plan that cannot be read
 * must never stop the reviewer from answering). It costs the plan only.
 */
export class PlanErrorBoundary extends Component<PlanErrorBoundaryProps, { failed: boolean }> {
  override state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  override componentDidCatch() {
    this.props.onError()
  }

  override render() {
    return this.state.failed ? null : this.props.children
  }
}
