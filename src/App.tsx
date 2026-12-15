import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessCodeModal } from './components/AccessCodeModal';
import { BackupView } from './components/BackupView';
import { CoverModal } from './components/CoverModal';
import {
  CreateEventModal,
  EditableSectionItem,
} from './components/CreateEventModal';
import { EventGalleryView } from './components/EventGalleryView';
import { EventsDirectory } from './components/EventsDirectory';
import { Navbar } from './components/Navbar';
import { UploadModal } from './components/UploadModal';
import {
  createId,
  deleteEventCascade,
  deletePhotosBatch,
  deleteSectionAndReassign,
  exportEventPortableBundle,
  importEventPortableBundle,
  loadAllGalleryData,
  readImageDimensions,
  resetDemoArchive,
  saveEvent,
  savePhotosBatch,
  saveSection,
  updatePhoto,
} from './services/storage';
import {
  ActiveView,
  GalleryEvent,
  GalleryPhoto,
  GallerySection,
} from './types/gallery';

export default function App() {
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState<GalleryEvent[]>([]);
  const [sections, setSections] = useState<GallerySection[]>([]);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);

  const [activeView, setActiveView] = useState<ActiveView>('events');
  const [activeEventId, setActiveEventId] = useState<string | null>(null);

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadDefaultEventId, setUploadDefaultEventId] = useState<string | null>(null);
  const [uploadDefaultSectionId, setUploadDefaultSectionId] = useState<string | null>(null);

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<GalleryEvent | null>(null);
  const [coverModalEvent, setCoverModalEvent] = useState<GalleryEvent | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const [isEditUnlocked, setIsEditUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('xentrix_edit_unlocked') === '1';
    } catch {
      return false;
    }
  });
  const [accessModalOpen, setAccessModalOpen] = useState(false);
  const [accessActionDesc, setAccessActionDesc] = useState<string | undefined>(
    undefined
  );
  const pendingActionRef = useRef<(() => void | Promise<void>) | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 3200);
  }, []);

  const requireEditAccess = useCallback(
    (action: () => void | Promise<void>, description?: string) => {
      if (isEditUnlocked) {
        void action();
        return;
      }
      pendingActionRef.current = action;
      setAccessActionDesc(description);
      setAccessModalOpen(true);
    },
    [isEditUnlocked]
  );

  const handleVerifyAccessCode = (code: string): boolean => {
    if (code !== 'LACOMSTYLEE') {
      return false;
    }
    setIsEditUnlocked(true);
    try {
      sessionStorage.setItem('xentrix_edit_unlocked', '1');
    } catch {
      // Ignore storage restrictions
    }
    setAccessModalOpen(false);
    setAccessActionDesc(undefined);
    showToast('Mode modification déverrouillé.');
    const pending = pendingActionRef.current;
    pendingActionRef.current = null;
    if (pending) {
      void pending();
    }
    return true;
  };

  const handleToggleEditLock = () => {
    if (isEditUnlocked) {
      setIsEditUnlocked(false);
      try {
        sessionStorage.removeItem('xentrix_edit_unlocked');
      } catch {
        // Ignore storage restrictions
      }
      showToast('Modifications verrouillées (lecture client).');
    } else {
      pendingActionRef.current = null;
      setAccessActionDesc(undefined);
      setAccessModalOpen(true);
    }
  };

  const refreshData = useCallback(async () => {
    const data = await loadAllGalleryData();
    setEvents(data.events);
    setSections(data.sections);
    setPhotos(data.photos);
    setActiveEventId((prev) => {
      if (prev && data.events.some((e) => e.id === prev)) return prev;
      return data.events[0]?.id || null;
    });
  }, []);

  useEffect(() => {
    refreshData().finally(() => setLoading(false));
  }, [refreshData]);

  useEffect(() => {
    const currentUrl = window.location.origin + window.location.pathname;
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.setAttribute('href', currentUrl);
    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute('content', currentUrl);
  }, []);

  const activeEvent = events.find((e) => e.id === activeEventId) || null;
  const activeEventSections = sections.filter((s) => s.eventId === activeEventId);
  const activeEventPhotos = photos.filter((p) => p.eventId === activeEventId);

  const handleOpenEvent = (eventId: string) => {
    setActiveEventId(eventId);
    setActiveView('gallery');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenUpload = (eventId?: string, sectionId?: string) => {
    requireEditAccess(() => {
      setUploadDefaultEventId(eventId || activeEventId || events[0]?.id || null);
      setUploadDefaultSectionId(sectionId || null);
      setUploadModalOpen(true);
    }, 'importer des photos');
  };

  const handleCreateOrUpdateEvent = async (data: {
    title: string;
    subtitle: string;
    date: string;
    location: string;
    photographer: string;
    sections: EditableSectionItem[];
    coverBlob?: Blob;
  }) => {
    if (editingEvent) {
      const updated: GalleryEvent = {
        ...editingEvent,
        title: data.title,
        subtitle: data.subtitle,
        date: data.date,
        location: data.location,
        photographer: data.photographer,
        coverBlob: data.coverBlob,
        coverPhotoId: data.coverBlob ? undefined : editingEvent.coverPhotoId,
      };
      await saveEvent(updated);

      const previousSections = sections.filter((s) => s.eventId === editingEvent.id);
      const keptIds = new Set(
        data.sections.map((s) => s.id).filter((id): id is string => Boolean(id))
      );

      // Save updated & new sections first so fallback reassignment works cleanly
      const now = Date.now();
      let firstSurvivingId: string | null = null;
      for (let i = 0; i < data.sections.length; i++) {
        const item = data.sections[i];
        const existing = item.id
          ? previousSections.find((s) => s.id === item.id)
          : undefined;
        const secId = existing ? existing.id : createId('sec');
        if (!firstSurvivingId) firstSurvivingId = secId;
        await saveSection({
          id: secId,
          eventId: editingEvent.id,
          name: item.name,
          order: i + 1,
          createdAt: existing ? existing.createdAt : now + i,
        });
      }

      // Remove deleted sections and reassign their photos
      for (const prevSec of previousSections) {
        if (!keptIds.has(prevSec.id)) {
          await deleteSectionAndReassign(prevSec.id, firstSurvivingId);
        }
      }

      await refreshData();
      showToast(`Évènement « ${updated.title} » mis à jour.`);
      return;
    }

    const now = Date.now();
    const newEvent: GalleryEvent = {
      id: createId('evt'),
      title: data.title,
      subtitle: data.subtitle,
      date: data.date,
      location: data.location,
      photographer: data.photographer,
      coverBlob: data.coverBlob,
      createdAt: now,
    };

    await saveEvent(newEvent);

    for (let i = 0; i < data.sections.length; i++) {
      const sec: GallerySection = {
        id: createId('sec'),
        eventId: newEvent.id,
        name: data.sections[i].name,
        order: i + 1,
        createdAt: now + i,
      };
      await saveSection(sec);
    }

    await refreshData();
    setActiveEventId(newEvent.id);
    setActiveView('gallery');
    showToast(`Galerie « ${newEvent.title} » créée.`);
  };

  const handleDeleteEvent = async (eventId: string) => {
    const target = events.find((e) => e.id === eventId);
    await deleteEventCascade(eventId);
    await refreshData();
    if (activeEventId === eventId) {
      setActiveView('events');
    }
    if (target) {
      showToast(`Évènement « ${target.title} » supprimé.`);
    }
  };

  const handleCreateSection = async (
    eventId: string,
    name: string
  ): Promise<GallerySection> => {
    const eventSecs = sections.filter((s) => s.eventId === eventId);
    const maxOrder = eventSecs.reduce((m, s) => Math.max(m, s.order), 0);
    const newSec: GallerySection = {
      id: createId('sec'),
      eventId,
      name,
      order: maxOrder + 1,
      createdAt: Date.now(),
    };
    await saveSection(newSec);
    await refreshData();
    showToast(`Section « ${name} » ajoutée.`);
    return newSec;
  };

  const handleRenameSection = async (sectionId: string, name: string) => {
    const target = sections.find((s) => s.id === sectionId);
    if (!target) return;
    await saveSection({ ...target, name });
    await refreshData();
    showToast(`Section renommée en « ${name} ».`);
  };

  const handleDeleteSection = async (sectionId: string) => {
    const target = sections.find((s) => s.id === sectionId);
    if (!target) return;
    const sibling = sections.find(
      (s) => s.eventId === target.eventId && s.id !== sectionId
    );
    await deleteSectionAndReassign(sectionId, sibling?.id || null);
    await refreshData();
    showToast(`Section « ${target.name} » supprimée.`);
  };

  const handleUploadFiles = async (
    eventId: string,
    sectionId: string,
    files: File[],
    coverFileIndex?: number
  ) => {
    const now = Date.now();
    const createdPhotos: GalleryPhoto[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const dims = await readImageDimensions(file);
      createdPhotos.push({
        id: createId('pho'),
        eventId,
        sectionId,
        filename: file.name,
        mimeType: file.type || 'image/jpeg',
        sizeBytes: file.size,
        width: dims.width,
        height: dims.height,
        isFavorite: false,
        createdAt: now + i,
        blob: file,
      });
    }

    await savePhotosBatch(createdPhotos);

    const evt = events.find((e) => e.id === eventId);
    if (evt) {
      if (coverFileIndex !== undefined && createdPhotos[coverFileIndex]) {
        await saveEvent({
          ...evt,
          coverPhotoId: createdPhotos[coverFileIndex].id,
          coverBlob: undefined,
        });
      } else if (!evt.coverPhotoId && !evt.coverBlob && createdPhotos[0]) {
        await saveEvent({ ...evt, coverPhotoId: createdPhotos[0].id });
      }
    }

    await refreshData();
    setActiveEventId(eventId);
    setActiveView('gallery');
    showToast(
      `${createdPhotos.length} photo${createdPhotos.length > 1 ? 's' : ''} ajoutée${
        createdPhotos.length > 1 ? 's' : ''
      } à la galerie.`
    );
  };

  const handleToggleFavorite = async (photoId: string) => {
    const target = photos.find((p) => p.id === photoId);
    if (!target) return;
    await updatePhoto({ ...target, isFavorite: !target.isFavorite });
    await refreshData();
  };

  const handleMovePhotosToSection = async (
    photoIds: string[],
    targetSectionId: string
  ) => {
    const toUpdate = photos
      .filter((p) => photoIds.includes(p.id))
      .map((p) => ({ ...p, sectionId: targetSectionId }));
    await savePhotosBatch(toUpdate);
    await refreshData();
    const targetSec = sections.find((s) => s.id === targetSectionId);
    showToast(
      `${toUpdate.length} photo${toUpdate.length > 1 ? 's' : ''} rangée${
        toUpdate.length > 1 ? 's' : ''
      } dans « ${targetSec?.name || 'Section'} ».`
    );
  };

  const handleDeletePhotos = async (photoIds: string[]) => {
    await deletePhotosBatch(photoIds);
    await refreshData();
    showToast(
      `${photoIds.length} photo${photoIds.length > 1 ? 's' : ''} supprimée${
        photoIds.length > 1 ? 's' : ''
      }.`
    );
  };

  const handleSetCoverPhoto = async (photoId: string) => {
    if (!activeEvent) return;
    await saveEvent({ ...activeEvent, coverPhotoId: photoId, coverBlob: undefined });
    await refreshData();
    showToast('Photo de couverture mise à jour.');
  };

  const handleSaveCover = async (
    eventId: string,
    cover: { coverPhotoId?: string; coverBlob?: Blob; clearCustom?: boolean }
  ) => {
    const target = events.find((e) => e.id === eventId);
    if (!target) return;
    await saveEvent({
      ...target,
      coverPhotoId: cover.coverBlob ? undefined : cover.coverPhotoId,
      coverBlob: cover.clearCustom && !cover.coverBlob ? undefined : cover.coverBlob,
    });
    await refreshData();
    showToast('Aperçu de la galerie mis à jour.');
  };

  const handleExportBundle = async (eventId: string) => {
    const evt = events.find((e) => e.id === eventId);
    if (!evt) return;
    const evtSections = sections.filter((s) => s.eventId === eventId);
    const evtPhotos = photos.filter((p) => p.eventId === eventId);
    await exportEventPortableBundle(evt, evtSections, evtPhotos);
    showToast(`Archive « ${evt.title}.xentrix.json » exportée.`);
  };

  const handleImportBundle = async (file: File) => {
    const importedEvent = await importEventPortableBundle(file);
    await refreshData();
    setActiveEventId(importedEvent.id);
    setActiveView('gallery');
    showToast(`Galerie « ${importedEvent.title} » importée avec succès.`);
  };

  const handleResetDemo = async () => {
    await resetDemoArchive();
    await refreshData();
    setActiveView('events');
    showToast('Galeries de démonstration restaurées.');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#050505] text-white">
      <Navbar
        activeView={activeView}
        onNavigate={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenUpload={() => handleOpenUpload()}
        onOpenNewEvent={() =>
          requireEditAccess(() => {
            setEditingEvent(null);
            setEventModalOpen(true);
          }, 'créer un évènement')
        }
        hasActiveEvent={Boolean(activeEvent)}
        isEditUnlocked={isEditUnlocked}
        onToggleEditLock={handleToggleEditLock}
      />

      <div className="flex-1">
        {loading ? (
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 py-24 text-center">
            <p className="text-sm text-zinc-400">Chargement de vos galeries locales...</p>
          </div>
        ) : activeView === 'events' ? (
          <EventsDirectory
            events={events}
            sections={sections}
            photos={photos}
            onOpenEvent={handleOpenEvent}
            onCreateEvent={() =>
              requireEditAccess(() => {
                setEditingEvent(null);
                setEventModalOpen(true);
              }, 'créer un évènement')
            }
            onEditEvent={(evt) =>
              requireEditAccess(() => {
                setEditingEvent(evt);
                setEventModalOpen(true);
              }, 'modifier cet évènement')
            }
            onCustomizeCover={(evt) =>
              requireEditAccess(
                () => setCoverModalEvent(evt),
                'modifier l’image d’aperçu'
              )
            }
            onDeleteEvent={(evtId) =>
              requireEditAccess(
                () => handleDeleteEvent(evtId),
                'supprimer cet évènement'
              )
            }
            onImportBundle={async (file) => {
              requireEditAccess(
                () => handleImportBundle(file),
                'importer une archive'
              );
            }}
            onExportBundle={handleExportBundle}
            onUploadToEvent={(evtId) => handleOpenUpload(evtId)}
            onRequestUnlock={requireEditAccess}
          />
        ) : (activeView === 'gallery' || activeView === 'favorites') && activeEvent ? (
          <EventGalleryView
            key={`${activeEvent.id}_${activeView}`}
            event={activeEvent}
            sections={activeEventSections}
            photos={activeEventPhotos}
            favoritesOnlyDefault={activeView === 'favorites'}
            onBackToEvents={() => setActiveView('events')}
            onOpenUpload={(secId) => handleOpenUpload(activeEvent.id, secId)}
            onCustomizeCover={() =>
              requireEditAccess(
                () => setCoverModalEvent(activeEvent),
                'modifier l’image d’aperçu'
              )
            }
            onCreateSection={async (name) => {
              requireEditAccess(
                async () => {
                  await handleCreateSection(activeEvent.id, name);
                },
                'créer une section'
              );
            }}
            onRenameSection={async (sectionId, name) => {
              requireEditAccess(
                () => handleRenameSection(sectionId, name),
                'renommer cette section'
              );
            }}
            onDeleteSection={async (sectionId) => {
              requireEditAccess(
                () => handleDeleteSection(sectionId),
                'supprimer cette section'
              );
            }}
            onToggleFavorite={handleToggleFavorite}
            onMovePhotosToSection={async (photoIds, targetSectionId) => {
              requireEditAccess(
                () => handleMovePhotosToSection(photoIds, targetSectionId),
                'déplacer ces photos'
              );
            }}
            onDeletePhotos={async (photoIds) => {
              requireEditAccess(
                () => handleDeletePhotos(photoIds),
                'supprimer ces photos'
              );
            }}
            onSetCoverPhoto={async (photoId) => {
              requireEditAccess(
                () => handleSetCoverPhoto(photoId),
                'changer la photo d’aperçu'
              );
            }}
            isEditUnlocked={isEditUnlocked}
            onRequestUnlock={requireEditAccess}
          />
        ) : activeView === 'backup' ? (
          <BackupView
            events={events}
            sections={sections}
            photos={photos}
            onExportBundle={handleExportBundle}
            onImportBundle={async (file) => {
              requireEditAccess(
                () => handleImportBundle(file),
                'importer une archive portable'
              );
            }}
            onResetDemo={async () => {
              requireEditAccess(
                () => handleResetDemo(),
                'restaurer les galeries de démonstration'
              );
            }}
            onRequestUnlock={requireEditAccess}
          />
        ) : (
          <EventsDirectory
            events={events}
            sections={sections}
            photos={photos}
            onOpenEvent={handleOpenEvent}
            onCreateEvent={() =>
              requireEditAccess(() => {
                setEditingEvent(null);
                setEventModalOpen(true);
              }, 'créer un évènement')
            }
            onEditEvent={(evt) =>
              requireEditAccess(() => {
                setEditingEvent(evt);
                setEventModalOpen(true);
              }, 'modifier cet évènement')
            }
            onCustomizeCover={(evt) =>
              requireEditAccess(
                () => setCoverModalEvent(evt),
                'modifier l’image d’aperçu'
              )
            }
            onDeleteEvent={(evtId) =>
              requireEditAccess(
                () => handleDeleteEvent(evtId),
                'supprimer cet évènement'
              )
            }
            onImportBundle={async (file) => {
              requireEditAccess(
                () => handleImportBundle(file),
                'importer une archive'
              );
            }}
            onExportBundle={handleExportBundle}
            onUploadToEvent={(evtId) => handleOpenUpload(evtId)}
            onRequestUnlock={requireEditAccess}
          />
        )}
      </div>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-zinc-800/80 py-8 px-5 sm:px-8 mt-auto">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-400">
          <span>Xentrix Galeery · Studio Xentrix Media</span>
          <span>Stockage local autonome sans hébergement</span>
        </div>
      </footer>

      {/* Modals */}
      <UploadModal
        isOpen={uploadModalOpen}
        events={events}
        sections={sections}
        defaultEventId={uploadDefaultEventId}
        defaultSectionId={uploadDefaultSectionId}
        onClose={() => setUploadModalOpen(false)}
        onCreateSection={handleCreateSection}
        onUploadFiles={handleUploadFiles}
        onOpenNewEvent={() => {
          setEditingEvent(null);
          setEventModalOpen(true);
        }}
      />

      <CreateEventModal
        isOpen={eventModalOpen}
        editingEvent={editingEvent}
        existingSections={
          editingEvent
            ? sections.filter((s) => s.eventId === editingEvent.id)
            : []
        }
        onClose={() => setEventModalOpen(false)}
        onSubmit={handleCreateOrUpdateEvent}
      />

      <CoverModal
        isOpen={Boolean(coverModalEvent)}
        event={coverModalEvent}
        eventPhotos={
          coverModalEvent
            ? photos.filter((p) => p.eventId === coverModalEvent.id)
            : []
        }
        onClose={() => setCoverModalEvent(null)}
        onSaveCover={handleSaveCover}
      />

      <AccessCodeModal
        isOpen={accessModalOpen}
        actionDescription={accessActionDesc}
        onVerify={handleVerifyAccessCode}
        onClose={() => {
          pendingActionRef.current = null;
          setAccessActionDesc(undefined);
          setAccessModalOpen(false);
        }}
      />

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 right-5 z-50 bg-white text-zinc-950 text-xs sm:text-sm font-medium px-4 py-2.5 rounded-lg shadow-xl border border-zinc-200"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
