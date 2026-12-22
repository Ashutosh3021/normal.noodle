import type { MeetupResult, RouteLeg, RouteMode, RouteResult } from '../types';

const OSRM = 'https://router.project-osrm.org';

export interface LatLng {
  lat: number;
  lng: number;
}

export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function osrmCoords(points: LatLng[]): string {
  return points.map((p) => `${p.lng.toFixed(6)},${p.lat.toFixed(6)}`).join(';');
}

/** Road route between points, using the free OSRM demo server. */
export async function getRoute(points: LatLng[], mode: RouteMode = 'fastest'): Promise<RouteResult> {
  if (points.length < 2) throw new Error('Pick at least two places.');
  const params = new URLSearchParams({
    overview: 'full',
    geometries: 'geojson',
    steps: 'false',
  });
  if (mode === 'shortest') {
    params.set('alternatives', 'true');
    params.set('alternatives_count', '2');
  }
  const url = `${OSRM}/route/v1/driving/${osrmCoords(points)}?${params.toString()}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('The road route service did not answer.');
  const data = (await res.json()) as {
    code: string;
    routes?: {
      distance: number;
      duration: number;
      legs: { distance: number; duration: number }[];
      geometry: { coordinates: [number, number][] };
    }[];
  };
  if (data.code !== 'Ok' || !data.routes?.length) throw new Error('No road route found between these places.');

  const route =
    mode === 'shortest'
      ? data.routes.reduce((best, r) => (r.distance < best.distance ? r : best), data.routes[0])
      : data.routes[0];

  return {
    coordinates: route.geometry.coordinates.map(([lng, lat]) => [lat, lng] as [number, number]),
    distanceM: route.distance,
    durationS: route.duration,
    legs: route.legs.map((l) => ({ distanceM: l.distance, durationS: l.duration })),
  };
}

/** A straight-line route used when OSRM cannot be reached. */
function straightRoute(points: LatLng[]): RouteResult {
  let distanceM = 0;
  let durationS = 0;
  const legs: RouteLeg[] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const km = haversineKm(points[i], points[i + 1]) * 1.3;
    const dM = km * 1000;
    const dS = (km / 55) * 3600; // about 55 km/h by road
    legs.push({ distanceM: dM, durationS: dS });
    distanceM += dM;
    durationS += dS;
  }
  return {
    coordinates: points.map((p) => [p.lat, p.lng]),
    distanceM,
    durationS,
    legs,
  };
}

/** Pick points along a polyline at even fractions of its length. */
function sampleAlong(coordinates: [number, number][], count: number): LatLng[] {
  const pts: LatLng[] = coordinates.map(([lat, lng]) => ({ lat, lng }));
  const cum: number[] = [0];
  for (let i = 1; i < pts.length; i += 1) cum.push(cum[i - 1] + haversineKm(pts[i - 1], pts[i]));
  const total = cum[cum.length - 1];
  if (total === 0) return [pts[0]];
  const out: LatLng[] = [];
  for (let s = 1; s <= count; s += 1) {
    const target = (total * s) / (count + 1);
    let idx = 1;
    while (idx < cum.length - 1 && cum[idx] < target) idx += 1;
    out.push(pts[idx]);
  }
  return out;
}

/** OSRM table: travel time from the two home cities to each meeting sample. */
async function tableDurations(samples: LatLng[], homeA: LatLng, homeB: LatLng): Promise<{ a: number[]; b: number[] }> {
  const coords = [homeA, homeB, ...samples];
  const destinations = samples.map((_, i) => i + 2).join(';');
  const url = `${OSRM}/table/v1/driving/${osrmCoords(coords)}?sources=0;1&destinations=${destinations}&annotations=duration`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('table failed');
  const data = (await res.json()) as { code: string; durations?: (number | null)[][] };
  if (data.code !== 'Ok' || !data.durations?.length) throw new Error('table empty');
  const a: number[] = [];
  const b: number[] = [];
  samples.forEach((_, i) => {
    const da = data.durations?.[0]?.[i];
    const db = data.durations?.[1]?.[i];
    a.push(typeof da === 'number' && da >= 0 ? da : Number.POSITIVE_INFINITY);
    b.push(typeof db === 'number' && db >= 0 ? db : Number.POSITIVE_INFINITY);
  });
  return { a, b };
}

/**
 * Find a fair meeting point between two home cities for a trip to `destination`.
 * The point minimizes the longer of the two travel times. Falls back to a
 * straight-line estimate when OSRM is unreachable.
 */
export async function findMeetup(
  homeA: LatLng,
  homeB: LatLng,
  destination: LatLng,
  friendId: string,
  destinationId: string,
): Promise<MeetupResult> {
  try {
    const base = await getRoute([homeA, homeB]);
    const samples = sampleAlong(base.coordinates, 9);
    const { a, b } = await tableDurations(samples, homeA, homeB);
    let bestIdx = 0;
    let bestWorst = Number.POSITIVE_INFINITY;
    samples.forEach((_, i) => {
      const worst = Math.max(a[i], b[i]);
      if (worst < bestWorst) {
        bestWorst = worst;
        bestIdx = i;
      }
    });
    const meeting = samples[bestIdx];
    const routeA = await getRoute([homeA, meeting, destination]);
    const routeB = await getRoute([homeB, meeting, destination]);
    let label = `${meeting.lat.toFixed(2)}°N, ${meeting.lng.toFixed(2)}°E`;
    try {
      const { reversePlaceName } = await import('./places');
      label = await reversePlaceName(meeting.lat, meeting.lng);
    } catch {
      // keep the coordinates
    }
    return {
      friendId,
      destinationId,
      meeting: { ...meeting, label },
      routeA,
      routeB,
      timeA: routeA.legs[0]?.durationS ?? a[bestIdx],
      timeB: routeB.legs[0]?.durationS ?? b[bestIdx],
      approximate: false,
    };
  } catch {
    const meeting = {
      lat: (homeA.lat + homeB.lat) / 2,
      lng: (homeA.lng + homeB.lng) / 2,
    };
    const routeA = straightRoute([homeA, meeting, destination]);
    const routeB = straightRoute([homeB, meeting, destination]);
    return {
      friendId,
      destinationId,
      meeting: { ...meeting, label: `${meeting.lat.toFixed(2)}°N, ${meeting.lng.toFixed(2)}°E` },
      routeA,
      routeB,
      timeA: routeA.legs[0]?.durationS ?? 0,
      timeB: routeB.legs[0]?.durationS ?? 0,
      approximate: true,
    };
  }
}
