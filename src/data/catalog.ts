import places from '../../shared/places.json';
import type { Place } from '../types';

/** Hand-picked places in India, shared with the server. Used for instant search, demo data, and offline use. */
export const PLACES: Place[] = places as Place[];

export const PLACE_BY_ID: Record<string, Place> = Object.fromEntries(PLACES.map((p) => [p.id, p]));

export function searchCatalog(query: string, limit = 5): Place[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const starts: Place[] = [];
  const contains: Place[] = [];
  for (const p of PLACES) {
    const name = p.name.toLowerCase();
    const state = (p.state ?? '').toLowerCase();
    if (name.startsWith(q)) starts.push(p);
    else if (name.includes(q) || state.includes(q)) contains.push(p);
  }
  return [...starts, ...contains].slice(0, limit);
}
