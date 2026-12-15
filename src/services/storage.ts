import JSZip from 'jszip';
import ceremonyAisleImg from '../assets/images/event_ceremony_aisle_1797361613944.jpg';
import cocktailToastImg from '../assets/images/event_cocktail_toast_1797361614219.jpg';
import fashionBackstageImg from '../assets/images/event_fashion_backstage_1797361615108.jpg';
import galaStageImg from '../assets/images/event_gala_stage_1797361614420.jpg';
import portraitCoupleImg from '../assets/images/event_portrait_couple_1797361614224.jpg';
import weddingHeroImg from '../assets/images/event_wedding_hero_1797361613197.jpg';
import {
  GalleryEvent,
  GalleryPhoto,
  GallerySection,
  PortableEventBundle,
} from '../types/gallery';

const DB_NAME = 'xentrix_galeery_db';
const DB_VERSION = 1;
const SEEDED_KEY = 'xentrix_galeery_seeded_v1';

const STORE_EVENTS = 'events';
const STORE_SECTIONS = 'sections';
const STORE_PHOTOS = 'photos';

// Initial showcase photography generated specifically for Xentrix Galeery
const DEMO_IMAGES = {
  weddingHero: weddingHeroImg,
  ceremonyAisle: ceremonyAisleImg,
  portraitCouple: portraitCoupleImg,
  cocktailToast: cocktailToastImg,
  galaStage: galaStageImg,
  fashionBackstage: fashionBackstageImg,
};

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_EVENTS)) {
        db.createObjectStore(STORE_EVENTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SECTIONS)) {
        const sectionStore = db.createObjectStore(STORE_SECTIONS, { keyPath: 'id' });
        sectionStore.createIndex('eventId', 'eventId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_PHOTOS)) {
        const photoStore = db.createObjectStore(STORE_PHOTOS, { keyPath: 'id' });
        photoStore.createIndex('eventId', 'eventId', { unique: false });
        photoStore.createIndex('sectionId', 'sectionId', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function txPromise<T>(
  db: IDBDatabase,
  storeNames: string | string[],
  mode: IDBTransactionMode,
  executor: (tx: IDBTransaction) => IDBRequest<T> | void
): Promise<T> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeNames, mode);
    let resultRequest: IDBRequest<T> | void;
    try {
      resultRequest = executor(tx);
    } catch (err) {
      reject(err);
      return;
    }

    tx.oncomplete = () => {
      if (resultRequest) {
        resolve(resultRequest.result);
      } else {
        resolve(undefined as T);
      }
    };
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export async function seedDemoDataIfNeeded(force = false): Promise<void> {
  const alreadySeeded = localStorage.getItem(SEEDED_KEY);
  const db = await openDatabase();
  const existingEvents = await txPromise<GalleryEvent[]>(
    db,
    STORE_EVENTS,
    'readonly',
    (tx) => tx.objectStore(STORE_EVENTS).getAll()
  );

  if (!force && (alreadySeeded || existingEvents.length > 0)) {
    db.close();
    return;
  }

  const now = Date.now();

  const event1Id = 'evt_valmer_2026';
  const event2Id = 'evt_summit_2026';

  const events: GalleryEvent[] = [
    {
      id: event1Id,
      title: 'Éléonore & Lucas',
      subtitle: 'Reportage complet du mariage au domaine',
      date: '14 Octobre 2026',
      location: 'Château de Valmer',
      photographer: 'Xentrix Media',
      coverPhotoId: 'pho_wedding_hero',
      coverAssetUrl: DEMO_IMAGES.weddingHero,
      createdAt: now - 86400000 * 10,
    },
    {
      id: event2Id,
      title: 'Gala Design & Fashion Night',
      subtitle: 'Conférence inaugurale, remise de prix et coulisses',
      date: '03 Novembre 2026',
      location: 'Palais des Arts',
      photographer: 'Xentrix Media',
      coverPhotoId: 'pho_gala_stage',
      coverAssetUrl: DEMO_IMAGES.galaStage,
      createdAt: now - 86400000 * 3,
    },
  ];

  const sections: GallerySection[] = [
    { id: 'sec_ceremonie', eventId: event1Id, name: 'Cérémonie', order: 1, createdAt: now - 5000 },
    { id: 'sec_portraits', eventId: event1Id, name: 'Portraits du couple', order: 2, createdAt: now - 4000 },
    { id: 'sec_cocktail', eventId: event1Id, name: 'Cocktail & Dîner', order: 3, createdAt: now - 3000 },
    { id: 'sec_conference', eventId: event2Id, name: 'Scène & Gala', order: 1, createdAt: now - 2000 },
    { id: 'sec_backstage', eventId: event2Id, name: 'Coulisses & Défilé', order: 2, createdAt: now - 1000 },
  ];

  const photos: GalleryPhoto[] = [
    {
      id: 'pho_ceremony_aisle',
      eventId: event1Id,
      sectionId: 'sec_ceremonie',
      filename: 'XM_Valmer_Ceremonie_014.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 1842000,
      width: 1200,
      height: 1600,
      isFavorite: true,
      caption: 'Sortie de la cérémonie dans la cour d’honneur',
      createdAt: now - 4900,
      assetUrl: DEMO_IMAGES.ceremonyAisle,
    },
    {
      id: 'pho_portrait_couple',
      eventId: event1Id,
      sectionId: 'sec_portraits',
      filename: 'XM_Valmer_Portraits_042.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 1620000,
      width: 1200,
      height: 1600,
      isFavorite: true,
      caption: 'Éclat de rire sous les arcades en pierre',
      createdAt: now - 3900,
      assetUrl: DEMO_IMAGES.portraitCouple,
    },
    {
      id: 'pho_cocktail_toast',
      eventId: event1Id,
      sectionId: 'sec_cocktail',
      filename: 'XM_Valmer_Cocktail_089.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 1940000,
      width: 1600,
      height: 1200,
      isFavorite: false,
      caption: 'Toast au coucher du soleil sur la terrasse',
      createdAt: now - 2900,
      assetUrl: DEMO_IMAGES.cocktailToast,
    },
    {
      id: 'pho_wedding_hero',
      eventId: event1Id,
      sectionId: 'sec_cocktail',
      filename: 'XM_Valmer_Reception_118.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 2210000,
      width: 1920,
      height: 1080,
      isFavorite: true,
      caption: 'Dîner aux chandelles sous les guirlandes',
      createdAt: now - 2800,
      assetUrl: DEMO_IMAGES.weddingHero,
    },
    {
      id: 'pho_gala_stage',
      eventId: event2Id,
      sectionId: 'sec_conference',
      filename: 'XM_Gala_Scene_007.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 2150000,
      width: 1920,
      height: 1080,
      isFavorite: true,
      caption: 'Discours d’ouverture du gala annuel',
      createdAt: now - 1900,
      assetUrl: DEMO_IMAGES.galaStage,
    },
    {
      id: 'pho_fashion_backstage',
      eventId: event2Id,
      sectionId: 'sec_backstage',
      filename: 'XM_Gala_Backstage_031.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 1790000,
      width: 1600,
      height: 1200,
      isFavorite: false,
      caption: 'Derniers préparatifs en coulisses avant l’entrée',
      createdAt: now - 900,
      assetUrl: DEMO_IMAGES.fashionBackstage,
    },
  ];

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_EVENTS, STORE_SECTIONS, STORE_PHOTOS], 'readwrite');
    for (const evt of events) tx.objectStore(STORE_EVENTS).put(evt);
    for (const sec of sections) tx.objectStore(STORE_SECTIONS).put(sec);
    for (const pho of photos) tx.objectStore(STORE_PHOTOS).put(pho);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  localStorage.setItem(SEEDED_KEY, 'true');
  db.close();
}

const FRENCH_MONTHS: Record<string, number> = {
  janvier: 0,
  janv: 0,
  fevrier: 1,
  fevr: 1,
  mars: 2,
  avril: 3,
  avr: 3,
  mai: 4,
  juin: 5,
  juillet: 6,
  juil: 6,
  aout: 7,
  septembre: 8,
  sept: 8,
  octobre: 9,
  oct: 9,
  novembre: 10,
  nov: 10,
  decembre: 11,
  dec: 11,
};

export function parseEventDateTimestamp(dateStr: string, fallback = 0): number {
  const raw = (dateStr || '').trim();
  if (!raw) return fallback;

  // ISO format: YYYY-MM-DD
  const isoMatch = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return new Date(Number(y), Number(m) - 1, Number(d)).getTime();
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const numericMatch = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (numericMatch) {
    const [, d, m, yRaw] = numericMatch;
    const year = yRaw.length === 2 ? 2000 + Number(yRaw) : Number(yRaw);
    return new Date(year, Number(m) - 1, Number(d)).getTime();
  }

  // French text format: "14 Octobre 2026" or "03 novembre 2026"
  const normalized = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\./g, '');
  const frenchMatch = normalized.match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/);
  if (frenchMatch) {
    const [, d, monthWord, y] = frenchMatch;
    const monthIndex = FRENCH_MONTHS[monthWord];
    if (monthIndex !== undefined) {
      return new Date(Number(y), monthIndex, Number(d)).getTime();
    }
  }

  // Month + Year only: "Octobre 2026"
  const monthYearMatch = normalized.match(/([a-z]+)\s+(\d{4})/);
  if (monthYearMatch) {
    const [, monthWord, y] = monthYearMatch;
    const monthIndex = FRENCH_MONTHS[monthWord];
    if (monthIndex !== undefined) {
      return new Date(Number(y), monthIndex, 1).getTime();
    }
  }

  const parsed = Date.parse(raw);
  return Number.isNaN(parsed) ? fallback : parsed;
}

export async function loadAllGalleryData(): Promise<{
  events: GalleryEvent[];
  sections: GallerySection[];
  photos: GalleryPhoto[];
}> {
  await seedDemoDataIfNeeded(false);
  const db = await openDatabase();

  const [events, sections, photos] = await Promise.all([
    txPromise<GalleryEvent[]>(db, STORE_EVENTS, 'readonly', (tx) =>
      tx.objectStore(STORE_EVENTS).getAll()
    ),
    txPromise<GallerySection[]>(db, STORE_SECTIONS, 'readonly', (tx) =>
      tx.objectStore(STORE_SECTIONS).getAll()
    ),
    txPromise<GalleryPhoto[]>(db, STORE_PHOTOS, 'readonly', (tx) =>
      tx.objectStore(STORE_PHOTOS).getAll()
    ),
  ]);

  db.close();

  return {
    events: events.sort((a, b) => {
      const diff =
        parseEventDateTimestamp(b.date, b.createdAt) -
        parseEventDateTimestamp(a.date, a.createdAt);
      return diff !== 0 ? diff : b.createdAt - a.createdAt;
    }),
    sections: sections.sort((a, b) => a.order - b.order || a.createdAt - b.createdAt),
    photos: photos.sort((a, b) => a.createdAt - b.createdAt),
  };
}

export async function saveEvent(event: GalleryEvent): Promise<void> {
  const db = await openDatabase();
  await txPromise(db, STORE_EVENTS, 'readwrite', (tx) =>
    tx.objectStore(STORE_EVENTS).put(event)
  );
  db.close();
}

export async function deleteEventCascade(eventId: string): Promise<void> {
  const db = await openDatabase();
  const [sections, photos] = await Promise.all([
    txPromise<GallerySection[]>(db, STORE_SECTIONS, 'readonly', (tx) =>
      tx.objectStore(STORE_SECTIONS).index('eventId').getAll(eventId)
    ),
    txPromise<GalleryPhoto[]>(db, STORE_PHOTOS, 'readonly', (tx) =>
      tx.objectStore(STORE_PHOTOS).index('eventId').getAll(eventId)
    ),
  ]);

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_EVENTS, STORE_SECTIONS, STORE_PHOTOS], 'readwrite');
    tx.objectStore(STORE_EVENTS).delete(eventId);
    for (const s of sections) tx.objectStore(STORE_SECTIONS).delete(s.id);
    for (const p of photos) tx.objectStore(STORE_PHOTOS).delete(p.id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  localStorage.setItem(SEEDED_KEY, 'true');
  db.close();
}

export async function saveSection(section: GallerySection): Promise<void> {
  const db = await openDatabase();
  await txPromise(db, STORE_SECTIONS, 'readwrite', (tx) =>
    tx.objectStore(STORE_SECTIONS).put(section)
  );
  db.close();
}

export async function deleteSectionAndReassign(
  sectionId: string,
  fallbackSectionId: string | null
): Promise<void> {
  const db = await openDatabase();
  const photos = await txPromise<GalleryPhoto[]>(db, STORE_PHOTOS, 'readonly', (tx) =>
    tx.objectStore(STORE_PHOTOS).index('sectionId').getAll(sectionId)
  );

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_SECTIONS, STORE_PHOTOS], 'readwrite');
    tx.objectStore(STORE_SECTIONS).delete(sectionId);
    const photoStore = tx.objectStore(STORE_PHOTOS);
    for (const p of photos) {
      if (fallbackSectionId) {
        photoStore.put({ ...p, sectionId: fallbackSectionId });
      } else {
        photoStore.delete(p.id);
      }
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function savePhotosBatch(photos: GalleryPhoto[]): Promise<void> {
  if (photos.length === 0) return;
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PHOTOS, 'readwrite');
    const store = tx.objectStore(STORE_PHOTOS);
    for (const p of photos) {
      store.put(p);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function updatePhoto(photo: GalleryPhoto): Promise<void> {
  const db = await openDatabase();
  await txPromise(db, STORE_PHOTOS, 'readwrite', (tx) =>
    tx.objectStore(STORE_PHOTOS).put(photo)
  );
  db.close();
}

export async function deletePhotosBatch(photoIds: string[]): Promise<void> {
  if (photoIds.length === 0) return;
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PHOTOS, 'readwrite');
    const store = tx.objectStore(STORE_PHOTOS);
    for (const id of photoIds) {
      store.delete(id);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function resetDemoArchive(): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_EVENTS, STORE_SECTIONS, STORE_PHOTOS], 'readwrite');
    tx.objectStore(STORE_EVENTS).clear();
    tx.objectStore(STORE_SECTIONS).clear();
    tx.objectStore(STORE_PHOTOS).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
  localStorage.removeItem(SEEDED_KEY);
  await seedDemoDataIfNeeded(true);
}

/** Resolve any photo to a downloadable Blob */
export async function resolvePhotoBlob(photo: GalleryPhoto): Promise<Blob> {
  if (photo.blob) return photo.blob;
  if (photo.assetUrl) {
    const response = await fetch(photo.assetUrl);
    if (!response.ok) {
      throw new Error(`Impossible de charger ${photo.filename}`);
    }
    return await response.blob();
  }
  throw new Error('Source image introuvable');
}

export function triggerFileDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function downloadSinglePhoto(photo: GalleryPhoto): Promise<void> {
  const blob = await resolvePhotoBlob(photo);
  triggerFileDownload(blob, photo.filename);
}

function sanitizeFolderName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'Section';
}

export async function downloadPhotosAsZip(
  photos: GalleryPhoto[],
  sections: GallerySection[],
  archiveTitle: string,
  onProgress?: (percent: number) => void
): Promise<void> {
  if (photos.length === 0) return;

  const zip = new JSZip();
  const rootFolder = zip.folder(sanitizeFolderName(archiveTitle)) || zip;
  const sectionMap = new Map(sections.map((s) => [s.id, s]));

  for (let i = 0; i < photos.length; i++) {
    const photo = photos[i];
    const section = sectionMap.get(photo.sectionId);
    const folderName = section
      ? `${String(section.order).padStart(2, '0')}_${sanitizeFolderName(section.name)}`
      : '00_Photos';
    const blob = await resolvePhotoBlob(photo);
    rootFolder.folder(folderName)?.file(photo.filename, blob);
    if (onProgress) {
      onProgress(Math.round(((i + 1) / photos.length) * 80));
    }
  }

  const zipBlob = await zip.generateAsync(
    { type: 'blob' },
    (metadata) => {
      if (onProgress) {
        onProgress(80 + Math.round(metadata.percent * 0.2));
      }
    }
  );

  triggerFileDownload(zipBlob, `${sanitizeFolderName(archiveTitle)}_XentrixGaleery.zip`);
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export async function exportEventPortableBundle(
  event: GalleryEvent,
  sections: GallerySection[],
  photos: GalleryPhoto[]
): Promise<void> {
  const { coverBlob, ...eventRest } = event;
  const coverDataUrl = coverBlob ? await blobToDataUrl(coverBlob) : undefined;

  const serializedPhotos = await Promise.all(
    photos.map(async (photo) => {
      const { blob, ...rest } = photo;
      const resolvedBlob = blob || (await resolvePhotoBlob(photo));
      const dataUrl = await blobToDataUrl(resolvedBlob);
      return {
        ...rest,
        dataUrl,
      };
    })
  );

  const bundle: PortableEventBundle = {
    format: 'xentrix-galeery-bundle',
    version: 1,
    exportedAt: new Date().toISOString(),
    event: {
      ...eventRest,
      coverDataUrl,
    },
    sections,
    photos: serializedPhotos,
  };

  const jsonBlob = new Blob([JSON.stringify(bundle)], {
    type: 'application/json',
  });
  triggerFileDownload(jsonBlob, `${sanitizeFolderName(event.title)}.xentrix.json`);
}

export async function importEventPortableBundle(file: File): Promise<GalleryEvent> {
  const text = await file.text();
  const parsed = JSON.parse(text) as PortableEventBundle;

  if (parsed.format !== 'xentrix-galeery-bundle' || !parsed.event) {
    throw new Error('Fichier invalide : ce document n’est pas une archive Xentrix Galeery.');
  }

  const newEventId = createId('evt');
  const sectionIdMap = new Map<string, string>();

  const newSections: GallerySection[] = (parsed.sections || []).map((sec, idx) => {
    const mappedId = createId('sec');
    sectionIdMap.set(sec.id, mappedId);
    return {
      ...sec,
      id: mappedId,
      eventId: newEventId,
      order: sec.order || idx + 1,
    };
  });

  if (newSections.length === 0) {
    const defaultSecId = createId('sec');
    newSections.push({
      id: defaultSecId,
      eventId: newEventId,
      name: 'Galerie générale',
      order: 1,
      createdAt: Date.now(),
    });
  }

  const fallbackSecId = newSections[0].id;
  let newCoverPhotoId: string | undefined;

  const newPhotos: GalleryPhoto[] = (parsed.photos || []).map((p) => {
    const newPhotoId = createId('pho');
    if (parsed.event.coverPhotoId === p.id) {
      newCoverPhotoId = newPhotoId;
    }
    const { dataUrl, ...rest } = p;
    const blob = dataUrl ? dataUrlToBlob(dataUrl) : undefined;
    return {
      ...rest,
      id: newPhotoId,
      eventId: newEventId,
      sectionId: sectionIdMap.get(p.sectionId) || fallbackSecId,
      blob,
    };
  });

  const { coverDataUrl, ...parsedEventRest } = parsed.event;
  const restoredCoverBlob = coverDataUrl ? dataUrlToBlob(coverDataUrl) : undefined;

  const newEvent: GalleryEvent = {
    ...parsedEventRest,
    id: newEventId,
    coverPhotoId: restoredCoverBlob ? undefined : newCoverPhotoId || newPhotos[0]?.id,
    coverBlob: restoredCoverBlob,
    createdAt: Date.now(),
  };

  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_EVENTS, STORE_SECTIONS, STORE_PHOTOS], 'readwrite');
    tx.objectStore(STORE_EVENTS).put(newEvent);
    for (const s of newSections) tx.objectStore(STORE_SECTIONS).put(s);
    for (const p of newPhotos) tx.objectStore(STORE_PHOTOS).put(p);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();

  return newEvent;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

export function readImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const dims = { width: img.naturalWidth || 1600, height: img.naturalHeight || 1200 };
      URL.revokeObjectURL(url);
      resolve(dims);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ width: 1600, height: 1200 });
    };
    img.src = url;
  });
}
