import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { actions, useApp } from '../lib/store';
import { Avatar, EmptyState } from '../components/ui';
import { MeetupIcon } from '../components/Icons';
import type { Place } from '../types';

function PlaceChips({
  ids,
  tone,
  places,
}: {
  ids: string[];
  tone: 'visited' | 'planned' | 'muted';
  places: Record<string, Place>;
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
  const users = app.social.users;
  const [friendId, setFriendId] = useState<string>('');
  const friend = users.find((u) => u.id === friendId) ?? users.find((u) => app.follows.includes(u.id)) ?? users[0];

  const compare = useMemo(() => {
    const myVisited = Object.values(app.marks)
      .filter((m) => m.status === 'visited')
      .map((m) => m.placeId);
    const myPlanned = Object.values(app.marks)
      .filter((m) => m.status === 'planned')
      .map((m) => m.placeId);
    const theirs = friend?.marks ?? [];
    const theirVisited = theirs.filter((m) => m.status === 'visited').map((m) => m.placeId);
    const theirPlanned = theirs.filter((m) => m.status === 'planned').map((m) => m.placeId);

    const inter = (a: string[], b: string[]) => a.filter((x) => b.includes(x));
    const onlyA = (a: string[], b: string[]) => a.filter((x) => !b.includes(x));
    return {
      bothVisited: inter(myVisited, theirVisited),
      onlyMeVisited: onlyA(myVisited, theirVisited),
      onlyFriendVisited: onlyA(theirVisited, myVisited),
      bothPlanned: inter(myPlanned, theirPlanned),
    };
  }, [app.marks, friend]);

  if (!friend) {
    return (
      <div className="page">
        <header className="page-header">
          <div>
            <h1>Travellers</h1>
            <p className="page-sub">Follow people, compare your marks, and find the places you both want to see.</p>
          </div>
        </header>
        <EmptyState title="No other travellers yet.">
          Create a second account in another browser and follow each other from here.
        </EmptyState>
      </div>
    );
  }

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
            <div className="traveller-row__text">
              <h2 className="section-title">Compare with {friend.name}</h2>
              <p className="meta">
                @{friend.username} · from {friend.homeLabel}
                {friend.isDemo ? ' · demo traveller' : ''}
              </p>
            </div>
            <button
              type="button"
              className="btn btn--small btn--quiet"
              title={`Block ${friend.username}. Their pages and marks disappear from your view.`}
              onClick={() => actions.toggleBlock(friend.id)}
            >
              Block
            </button>
          </div>

          {!friend.canCompare ? (
            <EmptyState title="Follow to compare.">
              {friend.name} shares their marks with followers. Follow them, then see what you both visited and want.
            </EmptyState>
          ) : (
            <>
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

              <div className="compare-actions">
                {friend.marks.length > 0 && (
                  <Link to={`/map?friend=${encodeURIComponent(friend.id)}`} className="btn btn--small">
                    Show {friend.name}'s marks on the map
                  </Link>
                )}
                {compare.bothPlanned.length > 0 && (
                  <Link to="/meetup" className="btn btn--small btn--primary">
                    <MeetupIcon size={17} /> Plan a meetup
                  </Link>
                )}
              </div>
              {friend.marks.length === 0 && (
                <p className="hint">{friend.name} has not shared any marks yet.</p>
              )}
            </>
          )}
        </section>

        <div className="friends-side">
          <section className="page-card">
            <h2 className="section-title">Travellers on normal.noodle</h2>
            <ul className="traveller-list">
              {users.map((u) => {
                const following = app.follows.includes(u.id);
                return (
                  <li key={u.id} className={`traveller-row${u.id === friend.id ? ' is-picked' : ''}`}>
                    <Avatar name={u.name} size={42} />
                    <div className="traveller-row__text">
                      <p className="traveller-row__name">
                        {u.name} <span className="diary-card__handle">@{u.username}</span>
                      </p>
                      <p className="meta">
                        from {u.homeLabel} · {u.counts.visited} visited · {u.counts.planned} planned
                        {u.isDemo ? ' · demo' : ''}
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
          </section>

          <section className="page-card meetup-cta">
            <span className="tape" aria-hidden="true" />
            <h2 className="section-title">Travelling together?</h2>
            <p className="page-sub">
              Pick a friend and a destination. We find a fair meeting point between your two home cities, then send a
              request they can accept.
            </p>
            <Link to="/meetup" className="btn btn--primary">
              <MeetupIcon size={18} /> Find a meeting point
            </Link>
          </section>
        </div>
      </div>

      <p className="meta feed-foot">
        {app.session
          ? 'Travellers marked “demo” are starter accounts. The rest are real accounts on this server.'
          : 'Other travellers are demo data for now. Sign in to follow real accounts.'}
      </p>
    </div>
  );
}
