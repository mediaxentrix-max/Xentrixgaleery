import { ImageIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { GalleryPhoto } from '../types/gallery';

interface PhotoImageProps {
  photo?: GalleryPhoto;
  fallbackBlob?: Blob;
  fallbackAssetUrl?: string;
  alt: string;
  className?: string;
  loading?: 'eager' | 'lazy';
}

export function PhotoImage({
  photo,
  fallbackBlob,
  fallbackAssetUrl,
  alt,
  className = '',
  loading = 'lazy',
}: PhotoImageProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [hasError, setHasError] = useState(false);

  const activeBlob = fallbackBlob || photo?.blob;

  useEffect(() => {
    setHasError(false);
    if (activeBlob) {
      const url = URL.createObjectURL(activeBlob);
      setObjectUrl(url);
      return () => {
        URL.revokeObjectURL(url);
      };
    }
    setObjectUrl(null);
    return undefined;
  }, [photo?.id, activeBlob]);

  const src = objectUrl || photo?.assetUrl || fallbackAssetUrl;

  if (!src || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-zinc-900 text-zinc-500 p-6 text-center ${className}`}
      >
        <ImageIcon className="w-7 h-7 mb-2 stroke-[1.5]" aria-hidden="true" />
        <span className="text-xs font-medium text-zinc-400 max-w-[18ch] truncate">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
