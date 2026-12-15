import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  Edit2,
  FolderInput,
  FolderOpen,
  FolderPlus,
  Heart,
  Image as ImageIcon,
  Plus,
  SlidersHorizontal,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  downloadPhotosAsZip,
  downloadSinglePhoto,
  formatBytes,
} from '../services/storage';
import { GalleryEvent, GalleryPhoto, GallerySection } from '../types/gallery';
import { LightboxModal } from './LightboxModal';
import { PhotoImage } from './PhotoImage';

interface EventGalleryViewProps {
  event: GalleryEvent;
  sections: GallerySection[];
  photos: GalleryPhoto[];
  favoritesOnlyDefault?: boolean;
  onBackToEvents: () => void;
  onOpenUpload: (sectionId?: string) => void;
  onCustomizeCover: () => void;
  onCreateSection: (name: string) => Promise<void>;
  onRenameSection: (sectionId: string, name: string) => Promise<void>;
  onDeleteSection: (sectionId: string) => Promise<void>;
  onToggleFavorite: (photoId: string) => Promise<void>;
  onMovePhotosToSection: (photoIds: string[], targetSectionId: string) => Promise<void>;
  onDeletePhotos: (photoIds: string[]) => Promise<void>;
  onSetCoverPhoto: (photoId: string) => Promise<void>;
  isEditUnlocked: boolean;
  onRequestUnlock: (action: () => void, description: string) => void;
}

export function EventGalleryView({
  event,
  sections,
  photos,
  favoritesOnlyDefault = false,
  onBackToEvents,
  onOpenUpload,
  onCustomizeCover,
  onCreateSection,
  onRenameSection,
  onDeleteSection,
  onToggleFavorite,
  onMovePhotosToSection,
  onDeletePhotos,
  onSetCoverPhoto,
  isEditUnlocked,
  onRequestUnlock,
}: EventGalleryViewProps) {
  const [activeSectionFilter, setActiveSectionFilter] = useState<string>('all');
  const [favoritesOnly, setFavoritesOnly] = useState<boolean>(favoritesOnlyDefault);
  const [studioMode, setStudioMode] = useState<boolean>(false);
  const [expandedSectionIds, setExpandedSectionIds] = useState<string[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [lightboxPhotoId, setLightboxPhotoId] = useState<string | null>(null);
  const [zipProgress, setZipProgress] = useState<number | null>(null);

  // Section management inline state
  const [creatingSection, setCreatingSection] = useState(false);
  const [newSectionName, setNewSectionName] = useState('');
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editingSectionName, setEditingSectionName] = useState('');
  const [confirmDeleteSectionId, setConfirmDeleteSectionId] = useState<string | null>(null);
  const [bulkTargetSectionId, setBulkTargetSectionId] = useState<string>(
    sections[0]?.id || ''
  );

  useEffect(() => {
    if (!isEditUnlocked) {
      setStudioMode(false);
      setCreatingSection(false);
      setEditingSectionId(null);
      setConfirmDeleteSectionId(null);
    }
  }, [isEditUnlocked]);

  const coverPhoto = event.coverBlob
    ? undefined
    : photos.find((p) => p.id === event.coverPhotoId) || photos[0];

  const favoriteCount = photos.filter((p) => p.isFavorite).length;

  const filteredPhotos = photos.filter((p) => {
    if (favoritesOnly && !p.isFavorite) return false;
    if (activeSectionFilter !== 'all' && p.sectionId !== activeSectionFilter) {
      return false;
    }
    return true;
  });

  const visibleSections =
    activeSectionFilter === 'all'
      ? sections
      : sections.filter((s) => s.id === activeSectionFilter);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSectionOpen = (sectionId: string) => {
    setExpandedSectionIds((prev) =>
      prev.includes(sectionId)
        ? prev.filter((id) => id !== sectionId)
        : [...prev, sectionId]
    );
  };

  const allSectionsExpanded =
    sections.length > 0 && sections.every((s) => expandedSectionIds.includes(s.id));

  const handleToggleAllSections = () => {
    if (allSectionsExpanded) {
      setExpandedSectionIds([]);
    } else {
      setExpandedSectionIds(sections.map((s) => s.id));
    }
  };

  const handleBulkZipDownload = async (targetPhotos: GalleryPhoto[], label: string) => {
    if (targetPhotos.length === 0) return;
    setZipProgress(5);
    try {
      await downloadPhotosAsZip(targetPhotos, sections, label, (pct) => {
        setZipProgress(pct);
      });
    } finally {
      setTimeout(() => setZipProgress(null), 500);
    }
  };

  const handleCreateSectionSubmit = async () => {
    const clean = newSectionName.trim();
    if (!clean) return;
    await onCreateSection(clean);
    setNewSectionName('');
    setCreatingSection(false);
  };

  const handleRenameSubmit = async (sectionId: string) => {
    const clean = editingSectionName.trim();
    if (!clean) return;
    await onRenameSection(sectionId, clean);
    setEditingSectionId(null);
    setEditingSectionName('');
  };

  const handleConfirmDeleteSection = async (sectionId: string) => {
    await onDeleteSection(sectionId);
    setConfirmDeleteSectionId(null);
    if (activeSectionFilter === sectionId) {
      setActiveSectionFilter('all');
    }
  };

  const handleBulkMove = () => {
    const target = bulkTargetSectionId || sections[0]?.id;
    if (!target || selectedIds.length === 0) return;
    onRequestUnlock(async () => {
      await onMovePhotosToSection(selectedIds, target);
      setSelectedIds([]);
    }, 'déplacer ces photos');
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    onRequestUnlock(async () => {
      await onDeletePhotos(selectedIds);
      setSelectedIds([]);
    }, 'supprimer ces photos');
  };

  return (
    <div className="min-h-screen pb-24 bg-[#050505] text-white">
      {/* Editorial Full-Width Cover Hero */}
      <section className="relative h-[54vh] min-h-[380px] max-h-[580px] w-full bg-black overflow-hidden">
        <PhotoImage
          photo={coverPhoto}
          fallbackBlob={event.coverBlob}
          fallbackAssetUrl={event.coverAssetUrl}
          alt={event.title}
          loading="eager"
          className="w-full h-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-black/45 to-black/30" />

        <div className="absolute inset-0 max-w-[1440px] mx-auto px-5 sm:px-8 py-8 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onBackToEvents}
              className="inline-flex items-center gap-2 text-xs font-medium text-white/90 hover:text-white bg-black/50 hover:bg-black/75 backdrop-blur-xs border border-white/15 px-3.5 py-2 rounded-md transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tous les évènements</span>
            </button>

            <button
              type="button"
              onClick={onCustomizeCover}
              className="inline-flex items-center gap-2 text-xs font-medium text-white/90 hover:text-white bg-black/50 hover:bg-black/75 backdrop-blur-xs border border-white/15 px-3.5 py-2 rounded-md transition-colors cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Changer l’aperçu</span>
            </button>
          </div>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 text-white">
            <div className="space-y-3 max-w-2xl">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-zinc-300">
                <span>{event.date}</span>
                <span aria-hidden="true">·</span>
                <span>{event.location}</span>
                <span aria-hidden="true">·</span>
                <span>{event.photographer}</span>
              </div>
              <h1 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-medium tracking-tight text-balance leading-[1.05]">
                {event.title}
              </h1>
              <p className="text-sm sm:text-base text-zinc-300 max-w-xl">
                {event.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onOpenUpload(activeSectionFilter !== 'all' ? activeSectionFilter : undefined)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium text-white bg-black/55 hover:bg-black/80 backdrop-blur-xs border border-white/25 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>Ajouter des photos</span>
              </button>
              <button
                type="button"
                disabled={photos.length === 0 || zipProgress !== null}
                onClick={() => handleBulkZipDownload(photos, event.title)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-medium text-zinc-950 bg-white hover:bg-zinc-200 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>
                  {zipProgress !== null
                    ? `Préparation ZIP (${zipProgress}%)`
                    : `Tout télécharger (${photos.length})`}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section Navigation & Studio Controls Toolbar */}
      <div className="md:sticky md:top-16 z-30 bg-[#050505]/95 backdrop-blur-sm border-b border-zinc-800">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Section Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 lg:pb-0">
            <button
              type="button"
              onClick={() => setActiveSectionFilter('all')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeSectionFilter === 'all'
                  ? 'bg-white text-zinc-950'
                  : 'text-zinc-400 hover:bg-zinc-900 hover:text-white'
              }`}
            >
              Toutes ({photos.length})
            </button>

            {sections.map((sec) => {
              const count = photos.filter((p) => p.sectionId === sec.id).length;
              const isActive = activeSectionFilter === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => {
                    setActiveSectionFilter(sec.id);
                    setExpandedSectionIds((prev) =>
                      prev.includes(sec.id) ? prev : [...prev, sec.id]
                    );
                  }}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-white text-zinc-950'
                      : 'text-zinc-400 hover:bg-zinc-900 hover:text-white'
                  }`}
                >
                  {sec.name} ({count})
                </button>
              );
            })}

            {creatingSection ? (
              <div className="flex items-center gap-1.5 ml-1 shrink-0">
                <input
                  type="text"
                  autoFocus
                  value={newSectionName}
                  onChange={(e) => setNewSectionName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateSectionSubmit();
                    if (e.key === 'Escape') setCreatingSection(false);
                  }}
                  placeholder="Nom de section..."
                  className="px-2.5 py-1 text-xs bg-zinc-900 text-white border border-zinc-700 rounded-md focus:outline-none focus:ring-2 focus:ring-white w-36"
                />
                <button
                  type="button"
                  onClick={handleCreateSectionSubmit}
                  className="px-2.5 py-1 text-xs font-medium bg-white text-zinc-950 rounded-md cursor-pointer"
                >
                  OK
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onRequestUnlock(
                    () => setCreatingSection(true),
                    'créer une section'
                  )
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:text-white hover:bg-zinc-900 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Nouvelle section</span>
              </button>
            )}
          </div>

          {/* Right Filter & Organization Controls */}
          <div className="flex items-center gap-2.5 shrink-0">
            {activeSectionFilter === 'all' && sections.length > 0 && !favoritesOnly && (
              <button
                type="button"
                onClick={handleToggleAllSections}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-zinc-800 bg-zinc-950 text-zinc-300 hover:bg-zinc-900 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{allSectionsExpanded ? 'Tout replier' : 'Tout ouvrir'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setFavoritesOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                favoritesOnly
                  ? 'bg-rose-950/60 border-rose-500/40 text-rose-300'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:bg-zinc-900 hover:text-white'
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 ${favoritesOnly ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
              <span>Favoris ({favoriteCount})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (studioMode) {
                  setStudioMode(false);
                } else {
                  onRequestUnlock(
                    () => setStudioMode(true),
                    'activer le mode rangement'
                  );
                }
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                studioMode
                  ? 'bg-white border-white text-zinc-950'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:bg-zinc-900 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{studioMode ? 'Mode rangement actif' : 'Organiser'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Sectioned Gallery Body */}
      <main className="max-w-[1440px] mx-auto px-5 sm:px-8 pt-10 space-y-5">
        {(favoritesOnly && filteredPhotos.length === 0) || visibleSections.length === 0 ? (
          <div className="py-20 text-center border border-dashed border-zinc-800 rounded-2xl bg-zinc-950/60 px-6">
            <ImageIcon className="w-10 h-10 mx-auto text-zinc-600 mb-3 stroke-[1.5]" />
            <h2 className="font-editorial text-2xl font-medium text-white">
              {favoritesOnly
                ? 'Aucune photo dans vos favoris'
                : 'Aucune photo dans cette section'}
            </h2>
            <p className="text-sm text-zinc-400 mt-1 mb-5">
              {favoritesOnly
                ? 'Cliquez sur le cœur d’une photo pour la retrouver rapidement ici.'
                : 'Importez des photos directement dans cette section pour démarrer.'}
            </p>
            {favoritesOnly ? (
              <button
                type="button"
                onClick={() => setFavoritesOnly(false)}
                className="px-4 py-2 text-sm font-medium border border-zinc-700 text-white rounded-lg hover:bg-zinc-900 cursor-pointer"
              >
                Afficher toutes les photos
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onOpenUpload(
                    activeSectionFilter !== 'all' ? activeSectionFilter : undefined
                  )
                }
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-zinc-950 bg-white rounded-lg hover:bg-zinc-200 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Importer des photos</span>
              </button>
            )}
          </div>
        ) : (
          visibleSections.map((section, idx) => {
            const sectionPhotos = filteredPhotos.filter(
              (p) => p.sectionId === section.id
            );

            if (sectionPhotos.length === 0 && favoritesOnly) {
              return null;
            }

            const isExpanded =
              favoritesOnly ||
              activeSectionFilter === section.id ||
              expandedSectionIds.includes(section.id);

            return (
              <section
                key={section.id}
                className="border border-zinc-800 rounded-2xl bg-zinc-950 overflow-hidden transition-colors hover:border-zinc-700"
              >
                {/* Clickable Section Header / Folder Card */}
                <div
                  role={editingSectionId === section.id ? undefined : 'button'}
                  tabIndex={editingSectionId === section.id ? undefined : 0}
                  aria-expanded={isExpanded}
                  onClick={() => {
                    if (editingSectionId !== section.id) {
                      toggleSectionOpen(section.id);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (
                      editingSectionId !== section.id &&
                      (e.key === 'Enter' || e.key === ' ')
                    ) {
                      e.preventDefault();
                      toggleSectionOpen(section.id);
                    }
                  }}
                  className="px-5 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer select-none"
                >
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                    <span className="mt-1 sm:mt-0 w-9 h-9 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-300 shrink-0">
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      )}
                    </span>

                    <div className="min-w-0">
                      {editingSectionId === section.id ? (
                        <div
                          className="flex flex-wrap items-center gap-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="text"
                            autoFocus
                            value={editingSectionName}
                            onChange={(e) => setEditingSectionName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleRenameSubmit(section.id);
                              if (e.key === 'Escape') setEditingSectionId(null);
                            }}
                            className="px-3 py-1.5 text-lg font-medium bg-zinc-900 text-white border border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-white"
                          />
                          <button
                            type="button"
                            onClick={() => handleRenameSubmit(section.id)}
                            className="px-3 py-1.5 text-xs font-medium bg-white text-zinc-950 hover:bg-zinc-200 rounded-md cursor-pointer"
                          >
                            Enregistrer
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingSectionId(null)}
                            className="px-3 py-1.5 text-xs font-medium text-zinc-400 hover:text-white rounded-md cursor-pointer"
                          >
                            Annuler
                          </button>
                        </div>
                      ) : (
                        <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-white truncate">
                          <span className="font-mono text-sm text-zinc-500 mr-2.5 tabular-nums font-normal">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          {section.name}
                        </h2>
                      )}
                      <p className="text-xs font-mono text-zinc-400 mt-1 tabular-nums">
                        {sectionPhotos.length} photo{sectionPhotos.length > 1 ? 's' : ''} ·{' '}
                        {isExpanded ? 'Section ouverte' : 'Cliquer pour découvrir'}
                      </p>
                    </div>
                  </div>

                  <div
                    className="flex flex-wrap items-center gap-2 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSectionOpen(section.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        isExpanded
                          ? 'bg-zinc-900 text-zinc-200 border border-zinc-700 hover:bg-zinc-800'
                          : 'bg-white text-zinc-950 hover:bg-zinc-200'
                      }`}
                    >
                      <span>{isExpanded ? 'Replier' : 'Découvrir'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onRequestUnlock(() => {
                          setEditingSectionId(section.id);
                          setEditingSectionName(section.name);
                        }, 'renommer cette section')
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-300 border border-zinc-800 hover:border-zinc-600 hover:text-white rounded-md transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Renommer</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenUpload(section.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-200 border border-zinc-800 hover:border-zinc-600 hover:text-white rounded-md transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Ajouter ici</span>
                    </button>

                    {sectionPhotos.length > 0 && (
                      <button
                        type="button"
                        disabled={zipProgress !== null}
                        onClick={() =>
                          handleBulkZipDownload(
                            sectionPhotos,
                            `${event.title}_${section.name}`
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Télécharger la section</span>
                      </button>
                    )}

                    {sections.length > 1 &&
                      (confirmDeleteSectionId === section.id ? (
                        <div className="inline-flex items-center gap-1.5 border border-rose-500/40 bg-rose-950/50 px-2.5 py-1 rounded-md">
                          <span className="text-xs text-rose-200 whitespace-nowrap">
                            Supprimer ?
                          </span>
                          <button
                            type="button"
                            onClick={() => handleConfirmDeleteSection(section.id)}
                            className="px-2 py-0.5 text-xs font-medium bg-rose-600 hover:bg-rose-500 text-white rounded cursor-pointer whitespace-nowrap"
                          >
                            Confirmer
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSectionId(null)}
                            className="px-1.5 py-0.5 text-xs text-zinc-300 hover:text-white cursor-pointer"
                          >
                            Annuler
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onRequestUnlock(() => {
                              if (sectionPhotos.length === 0) {
                                handleConfirmDeleteSection(section.id);
                              } else {
                                setConfirmDeleteSectionId(section.id);
                              }
                            }, 'supprimer cette section')
                          }
                          title="Supprimer cette section (les photos seront déplacées vers une autre section)"
                          aria-label={`Supprimer ${section.name}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-400 border border-zinc-800 hover:border-rose-500/50 hover:text-rose-400 hover:bg-rose-950/30 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Supprimer</span>
                        </button>
                      ))}
                  </div>
                </div>

                {/* Revealed Masonry Grid on Click */}
                {isExpanded && (
                  <div className="border-t border-zinc-800/80 bg-[#050505] p-5 sm:p-6">
                    {sectionPhotos.length === 0 ? (
                      <div className="py-10 text-center border border-dashed border-zinc-800 rounded-xl bg-zinc-950/50">
                        <p className="text-xs text-zinc-400">
                          Section vide — cliquez sur « Ajouter ici » ou déplacez des photos dans cette section.
                        </p>
                      </div>
                    ) : (
                      <div className="columns-1 sm:columns-2 lg:columns-3 gap-5 space-y-5">
                    {sectionPhotos.map((photo) => {
                      const isSelected = selectedIds.includes(photo.id);
                      const isCover = event.coverPhotoId === photo.id;

                      return (
                        <figure
                          key={photo.id}
                          className={`group relative break-inside-avoid rounded-xl overflow-hidden bg-zinc-950 border transition-all ${
                            isSelected
                              ? 'border-white ring-2 ring-white/40'
                              : 'border-zinc-800/80'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setLightboxPhotoId(photo.id)}
                            className="block w-full text-left cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                          >
                            <PhotoImage
                              photo={photo}
                              alt={photo.caption || photo.filename}
                              className="w-full h-auto block object-cover transition-transform duration-300 group-hover:scale-[1.015]"
                            />
                          </button>

                          {/* Subtle Scrim & Quick Actions */}
                          <div
                            className={`absolute inset-0 pointer-events-none transition-opacity duration-200 ${
                              isSelected || studioMode
                                ? 'opacity-100'
                                : 'opacity-0 group-hover:opacity-100'
                            }`}
                          >
                            <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/65 to-transparent" />
                            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
                          </div>

                          {/* Top Row Controls */}
                          <div
                            className={`absolute top-3 left-3 right-3 flex items-center justify-between transition-opacity duration-200 ${
                              isSelected || photo.isFavorite
                                ? 'opacity-100'
                                : 'opacity-0 group-hover:opacity-100'
                            }`}
                          >
                            {/* Selection Checkbox */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleSelect(photo.id);
                              }}
                              aria-label={
                                isSelected
                                  ? `Désélectionner ${photo.filename}`
                                  : `Sélectionner ${photo.filename}`
                              }
                              className={`w-7 h-7 rounded-md flex items-center justify-center border transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-white border-white text-zinc-950'
                                  : 'bg-black/55 border-white/50 text-transparent hover:bg-black/80'
                              }`}
                            >
                              <Check className="w-4 h-4" />
                            </button>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSetCoverPhoto(photo.id);
                                }}
                                title={
                                  isCover
                                    ? 'Aperçu actuel de la galerie'
                                    : 'Mettre cette photo en aperçu'
                                }
                                aria-label="Mettre cette photo en aperçu"
                                className={`w-8 h-8 rounded-md flex items-center justify-center backdrop-blur-xs transition-colors cursor-pointer ${
                                  isCover
                                    ? 'bg-amber-400 text-zinc-950'
                                    : 'bg-black/55 text-white hover:bg-black/85'
                                }`}
                              >
                                <Star
                                  className={`w-4 h-4 ${isCover ? 'fill-current' : ''}`}
                                />
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleFavorite(photo.id);
                                }}
                                aria-label={
                                  photo.isFavorite
                                    ? 'Retirer des favoris'
                                    : 'Ajouter aux favoris'
                                }
                                className={`w-8 h-8 rounded-md flex items-center justify-center backdrop-blur-xs transition-colors cursor-pointer ${
                                  photo.isFavorite
                                    ? 'bg-rose-500 text-white'
                                    : 'bg-black/55 text-white hover:bg-black/85'
                                }`}
                              >
                                <Heart
                                  className={`w-4 h-4 ${
                                    photo.isFavorite ? 'fill-current' : ''
                                  }`}
                                />
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  downloadSinglePhoto(photo);
                                }}
                                aria-label={`Télécharger ${photo.filename}`}
                                title="Télécharger la photo originale"
                                className="w-8 h-8 rounded-md flex items-center justify-center bg-black/55 text-white hover:bg-black/85 backdrop-blur-xs transition-colors cursor-pointer"
                              >
                                <Download className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {/* Bottom Row Controls */}
                          <div
                            className={`absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 transition-opacity duration-200 ${
                              studioMode
                                ? 'opacity-100'
                                : 'opacity-0 group-hover:opacity-100'
                            }`}
                          >
                            <div className="min-w-0 text-white">
                              <p className="text-xs font-medium truncate">
                                {photo.filename}
                              </p>
                              <p className="text-[11px] font-mono text-zinc-300 tabular-nums">
                                {formatBytes(photo.sizeBytes)}
                              </p>
                            </div>

                            {studioMode && (
                              <div
                                className="flex items-center gap-1 shrink-0"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <select
                                  aria-label={`Ranger ${photo.filename} dans une section`}
                                  value={photo.sectionId}
                                  onChange={(e) =>
                                    onMovePhotosToSection([photo.id], e.target.value)
                                  }
                                  className="max-w-[130px] px-2 py-1 text-[11px] bg-black/85 text-white border border-white/25 rounded cursor-pointer focus:outline-none"
                                >
                                  {sections.map((s) => (
                                    <option key={s.id} value={s.id}>
                                      {s.name}
                                    </option>
                                  ))}
                                </select>

                                <button
                                  type="button"
                                  onClick={() => onSetCoverPhoto(photo.id)}
                                  title={
                                    isCover
                                      ? 'Photo de couverture actuelle'
                                      : 'Définir comme couverture'
                                  }
                                  aria-label="Définir comme couverture"
                                  className={`p-1.5 rounded transition-colors cursor-pointer ${
                                    isCover
                                      ? 'bg-amber-400 text-zinc-950'
                                      : 'bg-black/70 text-white hover:bg-black/90'
                                  }`}
                                >
                                  <Star
                                    className={`w-3.5 h-3.5 ${
                                      isCover ? 'fill-current' : ''
                                    }`}
                                  />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => onDeletePhotos([photo.id])}
                                  title="Supprimer la photo"
                                  aria-label={`Supprimer ${photo.filename}`}
                                  className="p-1.5 rounded bg-black/70 text-white hover:bg-rose-600 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        </figure>
                      );
                    })}
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })
        )}
      </main>

      {/* Floating Multi-Select Action Bar */}
      {selectedIds.length > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[94vw] max-w-3xl bg-zinc-900 text-white rounded-xl shadow-2xl border border-zinc-700 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-xs sm:text-sm font-medium font-mono tabular-nums">
              {selectedIds.length} sélectionnée{selectedIds.length > 1 ? 's' : ''}
            </span>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-xs text-zinc-400 hover:text-white underline cursor-pointer"
            >
              Annuler
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {sections.length > 0 && (
              <div className="flex items-center gap-1.5 bg-zinc-950 border border-zinc-700 rounded-lg p-1">
                <select
                  aria-label="Section cible pour le déplacement"
                  value={bulkTargetSectionId || sections[0].id}
                  onChange={(e) => setBulkTargetSectionId(e.target.value)}
                  className="bg-transparent text-xs text-white px-2 py-1 focus:outline-none"
                >
                  {sections.map((s) => (
                    <option key={s.id} value={s.id} className="bg-zinc-950 text-white">
                      {s.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleBulkMove}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-zinc-800 hover:bg-zinc-700 rounded cursor-pointer whitespace-nowrap"
                >
                  <FolderInput className="w-3.5 h-3.5" />
                  <span>Ranger</span>
                </button>
              </div>
            )}

            <button
              type="button"
              disabled={zipProgress !== null}
              onClick={() => {
                const picked = photos.filter((p) => selectedIds.includes(p.id));
                handleBulkZipDownload(picked, `${event.title}_Selection`);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-white text-zinc-950 hover:bg-zinc-200 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Télécharger (.zip)</span>
            </button>

            <button
              type="button"
              onClick={handleBulkDelete}
              aria-label="Supprimer la sélection"
              className="p-2 text-zinc-400 hover:text-rose-400 hover:bg-zinc-800 rounded-lg cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Fullscreen Lightbox */}
      <LightboxModal
        photos={filteredPhotos}
        sections={sections}
        activePhotoId={lightboxPhotoId}
        coverPhotoId={event.coverBlob ? undefined : event.coverPhotoId}
        studioMode={studioMode}
        onClose={() => setLightboxPhotoId(null)}
        onNavigate={(id) => setLightboxPhotoId(id)}
        onToggleFavorite={(id) => onToggleFavorite(id)}
        onSetCoverPhoto={onSetCoverPhoto}
        onMoveSection={(photoId, secId) => onMovePhotosToSection([photoId], secId)}
        onDeletePhoto={(id) => onDeletePhotos([id])}
      />
    </div>
  );
}
