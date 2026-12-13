import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { isSafeImageSrc } from '../lib/imageOptimizer';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  loading?: 'lazy' | 'eager';
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  loading = 'lazy',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  const valid = isSafeImageSrc(src) && !failed;

  if (!valid) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F3EDE8] via-[#FAF8F6] to-[#EFE4DE] text-[#6B5E57] p-6 text-center ${className}`}
      >
        <Sparkles className="w-6 h-6 text-[#C27D84] mb-2 opacity-80" aria-hidden="true" />
        <span className="font-display text-lg text-[#1E1916] line-clamp-2">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src!}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
