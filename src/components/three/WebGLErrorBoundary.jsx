import { Component } from 'react'

/**
 * Reusable React Error Boundary for every Three.js / React Three Fiber <Canvas>.
 * Catches synchronous render crashes, shader compilation errors, and WebGL initialization
 * failures so older Community Centre laptops cleanly drop to the flat 2D editorial view
 * instead of crashing the live tournament screen.
 */
export default class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    this.props.onError?.(error, info)
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && this.props.resetKey !== prevProps.resetKey) {
      this.setState({ hasError: false })
    }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? null
    }
    return this.props.children
  }
}
