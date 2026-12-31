export type MapLinkSet = {
  openStreetMap: string;
  googleMaps: string;
  streetView: string;
  appleMaps: string;
};

export function buildMapLinks(latitude: number, longitude: number, place?: string): MapLinkSet {
  const query = place?.trim() ? encodeURIComponent(place.trim()) : `${latitude},${longitude}`;
  return {
    openStreetMap: `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=15/${latitude}/${longitude}`,
    googleMaps: `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`,
    streetView: `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${latitude},${longitude}`,
    appleMaps: `https://maps.apple.com/?ll=${latitude},${longitude}&q=${query}`,
  };
}
