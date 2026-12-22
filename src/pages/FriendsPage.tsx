import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { actions, useApp } from '../lib/store';
import { DEMO_MARKS, DEMO_USER_BY_ID, DEMO_USERS } from '../data/demo';
import { Avatar, EmptyState } from '../components/ui';
import { MeetupIcon } from '../components/Icons';

function PlaceChips({
  ids,
  tone,
  places,
}: {
  ids: string[];
  tone: 'visited' | 'planned' | 'muted';
  places: Record<string, { name: string; state?: string }>;
}) {
  if (ids.length === 0) return <p className="meta">None yet</p>;
  return (
    <ul className="compare-chips">
      {ids.map((id) => {
        const p = places[id];
        return (
          <li key={id} className={`compare-chip compare-chip--${tone}`}>
            <span className="compare-chip__name">{p?.name ?? 'Unknown'}</span>
            {p?.state && <span className="compare-chip__state">{p.state}</span>}
          </li>
        );
      })}
    </ul>
  );
}

export default function FriendsPage() {
  const app = useApp();
  const [friendId, setFriendId] = useState<string>(app.follows[0] ?? DEMO_USERS[0].id);
  const friend = DEMO_USER_BY_ID[friendId] ?? DEMO_USERS[0];

  const compare = useMemo(() => {
    const myVisited = Object.values(app.marks)
      .filter((m) => m.status === 'visited')
      .map((m) => m.placeId);
    const myPlanned = Object.values(app.marks)
      .filter((m) => m.status === 'planned')
      .map((m) => m.placeId);
    const theirs = DEMO_MARKS[friend.id] ?? [];
    const theirVisited = theirs.filter((m) => m.status === 'visited').map((m) => m.placeId);
    const theirPlanned = theirs.filter((m) => m.status === 'planned').map((m) => m.placeId);

    const inter = (a: string[], b: string[]) => a.filter((x) => b.includes(x));
    const onlyA = (a: string[], b: string[]) => a.filter((x) => !b.includes(x));
    return {
      bothVisited: inter(myVisited, theirVisited),
      onlyMeVisited: onlyA(myVisited, theirVisited),
      onlyFriendVisited: onlyA(theirVisited, myVisited),
      bothPlanned: inter(myPlanned, theirPlanned),
      onlyMePlanned: onlyA(myPlanned, theirPlanned),
      onlyFriendPlanned: onlyA(theirPlanned, myPlanned),
    };
  }, [app.marks, friend.id]);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Travellers</h1>
          <p className="page-sub">Follow people, compare your marks, and find the places you both want to see.</p>
        </div>
        <p className="hand-note">{app.follows.length} following</p>
      </header>

      <div className="friends-layout">
        <section className="page-card compare-card" aria-label={`Compare with ${friend.name}`}>
          <div className="compare-card__head">
            <Avatar name={friend.name} size={46} />
            <div>
              <h2 className="section-title">Compare with {friend.name}</h2>
              <p className="meta">
                @{friend.username} · from {friend.homeLabel}
              </p>
            </div>
          </div>

          <div className="compare-group">
            <h3 className="compare-title">
              You both visited <span className="chip__count">{compare.bothVisited.length}</span>
            </h3>
            <PlaceChips ids={compare.bothVisited} tone="visited" places={app.places} />
          </div>
          <div className="compare-group">
            <h3 className="compare-title">
              You both want to go <span className="chip__count">{compare.bothPlanned.length}</span>
            </h3>
            <PlaceChips ids={compare.bothPlanned} tone="planned" places={app.places} />
          </div>

          <div className="compare-split">
            <div className="compare-group">
              <h3 className="compare-title">Only you visited</h3>
              <PlaceChips ids={compare.onlyMeVisited} tone="muted" places={app.places} />
            </div>
            <div className="compare-group">
              <h3 className="compare-title">Only {friend.name} visited</h3>
              <PlaceChips ids={compare.onlyFriendVisited} tone="muted" places={app.places} />
            </div>
          </div>

          <p className="hint">
            Places you both want to go make a good trip plan.{' '}
            {compare.bothPlanned.length > 0 && (
              <Link to="/meetup" className="link">
                Find a meeting point
              </Link>
            )}
          </p>
        </section>

        <div className="friends-side">
          <section className="page-card">
            <h2 className="section-title">Travellers on normal.noodle</h2>
            {DEMO_USERS.length === 0 ? (
              <EmptyState title="No travellers yet." />
            ) : (
              <ul className="traveller-list">
                {DEMO_USERS.map((u) => {
                  const following = app.follows.includes(u.id);
                  const marks = DEMO_MARKS[u.id] ?? [];
                  const visited = marks.filter((m) => m.status === 'visited').length;
                  const planned = marks.filter((m) => m.status === 'planned').length;
                  return (
                    <li key={u.id} className={`traveller-row${u.id === friend.id ? ' is-picked' : ''}`}>
                      <Avatar name={u.name} size={42} />
                      <div className="traveller-row__text">
                        <p className="traveller-row__name">
                          {u.name} <span className="diary-card__handle">@{u.username}</span>
                        </p>
                        <p className="meta">
                          from {u.homeLabel} · {visited} visited · {planned} planned
                        </p>
                      </div>
                      <div className="traveller-row__actions">
                        <button
                          type="button"
                          className="btn btn--small btn--quiet"
                          aria-pressed={u.id === friend.id}
                          onClick={() => setFriendId(u.id)}
                        >
                          Compare
                        </button>
                        <button
                          type="button"
                          className={`btn btn--small${following ? ' btn--quiet' : ''}`}
                          aria-pressed={following}
                          onClick={() => actions.toggleFollow(u.id)}
                        >
                          {following ? 'Following' : 'Follow'}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="page-card meetup-cta">
            <span className="tape" aria-hidden="true" />
            <h2 className="section-title">Travelling together?</h2>
            <p className="page-sub">
              Pick a friend and a destination. We find a fair meeting point between your two home cities, so both
              routes start there.
            </p>
            <Link to="/meetup" className="btn btn--primary">
              <MeetupIcon size={18} /> Find a meeting point
            </Link>
          </section>
        </div>
      </div>

      <p className="meta feed-foot">
        Other travellers are demo data for now. Follows and compares stay in this browser.
      </p>
    </div>
  );
}
