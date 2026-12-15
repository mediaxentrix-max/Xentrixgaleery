import {
  Archive,
  CheckCircle2,
  Download,
  FolderGit2,
  HardDrive,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { ChangeEvent, useEffect, useRef, useState } from 'react';
import {
  downloadPhotosAsZip,
  formatBytes,
} from '../services/storage';
import { GalleryEvent, GalleryPhoto, GallerySection } from '../types/gallery';

interface BackupViewProps {
  events: GalleryEvent[];
  sections: GallerySection[];
  photos: GalleryPhoto[];
  onExportBundle: (eventId: string) => Promise<void>;
  onImportBundle: (file: File) => Promise<void>;
  onResetDemo: () => Promise<void>;
  onRequestUnlock: (action: () => void, description: string) => void;
}

export function BackupView({
  events,
  sections,
  photos,
  onExportBundle,
  onImportBundle,
  onResetDemo,
  onRequestUnlock,
}: BackupViewProps) {
  const [storageEstimate, setStorageEstimate] = useState<{
    usage: number;
    quota: number;
  } | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (navigator.storage && navigator.storage.estimate) {
      navigator.storage
        .estimate()
        .then((est) => {
          setStorageEstimate({
            usage: est.usage || 0,
            quota: est.quota || 0,
          });
        })
        .catch(() => {});
    }
  }, [photos.length]);

  const totalPhotoBytes = photos.reduce((sum, p) => sum + p.sizeBytes, 0);

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusyId('import');
    try {
      await onImportBundle(file);
      setStatusMessage('Évènement importé avec succès dans votre navigateur.');
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : 'Erreur lors de l’importation.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleExportZip = async (event: GalleryEvent) => {
    const evtPhotos = photos.filter((p) => p.eventId === event.id);
    const evtSections = sections.filter((s) => s.eventId === event.id);
    if (evtPhotos.length === 0) return;
    setBusyId(`zip_${event.id}`);
    try {
      await downloadPhotosAsZip(evtPhotos, evtSections, event.title);
      setStatusMessage(`Archive ZIP de « ${event.title} » téléchargée.`);
    } finally {
      setBusyId(null);
    }
  };

  const handleExportPortable = async (event: GalleryEvent) => {
    setBusyId(`bundle_${event.id}`);
    try {
      await onExportBundle(event.id);
      setStatusMessage(
        `Archive portable (.xentrix.json) de « ${event.title} » prête à être partagée.`
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="max-w-[1200px] mx-auto px-5 sm:px-8 py-12 space-y-12 text-white">
      <section className="border-b border-zinc-800 pb-8 space-y-3">
        <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
          Fonctionnement sans hébergement · Stockage local IndexedDB
        </p>
        <h1 className="font-editorial text-4xl sm:text-5xl font-medium text-white text-balance">
          Sauvegarde et partage hors-ligne
        </h1>
        <p className="text-sm sm:text-base text-zinc-400 max-w-2xl leading-relaxed">
          Xentrix Galeery conserve toutes vos galeries, sections et photographies haute définition directement dans la base locale de votre navigateur. Exportez un évènement en fichier portable <span className="font-mono text-xs text-zinc-200">.xentrix.json</span> pour le transférer vers un autre poste ou un client sans aucun serveur.
        </p>
      </section>

      {statusMessage && (
        <div className="flex items-center gap-2.5 px-4 py-3 bg-white text-zinc-950 text-sm font-medium rounded-xl">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Storage Overview Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="p-5 border border-zinc-800 rounded-xl bg-zinc-950">
          <div className="flex items-center gap-2 text-xs text-zinc-400 mb-2">
            <HardDrive className="w-4 h-4" aria-hidden="true" />
            <span>Volume photographique</span>
          </div>
          <p className="font-mono text-2xl font-medium text-white tabular-nums">
            {formatBytes(totalPhotoBytes)}
          </p>
          <p className="text-xs text-zinc-400 mt-1">
            Répartis sur {photos.length} photo{photos.length > 1 ? 's' : ''}
          </p>
        </div>

        <div className="p-5 border border-zinc-800 rounded-xl bg-zinc-950">
          <div className="text-xs text-zinc-400 mb-2">Évènements & sections</div>
          <p className="font-mono text-2xl font-medium text-white tabular-nums">
            {events.length} / {sections.length}
          </p>
          <p className="text-xs text-zinc-400 mt-1">
            Évènements enregistrés / sections créées
          </p>
        </div>

        <div className="p-5 border border-zinc-800 rounded-xl bg-zinc-950">
          <div className="text-xs text-zinc-400 mb-2">Capacité navigateur disponible</div>
          <p className="font-mono text-2xl font-medium text-white tabular-nums">
            {storageEstimate && storageEstimate.quota > 0
              ? `${(storageEstimate.quota / (1024 * 1024 * 1024)).toFixed(1)} Go`
              : 'Illimitée (local)'}
          </p>
          <p className="text-xs text-zinc-400 mt-1">
            Aucune limite serveur ni abonnement requis
          </p>
        </div>
      </section>

      {/* Import / Restore Actions */}
      <section className="p-6 border border-zinc-800 rounded-2xl bg-zinc-950 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-editorial text-2xl font-medium text-white">
            Importer une galerie portable
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            Chargez un fichier <span className="font-mono text-xs text-zinc-200">.xentrix.json</span> reçu d’un collaborateur ou d’une sauvegarde précédente.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.xentrix.json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            disabled={busyId === 'import'}
            onClick={() =>
              onRequestUnlock(
                () => fileInputRef.current?.click(),
                'importer une archive portable'
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-zinc-950 bg-white hover:bg-zinc-200 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            <span>
              {busyId === 'import' ? 'Importation...' : 'Importer (.xentrix.json)'}
            </span>
          </button>

          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-zinc-200 bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restaurer les démos</span>
          </button>
        </div>
      </section>

      {/* GitHub Source & Pages ZIP Downloads */}
      <section className="p-6 border border-zinc-800 rounded-2xl bg-zinc-950 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-zinc-400">
            <FolderGit2 className="w-4 h-4" aria-hidden="true" />
            <span>Déploiement GitHub Pages · mediaxentrix-max/Xentrix-Galeery</span>
          </div>
          <h2 className="font-editorial text-2xl font-medium text-white">
            Télécharger la version prête pour GitHub
          </h2>
          <p className="text-sm text-zinc-400 max-w-2xl">
            Utilisez l’archive <span className="font-mono text-xs text-zinc-200">Prêt pour GitHub Pages</span> pour déposer directement le site compilé à la racine de la branche <span className="font-mono text-xs text-zinc-200">main</span> (sans aucune page blanche), ou téléchargez le code source complet (avec <span className="font-mono text-xs text-zinc-200">docs/</span> et workflow Actions).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href="./xentrix-galeery-pages-ready.zip"
            download="xentrix-galeery-pages-ready.zip"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-zinc-950 bg-white hover:bg-zinc-200 rounded-lg whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Site prêt pour Pages (.zip)</span>
          </a>
          <a
            href="./xentrix-galeery-github.zip"
            download="xentrix-galeery-github.zip"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-zinc-200 bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 rounded-lg whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Code source complet (.zip)</span>
          </a>
        </div>
      </section>

      {/* Per-event Export List */}
      <section className="space-y-4">
        <h2 className="font-editorial text-2xl font-medium text-white">
          Exporter par évènement
        </h2>

        {events.length === 0 ? (
          <p className="text-sm text-zinc-400">Aucun évènement disponible à exporter.</p>
        ) : (
          <div className="divide-y divide-zinc-800 border border-zinc-800 rounded-2xl bg-zinc-950 overflow-hidden">
            {events.map((evt) => {
              const evtPhotos = photos.filter((p) => p.eventId === evt.id);
              const evtSize = evtPhotos.reduce((s, p) => s + p.sizeBytes, 0);

              return (
                <div
                  key={evt.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <h3 className="font-editorial text-xl font-medium text-white">
                      {evt.title}
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5 font-mono tabular-nums">
                      {evt.date} · {evtPhotos.length} photo
                      {evtPhotos.length > 1 ? 's' : ''} · {formatBytes(evtSize)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      disabled={evtPhotos.length === 0 || busyId !== null}
                      onClick={() => handleExportZip(evt)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 rounded-lg disabled:opacity-45 cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>
                        {busyId === `zip_${evt.id}`
                          ? 'Génération ZIP...'
                          : 'Dossiers triés (.zip)'}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() => handleExportPortable(evt)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-zinc-950 bg-white hover:bg-zinc-200 rounded-lg disabled:opacity-45 cursor-pointer whitespace-nowrap"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      <span>
                        {busyId === `bundle_${evt.id}`
                          ? 'Export...'
                          : 'Archive portable (.xentrix.json)'}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
