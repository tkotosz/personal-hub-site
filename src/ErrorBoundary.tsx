import { Component, type ReactNode } from 'react';

/** Keeps a part that breaks, or whose file can't be loaded, from taking the whole page with it. */
export class ErrorBoundary extends Component<{ children: ReactNode; instead: ReactNode }, { isBroken: boolean }> {
  override state = { isBroken: false };

  static getDerivedStateFromError() {
    return { isBroken: true };
  }

  override render() {
    return this.state.isBroken ? this.props.instead : this.props.children;
  }
}
