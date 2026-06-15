import { Component } from 'react'
import ErrorMessage from './ErrorMessage.jsx'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error) {
    console.error('Error boundary caught:', error)
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto max-w-3xl px-4 py-8">
          <ErrorMessage
            message={this.state.error?.message ?? 'Something went wrong.'}
            code="APP"
            onRetry={this.handleRetry}
          />
        </div>
      )
    }

    return this.props.children
  }
}
