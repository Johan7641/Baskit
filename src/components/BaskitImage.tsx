import { useCallback, useState } from 'react';
import { Utensils } from 'lucide-react';

interface BaskitImageProps {
  src: string;
  alt: string;
  className?: string;
  containerClassName?: string;
  fallbackBg?: string;
  eager?: boolean;
  fit?: 'cover' | 'contain';
}

/**
 * Centralized high-res image loader for Baskit.
 * - Soft shimmer placeholder (#F1F5F9) while decoding
 * - Instant display when browser-cached, smooth fade-in otherwise
 * - Strict onError tinted fallback (never shows broken image icon)
 */
export function BaskitImage({
  src,
  alt,
  className = '',
  containerClassName = '',
  fallbackBg = '#F1F5F9',
  eager = false,
  fit = 'cover',
}: BaskitImageProps) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');

  const imgRef = useCallback((el: HTMLImageElement | null) => {
    if (el && el.complete && el.naturalWidth > 0) {
      setStatus('loaded');
    }
  }, []);

  return (
    <div
      className={`relative overflow-hidden ${containerClassName}`}
      style={{ backgroundColor: status === 'error' ? fallbackBg : '#F1F5F9' }}
    >
      {status === 'loading' && (
        <div
          className="absolute inset-0 baskit-shimmer"
          aria-hidden="true"
        />
      )}

      {status === 'error' ? (
        <div
          className="w-full h-full flex items-center justify-center text-slate-400"
          role="img"
          aria-label={alt}
        >
          <Utensils className="w-1/3 h-1/3 max-w-6 max-h-6 opacity-60" strokeWidth={1.75} />
        </div>
      ) : (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('error')}
          className={`w-full h-full ${fit === 'contain' ? 'object-contain' : 'object-cover'} transition-opacity duration-200 ${
            status === 'loaded' ? 'opacity-100' : 'opacity-0'
          } ${className}`}
        />
      )}
    </div>
  );
}
