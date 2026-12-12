import { describe, expect, it } from 'vitest';
import { SPACE_YEARS, spaceDate, spaceTileUrl, worldviewUrl } from './space';

describe('green cover from space', () => {
  it('uses the same 16-day window every year', () => {
    expect(SPACE_YEARS.map(spaceDate)).toEqual(['2001-02-18', '2006-02-18', '2011-02-18', '2016-02-18', '2021-02-18', '2026-02-18']);
  });

  it('builds a NASA GIBS tile URL in zoom/row/column order', () => {
    expect(spaceTileUrl(2026)).toBe(
      'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_L3_NDVI_16Day/default/2026-02-18/GoogleMapsCompatible_Level9/{z}/{y}/{x}.png',
    );
  });

  it('links to the same image in NASA Worldview', () => {
    expect(worldviewUrl(2001)).toContain('l=MODIS_Terra_L3_NDVI_16Day&t=2001-02-18');
  });
});
