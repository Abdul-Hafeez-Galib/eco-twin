export const CATEGORIES = ['litter', 'dumping', 'oil', 'wildlife', 'water', 'offroad', 'marine', 'mangrove', 'invasive', 'carcass', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_COLORS: Record<Category, string> = {
  litter: '#d29a3a',
  dumping: '#9b5432',
  oil: '#3b3b3b',
  wildlife: '#3f8f4f',
  water: '#2f7dbf',
  offroad: '#d0703a',
  marine: '#1f9aa6',
  mangrove: '#14532d',
  invasive: '#8a8f2a',
  carcass: '#6b4f3a',
  other: '#7a6fa8',
};

/** Reports are accepted inside Al Dhafra's real boundary (same outline as the database rule). */
export { AREA, AL_DHAFRA, inArea } from './area';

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
