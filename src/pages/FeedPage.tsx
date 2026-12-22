import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import DiaryCard from '../components/DiaryCard';
import { EmptyState } from '../components/ui';
import { rankFeed } from '../lib/feed';
import { actions, useApp } from '../lib/store';

type Tab = 'following' | 'discover';

export default function FeedPage() {
  const app = useApp();
  const [tab, setTab] = useState<Tab>('following');

  const userMap = useMemo(() => Object.fromEntries(app.social.users.map((u) => [u.id, u])), [app.social.users]);
  const ranked = useMemo(
    () => rankFeed(tab, app, app.social.entries, app.social.graph),
    [tab, app],
  );
  const followingCount = app.follows.length;

  return (
    <div className="page page--narrow">
      <header className="page-header">
        <div>
          <h1>The feed</h1>
          <p className="page-sub">Diary pages from travellers you follow, and from people with the same taste.</p>
        </div>
        <p className="hand-note">ranked, not random</p>
      </header>

      <div className="feed-toolbar">
        <div className="segmented" role="group" aria-label="Feed">
          <button
            type="button"
            className={`segmented__btn${tab === 'following' ? ' is-on' : ''}`}
            aria-pressed={tab === 'following'}
            onClick={() => setTab('following')}
          >
            Following
          </button>
          <button
            type="button"
            className={`segmented__btn${tab === 'discover' ? ' is-on' : ''}`}
            aria-pressed={tab === 'discover'}
            onClick={() => setTab('discover')}
          >
            Discover
          </button>
        </div>
        <details className="why-note">
          <summary>How is this ordered?</summary>
          <p>
            Every public page gets a score: <strong>recency</strong> (weight 1.0), <strong>who you follow</strong>{' '}
            (1.2), <strong>taste match</strong> with your marks (0.8), and <strong>likes and saves</strong> (0.3). The
            chip on each page shows the signal that pushed it up.
          </p>
        </details>
      </div>

      {ranked.length === 0 ? (
        tab === 'following' && followingCount === 0 ? (
          <EmptyState
            title="You do not follow anyone yet."
            action={
              <button type="button" className="btn btn--primary" onClick={() => setTab('discover')}>
                See the Discover feed
              </button>
            }
          >
            Follow a traveller on Discover, and their pages will show up here first.
          </EmptyState>
        ) : (
          <EmptyState title="Nothing here yet.">
            {tab === 'following'
              ? 'The people you follow have not posted a public page yet. Try Discover.'
              : 'All caught up. Check back after a new trip.'}
          </EmptyState>
        )
      ) : (
        <div className="feed-list">
          {ranked.map((entry) => {
            const author = userMap[entry.authorId];
            const liked = app.liked.includes(entry.id);
            const saved = app.saved.includes(entry.id);
            const following = app.follows.includes(entry.authorId);
            return (
              <DiaryCard
                key={entry.id}
                entry={entry}
                place={app.places[entry.placeId]}
                variant="feed"
                author={author ? { name: author.name, username: author.username } : { name: 'Traveller', username: 'traveller' }}
                why={entry.topSignal}
                liked={liked}
                saved={saved}
                likeCount={entry.likes + (liked ? 1 : 0)}
                saveCount={entry.saves + (saved ? 1 : 0)}
                following={following}
                onLike={() => actions.toggleReaction('like', entry.id)}
                onSave={() => actions.toggleReaction('save', entry.id)}
                onToggleFollow={() => actions.toggleFollow(entry.authorId)}
                onReport={() => actions.reportEntry(entry.id)}
              />
            );
          })}
        </div>
      )}

      <p className="meta feed-foot">
        {app.session ? (
          'This feed has real accounts on this server plus seeded demo travellers.'
        ) : (
          <>
            Other travellers are demo data. <Link to="/signin" className="link">Sign in</Link> to see real travellers
            and keep your pages on the server.
          </>
        )}
      </p>
    </div>
  );
}
