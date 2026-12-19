import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { GalleryItem } from '../types';

interface LightboxProps {
  items: GalleryItem[];
  index: number | null;
  onClose: () => void;
  onIndexChange: (index: number) => void;
}

export function Lightbox({ items, index, onClose, onIndexChange }: LightboxProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const isOpen = index !== null && Boolean(items[index]);

  useEffect(() => {
    if (!isOpen || index === null) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    document.body.classList.add('no-scroll');
    closeRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key === 'ArrowRight') {
        onIndexChange((index + 1) % items.length);
        return;
      }
      if (event.key === 'ArrowLeft') {
        onIndexChange((index - 1 + items.length) % items.length);
        return;
      }
      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled])');
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.classList.remove('no-scroll');
      previousFocus?.focus();
    };
  }, [isOpen, index, items.length, onClose, onIndexChange]);

  if (!isOpen || index === null) return null;
  const item = items[index];

  return createPortal(
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={`Photo viewer: ${item.title}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="lightbox__dialog" ref={dialogRef}>
        <div className="lightbox__top">
          <span className="lightbox__counter" aria-live="polite">
            {index + 1} / {items.length}
          </span>
          <button ref={closeRef} type="button" className="lightbox__close" onClick={onClose} aria-label="Close photo viewer">
            <X size={22} aria-hidden="true" />
          </button>
        </div>

        <div className="lightbox__stage">
          {items.length > 1 && (
            <button
              type="button"
              className="lightbox__nav lightbox__nav--prev"
              onClick={() => onIndexChange((index - 1 + items.length) % items.length)}
              aria-label="Previous photo"
            >
              <ChevronLeft size={26} aria-hidden="true" />
            </button>
          )}
          <figure className="lightbox__figure">
            <img key={item.id} src={item.image_url} alt={item.title} className="lightbox__image" />
            <figcaption className="lightbox__caption">
              <span className="lightbox__category">{item.category}</span>
              <strong>{item.title}</strong>
              {item.description && <p>{item.description}</p>}
            </figcaption>
          </figure>
          {items.length > 1 && (
            <button
              type="button"
              className="lightbox__nav lightbox__nav--next"
              onClick={() => onIndexChange((index + 1) % items.length)}
              aria-label="Next photo"
            >
              <ChevronRight size={26} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
