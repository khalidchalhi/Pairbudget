'use client';

import { Toaster } from 'sonner';

export default function AppToaster() {
  return (
    <Toaster
      richColors
      icons={{
        success: (
          <svg className="saved-check" width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <circle cx="9" cy="9" r="9" fill="currentColor" />
            <path d="M4.6 9.1 7.6 12l5.8-6" pathLength="1" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
      }}
      closeButton
      position="top-right"
      toastOptions={{
        className: 'text-sm',
        duration: 3000,
      }}
    />
  );
}
