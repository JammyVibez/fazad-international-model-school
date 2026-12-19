import { Suspense, useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { RefreshCw, TriangleAlert, X } from 'lucide-react';
import { PageLoader } from './Spinner';
import { useSiteData } from '../context/DataContext';
import { Footer } from './Footer';
import { Header } from './Header';
import { WhatsAppFloat } from './WhatsAppFloat';

export function PublicLayout() {
  const { error, refreshAll } = useSiteData();
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setDismissed(false);
  }, [error]);

  return (
    <div className="site-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <Header />
      {error && !dismissed && (
        <div className="data-warning" role="status">
          <div className="container data-warning__inner">
            <TriangleAlert size={17} aria-hidden="true" />
            <p>Live school data could not be loaded. Showing the default website content.</p>
            <button type="button" className="data-warning__retry" onClick={() => void refreshAll()}>
              <RefreshCw size={14} aria-hidden="true" />
              Retry
            </button>
            <button
              type="button"
              className="data-warning__close"
              onClick={() => setDismissed(true)}
              aria-label="Dismiss notice"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
      <main id="main-content">
        <Suspense fallback={<PageLoader label="Loading page…" />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <WhatsAppFloat />
    </div>
  );
}
