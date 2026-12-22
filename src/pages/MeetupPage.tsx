import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import MapView, { type MapMarker } from '../components/MapView';
import { EmptyState } from '../components/ui';
import { useApp } from '../lib/store';
import { findMeetup } from '../lib/routing';
import { formatDistance, formatDuration } from '../lib/format';
import { DEMO_USER_BY_ID, DEMO_USERS } from '../data/demo';
import type { MeetupResult } from '../types';

export default function MeetupPage() {
  const app = useApp();
  const homePlace = app.profile.homePlaceId ? app.places[app.profile.homePlaceId] : undefined;

  const myMarked = useMemo(
    () =>
      Object.values(app.marks)
        .map((m) => ({ ...m, place: app.places[m.placeId] }))
        .filter((m) => Boolean(m.place))
        .sort((a, b) => (a.status === b.status ? 0 : a.status === 'planned' ? -1 : 1)),
    [app.marks, app.places],
  );

  const [friendId, setFriendId] = useState<string>(() => {
    const myCity = app.profile.homePlaceId ? app.places[app.profile.homePlaceId]?.name : undefined;
    const different = app.follows.find((id) => DEMO_USER_BY_ID[id]?.homeLabel !== myCity);
    return different ?? app.follows[0] ?? DEMO_USERS[0].id;
  });
  const [destId, setDestId] = useState<string>(() => myMarked[0]?.placeId ?? '');
  const [result, setResult] = useState<MeetupResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const friend = DEMO_USER_BY_ID[friendId] ?? DEMO_USERS[0];
  const dest = app.places[destId];
  const fitKey = result ? `${result.friendId}-${result.destinationId}-${result.meeting.lat.toFixed(3)}` : '';

  async function find() {
    if (!homePlace || !friend || !dest) return;
    setLoading(true);
    setError('');
    try {
      const r = await findMeetup(
        { lat: homePlace.lat, lng: homePlace.lng },
        friend.home,
        { lat: dest.lat, lng: dest.lng },
        friendId,
        dest.id,
      );
      setResult(r);
    } catch {
      setResult(null);
      setError('Could not find a meeting point right now. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }

  const markers: MapMarker[] = [];
  if (dest) markers.push({ id: dest.id, place: dest, status: app.marks[dest.id]?.status ?? 'search', selected: true });
  if (homePlace) markers.push({ id: `home-${homePlace.id}`, place: homePlace, status: 'search' });
  markers.push({
    id: `friend-${friend.id}`,
    place: { id: `friend-${friend.id}`, name: `${friend.name}'s home, ${friend.homeLabel}`, lat: friend.home.lat, lng: friend.home.lng },
    status: 'search',
  });

  const fit = result
    ? [...result.routeA.coordinates, ...result.routeB.coordinates]
    : markers.map((m) => [m.place.lat, m.place.lng] as [number, number]);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Travel together</h1>
          <p className="page-sub">Pick a friend and a destination. We find the meeting point that is fair for both of you.</p>
        </div>
        <p className="hand-note">meet in the middle</p>
      </header>

      <div className="routes-layout">
        <div className="routes-panel">
          <section className="page-card">
            <h2 className="section-title">Set up the meetup</h2>

            <div className="field">
              <label className="field__label" htmlFor="meet-friend">
                Friend
              </label>
              <select
                id="meet-friend"
                className="input"
                value={friendId}
                onChange={(e) => {
                  setFriendId(e.target.value);
                  setResult(null);
                }}
              >
                {DEMO_USERS.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} — from {u.homeLabel}
                    {app.follows.includes(u.id) ? ' (you follow)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="field__label" htmlFor="meet-dest">
                Destination
              </label>
              {myMarked.length === 0 ? (
                <p className="field__help">
                  You have no marks yet.{' '}
                  <Link to="/map" className="link">
                    Mark a place on the map
                  </Link>{' '}
                  first.
                </p>
              ) : (
                <select
                  id="meet-dest"
                  className="input"
                  value={dest?.id ?? ''}
                  onChange={(e) => {
                    setDestId(e.target.value);
                    setResult(null);
                  }}
                >
                  {myMarked.map((m) => (
                    <option key={m.placeId} value={m.placeId}>
                      {m.place.name}
                      {m.place.state ? `, ${m.place.state}` : ''} · {m.status === 'planned' ? 'planned' : 'visited'}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="field">
              <span className="field__label">Your home city</span>
              {homePlace ? (
                <p className="field__fixed">
                  {homePlace.name}
                  {homePlace.state ? `, ${homePlace.state}` : ''}{' '}
                  <Link to="/profile" className="link">
                    Change
                  </Link>
                </p>
              ) : (
                <p className="field__help">
                  Add your home city in{' '}
                  <Link to="/profile" className="link">
                    Profile
                  </Link>{' '}
                  first.
                </p>
              )}
            </div>

            <p className="hint">
              {friend.name} starts from {friend.homeLabel}. You start from {homePlace?.name ?? 'your home city'}.
            </p>

            <button
              type="button"
              className="btn btn--primary btn--wide"
              disabled={loading || !homePlace || !dest || myMarked.length === 0}
              onClick={() => void find()}
            >
              {loading ? 'Finding a fair point…' : 'Find a meeting point'}
            </button>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
          </section>

          {result && dest && homePlace && (
            <section className="page-card result-card" aria-live="polite">
              <h2 className="section-title">Your meeting point</h2>
              <p className="meeting-name">{result.meeting.label}</p>
              <p className="meta">
                The app picks the point where the longer of the two trips is as short as possible.
                {result.approximate ? ' The road service was not reachable, so this is a straight-line estimate.' : ''}
              </p>

              <div className="route-compare">
                <div className="route-compare__col route-compare__col--you">
                  <h3 className="compare-title">You · {homePlace.name}</h3>
                  <p className="stat-num">{formatDuration(result.timeA)}</p>
                  <p className="meta">to the meeting point</p>
                  <p className="meta">
                    Full trip: {formatDistance(result.routeA.distanceM)} · {formatDuration(result.routeA.durationS)}
                  </p>
                </div>
                <div className="route-compare__col route-compare__col--friend">
                  <h3 className="compare-title">
                    {friend.name} · {friend.homeLabel}
                  </h3>
                  <p className="stat-num">{formatDuration(result.timeB)}</p>
                  <p className="meta">to the meeting point</p>
                  <p className="meta">
                    Full trip: {formatDistance(result.routeB.distanceM)} · {formatDuration(result.routeB.durationS)}
                  </p>
                </div>
              </div>

              <p className="hint">
                Both routes go home → meeting point → {dest.name}. Road routes by OSRM.
              </p>
            </section>
          )}

          {myMarked.length === 0 && (
            <EmptyState
              title="Pick a destination first."
              action={
                <Link to="/map" className="btn">
                  Go to the map
                </Link>
              }
            >
              Mark at least one place as planned or visited.
            </EmptyState>
          )}

          <p className="meta">
            Change your home city in{' '}
            <Link to="/profile" className="link">
              Profile
            </Link>
            . Your friend's home city is demo data for now.
          </p>
        </div>

        <section className="map-frame map-frame--routes" aria-label="Meetup map">
          <MapView
            markers={markers}
            routes={
              result
                ? [
                    { coordinates: result.routeA.coordinates, color: 'blue' },
                    { coordinates: result.routeB.coordinates, color: 'red', dashed: true },
                  ]
                : []
            }
            meetPin={result ? { lat: result.meeting.lat, lng: result.meeting.lng, label: result.meeting.label } : null}
            fit={result ? fit : null}
            fitKey={fitKey}
            ariaLabel="Map showing the meeting point and both routes"
          />
          <div className="map-legend" aria-hidden="true">
            <span className="map-legend__item">
              <span className="legend-line legend-line--blue" /> Your route
            </span>
            <span className="map-legend__item">
              <span className="legend-line legend-line--red" /> {friend.name}'s route
            </span>
          </div>
        </section>
      </div>

      <p className="meta feed-foot">
        Meetups are not saved to an account yet. They stay on this screen until you leave the page.
      </p>
    </div>
  );
}
