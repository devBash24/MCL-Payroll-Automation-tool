import React from 'react';

type State = { hasError: boolean; error?: any };

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: any): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, info: any) {
    // eslint-disable-next-line no-console
    console.error('ErrorBoundary caught', error, info);
  }

  render() {
    if (this.state.hasError) {
      const message = String(this.state.error?.message || this.state.error || 'Unknown error');
      const stack = String(this.state.error?.stack || '');
      return (
        <div className="p-4">
          <div className="mx-auto max-w-3xl rounded-xl border bg-red-50 p-4 text-red-800 shadow">
            <div className="mb-2 text-base font-semibold">A runtime error occurred</div>
            <div className="text-sm whitespace-pre-wrap">{message}</div>
            {stack && (
              <pre className="mt-3 max-h-80 overflow-auto rounded bg-white p-3 text-xs text-gray-800">{stack}</pre>
            )}
          </div>
        </div>
      );
    }
    return this.props.children as any;
  }
}

export default ErrorBoundary;

