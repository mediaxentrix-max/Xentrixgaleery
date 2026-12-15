import { ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { GalleryEvent, GallerySection } from '../types/gallery';
import { PhotoImage } from './PhotoImage';

export interface EditableSectionItem {
  id?: string;
  name: string;
}

interface CreateEventModalProps {
  isOpen: boolean;
  editingEvent: GalleryEvent | null;
  existingSections?: GallerySection[];
  onClose: () => void;
  onSubmit: (data: {
    title: string;
    subtitle: string;
    date: string;
    location: string;
    photographer: string;
    sections: EditableSectionItem[];
    coverBlob?: Blob;
  }) => Promise<void>;
}

const DEFAULT_SECTIONS = ['Préparatifs', 'Cérémonie', 'Portraits', 'Réception'];

export function CreateEventModal({
  isOpen,
  editingEvent,
  existingSections = [],
  onClose,
  onSubmit,
}: CreateEventModalProps) {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [date, setDate] = useState('');
  const [location, setLocation] = useState('');
  const [photographer, setPhotographer] = useState('Xentrix Media');
  const [sections, setSections] = useState<EditableSectionItem[]>([]);
  const [newSectionInput, setNewSectionInput] = useState('');
  const [coverBlob, setCoverBlob] = useState<Blob | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const coverInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingEvent) {
      setTitle(editingEvent.title);
      setSubtitle(editingEvent.subtitle);
      setDate(editingEvent.date);
      setLocation(editingEvent.location);
      setPhotographer(editingEvent.photographer || 'Xentrix Media');
      setCoverBlob(editingEvent.coverBlob);
      setSections(
        existingSections.length > 0
          ? existingSections.map((s) => ({ id: s.id, name: s.name }))
          : [{ name: 'Galerie générale' }]
      );
    } else {
      setTitle('');
      setSubtitle('');
      setDate(
        new Date().toLocaleDateString('fr-FR', {
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        })
      );
      setLocation('');
      setPhotographer('Xentrix Media');
      setCoverBlob(undefined);
      setSections(DEFAULT_SECTIONS.map((name) => ({ name })));
    }
    setNewSectionInput('');
  }, [isOpen, editingEvent, existingSections]);

  if (!isOpen) return null;

  const handleCoverPick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file && file.type.startsWith('image/')) {
      setCoverBlob(file);
    }
  };

  const handleUpdateSectionName = (index: number, value: string) => {
    setSections((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, name: value } : item))
    );
  };

  const handleAddSection = () => {
    const clean = newSectionInput.trim();
    if (!clean) return;
    if (!sections.some((s) => s.name.toLowerCase() === clean.toLowerCase())) {
      setSections((prev) => [...prev, { name: clean }]);
    }
    setNewSectionInput('');
  };

  const handleRemoveSection = (index: number) => {
    if (sections.length <= 1) return;
    setSections((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      const sanitizedSections = sections
        .map((s) => ({ ...s, name: s.name.trim() }))
        .filter((s) => s.name.length > 0);

      await onSubmit({
        title: title.trim(),
        subtitle: subtitle.trim() || 'Reportage photographique évènementiel',
        date: date.trim() || 'Date non précisée',
        location: location.trim() || 'Lieu non précisé',
        photographer: photographer.trim() || 'Xentrix Media',
        sections:
          sanitizedSections.length > 0
            ? sanitizedSections
            : [{ name: 'Galerie générale' }],
        coverBlob,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
    >
      <div className="w-full max-w-xl bg-zinc-950 text-white border border-zinc-800 rounded-xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
          <h2 id="event-modal-title" className="font-editorial text-2xl font-medium text-white">
            {editingEvent ? 'Modifier l’évènement' : 'Créer un nouvel évènement'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-2 text-zinc-400 hover:text-white rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Nom de l’évènement *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex. Mariage Sarah & Karim, Conférence Tech 2026..."
              className="w-full px-3.5 py-2.5 text-sm bg-zinc-900 text-white placeholder:text-zinc-500 border border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Date
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  placeholder="Ex. 18 Décembre 2026"
                  className="flex-1 px-3.5 py-2.5 text-sm bg-zinc-900 text-white placeholder:text-zinc-500 border border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-white"
                />
                <input
                  type="date"
                  aria-label="Choisir une date dans le calendrier"
                  onChange={(e) => {
                    if (!e.target.value) return;
                    const [y, m, d] = e.target.value.split('-').map(Number);
                    const formatted = new Date(y, m - 1, d).toLocaleDateString('fr-FR', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric',
                    });
                    setDate(formatted);
                  }}
                  className="px-2.5 py-2 text-xs bg-zinc-900 text-white border border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-white cursor-pointer"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Lieu
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Ex. Abidjan · Hôtel Ivoire"
                className="w-full px-3.5 py-2.5 text-sm bg-zinc-900 text-white placeholder:text-zinc-500 border border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Description courte
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Reportage complet de la journée"
                className="w-full px-3.5 py-2.5 text-sm bg-zinc-900 text-white placeholder:text-zinc-500 border border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Studio / Photographe
              </label>
              <input
                type="text"
                value={photographer}
                onChange={(e) => setPhotographer(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-zinc-900 text-white placeholder:text-zinc-500 border border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-white"
              />
            </div>
          </div>

          {/* Custom Cover Preview Picker */}
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Image d’aperçu / couverture (optionnel)
            </label>
            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              onChange={handleCoverPick}
              className="hidden"
            />
            <div className="flex items-center gap-3">
              {coverBlob && (
                <div className="w-20 h-14 rounded-lg overflow-hidden border border-zinc-700 shrink-0">
                  <PhotoImage
                    fallbackBlob={coverBlob}
                    alt="Aperçu sélectionné"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 rounded-lg cursor-pointer"
              >
                <ImagePlus className="w-4 h-4 text-zinc-300" />
                <span>{coverBlob ? 'Remplacer l’image' : 'Choisir une image d’aperçu'}</span>
              </button>
              {coverBlob && (
                <button
                  type="button"
                  onClick={() => setCoverBlob(undefined)}
                  className="text-xs text-zinc-400 hover:text-rose-400 cursor-pointer"
                >
                  Retirer
                </button>
              )}
            </div>
          </div>

          {/* Editable Sections / Categories for both creating & editing */}
          <div className="pt-2 border-t border-zinc-800">
            <label className="block text-xs font-medium text-zinc-300 mb-2">
              Sections / Catégories (cliquez sur un nom pour le modifier)
            </label>
            <div className="space-y-2 mb-3">
              {sections.map((sec, idx) => (
                <div
                  key={sec.id || `new_${idx}`}
                  className="flex items-center gap-2 px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg"
                >
                  <span className="font-mono text-xs text-zinc-500 tabular-nums shrink-0">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <input
                    type="text"
                    value={sec.name}
                    onChange={(e) => handleUpdateSectionName(idx, e.target.value)}
                    aria-label={`Nom de la section ${idx + 1}`}
                    className="flex-1 bg-transparent text-sm text-white focus:outline-none focus:ring-1 focus:ring-white/40 rounded px-1.5 py-1"
                  />
                  {sections.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveSection(idx)}
                      className="text-zinc-500 hover:text-rose-400 p-1 cursor-pointer shrink-0"
                      aria-label={`Supprimer la section ${sec.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newSectionInput}
                onChange={(e) => setNewSectionInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSection();
                  }
                }}
                placeholder="Ajouter une section (ex. Soirée dansante)"
                className="flex-1 px-3 py-2 text-sm bg-zinc-900 text-white placeholder:text-zinc-500 border border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-white"
              />
              <button
                type="button"
                onClick={handleAddSection}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-zinc-900 border border-zinc-700 rounded-lg hover:bg-zinc-800 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Ajouter</span>
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-zinc-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-zinc-400 hover:text-white cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={submitting || !title.trim()}
              className="px-5 py-2 text-sm font-medium text-zinc-950 bg-white hover:bg-zinc-200 rounded-lg disabled:opacity-50 cursor-pointer"
            >
              {submitting
                ? 'Enregistrement...'
                : editingEvent
                ? 'Enregistrer'
                : 'Créer l’évènement'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
