export interface GalleryEvent {
  id: string;
  title: string;
  subtitle: string;
  date: string;
  location: string;
  photographer: string;
  coverPhotoId?: string;
  coverAssetUrl?: string;
  /** Custom uploaded cover preview image stored locally in IndexedDB */
  coverBlob?: Blob;
  createdAt: number;
}

export interface GallerySection {
  id: string;
  eventId: string;
  name: string;
  order: number;
  createdAt: number;
}

export interface GalleryPhoto {
  id: string;
  eventId: string;
  sectionId: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  isFavorite: boolean;
  caption?: string;
  createdAt: number;
  /** Uploaded high-res binary stored directly in IndexedDB */
  blob?: Blob;
  /** Bundled demo image path (for initial showcase photos) */
  assetUrl?: string;
}

export type ActiveView = 'events' | 'gallery' | 'favorites' | 'backup';

export interface PortableEventBundle {
  format: 'xentrix-galeery-bundle';
  version: 1;
  exportedAt: string;
  event: Omit<GalleryEvent, 'coverBlob'> & {
    coverDataUrl?: string;
  };
  sections: GallerySection[];
  photos: Array<
    Omit<GalleryPhoto, 'blob'> & {
      dataUrl?: string;
    }
  >;
}
