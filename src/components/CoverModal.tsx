import { Check, ImagePlus, RotateCcw, Upload, X } from 'lucide-react';
import { ChangeEvent, DragEvent, useEffect, useRef, useState } from 'react';
import { GalleryEvent, GalleryPhoto } from '../types/gallery';
import { PhotoImage } from './PhotoImage';

interface CoverModalProps {
  isOpen: boolean;
  event: GalleryEvent | null;
  eventPhotos: GalleryPhoto[];
  onClose: () => void;
  onSaveCover: (
    eventId: string,
    cover: { coverPhotoId?: string; coverBlob?: Blob; clearCustom?: boolean }
  ) => Promise<void>;
}

export function CoverModal({
  isOpen,
  event,
  eventPhotos,
  onClose,
  onSaveCover,
}: CoverModalProps) {
  const [pendingBlob, setPendingBlob] = useState<Blob | undefined>(undefined);
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | undefined>(undefined);
  const [clearCustom, setClearCustom] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen || !event) return;
    setPendingBlob(event.coverBlob);
    setSelectedPhotoId(event.coverBlob ? undefined : event.coverPhotoId);
    setClearCustom(false);
  }, [isOpen, event]);

  if (!isOpen || !event) return null;

  const handlePickedFile = (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    setPendingBlob(file);
    setSelectedPhotoId(undefined);
    setClearCustom(false);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    handlePickedFile(e.target.files?.[0]);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handlePickedFile(e.dataTransfer.files?.[0]);
  };

  const handleSelectGalleryPhoto = (photoId: string) => {
    setSelectedPhotoId(photoId);
    setPendingBlob(undefined);
    setClearCustom(true);
  };

  const handleReset = () => {
    setPendingBlob(undefined);
    setSelectedPhotoId(eventPhotos[0]?.id);
    setClearCustom(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveCover(event.id, {
        coverPhotoId: selectedPhotoId,
        coverBlob: pendingBlob,
        clearCustom,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const previewPhoto = pendingBlob
    ? undefined
    : eventPhotos.find((p) => p.id === selectedPhotoId) || eventPhotos[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cover-modal-title"
    >
      <div className="w-full max-w-2xl bg-zinc-950 text-white border border-zinc-800 rounded-xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
          <div>
            <h2 id="cover-modal-title" className="font-editorial text-2xl font-medium text-white">
              Personnaliser l’aperçu
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5 truncate max-w-md">
              {event.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-2 text-zinc-400 hover:text-white rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto">
          {/* Live Preview */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-300">
                Aperçu actuel de la carte et de la couverture
              </span>
              {(pendingBlob || selectedPhotoId) && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Réinitialiser</span>
                </button>
              )}
            </div>
            <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden border border-zinc-800 bg-zinc-900">
              <PhotoImage
                photo={previewPhoto}
                fallbackBlob={pendingBlob}
                fallbackAssetUrl={event.coverAssetUrl}
                alt={event.title}
                loading="eager"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
              <div className="absolute bottom-4 left-5 right-5">
                <p className="font-editorial text-2xl font-medium text-white">
                  {event.title}
                </p>
                <p className="text-xs text-zinc-300 mt-0.5">
                  {event.date} · {event.location}
                </p>
              </div>
            </div>
          </div>

          {/* Upload custom image from device */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-zinc-300">
              Importer une nouvelle image d’aperçu
            </span>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-colors ${
                isDragging
                  ? 'border-white bg-zinc-900'
                  : 'border-zinc-700 hover:border-zinc-500 bg-zinc-900/50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="flex items-center justify-center gap-2.5 text-sm font-medium text-white">
                <ImagePlus className="w-5 h-5 text-zinc-300" />
                <span>Choisir une image sur votre appareil (ou glisser ici)</span>
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                JPG, PNG, WEBP — Remplace uniquement la couverture sans modifier vos sections
              </p>
            </div>
          </div>

          {/* Or pick from existing photos inside this gallery */}
          {eventPhotos.length > 0 && (
            <div className="space-y-2.5">
              <span className="block text-xs font-medium text-zinc-300">
                Ou sélectionner une photo existante de cette galerie
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 max-h-52 overflow-y-auto pr-1">
                {eventPhotos.map((photo) => {
                  const isActive = !pendingBlob && selectedPhotoId === photo.id;
                  return (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => handleSelectGalleryPhoto(photo.id)}
                      className={`relative aspect-[4/3] rounded-lg overflow-hidden border transition-all cursor-pointer ${
                        isActive
                          ? 'border-white ring-2 ring-white/50'
                          : 'border-zinc-800 hover:border-zinc-500'
                      }`}
                    >
                      <PhotoImage
                        photo={photo}
                        alt={photo.filename}
                        className="w-full h-full object-cover"
                      />
                      {isActive && (
                        <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-white text-zinc-950 flex items-center justify-center shadow">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-zinc-800 bg-zinc-900/60 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-zinc-400 hover:text-white cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-zinc-950 bg-white hover:bg-zinc-200 rounded-lg disabled:opacity-50 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>{saving ? 'Enregistrement...' : 'Appliquer cet aperçu'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
