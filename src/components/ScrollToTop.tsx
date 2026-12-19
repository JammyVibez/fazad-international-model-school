import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return undefined;
    }
    const id = decodeURIComponent(hash.slice(1));
    let timer = 0;
    let attempts = 0;
    const tryScroll = () => {
      const element = document.getElementById(id);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      attempts += 1;
      if (attempts < 15) timer = window.setTimeout(tryScroll, 120);
    };
    timer = window.setTimeout(tryScroll, 80);
    return () => window.clearTimeout(timer);
  }, [pathname, hash]);

  return null;
}
