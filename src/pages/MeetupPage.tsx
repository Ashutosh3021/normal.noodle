import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import MapView, { type MapMarker } from '../components/MapView';
import { EmptyState } from '../components/ui';
import { actions, useApp } from '../lib/store';
import { findMeetup } from '../lib/routing';
import { formatDistance, formatDuration } from '../lib/format';
import type { MeetupRecord, MeetupResult } from '../types';

export default function MeetupPage() {
  const app = useApp();
  const homePlace = app.profile.homePlaceId ? app.places[app.profile.homePlaceId] : undefined;
  const users = app.social.users;
  const meId = app.session?.id ?? 'me';
  const myCity = homePlace?.name;

  const myMarked = useMemo(
    () =>
      Object.values(app.marks)
        .map((m) => ({ ...m, place: app.places[m.placeId] }))
        .filter((m) => Boolean(m.place))
        .sort((a, b) => (a.status === b.status ? 0 : a.status === 'planned' ? -1 : 1)),
    [app.marks, app.places],
  );

  const followedUsers = app.follows.map((id) => users.find((u) => u.id === id)).filter(Boolean);
  const defaultFriend = followedUsers.find((u) => u && u.homeLabel !== myCity) ?? followedUsers[0] ?? users[0];

  const [pickedFriendId, setPickedFriendId] = useState('');
  const [pickedDestId, setPickedDestId] = useState('');
  const [result, setResult] = useState<MeetupResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [meetupError, setMeetupError] = useState('');

  const friend = users.find((u) => u.id === pickedFriendId) ?? defaultFriend;
  const dest = myMarked.find((m) => m.placeId === pickedDestId)?.place ?? myMarked[0]?.place;
  const fitKey = result ? `${result.friendId}-${result.destinationId}-${result.meeting.lat.toFixed(3)}` : '';

  function resetChoice() {
    setResult(null);
    setError('');
    setMessage('');
  }

  async function find() {
    if (!homePlace || !friend || !dest) return;
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const r = await findMeetup(
        { lat: homePlace.lat, lng: homePlace.lng },
        friend.home,
        { lat: dest.lat, lng: dest.lng },
        friend.id,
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

  async function send() {
    if (!result || !friend || !dest) return;
    setSending(true);
    setError('');
    setMessage('');
    try {
      const out = await actions.sendMeetupRequest({
        friendId: friend.id,
        destinationId: dest.id,
        meeting: result.meeting,
        routeA: result.routeA,
        routeB: result.routeB,
        timeA: result.timeA,
        timeB: result.timeB,
        approximate: result.approximate,
      });
      if (out.localOnly) {
        setMessage('Saved in this browser. Sign in to send requests to real friends.');
      } else if (friend.isDemo) {
        setMessage(`Saved. ${friend.name} is a demo traveller, so this stays as proposed.`);
      } else {
        setMessage(`Request sent to ${friend.name}. They can accept it under Together.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the request. Try again.');
    } finally {
      setSending(false);
    }
  }

  async function respond(m: MeetupRecord, accept: boolean) {
    setMeetupError('');
    try {
      await actions.respondMeetup(m.id, accept);
    } catch (err) {
      setMeetupError(err instanceof Error ? err.message : 'Could not answer the request.');
    }
  }

  async function cancel(m: MeetupRecord) {
    setMeetupError('');
    try {
      await actions.cancelMeetup(m.id);
    } catch (err) {
      setMeetupError(err instanceof Error ? err.message : 'Could not cancel the request.');
    }
  }

  const nameOf = (id: string) => {
    if (id === meId) return 'You';
    return users.find((u) => u.id === id)?.name ?? 'Traveller';
  };

  const markers: MapMarker[] = [];
  if (dest) markers.push({ id: dest.id, place: dest, status: app.marks[dest.id]?.status ?? 'search', selected: true });
  if (homePlace) markers.push({ id: `home-${homePlace.id}`, place: homePlace, status: 'search' });
  if (friend) {
    markers.push({
      id: `friend-${friend.id}`,
      place: { id: `friend-${friend.id}`, name: `${friend.name}'s home, ${friend.homeLabel}`, lat: friend.home.lat, lng: friend.home.lng },
      status: 'search',
    });
  }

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

            {users.length === 0 ? (
              <p className="panel-hint">No other travellers yet. Friends show up here when accounts exist.</p>
            ) : (
              <>
                <div className="field">
                  <label className="field__label" htmlFor="meet-friend">
                    Friend
                  </label>
                  <select
                    id="meet-friend"
                    className="input"
                    value={friend?.id ?? ''}
                    onChange={(e) => {
                      setPickedFriendId(e.target.value);
                      resetChoice();
                    }}
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} — from {u.homeLabel}
                        {app.follows.includes(u.id) ? ' (you follow)' : ''}
                        {u.isDemo ? ' · demo' : ''}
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
                        setPickedDestId(e.target.value);
                        resetChoice();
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
                  {friend?.name ?? 'Your friend'} starts from {friend?.homeLabel ?? 'their home city'}. You start from{' '}
                  {homePlace?.name ?? 'your home city'}.
                </p>

                <button
                  type="button"
                  className="btn btn--primary btn--wide"
                  disabled={loading || !homePlace || !dest || !friend || myMarked.length === 0}
                  onClick={() => void find()}
                >
                  {loading ? 'Finding a fair point…' : 'Find a meeting point'}
                </button>
                {error && (
                  <p className="form-error" role="alert">
                    {error}
                  </p>
                )}
              </>
            )}
          </section>

          {result && friend && dest && homePlace && (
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

              <div className="editor-actions">
                <button type="button" className="btn btn--primary" disabled={sending} onClick={() => void send()}>
                  {sending ? 'Saving…' : app.session ? `Send request to ${friend.name}` : 'Save meetup here'}
                </button>
              </div>
              {message && <p className="hint">{message}</p>}
              <p className="hint">Both routes go home → meeting point → {dest.name}. Road routes by OSRM.</p>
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

          {app.meetups.length > 0 && (
            <section className="page-card">
              <h2 className="section-title">Your meetups</h2>
              {meetupError && (
                <p className="form-error" role="alert">
                  {meetupError}
                </p>
              )}
              <ul className="meetup-list">
                {app.meetups.map((m) => {
                  const incoming = Boolean(app.session && m.toUser === app.session.id);
                  const mine = m.fromUser === meId;
                  const otherName = mine ? nameOf(m.toUser) : nameOf(m.fromUser);
                  const destName = app.places[m.destinationId]?.name ?? 'destination';
                  const myTime = mine ? m.timeA : m.timeB;
                  const otherTime = mine ? m.timeB : m.timeA;
                  const statusLabel =
                    m.status === 'accepted'
                      ? 'Accepted'
                      : m.status === 'declined'
                        ? 'Declined'
                        : incoming
                          ? 'Waiting for your answer'
                          : 'Waiting for answer';
                  return (
                    <li key={m.id} className="meetup-row">
                      <div className="meetup-row__head">
                        <p className="meetup-row__title">
                          {mine ? `You → ${otherName}` : `${otherName} → you`}: {destName}
                        </p>
                        <span className={`meetup-status meetup-status--${m.status}`}>{statusLabel}</span>
                      </div>
                      <p className="meta">
                        Meeting point: {m.meeting.label} · You: {formatDuration(myTime)} · {otherName}:{' '}
                        {formatDuration(otherTime)}
                        {m.approximate ? ' · straight-line estimate' : ''}
                      </p>
                      {(incoming || mine) && m.status === 'proposed' && (
                        <div className="meetup-row__actions">
                          {incoming && (
                            <>
                              <button type="button" className="btn btn--small btn--primary" onClick={() => void respond(m, true)}>
                                Accept
                              </button>
                              <button type="button" className="btn btn--small" onClick={() => void respond(m, false)}>
                                Decline
                              </button>
                            </>
                          )}
                          {mine && (
                            <button type="button" className="btn btn--small btn--quiet" onClick={() => void cancel(m)}>
                              Cancel request
                            </button>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <p className="meta">
            Change your home city in{' '}
            <Link to="/profile" className="link">
              Profile
            </Link>
            .{' '}
            {app.session
              ? 'Meetups are saved to your account.'
              : 'Meetups stay in this browser. Sign in to send requests that real friends can accept.'}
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
              <span className="legend-line legend-line--red" /> {friend?.name ?? 'Friend'}'s route
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
