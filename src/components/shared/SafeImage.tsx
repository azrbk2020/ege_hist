import React, { useState } from 'react';
import { ImageOff, ZoomIn, X } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  caption?: string;
  className?: string;
  zoomable?: boolean;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  caption,
  className = 'max-h-96 w-auto mx-auto object-contain',
  zoomable = true,
}) => {
  const [failed, setFailed] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  if (failed) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 p-6 border border-dashed border-slate-300 dark:border-slate-700 rounded-md bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 text-sm">
        <ImageOff className="w-6 h-6" />
        <span>Иллюстрация временно недоступна ({alt})</span>
      </div>
    );
  }

  return (
    <>
      <figure className="my-3">
        <div className="relative group overflow-hidden rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-2">
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            onClick={() => zoomable && setZoomed(true)}
            className={`${className} ${zoomable ? 'cursor-zoom-in' : ''}`}
          />
          {zoomable && (
            <button
              type="button"
              onClick={() => setZoomed(true)}
              aria-label="Увеличить изображение"
              className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-slate-900/80 text-white text-xs hover:bg-slate-900 transition-colors"
            >
              <ZoomIn className="w-3.5 h-3.5" />
              Увеличить
            </button>
          )}
        </div>
        {caption && (
          <figcaption className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 text-center">
            {caption}
          </figcaption>
        )}
      </figure>

      {zoomed && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4"
          onClick={() => setZoomed(false)}
        >
          <div
            className="relative max-w-5xl max-h-[92vh] bg-white dark:bg-slate-900 rounded-lg p-3 shadow-2xl overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomed(false)}
              aria-label="Закрыть просмотр"
              className="sticky top-2 float-right z-10 p-2 rounded-md bg-slate-900 text-white hover:bg-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={src}
              alt={alt}
              referrerPolicy="no-referrer"
              className="max-w-full max-h-[84vh] mx-auto object-contain"
            />
            {caption && (
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 text-center">
                {caption}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
};
