import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected error' };
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div style={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        background: '#F7F7FC',
        color: '#2A2740',
        fontFamily: 'sans-serif',
      }}>
        <div style={{
          maxWidth: 400,
          width: '100%',
          background: '#fff',
          borderRadius: 18,
          padding: 20,
          border: '1px solid #E6E5EF',
        }}>
          <h2 style={{ margin: '0 0 8px' }}>Something went wrong</h2>
          <p style={{ fontSize: 14, color: '#6A697F', margin: '0 0 16px' }}>
            Your journal data is safely stored on your device. ({this.state.message})
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              width: '100%',
              padding: '12px 16px',
              borderRadius: 12,
              background: '#684DBE',
              color: '#fff',
              fontWeight: 700,
              border: 'none',
            }}
          >
            Reload Pixel Diary
          </button>
        </div>
      </div>
    );
  }
}
