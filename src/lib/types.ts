export const CATEGORIES = ['litter', 'dumping', 'oil', 'wildlife', 'water', 'offroad', 'marine', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_COLORS: Record<Category, string> = {
  litter: '#d29a3a',
  dumping: '#9b5432',
  oil: '#3b3b3b',
  wildlife: '#3f8f4f',
  water: '#2f7dbf',
  offroad: '#d0703a',
  marine: '#1f9aa6',
  other: '#7a6fa8',
};

/** Al Dhafra area accepted for reports (same box as the database rule). */
export const AREA = { minLat: 22.5, maxLat: 25.2, minLng: 51.4, maxLng: 54.9 } as const;
export const inArea = (lat: number, lng: number) =>
  lat >= AREA.minLat && lat <= AREA.maxLat && lng >= AREA.minLng && lng <= AREA.maxLng;

export interface Report {
  id: string;
  createdAt: string;
  lat: number;
  lng: number;
  category: Category;
  description: string;
  photoUrl: string | null;
  cleanupStatus: 'open' | 'planned' | 'done';
  /** Only on this device: submitted but not yet approved. */
  pending?: boolean;
}

export interface Mission {
  id: string;
  title: { en: string; ar: string };
  startsAt: string;
  lat: number;
  lng: number;
  meetingPoint: { en: string; ar: string };
  status: 'planned' | 'done';
  reportsCleared: number;
  afterPhotoUrl: string | null;
  joins: number;
}

/** A report waiting on this device to be sent. */
export interface QueuedReport {
  id: string;
  createdAt: string;
  lat: number;
  lng: number;
  category: Category;
  description: string;
  /** JPEG data URL, already resized and stripped of metadata. */
  photo: string | null;
}
