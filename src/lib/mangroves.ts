import type { Lang } from '../i18n/strings';

export interface MangroveSite {
  id: string;
  lat: number;
  lng: number;
  name: Record<Lang, string>;
  /** Official pages that name this place as a mangrove site. */
  sources: { url: string; host: string }[];
}

const ADMO_2023 = {
  url: 'https://www.mediaoffice.abudhabi/en/environment/under-the-directives-of-hamdan-bin-zayed-environment-agency-abu-dhabi-accomplishes-planting-44-million-mangroves/',
  host: 'Abu Dhabi Media Office, 2023',
};
const EAD_2024 = { url: 'https://www.ead.gov.ae/en/Media-Centre/News/EAD-Plants-10-Mangrove-Trees-2024', host: 'EAD, 2024' };
const UNESCO = { url: 'https://www.unesco.org/en/mab/marawah', host: 'UNESCO' };

// Places in Al Dhafra that official pages name as mangrove planting sites. The pages give place names, not
// exact plots, so each point is the place's position on OpenStreetMap and is shown as approximate.
// Named in the sources but left out: Al Jalaa, Al Hamra, Rumhan and Al Fazzia (no reliable map position found)
// and Al Rafiq island (outside the Al Dhafra boundary on OpenStreetMap).
export const MANGROVE_SITES: MangroveSite[] = [
  { id: 'marawah', lat: 24.2865, lng: 53.2594, name: { en: 'Marawah Island', ar: 'جزيرة مروح' }, sources: [EAD_2024, UNESCO] },
  { id: 'mirfa', lat: 24.1, lng: 53.45, name: { en: 'Al Mirfa', ar: 'المرفأ' }, sources: [EAD_2024, ADMO_2023] },
  { id: 'shuweihat', lat: 24.1597, lng: 52.5734, name: { en: 'Al Shuweihat', ar: 'الشويهات' }, sources: [ADMO_2023] },
  { id: 'ghagha', lat: 24.4097, lng: 51.5452, name: { en: 'Ghagha Island', ar: 'جزيرة غاغة' }, sources: [ADMO_2023] },
];
