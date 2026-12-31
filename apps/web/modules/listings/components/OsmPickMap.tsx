'use client';

import { useMemo, type MouseEvent } from 'react';
import { buildMapLinks } from '../lib/map-links';

type OsmPickMapProps = {
  latitude: number | null;
  longitude: number | null;
  onPick: (latitude: number, longitude: number) => void;
};

const ZOOM = 13;

function lonToTileX(lon: number, zoom: number) {
  return ((lon + 180) / 360) * 2 ** zoom;
}

function latToTileY(lat: number, zoom: number) {
  const rad = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * 2 ** zoom;
}

function tileXToLon(x: number, zoom: number) {
  return (x / 2 ** zoom) * 360 - 180;
}

function tileYToLat(y: number, zoom: number) {
  const n = Math.PI - (2 * Math.PI * y) / 2 ** zoom;
  return (180 / Math.PI) * Math.atan(Math.sinh(n));
}

/** Clickable OpenStreetMap tiles. Same map service already used by PropertyMapPanel. */
export function OsmPickMap({ latitude, longitude, onPick }: OsmPickMapProps) {
  const lat = latitude ?? -8.838;
  const lng = longitude ?? 13.234;
  const links = useMemo(() => buildMapLinks(lat, lng), [lat, lng]);
  const centerX = lonToTileX(lng, ZOOM);
  const centerY = latToTileY(lat, ZOOM);
  const originX = Math.floor(centerX) - 1;
  const originY = Math.floor(centerY) - 1;
  const tiles = [];
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      tiles.push({ x: originX + col, y: originY + row });
    }
  }
  const markerLeft = ((centerX - originX) / 3) * 100;
  const markerTop = ((centerY - originY) / 3) * 100;

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    const nextLng = tileXToLon(originX + x * 3, ZOOM);
    const nextLat = tileYToLat(originY + y * 3, ZOOM);
    onPick(Number(nextLat.toFixed(6)), Number(nextLng.toFixed(6)));
  }

  return (
    <div className="flex flex-col gap-2" data-osm-pick-map="true">
      <div className="relative aspect-square overflow-hidden rounded-kuteka border border-slate-200 bg-slate-100">
        <div className="grid h-full w-full grid-cols-3 grid-rows-3">
          {tiles.map((tile) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={`${tile.x}-${tile.y}`}
              src={`https://tile.openstreetmap.org/${ZOOM}/${tile.x}/${tile.y}.png`}
              alt=""
              className="h-full w-full object-cover"
            />
          ))}
        </div>
        <span
          aria-hidden
          className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-amber-500"
          style={{ left: `${markerLeft}%`, top: `${markerTop}%` }}
        />
        <button
          type="button"
          className="absolute inset-0 cursor-crosshair bg-transparent"
          aria-label="Marcar localização no mapa"
          onClick={handleClick}
        />
      </div>
      <p className="text-xs text-slate-600">
        Toque no mapa para corrigir o marcador. As coordenadas vêm do ponto escolhido, não da KAI.
      </p>
      <a
        href={links.openStreetMap}
        target="_blank"
        rel="noreferrer"
        className="text-xs font-semibold text-brand-800 underline"
      >
        Abrir no OpenStreetMap
      </a>
    </div>
  );
}
