import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import MapView, { type MapMarker } from '../components/MapView';
import { EmptyState } from '../components/ui';
import { actions, useApp } from '../lib/store';
import { getRoute } from '../lib/routing';
import { formatDistance, formatDuration, uid } from '../lib/format';
import { CloseIcon, PlusIcon, RouteIcon, TrashIcon } from '../components/Icons';
import type { MarkStatus, Place, RouteMode, RouteResult, Trip } from '../types';

const MAX_STOPS = 8;

export default function RoutesPage() {
  const app = useApp();
  const [stops, setStops] = useState<string[]>([]);
  const [mode, setMode] = useState<RouteMode>('fastest');
  const [result, setResult] = useState<RouteResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');
  const [fitKey, setFitKey] = useState('initial');

  const marked = useMemo(
    () =>
      Object.values(app.marks)
        .map((m) => ({ status: m.status, place: app.places[m.placeId] }))
        .filter((x): x is { status: MarkStatus; place: Place } => Boolean(x.place))
        .sort((a, b) => (a.status === b.status ? a.place.name.localeCompare(b.place.name) : a.status === 'visited' ? -1 : 1)),
    [app.marks, app.places],
  );

  const stopPlaces = stops.map((id) => app.places[id]).filter(Boolean);

  function addStop(id: string) {
    if (stops.includes(id) || stops.length >= MAX_STOPS) return;
    setStops([...stops, id]);
    setResult(null);
    setError('');
    setSavedMsg('');
  }

  function removeStop(id: string) {
    setStops(stops.filter((s) => s !== id));
    setResult(null);
    setSavedMsg('');
  }

  async function findRoute() {
    if (stops.length < 2) return;
    setLoading(true);
    setError('');
    setSavedMsg('');
    try {
      const route = await getRoute(stopPlaces.map((p) => ({ lat: p.lat, lng: p.lng })), mode);
      setResult(route);
      setFitKey(`route-${Date.now()}`);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : 'Could not find a route right now.');
    } finally {
      setLoading(false);
    }
  }

  function saveTrip() {
    if (!result || stopPlaces.length < 2) return;
    const first = stopPlaces[0].name;
    const last = stopPlaces[stopPlaces.length - 1].name;
    const title = `${first} → ${last}${stopPlaces.length > 2 ? ` (+${stopPlaces.length - 2})` : ''}`;
    const trip: Trip = {
      id: uid('trip'),
      title,
      placeIds: [...stops],
      mode,
      distanceM: result.distanceM,
      durationS: result.durationS,
      legs: result.legs,
      coordinates: result.coordinates,
      createdAt: Date.now(),
    };
    actions.saveTrip(trip);
    setSavedMsg('Trip saved. You can open it from the list below.');
  }

  function openTrip(trip: Trip) {
    setStops(trip.placeIds.filter((id) => app.places[id]));
    setMode(trip.mode);
    setResult({ coordinates: trip.coordinates, distanceM: trip.distanceM, durationS: trip.durationS, legs: trip.legs });
    setError('');
    setSavedMsg('');
    setFitKey(`trip-${trip.id}-${Date.now()}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const markers: MapMarker[] = stopPlaces.map((p) => ({
    id: p.id,
    place: p,
    status: app.marks[p.id]?.status ?? 'search',
    selected: false,
  }));
  const stopsCoords: [number, number][] = stopPlaces.map((p) => [p.lat, p.lng]);
  const fit = result ? result.coordinates : stopsCoords.length > 1 ? stopsCoords : null;

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Plan a road route</h1>
          <p className="page-sub">Pick the places you want to cover. We find the road route, distance and time.</p>
        </div>
        <p className="hand-note">real roads, not straight lines</p>
      </header>

      <div className="routes-layout">
        <div className="routes-panel">
          <section className="page-card stop-card">
            <h2 className="section-title">Your stops</h2>
            {stops.length === 0 ? (
              <p className="panel-hint">Add at least two places from your marks below.</p>
            ) : (
              <ol className="stop-list">
                {stopPlaces.map((p, i) => (
                  <li key={p.id} className="stop-row">
                    <span className="stop-row__num">{i + 1}</span>
                    <span className="stop-row__text">
                      <span className="stop-row__name">{p.name}</span>
                      <span className="meta">{p.state ?? 'India'}</span>
                    </span>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Remove ${p.name} from the route`}
                      onClick={() => removeStop(p.id)}
                    >
                      <CloseIcon size={18} />
                    </button>
                  </li>
                ))}
              </ol>
            )}
            <div className="segmented" role="group" aria-label="Route mode">
              <button
                type="button"
                className={`segmented__btn${mode === 'fastest' ? ' is-on' : ''}`}
                aria-pressed={mode === 'fastest'}
                onClick={() => {
                  setMode('fastest');
                  setResult(null);
                }}
              >
                Fastest by time
              </button>
              <button
                type="button"
                className={`segmented__btn${mode === 'shortest' ? ' is-on' : ''}`}
                aria-pressed={mode === 'shortest'}
                onClick={() => {
                  setMode('shortest');
                  setResult(null);
                }}
              >
                Shortest by distance
              </button>
            </div>
            <p className="hint">
              Shortest by distance compares the best road options OSRM returns and picks the one with the lowest
              distance. Fastest by time is the default.
            </p>
            <button
              type="button"
              className="btn btn--primary btn--wide"
              disabled={stops.length < 2 || loading}
              onClick={() => void findRoute()}
            >
              <RouteIcon size={18} />
              {loading ? 'Finding the road route…' : 'Find road route'}
            </button>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
          </section>

          {result && (
            <section className="page-card result-card" aria-live="polite">
              <h2 className="section-title">The route</h2>
              <div className="stat-row">
                <div>
                  <p className="stat-num">{formatDistance(result.distanceM)}</p>
                  <p className="meta">by road</p>
                </div>
                <div>
                  <p className="stat-num">{formatDuration(result.durationS)}</p>
                  <p className="meta">driving time</p>
                </div>
              </div>
              <ol className="leg-list">
                {result.legs.map((leg, i) => (
                  <li key={i}>
                    <span>
                      {stopPlaces[i]?.name} → {stopPlaces[i + 1]?.name}
                    </span>
                    <span className="meta">
                      {formatDistance(leg.distanceM)} · {formatDuration(leg.durationS)}
                    </span>
                  </li>
                ))}
              </ol>
              <div className="editor-actions">
                <button type="button" className="btn" onClick={saveTrip}>
                  Save this trip
                </button>
              </div>
              {savedMsg && <p className="hint">{savedMsg}</p>}
              <p className="meta">Road routes by OSRM. Times are estimates and do not include breaks.</p>
            </section>
          )}

          <section className="page-card">
            <h2 className="section-title">Add from my marks</h2>
            {marked.length === 0 ? (
              <EmptyState
                title="No marks yet."
                action={
                  <Link to="/map" className="btn">
                    Go to the map
                  </Link>
                }
              >
                Mark a few places, then come back to build a route.
              </EmptyState>
            ) : (
              <ul className="add-list">
                {marked.map(({ status, place }) => {
                  const added = stops.includes(place.id);
                  const full = stops.length >= MAX_STOPS;
                  return (
                    <li key={place.id}>
                      <span className="add-list__text">
                        <span className="mark-row__glyph mark-row__glyph--small" aria-hidden="true">
                          {status === 'visited' ? '✕' : '◷'}
                        </span>
                        <span>
                          <span className="stop-row__name">{place.name}</span>
                          <span className="meta">
                            {place.state ?? 'India'} · {status === 'visited' ? 'Visited' : 'Planned'}
                          </span>
                        </span>
                      </span>
                      <button
                        type="button"
                        className={`btn btn--small${added ? ' btn--quiet' : ''}`}
                        disabled={added || full}
                        onClick={() => addStop(place.id)}
                        aria-label={added ? `${place.name} is already in the route` : `Add ${place.name} to the route`}
                      >
                        {added ? 'Added' : <><PlusIcon size={16} /> Add</>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {stops.length >= MAX_STOPS && <p className="hint">You can plan up to {MAX_STOPS} stops at once.</p>}
          </section>

          {app.trips.length > 0 && (
            <section className="page-card">
              <h2 className="section-title">Saved trips</h2>
              <ul className="saved-list">
                {app.trips.map((trip) => (
                  <li key={trip.id} className="saved-row">
                    <span className="saved-row__text">
                      <span className="stop-row__name">{trip.title}</span>
                      <span className="meta">
                        {trip.placeIds.length} stops · {formatDistance(trip.distanceM)} · {formatDuration(trip.durationS)}
                      </span>
                    </span>
                    <button type="button" className="btn btn--small" onClick={() => openTrip(trip)}>
                      Open
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Delete trip ${trip.title}`}
                      onClick={() => actions.deleteTrip(trip.id)}
                    >
                      <TrashIcon size={18} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <section className="map-frame map-frame--routes" aria-label="Route map">
          <MapView
            markers={markers}
            routes={result ? [{ coordinates: result.coordinates, color: 'blue' }] : []}
            fit={fit}
            fitKey={fitKey}
            ariaLabel="Map showing your planned route"
          />
        </section>
      </div>
    </div>
  );
}
