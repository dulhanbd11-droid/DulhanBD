import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error?.message || 'Unexpected error' };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Uncaught application error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-canvas flex items-center justify-center p-4 text-ink">
          <div className="max-w-md w-full bg-surface border border-border-subtle rounded-lg p-6 text-center space-y-4">
            <h1 className="text-xl font-bold text-ink">দুঃখিত, একটি সমস্যা হয়েছে</h1>
            <p className="text-sm text-muted">
              পেজটি লোড করার সময় অপ্রত্যাশিত ত্রুটি দেখা দিয়েছে। অনুগ্রহ করে রিলোড করুন।
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-brand hover:bg-brand-hover text-white rounded-md font-bold text-sm transition-colors"
            >
              পেজ রিলোড করুন
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
