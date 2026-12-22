import { searchCatalog } from '../data/catalog';
import type { Place } from '../types';

const NOMINATIM = 'https://nominatim.openstreetmap.org';

interface NominatimResult {
  place_id: number;
  osm_type?: string;
  osm_id?: number;
  lat: string;
  lon: string;
  display_name: string;
  name?: string;
  category?: string;
  type?: string;
  address?: { state?: string };
}

/** Search the built-in India catalog first, then OpenStreetMap for anything else. */
export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const local = searchCatalog(q, 5);

  let remote: Place[] = [];
  try {
    const url = `${NOMINATIM}/search?format=jsonv2&countrycodes=in&limit=6&addressdetails=1&accept-language=en&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, { signal, headers: { Accept: 'application/json' } });
    if (res.ok) {
      const data = (await res.json()) as NominatimResult[];
      remote = data.map((r) => ({
        id: `osm-${r.osm_type ?? 'node'}-${r.osm_id ?? r.place_id}`,
        name: (r.name || r.display_name.split(',')[0] || q).trim(),
        state: r.address?.state,
        category: r.type || r.category || 'place',
        lat: Number(r.lat),
        lng: Number(r.lon),
        osmType: r.osm_type,
        osmId: r.osm_id,
      }));
    }
  } catch {
    // Search still works with the built-in catalog when the network is down.
  }

  const seen = new Set<string>();
  const merged: Place[] = [];
  for (const p of [...local, ...remote]) {
    const key = `${p.name.toLowerCase()}|${p.lat.toFixed(1)}|${p.lng.toFixed(1)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(p);
    if (merged.length >= 8) break;
  }
  return merged;
}

/** Give a rough town or city name to a point. Falls back to coordinates. */
export async function reversePlaceName(lat: number, lng: number): Promise<string> {
  try {
    const url = `${NOMINATIM}/reverse?format=jsonv2&zoom=10&addressdetails=1&accept-language=en&lat=${lat}&lon=${lng}`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (res.ok) {
      const data = (await res.json()) as {
        display_name?: string;
        address?: { city?: string; town?: string; village?: string; county?: string; state_district?: string; state?: string };
      };
      const a = data.address ?? {};
      const town = a.city || a.town || a.village || a.county || a.state_district;
      if (town) return a.state && a.state !== town ? `${town}, ${a.state}` : town;
      if (a.state) return a.state;
      if (data.display_name) return data.display_name.split(',').slice(0, 2).join(',').trim();
    }
  } catch {
    // ignore and use coordinates
  }
  return `${lat.toFixed(2)}°N, ${lng.toFixed(2)}°E`;
}
