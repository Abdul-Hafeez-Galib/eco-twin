// Green cover from space: NASA's free vegetation index images (GIBS, MODIS Terra, 16-day view).
// Same 16-day window (from 18 Feb) every year, so years can be compared fairly. No key, no account.

export const SPACE_LAYER = 'MODIS_Terra_L3_NDVI_16Day';
export const SPACE_YEARS = [2001, 2006, 2011, 2016, 2021, 2026] as const;
export type SpaceYear = (typeof SPACE_YEARS)[number];
/** The 16-day window starting on day 49 of the year (18 Feb), in the cooler growing season. */
export const SPACE_DAY = '02-18';
/** NASA serves these tiles up to zoom 9; the map enlarges them beyond that. */
export const SPACE_MAX_ZOOM = 9;

export function spaceDate(year: number): string {
  return `${year}-${SPACE_DAY}`;
}

/** Tile URL (WMTS order: zoom / row / column). */
export function spaceTileUrl(year: number): string {
  return `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/${SPACE_LAYER}/default/${spaceDate(year)}/GoogleMapsCompatible_Level${SPACE_MAX_ZOOM}/{z}/{y}/{x}.png`;
}

/** Open the same image in NASA Worldview, framed on Liwa, so anyone can check it. */
export function worldviewUrl(year: number): string {
  return `https://worldview.earthdata.nasa.gov/?l=${SPACE_LAYER}&t=${spaceDate(year)}&v=52.6,22.6,54.8,23.8`;
}

/** Legend colours sampled from NASA's MODIS_NDVI colour map (bare ground → dense plants). */
export const SPACE_LEGEND = ['#e1d9d4', '#c0b096', '#a18063', '#b0cf69', '#5da301', '#297d01', '#005401'];
