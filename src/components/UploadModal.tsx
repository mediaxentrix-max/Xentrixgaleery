import { Check, FolderPlus, ImagePlus, Star, Trash2, Upload, X } from 'lucide-react';
import { ChangeEvent, DragEvent, useEffect, useRef, useState } from 'react';
import { formatBytes } from '../services/storage';
import { GalleryEvent, GallerySection } from '../types/gallery';
import { PhotoImage } from './PhotoImage';

interface UploadModalProps {
  isOpen: boolean;
  events: GalleryEvent[];
  sections: GallerySection[];
  defaultEventId: string | null;
  defaultSectionId: string | null;
  onClose: () => void;
  onCreateSection: (eventId: string, name: string) => Promise<GallerySection>;
  onUploadFiles: (
    eventId: string,
    sectionId: string,
    files: File[],
    coverFileIndex?: number
  ) => Promise<void>;
  onOpenNewEvent: () => void;
}

export function UploadModal({
  isOpen,
  events,
  sections,
  defaultEventId,
  defaultSectionId,
  onClose,
  onCreateSection,
  onUploadFiles,
  onOpenNewEvent,
}: UploadModalProps) {
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('');
  const [newSectionName, setNewSectionName] = useState('');
  const [showNewSectionInput, setShowNewSectionInput] = useState(false);
  const [queuedFiles, setQueuedFiles] = useState<File[]>([]);
  const [coverFileIndex, setCoverFileIndex] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadDone, setUploadDone] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const eventSections = sections.filter((s) => s.eventId === selectedEventId);

  useEffect(() => {
    if (!isOpen) return;
    const evtId = defaultEventId || events[0]?.id || '';
    setSelectedEventId(evtId);
    setQueuedFiles([]);
    setCoverFileIndex(null);
    setUploadDone(false);
    setShowNewSectionInput(false);
    setNewSectionName('');
  }, [isOpen, defaultEventId, events]);

  useEffect(() => {
    if (!isOpen) return;
    const matchingSections = sections.filter((s) => s.eventId === selectedEventId);
    if (defaultSectionId && matchingSections.some((s) => s.id === defaultSectionId)) {
      setSelectedSectionId(defaultSectionId);
    } else if (matchingSections.length > 0) {
      setSelectedSectionId(matchingSections[0].id);
    } else {
      setSelectedSectionId('');
    }
  }, [isOpen, selectedEventId, sections, defaultSectionId]);

  if (!isOpen) return null;

  const appendImageFiles = (list: FileList | null) => {
    if (!list) return;
    const images = Array.from(list).filter((f) => f.type.startsWith('image/'));
    if (images.length > 0) {
      setQueuedFiles((prev) => [...prev, ...images]);
      setUploadDone(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    appendImageFiles(e.dataTransfer.files);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    appendImageFiles(e.target.files);
    e.target.value = '';
  };

  const handleRemoveQueuedFile = (idx: number) => {
    setQueuedFiles((prev) => prev.filter((_, i) => i !== idx));
    setCoverFileIndex((prev) => {
      if (prev === null) return null;
      if (prev === idx) return null;
      if (prev > idx) return prev - 1;
      return prev;
    });
  };

  const handleCreateQuickSection = async () => {
    const clean = newSectionName.trim();
    if (!clean || !selectedEventId) return;
    const created = await onCreateSection(selectedEventId, clean);
    setSelectedSectionId(created.id);
    setNewSectionName('');
    setShowNewSectionInput(false);
  };

  const handleStartUpload = async () => {
    if (!selectedEventId || queuedFiles.length === 0) return;
    setUploading(true);
    try {
      let targetSectionId = selectedSectionId;
      if (!targetSectionId) {
        const fallbackSec = await onCreateSection(selectedEventId, 'Galerie générale');
        targetSectionId = fallbackSec.id;
      }
      await onUploadFiles(
        selectedEventId,
        targetSectionId,
        queuedFiles,
        coverFileIndex ?? undefined
      );
      setUploadDone(true);
      setQueuedFiles([]);
      setCoverFileIndex(null);
      setTimeout(() => {
        onClose();
      }, 600);
    } finally {
      setUploading(false);
    }
  };

  const totalQueueBytes = queuedFiles.reduce((sum, f) => sum + f.size, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <div className="w-full max-w-2xl bg-zinc-950 text-white border border-zinc-800 rounded-xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
          <div>
            <h2 id="upload-modal-title" className="font-editorial text-2xl font-medium text-white">
              Mettre des photos en galerie
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Stockage haute définition local dans votre navigateur, sans serveur requis.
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

        <div className="p-6 space-y-5 overflow-y-auto">
          {events.length === 0 ? (
            <div className="p-6 text-center border border-dashed border-zinc-700 rounded-xl bg-zinc-900/50">
              <p className="text-sm text-zinc-400 mb-3">
                Aucun évènement n’est encore créé. Créez d’abord un évènement pour y ranger vos photos.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenNewEvent();
                }}
                className="px-4 py-2 text-sm font-medium text-zinc-950 bg-white rounded-lg hover:bg-zinc-200 cursor-pointer"
              >
                Créer un évènement
              </button>
            </div>
          ) : (
            <>
              {/* Event & Section Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Évènement de destination
                  </label>
                  <select
                    value={selectedEventId}
                    onChange={(e) => setSelectedEventId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-zinc-900 text-white border border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-white"
                  >
                    {events.map((evt) => (
                      <option key={evt.id} value={evt.id}>
                        {evt.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-medium text-zinc-300">
                      Section de classement
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowNewSectionInput((v) => !v)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-zinc-200 hover:text-white cursor-pointer"
                    >
                      <FolderPlus className="w-3.5 h-3.5" />
                      <span>Nouvelle section</span>
                    </button>
                  </div>

                  {showNewSectionInput ? (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newSectionName}
                        onChange={(e) => setNewSectionName(e.target.value)}
                        placeholder="Nom de la section..."
                        className="flex-1 px-3 py-2 text-sm bg-zinc-900 text-white placeholder:text-zinc-500 border border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-white"
                      />
                      <button
                        type="button"
                        onClick={handleCreateQuickSection}
                        className="px-3 py-2 text-xs font-medium text-zinc-950 bg-white rounded-lg hover:bg-zinc-200 cursor-pointer"
                      >
                        Créer
                      </button>
                    </div>
                  ) : (
                    <select
                      value={selectedSectionId}
                      onChange={(e) => setSelectedSectionId(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-zinc-900 text-white border border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-white"
                    >
                      {eventSections.length === 0 ? (
                        <option value="">Galerie générale (auto)</option>
                      ) : (
                        eventSections.map((sec) => (
                          <option key={sec.id} value={sec.id}>
                            {sec.name}
                          </option>
                        ))
                      )}
                    </select>
                  )}
                </div>
              </div>

              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                  isDragging
                    ? 'border-white bg-zinc-900'
                    : 'border-zinc-700 hover:border-zinc-500 bg-zinc-900/50'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
                <ImagePlus className="w-9 h-9 mx-auto text-zinc-400 mb-3 stroke-[1.5]" />
                <p className="text-sm font-medium text-white">
                  Glissez vos photos ici ou cliquez pour parcourir
                </p>
                <p className="text-xs text-zinc-400 mt-1">
                  JPG, PNG, WEBP — Sélection multiple supportée en qualité originale
                </p>
              </div>

              {/* File Queue with Cover Preview Picker */}
              {queuedFiles.length > 0 && (
                <div>
                  <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
                    <span className="font-medium text-white">
                      {queuedFiles.length} photo{queuedFiles.length > 1 ? 's' : ''} dans le lot
                    </span>
                    <span className="font-mono tabular-nums">
                      Total : {formatBytes(totalQueueBytes)}
                    </span>
                  </div>
                  <div className="max-h-56 overflow-y-auto divide-y divide-zinc-800 border border-zinc-800 rounded-lg">
                    {queuedFiles.map((file, idx) => {
                      const isCoverPick = coverFileIndex === idx;
                      return (
                        <div
                          key={`${file.name}-${idx}`}
                          className="flex items-center justify-between gap-3 px-3 py-2 text-xs bg-zinc-900"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-11 h-9 rounded overflow-hidden bg-zinc-800 border border-zinc-700 shrink-0">
                              <PhotoImage
                                fallbackBlob={file}
                                alt={file.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-medium text-zinc-200 max-w-[200px] sm:max-w-[260px]">
                                {file.name}
                              </p>
                              <p className="font-mono text-[11px] text-zinc-400 tabular-nums">
                                {formatBytes(file.size)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setCoverFileIndex(isCoverPick ? null : idx);
                              }}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                                isCoverPick
                                  ? 'bg-amber-400 border-amber-400 text-zinc-950'
                                  : 'bg-zinc-950 border-zinc-700 text-zinc-300 hover:border-zinc-500 hover:text-white'
                              }`}
                            >
                              <Star
                                className={`w-3 h-3 ${isCoverPick ? 'fill-current' : ''}`}
                                aria-hidden="true"
                              />
                              <span>{isCoverPick ? 'Aperçu choisi' : 'Mettre en aperçu'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveQueuedFile(idx);
                              }}
                              aria-label={`Retirer ${file.name}`}
                              className="p-1.5 text-zinc-500 hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="px-6 py-4 border-t border-zinc-800 bg-zinc-900/60 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-zinc-400 hover:text-white cursor-pointer"
          >
            Fermer
          </button>
          <button
            type="button"
            disabled={uploading || queuedFiles.length === 0 || !selectedEventId}
            onClick={handleStartUpload}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-zinc-950 bg-white hover:bg-zinc-200 rounded-lg disabled:opacity-45 cursor-pointer"
          >
            {uploadDone ? (
              <>
                <Check className="w-4 h-4" />
                <span>Ajoutées !</span>
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                <span>
                  {uploading
                    ? 'Enregistrement...'
                    : `Publier ${queuedFiles.length > 0 ? `(${queuedFiles.length})` : ''}`}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
