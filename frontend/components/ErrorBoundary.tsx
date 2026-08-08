import { Component, ErrorInfo, ReactNode } from "react";
import { UnknownErrorScreen } from "./ui-states";

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  showDetails?: boolean;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  showStack: boolean;
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      showStack: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error, errorInfo: null, showStack: false };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error("[ErrorBoundary]", error, errorInfo);
    this.setState({ errorInfo });
    this.props.onError?.(error, errorInfo);
  }

  handleReset = (): void => {
    this.setState({ hasError: false, error: null, errorInfo: null, showStack: false });
  };

  toggleStack = (): void => {
    this.setState((prev) => ({ showStack: !prev.showStack }));
  };

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      const errorId = this.state.errorInfo?.componentStack ? `ERR-${Date.now().toString(36).toUpperCase()}` : undefined;

      return (
        <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-sm">
          <UnknownErrorScreen
            errorId={errorId}
            onRetry={this.handleReset}
            onGoHome={() => { if (typeof window !== 'undefined') window.location.href = '/'; }}
          />
        </div>
      );
    }

    return this.props.children;
  }
}
