import { DEMO_FOLLOWS } from '../data/demo';
import type { DemoEntry, Mark, Place, RankedEntry } from '../types';

export const FEED_WEIGHTS = {
  recency: 1.0,
  connection: 1.2,
  taste: 0.8,
  popularity: 0.3,
};

type FeedTab = 'following' | 'discover';

export interface FeedViewer {
  marks: Record<string, Mark>;
  places: Record<string, Place>;
  follows: string[];
  liked: string[];
  saved: string[];
  hidden: string[];
  blocked: string[];
}

function tasteKeys(state: FeedViewer): Set<string> {
  const keys = new Set<string>();
  for (const placeId of Object.keys(state.marks)) {
    const p = state.places[placeId];
    if (!p) continue;
    if (p.state) keys.add(`state:${p.state}`);
    if (p.category) keys.add(`cat:${p.category}`);
  }
  return keys;
}

function connectionFor(state: FeedViewer, graph: Record<string, string[]>, authorId: string): number {
  if (state.follows.includes(authorId)) return 1;
  const friendOfFriend = state.follows.some((f) => (graph[f] ?? DEMO_FOLLOWS[f] ?? []).includes(authorId));
  return friendOfFriend ? 0.35 : 0.15;
}

export function rankFeed(
  tab: FeedTab,
  state: FeedViewer,
  entries: DemoEntry[],
  graph: Record<string, string[]>,
): RankedEntry[] {
  const taste = tasteKeys(state);
  const now = Date.now();

  const scored: RankedEntry[] = entries
    .filter((e) => !state.hidden.includes(e.id) && !state.blocked.includes(e.authorId) && e.visibility === 'public')
    .filter((e) => (tab === 'following' ? state.follows.includes(e.authorId) : true))
    .map((e) => {
      const place = state.places[e.placeId];
      const ageHours = Math.max(0, (now - e.createdAt) / 3600_000);
      const recency = 1 / (1 + ageHours / 72);
      const connection = connectionFor(state, graph, e.authorId);

      let tasteScore = 0;
      let tasteWhy = '';
      if (place) {
        if (place.state && taste.has(`state:${place.state}`)) {
          tasteScore += 0.5;
          tasteWhy = place.state;
        }
        if (place.category && taste.has(`cat:${place.category}`)) {
          tasteScore += 0.5;
          tasteWhy = tasteWhy || `${place.category} places`;
        }
      }

      const likes = e.likes + (state.liked.includes(e.id) ? 1 : 0);
      const saves = e.saves + (state.saved.includes(e.id) ? 1 : 0);
      const popularity = Math.min(1, Math.log10(1 + likes + 2 * saves) / 3);

      const parts = [
        { key: 'recency', value: recency * FEED_WEIGHTS.recency },
        { key: 'connection', value: connection * FEED_WEIGHTS.connection },
        { key: 'taste', value: tasteScore * FEED_WEIGHTS.taste },
        { key: 'popularity', value: popularity * FEED_WEIGHTS.popularity },
      ];
      const top = parts.reduce((a, b) => (b.value > a.value ? b : a));

      let topSignal = 'New today';
      if (top.key === 'connection') {
        topSignal = state.follows.includes(e.authorId) ? 'You follow them' : 'Friend of a friend';
      } else if (top.key === 'taste' && tasteWhy) {
        topSignal = `Matches your taste: ${tasteWhy}`;
      } else if (top.key === 'popularity') {
        topSignal = 'Popular with travellers';
      } else if (ageHours > 24) {
        topSignal = 'Fresh this week';
      }

      const score = parts.reduce((sum, p) => sum + p.value, 0);
      return { ...e, score, topSignal };
    });

  if (tab === 'following') {
    return scored.sort((a, b) => b.createdAt - a.createdAt);
  }
  return scored.sort((a, b) => b.score - a.score || b.createdAt - a.createdAt);
}
