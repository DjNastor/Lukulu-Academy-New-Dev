import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Something went wrong while loading this view.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) {
          friendly = parsed.error.includes('Missing or insufficient permissions')
            ? 'You do not have permission to view or modify this resource.'
            : parsed.error;
        }
      } catch {
        // non-JSON error
      }
      return (
        <div className="min-h-screen bg-[#FAF7F2] text-[#1A1917] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E4DCD0] rounded-xl p-8">
            <p className="text-xs font-semibold text-[#8E632D] mb-2">Lukulu Academy</p>
            <h1 className="font-display text-2xl font-semibold mb-3">Unable to display this screen</h1>
            <p className="text-sm text-[#57524A] mb-6 leading-relaxed">{friendly}</p>
            <button
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="px-5 py-2.5 bg-[#8E632D] text-white text-sm font-semibold rounded-lg hover:bg-[#765022] transition-colors cursor-pointer"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
