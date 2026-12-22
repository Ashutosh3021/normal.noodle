import { useMemo, useState } from 'react';
import DiaryCard from '../components/DiaryCard';
import { EmptyState } from '../components/ui';
import { rankFeed } from '../lib/feed';
import { actions, useApp } from '../lib/store';
import { DEMO_ENTRIES, DEMO_USER_BY_ID } from '../data/demo';

type Tab = 'following' | 'discover';

export default function FeedPage() {
  const app = useApp();
  const [tab, setTab] = useState<Tab>('following');

  const ranked = useMemo(() => rankFeed(tab, app, DEMO_ENTRIES), [tab, app]);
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
              ? 'The people you follow have not posted a page yet. Try Discover.'
              : 'All caught up. Check back after a new trip.'}
          </EmptyState>
        )
      ) : (
        <div className="feed-list">
          {ranked.map((entry) => {
            const author = DEMO_USER_BY_ID[entry.authorId];
            const liked = app.liked.includes(entry.id);
            const saved = app.saved.includes(entry.id);
            const following = app.follows.includes(entry.authorId);
            return (
              <DiaryCard
                key={entry.id}
                entry={entry}
                place={app.places[entry.placeId]}
                variant="feed"
                author={author ? { name: author.name, username: author.username } : undefined}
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
        Other travellers in the feed are demo data for now. Your likes, saves, follows and reports stay in this browser.
      </p>
    </div>
  );
}
