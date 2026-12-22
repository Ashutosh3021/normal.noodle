import { useSyncExternalStore } from 'react';
import { PLACE_BY_ID } from '../data/catalog';
import { DEFAULT_FOLLOWS, DEFAULT_MY_ENTRY, DEFAULT_MY_MARKS } from '../data/demo';
import type { DiaryEntry, Mark, MarkStatus, Place, Profile, Trip } from '../types';

const KEY = 'normalnoodle:v1';

export interface AppState {
  profile: Profile;
  places: Record<string, Place>;
  marks: Record<string, Mark>;
  entries: DiaryEntry[];
  follows: string[];
  liked: string[];
  saved: string[];
  hidden: string[];
  trips: Trip[];
}

function seed(): AppState {
  const now = Date.now();
  const marks: Record<string, Mark> = {};
  DEFAULT_MY_MARKS.forEach((m, i) => {
    marks[m.placeId] = { placeId: m.placeId, status: m.status, createdAt: now - (i + 1) * 60_000 };
  });
  return {
    profile: { name: 'You', username: 'new_nomad', homePlaceId: 'bengaluru' },
    places: { ...PLACE_BY_ID },
    marks,
    entries: [{ ...DEFAULT_MY_ENTRY, authorId: 'me', createdAt: now - 12 * 3600_000 }],
    follows: [...DEFAULT_FOLLOWS],
    liked: [],
    saved: [],
    hidden: [],
    trips: [],
  };
}

function load(): AppState {
  const base = seed();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw) as Partial<AppState>;
    return {
      ...base,
      ...saved,
      profile: { ...base.profile, ...(saved.profile ?? {}) },
      // always keep the built-in catalog available
      places: { ...base.places, ...(saved.places ?? {}) },
      marks: saved.marks ?? base.marks,
      entries: Array.isArray(saved.entries) ? saved.entries : base.entries,
      follows: Array.isArray(saved.follows) ? saved.follows : base.follows,
      liked: Array.isArray(saved.liked) ? saved.liked : [],
      saved: Array.isArray(saved.saved) ? saved.saved : [],
      hidden: Array.isArray(saved.hidden) ? saved.hidden : [],
      trips: Array.isArray(saved.trips) ? saved.trips : [],
    };
  } catch {
    return base;
  }
}

let state: AppState = load();
const listeners = new Set<() => void>();

function emit() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    console.warn('Local storage is full. Remove a diary photo or two.');
  }
  listeners.forEach((l) => l());
}

function update(patch: Partial<AppState>) {
  state = { ...state, ...patch };
  emit();
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function useApp(): AppState {
  return useSyncExternalStore(subscribe, () => state);
}

export function placeOf(s: AppState, placeId: string): Place | undefined {
  return s.places[placeId];
}

export const actions = {
  updateProfile(patch: Partial<Profile>) {
    update({ profile: { ...state.profile, ...patch } });
  },

  addPlace(place: Place) {
    if (state.places[place.id]) return;
    update({ places: { ...state.places, [place.id]: place } });
  },

  setMark(placeId: string, status: MarkStatus) {
    const marks = { ...state.marks };
    if (marks[placeId]?.status === status) {
      delete marks[placeId];
    } else {
      marks[placeId] = { placeId, status, createdAt: Date.now() };
    }
    update({ marks });
  },

  removeMark(placeId: string) {
    const marks = { ...state.marks };
    delete marks[placeId];
    update({ marks });
  },

  saveEntry(entry: DiaryEntry) {
    const exists = state.entries.some((e) => e.id === entry.id);
    const entries = exists
      ? state.entries.map((e) => (e.id === entry.id ? entry : e))
      : [entry, ...state.entries];
    update({ entries });
  },

  deleteEntry(id: string) {
    update({ entries: state.entries.filter((e) => e.id !== id) });
  },

  toggleFollow(userId: string) {
    const follows = state.follows.includes(userId)
      ? state.follows.filter((id) => id !== userId)
      : [...state.follows, userId];
    update({ follows });
  },

  toggleReaction(kind: 'like' | 'save', entryId: string) {
    const key = kind === 'like' ? 'liked' : 'saved';
    const list = state[key];
    update({ [key]: list.includes(entryId) ? list.filter((id) => id !== entryId) : [...list, entryId] } as Partial<AppState>);
  },

  reportEntry(entryId: string) {
    if (state.hidden.includes(entryId)) return;
    update({ hidden: [...state.hidden, entryId] });
  },

  saveTrip(trip: Trip) {
    update({ trips: [trip, ...state.trips.filter((t) => t.id !== trip.id)] });
  },

  deleteTrip(id: string) {
    update({ trips: state.trips.filter((t) => t.id !== id) });
  },

  clearMyData() {
    update({ marks: {}, entries: [], trips: [] });
  },
};
