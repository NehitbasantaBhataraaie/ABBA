import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected error occurred.' };
  }

  componentDidCatch(error: Error): void {
    console.error('ErrorBoundary caught:', error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    let parsedDetail: string | null = null;
    try {
      const obj = JSON.parse(this.state.message);
      if (obj && obj.operationType && obj.error) {
        parsedDetail = `${obj.operationType.toUpperCase()} on ${obj.path || 'database'}: ${obj.error}`;
      }
    } catch {
      parsedDetail = null;
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F3F6FA] p-6">
        <div className="max-w-lg w-full bg-white border border-red-200 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 text-[#B91C1C] mb-3">
            <AlertTriangle className="w-6 h-6 shrink-0" />
            <h1 className="text-lg font-bold">Application Error / समस्या देखियो</h1>
          </div>
          <p className="text-sm text-slate-600 mb-4 break-words">
            {parsedDetail || this.state.message}
          </p>
          <p className="text-xs text-slate-500 mb-4">
            Your offline data in IndexedDB remains safe. Try reloading the page.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B2545] text-white text-sm font-semibold hover:bg-[#133B6B] cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Reload App
          </button>
        </div>
      </div>
    );
  }
}
