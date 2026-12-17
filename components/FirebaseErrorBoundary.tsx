'use client';

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class FirebaseErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'خطای غیرمنتظره در ارتباط با سرور بازی رخ داد.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('FirebaseErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#F5F2EB] flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full bg-white border border-[#DCD7CB] rounded-2xl p-6 space-y-4 text-right shadow-sm">
            <div className="flex items-center gap-2.5 text-[#BD224E]">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h2 className="text-base font-bold">
                اختلال در ارتباط با اتاق آنلاین
              </h2>
            </div>
            <p className="text-sm text-[#4A5563] leading-relaxed">
              ارتباط با پایگاه داده بازی دچار خطا شد. لطفاً دوباره تلاش کنید یا
              به صفحه اصلی برگردید.
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                if (typeof window !== 'undefined') {
                  window.location.href = window.location.pathname;
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#18222D] hover:bg-[#0077A8] text-white text-sm font-bold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              بازگشت و تلاش مجدد
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
