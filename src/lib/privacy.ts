import type { DiaryEntry } from '../types';

export type Viewer = 'owner' | 'follower' | 'visitor';

/**
 * Who can see a diary page. The same rule runs on the server later;
 * keeping it in one place means the UI preview and the future database
 * policy cannot drift apart.
 */
export function canViewEntry(entry: Pick<DiaryEntry, 'visibility'>, viewer: Viewer): boolean {
  if (viewer === 'owner') return true;
  if (entry.visibility === 'public') return true;
  if (entry.visibility === 'followers') return viewer === 'follower';
  return false;
}

export function entriesVisibleTo(entries: DiaryEntry[], viewer: Viewer): DiaryEntry[] {
  return entries.filter((e) => canViewEntry(e, viewer));
}
