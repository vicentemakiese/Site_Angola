import { describe, expect, it } from 'vitest';
import { buildMapLinks } from './map-links';

describe('map links', () => {
  it('builds Apple Maps, Google Maps and OpenStreetMap URLs from coordinates', () => {
    const links = buildMapLinks(-8.838, 13.234, 'Talatona');
    expect(links.appleMaps).toContain('https://maps.apple.com/?ll=-8.838,13.234');
    expect(links.appleMaps).toContain('q=Talatona');
    expect(links.googleMaps).toContain('-8.838,13.234');
    expect(links.openStreetMap).toContain('mlat=-8.838');
    expect(links.streetView).toContain('viewpoint=-8.838,13.234');
  });
});
