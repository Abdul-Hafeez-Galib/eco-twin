import type { StringKey } from '../i18n/strings';

// Official numbers, checked December 2026 on the sources below. The app never calls anyone by itself:
// these are tap-to-call links so a person can alert the right authority straight away.
//   Emergencies: https://u.ae/en/information-and-services/justice-safety-and-the-law/safety/handling-emergencies
//   800 555 (Abu Dhabi Government Contact Centre, used by the Environment Agency – Abu Dhabi):
//     https://www.tamm.abudhabi/en/support · https://www.ead.gov.ae/en/ContactUs
//   Al Dhafra Region Municipality: https://dmt.gov.ae/en/drm/ContactUs

export interface Contact {
  /** Digits for the tel: link. */
  tel: string;
  /** How the number is written. */
  shown: string;
  name: StringKey;
  use: StringKey;
  urgent?: boolean;
}

export const CONTACTS: Contact[] = [
  { tel: '999', shown: '999', name: 'ctPolice', use: 'ctPoliceUse', urgent: true },
  { tel: '996', shown: '996', name: 'ctCoast', use: 'ctCoastUse', urgent: true },
  { tel: '997', shown: '997', name: 'ctCivil', use: 'ctCivilUse', urgent: true },
  { tel: '998', shown: '998', name: 'ctAmbulance', use: 'ctAmbulanceUse', urgent: true },
  { tel: '800555', shown: '800 555', name: 'ctAbuDhabi', use: 'ctAbuDhabiUse' },
  { tel: '+97128988888', shown: '02 898 8888', name: 'ctMunicipality', use: 'ctMunicipalityUse' },
];

export const NATURE_FACTS: { text: StringKey; source: string; host: string }[] = [
  { text: 'factMarawah', source: 'https://www.unesco.org/en/mab/marawah', host: 'UNESCO' },
  { text: 'factMangroves', source: 'https://www.ead.gov.ae/en/Media-Centre/News/EAD-Plants-10-Mangrove-Trees-2024', host: 'EAD, 2024' },
  {
    text: 'factTurtle',
    source: 'https://www.mediaoffice.abudhabi/en/environment/environment-agency-abu-dhabi-records-green-turtle-nest-for-first-time-in-the-emirate/',
    host: 'Abu Dhabi Media Office, 2024',
  },
  {
    text: 'factLiwaWater',
    source: 'https://gulfnews.com/uae/environment/abu-dhabi-completes-worlds-largest-desalinated-water-reserve-1.2157536',
    host: 'Gulf News, 2018',
  },
];

// Protected areas in Al Dhafra, from the Environment Agency – Abu Dhabi's Sheikh Zayed Protected Areas Network page.
// The Arabian Oryx Protected Area is left out: the page doesn't say which region it is in.
export const PROTECTED_AREAS_SOURCE = 'https://ead.gov.ae/en/discover-our-biodiversity/sheikh-zayed-protected-areas-network';
export const PROTECTED_AREAS: { name: StringKey; what: StringKey; sea: boolean }[] = [
  { name: 'paMarawah', what: 'paMarawahWhat', sea: true },
  { name: 'paYasat', what: 'paYasatWhat', sea: true },
  { name: 'paSarab', what: 'paSarabWhat', sea: false },
  { name: 'paSuqoor', what: 'paSuqoorWhat', sea: false },
  { name: 'paDibsa', what: 'paDibsaWhat', sea: false },
  { name: 'paRamlah', what: 'paRamlahWhat', sea: false },
];

// Heat safety, from the Ministry of Human Resources and Emiratisation (midday break) and the Abu Dhabi Public
// Health Centre "Safety in Heat" programme (water and heat illness first aid), read December 2026.
export const HEAT_TIPS: StringKey[] = ['heatBreak', 'heatWater', 'heatExhaustion', 'heatStroke'];
export const HEAT_SOURCES: { url: string; host: string }[] = [
  { url: 'https://www.mohre.gov.ae/en/media-center/awareness-and-guidance/midday-break.aspx', host: 'MoHRE' },
  { url: 'https://www.adphc.gov.ae/en/Public-Health-Programs/Injury-Prevention/Safety-in-Heat', host: 'ADPHC' },
];
