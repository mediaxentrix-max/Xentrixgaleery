import {
  Archive,
  Calendar,
  Edit3,
  FolderOpen,
  ImagePlus,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { ChangeEvent, useMemo, useRef, useState } from 'react';
import { parseEventDateTimestamp } from '../services/storage';
import { GalleryEvent, GalleryPhoto, GallerySection } from '../types/gallery';
import { PhotoImage } from './PhotoImage';

interface EventsDirectoryProps {
  events: GalleryEvent[];
  sections: GallerySection[];
  photos: GalleryPhoto[];
  onOpenEvent: (eventId: string) => void;
  onCreateEvent: () => void;
  onEditEvent: (event: GalleryEvent) => void;
  onCustomizeCover: (event: GalleryEvent) => void;
  onDeleteEvent: (eventId: string) => void;
  onImportBundle: (file: File) => Promise<void>;
  onExportBundle: (eventId: string) => Promise<void>;
  onUploadToEvent: (eventId: string) => void;
  onRequestUnlock: (action: () => void, description: string) => void;
}

export function EventsDirectory({
  events,
  sections,
  photos,
  onOpenEvent,
  onCreateEvent,
  onEditEvent,
  onCustomizeCover,
  onDeleteEvent,
  onImportBundle,
  onExportBundle,
  onUploadToEvent,
  onRequestUnlock,
}: EventsDirectoryProps) {
  const bundleInputRef = useRef<HTMLInputElement>(null);
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  const sortedEvents = useMemo(() => {
    return [...events].sort((a, b) => {
      const diff =
        parseEventDateTimestamp(a.date, a.createdAt) -
        parseEventDateTimestamp(b.date, b.createdAt);
      if (diff !== 0) {
        return sortOrder === 'desc' ? -diff : diff;
      }
      return sortOrder === 'desc'
        ? b.createdAt - a.createdAt
        : a.createdAt - b.createdAt;
    });
  }, [events, sortOrder]);

  const handleBundleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      await onImportBundle(file);
    }
  };

  return (
    <main className="max-w-[1440px] mx-auto px-5 sm:px-8 py-10 sm:py-14 space-y-12">
      {/* Glamour Minimalist Header */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end border-b border-zinc-800/80 pb-10">
        <div className="lg:col-span-8">
          <h1 className="font-editorial italic text-4xl sm:text-5xl lg:text-6xl font-medium tracking-tight text-white text-balance leading-[1.08]">
            Explorez-Vivez-Téléchargez !
          </h1>
        </div>

        <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
          <input
            ref={bundleInputRef}
            type="file"
            accept=".json,.xentrix.json"
            onChange={handleBundleFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() =>
              onRequestUnlock(
                () => bundleInputRef.current?.click(),
                'importer une archive'
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-zinc-950 border border-zinc-800 hover:border-zinc-600 hover:bg-zinc-900 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Archive className="w-4 h-4" aria-hidden="true" />
            <span>Ouvrir une archive</span>
          </button>
          <button
            type="button"
            onClick={onCreateEvent}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-zinc-950 bg-white hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Nouvel évènement</span>
          </button>
        </div>
      </section>

      {/* Events Grid */}
      {events.length === 0 ? (
        <section className="py-20 text-center border border-dashed border-zinc-800 rounded-2xl bg-zinc-950/60 px-6">
          <h2 className="font-editorial text-3xl font-semibold text-white mb-2">
            Aucun évènement pour le moment
          </h2>
          <p className="text-sm text-zinc-400 max-w-md mx-auto mb-6">
            Créez votre première galerie évènementielle pour Xentrix Media afin d’y importer vos photos et les ranger par sections.
          </p>
          <button
            type="button"
            onClick={onCreateEvent}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-zinc-950 bg-white hover:bg-zinc-200 rounded-lg cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Créer le premier évènement</span>
          </button>
        </section>
      ) : (
        <section aria-label="Liste des évènements">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-white">
                Galeries par date
              </h2>
              <p className="text-xs font-mono text-zinc-400 mt-1 tabular-nums">
                {events.length} évènement{events.length > 1 ? 's' : ''} · {photos.length} photos
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-zinc-950 border border-zinc-800 rounded-lg self-start sm:self-auto">
              <Calendar className="w-3.5 h-3.5 text-zinc-400 ml-2 mr-1" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setSortOrder('desc')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  sortOrder === 'desc'
                    ? 'bg-white text-zinc-950'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Plus récents
              </button>
              <button
                type="button"
                onClick={() => setSortOrder('asc')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  sortOrder === 'asc'
                    ? 'bg-white text-zinc-950'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Plus anciens
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {sortedEvents.map((event) => {
              const evtPhotos = photos.filter((p) => p.eventId === event.id);
              const evtSections = sections.filter((s) => s.eventId === event.id);
              const coverPhoto = event.coverBlob
                ? undefined
                : evtPhotos.find((p) => p.id === event.coverPhotoId) || evtPhotos[0];

              return (
                <article
                  key={event.id}
                  className="group flex flex-col border border-zinc-800 rounded-2xl overflow-hidden bg-zinc-950 hover:border-zinc-600 transition-colors"
                >
                  {/* Cover Media */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-zinc-900">
                    <button
                      type="button"
                      onClick={() => onOpenEvent(event.id)}
                      className="w-full h-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <PhotoImage
                        photo={coverPhoto}
                        fallbackBlob={event.coverBlob}
                        fallbackAssetUrl={event.coverAssetUrl}
                        alt={event.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-85 group-hover:opacity-100 transition-opacity" />
                      <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white">
                        <span className="text-xs font-medium tracking-wide">
                          Ouvrir la galerie
                        </span>
                        <FolderOpen className="w-4 h-4 opacity-90" aria-hidden="true" />
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCustomizeCover(event);
                      }}
                      title="Modifier l’image d’aperçu"
                      aria-label={`Modifier l’image d’aperçu de ${event.title}`}
                      className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-white bg-black/70 hover:bg-black/90 border border-white/20 backdrop-blur-xs rounded-md opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Changer l’aperçu</span>
                    </button>
                  </div>

                  {/* Card Info (Zero-Pill Clean Metadata) */}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <button
                        type="button"
                        onClick={() => onOpenEvent(event.id)}
                        className="text-left cursor-pointer"
                      >
                        <h3 className="font-editorial text-2xl font-medium text-white group-hover:text-zinc-300 transition-colors">
                          {event.title}
                        </h3>
                      </button>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-400">
                        <span>{event.date}</span>
                        <span aria-hidden="true">·</span>
                        <span>{event.location}</span>
                      </div>

                      <p className="mt-2.5 text-sm text-zinc-400 line-clamp-2">
                        {event.subtitle}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-zinc-800/80 flex items-center justify-between gap-2">
                      <div className="text-xs font-mono text-zinc-400 tabular-nums">
                        {evtPhotos.length} photo{evtPhotos.length > 1 ? 's' : ''} ·{' '}
                        {evtSections.length} section{evtSections.length > 1 ? 's' : ''}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onCustomizeCover(event)}
                          title="Personnaliser l’aperçu"
                          aria-label={`Personnaliser l’aperçu de ${event.title}`}
                          className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-900 rounded-md transition-colors cursor-pointer"
                        >
                          <ImagePlus className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onUploadToEvent(event.id)}
                          title="Ajouter des photos"
                          aria-label={`Ajouter des photos à ${event.title}`}
                          className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-900 rounded-md transition-colors cursor-pointer"
                        >
                          <Upload className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onExportBundle(event.id)}
                          title="Exporter l’archive portable (.xentrix.json)"
                          aria-label={`Exporter ${event.title}`}
                          className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-900 rounded-md transition-colors cursor-pointer"
                        >
                          <Archive className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditEvent(event)}
                          title="Modifier l’évènement"
                          aria-label={`Modifier ${event.title}`}
                          className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-900 rounded-md transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteEvent(event.id)}
                          title="Supprimer l’évènement"
                          aria-label={`Supprimer ${event.title}`}
                          className="p-2 text-zinc-500 hover:text-rose-400 hover:bg-rose-950/40 rounded-md transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}
