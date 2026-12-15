import {
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  Star,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { downloadSinglePhoto, formatBytes } from '../services/storage';
import { GalleryPhoto, GallerySection } from '../types/gallery';
import { PhotoImage } from './PhotoImage';

interface LightboxModalProps {
  photos: GalleryPhoto[];
  sections: GallerySection[];
  activePhotoId: string | null;
  coverPhotoId?: string;
  studioMode: boolean;
  onClose: () => void;
  onNavigate: (photoId: string) => void;
  onToggleFavorite: (photoId: string) => void;
  onSetCoverPhoto?: (photoId: string) => void;
  onMoveSection: (photoId: string, sectionId: string) => void;
  onDeletePhoto: (photoId: string) => void;
}

export function LightboxModal({
  photos,
  sections,
  activePhotoId,
  coverPhotoId,
  studioMode,
  onClose,
  onNavigate,
  onToggleFavorite,
  onSetCoverPhoto,
  onMoveSection,
  onDeletePhoto,
}: LightboxModalProps) {
  const [zoomed, setZoomed] = useState(false);

  const currentIndex = photos.findIndex((p) => p.id === activePhotoId);
  const currentPhoto = currentIndex >= 0 ? photos[currentIndex] : null;

  useEffect(() => {
    setZoomed(false);
  }, [activePhotoId]);

  useEffect(() => {
    if (!currentPhoto) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && currentIndex < photos.length - 1) {
        onNavigate(photos[currentIndex + 1].id);
      } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
        onNavigate(photos[currentIndex - 1].id);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [currentPhoto, currentIndex, photos, onClose, onNavigate]);

  if (!currentPhoto) return null;

  const section = sections.find((s) => s.id === currentPhoto.sectionId);
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < photos.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0A0A0A] text-white flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={`Aperçu de ${currentPhoto.filename}`}
    >
      {/* Top Bar */}
      <div className="h-16 px-4 sm:px-6 flex items-center justify-between border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-sm font-medium text-white truncate">
            {currentPhoto.filename}
          </span>
          {section && (
            <>
              <span className="text-white/30" aria-hidden="true">
                ·
              </span>
              <span className="text-xs text-zinc-400 truncate">{section.name}</span>
            </>
          )}
          <span className="text-white/30 hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="text-xs font-mono text-zinc-400 tabular-nums hidden sm:inline">
            {currentIndex + 1} / {photos.length}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {studioMode && sections.length > 0 && (
            <select
              aria-label="Changer de section"
              value={currentPhoto.sectionId}
              onChange={(e) => onMoveSection(currentPhoto.id, e.target.value)}
              className="hidden sm:block px-2.5 py-1.5 text-xs bg-zinc-900 text-zinc-200 border border-white/15 rounded-md focus:outline-none"
            >
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            title={zoomed ? 'Vue normale' : 'Zoomer'}
            aria-label={zoomed ? 'Vue normale' : 'Zoomer'}
            className="p-2 text-zinc-300 hover:text-white hover:bg-white/10 rounded-md transition-colors cursor-pointer"
          >
            {zoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
          </button>

          {onSetCoverPhoto && (
            <button
              type="button"
              onClick={() => onSetCoverPhoto(currentPhoto.id)}
              title={
                coverPhotoId === currentPhoto.id
                  ? 'Aperçu actuel de la galerie'
                  : 'Mettre cette photo en aperçu'
              }
              aria-label="Mettre cette photo en aperçu"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                coverPhotoId === currentPhoto.id
                  ? 'bg-amber-400 text-zinc-950'
                  : 'text-zinc-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <Star
                className={`w-3.5 h-3.5 ${
                  coverPhotoId === currentPhoto.id ? 'fill-current' : ''
                }`}
              />
              <span className="hidden md:inline">
                {coverPhotoId === currentPhoto.id ? 'Aperçu' : 'Mettre en aperçu'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggleFavorite(currentPhoto.id)}
            aria-label={
              currentPhoto.isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'
            }
            className={`p-2 rounded-md transition-colors cursor-pointer ${
              currentPhoto.isFavorite
                ? 'text-rose-400 bg-rose-500/15'
                : 'text-zinc-300 hover:text-white hover:bg-white/10'
            }`}
          >
            <Heart
              className={`w-4 h-4 ${currentPhoto.isFavorite ? 'fill-current' : ''}`}
            />
          </button>

          <button
            type="button"
            onClick={() => downloadSinglePhoto(currentPhoto)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-white text-zinc-950 hover:bg-zinc-200 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Télécharger</span>
          </button>

          {studioMode && (
            <button
              type="button"
              onClick={() => {
                const nextId =
                  photos[currentIndex + 1]?.id || photos[currentIndex - 1]?.id || null;
                onDeletePhoto(currentPhoto.id);
                if (nextId) {
                  onNavigate(nextId);
                } else {
                  onClose();
                }
              }}
              aria-label="Supprimer cette photo"
              className="p-2 text-zinc-400 hover:text-rose-400 hover:bg-white/10 rounded-md transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la visionneuse"
            className="p-2 text-zinc-300 hover:text-white hover:bg-white/10 rounded-md transition-colors cursor-pointer ml-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Viewport */}
      <div className="relative flex-1 flex items-center justify-center overflow-auto p-4 sm:p-10">
        {hasPrev && (
          <button
            type="button"
            onClick={() => onNavigate(photos[currentIndex - 1].id)}
            aria-label="Photo précédente"
            className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 z-10 p-3 rounded-full bg-black/60 hover:bg-black/85 text-white border border-white/15 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <div
          onClick={() => setZoomed((z) => !z)}
          className={`transition-transform duration-200 ${
            zoomed ? 'cursor-zoom-out scale-125' : 'cursor-zoom-in max-h-full max-w-full'
          }`}
        >
          <PhotoImage
            photo={currentPhoto}
            alt={currentPhoto.caption || currentPhoto.filename}
            loading="eager"
            className="max-h-[calc(100vh-150px)] max-w-full w-auto h-auto object-contain rounded-sm shadow-2xl select-none"
          />
        </div>

        {hasNext && (
          <button
            type="button"
            onClick={() => onNavigate(photos[currentIndex + 1].id)}
            aria-label="Photo suivante"
            className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-10 p-3 rounded-full bg-black/60 hover:bg-black/85 text-white border border-white/15 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Subtle Bottom Metadata Strip */}
      <div className="h-11 px-6 border-t border-white/10 flex items-center justify-between text-xs text-zinc-400 shrink-0">
        <span className="truncate max-w-[60%]">
          {currentPhoto.caption || 'Xentrix Media · Haute Définition'}
        </span>
        <span className="font-mono tabular-nums shrink-0">
          {currentPhoto.width} × {currentPhoto.height} px · {formatBytes(currentPhoto.sizeBytes)}
        </span>
      </div>
    </div>
  );
}
