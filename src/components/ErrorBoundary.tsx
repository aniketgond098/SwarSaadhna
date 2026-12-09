import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred in the studio.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('SvaraSadhana ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#111110] text-[#F4EFE6] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#181715] border border-[#F4EFE6]/15 rounded-xl p-8">
            <p className="text-xs text-[#C8A253] tracking-wide mb-2">Studio Recovery</p>
            <h2 className="text-2xl font-display font-semibold mb-3">
              Something interrupted the session
            </h2>
            <p className="text-sm text-[#A9A192] leading-relaxed mb-6">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#C8A253] text-[#111110] text-sm font-semibold rounded-lg hover:bg-[#D8B467] transition-colors"
            >
              Reload Studio
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
