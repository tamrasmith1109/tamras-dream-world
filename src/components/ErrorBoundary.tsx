import React from 'react';
import { Sparkles, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let friendly = 'Something unexpected happened in the dream world.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error) {
        friendly = `Database access notice (${parsed.operationType || 'request'}): ${parsed.error}`;
      }
    } catch {
      if (error?.message) {
        friendly = error.message;
      }
    }
    return { hasError: true, message: friendly };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#070312] text-white flex items-center justify-center p-6">
          <div className="cosmic-panel max-w-lg w-full p-8 text-center space-y-5">
            <div className="mx-auto w-14 h-14 rounded-full bg-[#FF2E9A]/20 border border-[#FF2E9A] flex items-center justify-center shadow-[0_0_24px_rgba(255,46,154,0.45)]">
              <Sparkles className="w-7 h-7 text-[#FFD166]" />
            </div>
            <h1 className="text-2xl font-display font-black uppercase heading-cosmic">
              Cosmic Glitch Detected
            </h1>
            <p className="text-sm text-[#E9D5FF] leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="btn-neon-primary text-sm"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Dream World
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
