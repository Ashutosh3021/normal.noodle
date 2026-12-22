import { useSyncExternalStore } from 'react';
import { PLACE_BY_ID } from '../data/catalog';
import {
  DEFAULT_FOLLOWS,
  DEFAULT_MY_ENTRY,
  DEFAULT_MY_MARKS,
  DEMO_ENTRIES,
  DEMO_FOLLOWS,
  DEMO_MARKS,
  DEMO_USERS,
} from '../data/demo';
import { api } from './api';
import type {
  DiaryEntry,
  Mark,
  MarkStatus,
  MeetupRecord,
  Place,
  Profile,
  RouteResult,
  SessionUser,
  SocialData,
  SocialUser,
  Trip,
} from '../types';

const KEY = 'normalnoodle:v1';

export interface AppState {
  booted: boolean;
  session: SessionUser | null;
  profile: Profile;
  places: Record<string, Place>;
  marks: Record<string, Mark>;
  entries: DiaryEntry[];
  follows: string[];
  liked: string[];
  saved: string[];
  hidden: string[];
  blocked: string[];
  trips: Trip[];
  meetups: MeetupRecord[];
  social: SocialData;
}

interface MePayload {
  user: SessionUser;
  places: Record<string, Place>;
  marks: { placeId: string; status: MarkStatus; createdAt: number }[];
  entries: DiaryEntry[];
  follows: string[];
  liked: string[];
  saved: string[];
  hidden: string[];
  blocked?: string[];
  trips: Trip[];
  meetups?: MeetupRecord[];
}

interface SocialPayload extends SocialData {
  places?: Record<string, Place>;
}

function guestSocial(): SocialData {
  const users: SocialUser[] = DEMO_USERS.map((u) => {
    const marks = DEMO_MARKS[u.id] ?? [];
    return {
      ...u,
      isDemo: true,
      marks,
      counts: {
        visited: marks.filter((m) => m.status === 'visited').length,
        planned: marks.filter((m) => m.status === 'planned').length,
      },
      canCompare: true,
    };
  });
  return { users, entries: DEMO_ENTRIES, graph: DEMO_FOLLOWS };
}

function seed(): AppState {
  const now = Date.now();
  const marks: Record<string, Mark> = {};
  DEFAULT_MY_MARKS.forEach((m, i) => {
    marks[m.placeId] = { placeId: m.placeId, status: m.status, createdAt: now - (i + 1) * 60_000 };
  });
  const follows = [...DEFAULT_FOLLOWS];
  return {
    booted: false,
    session: null,
    profile: { name: 'You', username: 'new_nomad', homePlaceId: 'bengaluru' },
    places: { ...PLACE_BY_ID },
    marks,
    entries: [{ ...DEFAULT_MY_ENTRY, authorId: 'me', createdAt: now - 12 * 3600_000 }],
    follows,
    liked: [],
    saved: [],
    hidden: [],
    blocked: [],
    trips: [],
    meetups: [],
    social: guestSocial(),
  };
}

function loadGuest(): AppState {
  const base = seed();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw) as Partial<AppState>;
    const follows = Array.isArray(saved.follows) ? saved.follows : base.follows;
    return {
      ...base,
      profile: { ...base.profile, ...(saved.profile ?? {}) },
      places: { ...base.places, ...(saved.places ?? {}) },
      marks: saved.marks ?? base.marks,
      entries: Array.isArray(saved.entries) ? saved.entries : base.entries,
      follows,
      liked: Array.isArray(saved.liked) ? saved.liked : [],
      saved: Array.isArray(saved.saved) ? saved.saved : [],
      hidden: Array.isArray(saved.hidden) ? saved.hidden : [],
      blocked: Array.isArray(saved.blocked) ? saved.blocked : [],
      trips: Array.isArray(saved.trips) ? saved.trips : [],
      meetups: Array.isArray(saved.meetups) ? saved.meetups : [],
      social: guestSocial(),
    };
  } catch {
    return base;
  }
}

let state: AppState = loadGuest();
const listeners = new Set<() => void>();

function emit() {
  if (!state.session) {
    try {
      const guest = { ...state };
      localStorage.setItem(KEY, JSON.stringify(guest));
    } catch {
      console.warn('Local storage is full. Remove a diary photo or two.');
    }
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

export function socialUserOf(s: AppState, userId: string): SocialUser | undefined {
  return s.social.users.find((u) => u.id === userId);
}

function applyMe(payload: MePayload) {
  const marks: Record<string, Mark> = {};
  for (const m of payload.marks ?? []) marks[m.placeId] = { placeId: m.placeId, status: m.status, createdAt: m.createdAt };
  update({
    session: payload.user,
    profile: { name: payload.user.name, username: payload.user.username, homePlaceId: payload.user.homePlaceId ?? null },
    places: { ...PLACE_BY_ID, ...(payload.places ?? {}) },
    marks,
    entries: payload.entries ?? [],
    follows: payload.follows ?? [],
    liked: payload.liked ?? [],
    saved: payload.saved ?? [],
    hidden: payload.hidden ?? [],
    blocked: payload.blocked ?? [],
    trips: payload.trips ?? [],
    meetups: payload.meetups ?? [],
  });
}

async function fetchSocial() {
  if (!state.session) return;
  try {
    const data = await api<SocialPayload>('/api/social');
    update({
      social: { users: data.users ?? [], entries: data.entries ?? [], graph: data.graph ?? {} },
      places: { ...state.places, ...(data.places ?? {}) },
    });
  } catch (err) {
    console.warn('Could not load travellers:', err);
  }
}

/** Call once when the app opens. Keeps guest mode if there is no session. */
export async function boot() {
  if (state.booted) return;
  try {
    const me = await api<MePayload>('/api/me');
    applyMe(me);
    await fetchSocial();
  } catch {
    // Not signed in, or the API is not running: stay in local guest mode.
    if (!state.session) update({ social: guestSocial(), booted: true });
    return;
  }
  update({ booted: true });
}

export interface SignupInput {
  email: string;
  username: string;
  displayName: string;
  password: string;
  homePlaceId: string | null;
}

function guestMigration() {
  const placeIds = new Set([...Object.keys(state.marks), ...state.entries.map((e) => e.placeId)]);
  if (state.profile.homePlaceId) placeIds.add(state.profile.homePlaceId);
  const places = [...placeIds].map((id) => state.places[id]).filter(Boolean);
  return {
    places,
    marks: Object.values(state.marks).map((m) => ({ placeId: m.placeId, status: m.status })),
    entries: state.entries,
    follows: state.follows,
    trips: state.trips,
  };
}

export const actions = {
  async register(input: SignupInput): Promise<void> {
    const home = input.homePlaceId ? state.places[input.homePlaceId] : undefined;
    const payload = await api<MePayload>('/api/auth/register', {
      method: 'POST',
      body: {
        email: input.email,
        username: input.username,
        displayName: input.displayName,
        password: input.password,
        home: home ?? undefined,
        migrate: guestMigration(),
      },
    });
    try {
      localStorage.removeItem(KEY);
    } catch {
      // ignore
    }
    applyMe(payload);
    await fetchSocial();
  },

  async login(identifier: string, password: string): Promise<void> {
    const payload = await api<MePayload>('/api/auth/login', {
      method: 'POST',
      body: { identifier, password },
    });
    try {
      localStorage.removeItem(KEY);
    } catch {
      // ignore
    }
    applyMe(payload);
    await fetchSocial();
  },

  async logout(): Promise<void> {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch {
      // sign out locally anyway
    }
    state = loadGuest();
    listeners.forEach((l) => l());
    window.location.assign('/map');
  },

  async updateProfile(patch: Partial<Profile>): Promise<void> {
    const next = { ...state.profile, ...patch };
    if (!state.session) {
      update({ profile: next });
      return;
    }
    const home = next.homePlaceId ? state.places[next.homePlaceId] : undefined;
    const payload = await api<MePayload>('/api/profile', {
      method: 'PATCH',
      body: { name: next.name, username: next.username, home: home ?? null },
    });
    applyMe(payload);
    await fetchSocial();
  },

  addPlace(place: Place) {
    if (state.places[place.id]) return;
    update({ places: { ...state.places, [place.id]: place } });
  },

  setMark(placeId: string, status: MarkStatus) {
    const place = state.places[placeId];
    const marks = { ...state.marks };
    const removing = marks[placeId]?.status === status;
    if (removing) delete marks[placeId];
    else marks[placeId] = { placeId, status, createdAt: Date.now() };
    update({ marks });
    if (!state.session) return;
    const call = removing
      ? api(`/api/marks/${encodeURIComponent(placeId)}`, { method: 'DELETE' })
      : api(`/api/marks/${encodeURIComponent(placeId)}`, { method: 'PUT', body: { status, place } });
    call.catch((err) => console.warn('Mark was not saved:', err));
  },

  saveEntry(entry: DiaryEntry) {
    const exists = state.entries.some((e) => e.id === entry.id);
    const entries = exists ? state.entries.map((e) => (e.id === entry.id ? entry : e)) : [entry, ...state.entries];
    update({ entries });
    if (!state.session) return;
    api<{ entries: DiaryEntry[]; marks: MePayload['marks'] }>('/api/entries', {
      method: 'POST',
      body: { entry, place: state.places[entry.placeId] },
    })
      .then((res) => {
        const marks: Record<string, Mark> = {};
        for (const m of res.marks ?? []) marks[m.placeId] = { placeId: m.placeId, status: m.status, createdAt: m.createdAt };
        update({ entries: res.entries ?? state.entries, marks });
      })
      .catch((err) => console.warn('Diary page was not saved:', err));
  },

  deleteEntry(id: string) {
    update({ entries: state.entries.filter((e) => e.id !== id) });
    if (!state.session) return;
    api(`/api/entries/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch((err) => console.warn('Delete failed:', err));
  },

  toggleFollow(userId: string) {
    const follows = state.follows.includes(userId)
      ? state.follows.filter((id) => id !== userId)
      : [...state.follows, userId];
    update({ follows });
    if (!state.session) return;
    api(`/api/follows/${encodeURIComponent(userId)}`, { method: 'POST' })
      .then(() => fetchSocial())
      .catch((err) => console.warn('Follow was not saved:', err));
  },

  toggleBlock(userId: string) {
    const blocked = state.blocked.includes(userId)
      ? state.blocked.filter((id) => id !== userId)
      : [...state.blocked, userId];
    update({ blocked });
    if (!state.session) return;
    api(`/api/blocks/${encodeURIComponent(userId)}`, { method: 'POST' })
      .then(() => fetchSocial())
      .catch((err) => console.warn('Block was not saved:', err));
  },

  toggleReaction(kind: 'like' | 'save', entryId: string) {
    const key = kind === 'like' ? 'liked' : 'saved';
    const list = state[key];
    update({ [key]: list.includes(entryId) ? list.filter((id) => id !== entryId) : [...list, entryId] } as Partial<AppState>);
    if (!state.session) return;
    api<{ liked: string[]; saved: string[] }>('/api/reactions', { method: 'POST', body: { entryId, kind } })
      .then((res) => update({ liked: res.liked, saved: res.saved }))
      .catch((err) => console.warn('Reaction was not saved:', err));
  },

  reportEntry(entryId: string) {
    if (state.hidden.includes(entryId)) return;
    update({ hidden: [...state.hidden, entryId] });
    if (!state.session) return;
    api('/api/reports', { method: 'POST', body: { entryId } }).catch((err) => console.warn('Report was not saved:', err));
  },

  saveTrip(trip: Trip) {
    update({ trips: [trip, ...state.trips.filter((t) => t.id !== trip.id)] });
    if (!state.session) return;
    api('/api/trips', { method: 'POST', body: { trip } }).catch((err) => console.warn('Trip was not saved:', err));
  },

  deleteTrip(id: string) {
    update({ trips: state.trips.filter((t) => t.id !== id) });
    if (!state.session) return;
    api(`/api/trips/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch((err) => console.warn('Trip delete failed:', err));
  },

  async clearMyData(): Promise<void> {
    if (!state.session) {
      update({ marks: {}, entries: [], trips: [] });
      return;
    }
    const payload = await api<MePayload>('/api/my-data', { method: 'DELETE' });
    applyMe(payload);
    await fetchSocial();
  },

  async sendMeetupRequest(input: {
    friendId: string;
    destinationId: string;
    meeting: { lat: number; lng: number; label: string };
    routeA: RouteResult;
    routeB: RouteResult;
    timeA: number;
    timeB: number;
    approximate: boolean;
  }): Promise<{ localOnly: boolean }> {
    if (!state.session) {
      const record: MeetupRecord = {
        id: `local-${Date.now()}`,
        fromUser: 'me',
        toUser: input.friendId,
        destinationId: input.destinationId,
        meeting: input.meeting,
        routeA: input.routeA,
        routeB: input.routeB,
        timeA: input.timeA,
        timeB: input.timeB,
        approximate: input.approximate,
        status: 'proposed',
        createdAt: Date.now(),
      };
      update({ meetups: [record, ...state.meetups] });
      return { localOnly: true };
    }
    const res = await api<{ meetups: MeetupRecord[] }>('/api/meetups', {
      method: 'POST',
      body: { ...input, place: state.places[input.destinationId] },
    });
    update({ meetups: res.meetups ?? state.meetups });
    return { localOnly: false };
  },

  async respondMeetup(id: string, accept: boolean): Promise<void> {
    if (!state.session) {
      update({
        meetups: state.meetups.map((m) => (m.id === id ? { ...m, status: accept ? 'accepted' : 'declined' } : m)),
      });
      return;
    }
    const res = await api<{ meetups: MeetupRecord[] }>(`/api/meetups/${encodeURIComponent(id)}/respond`, {
      method: 'POST',
      body: { accept },
    });
    update({ meetups: res.meetups ?? state.meetups });
  },

  async cancelMeetup(id: string): Promise<void> {
    if (!state.session) {
      update({ meetups: state.meetups.filter((m) => m.id !== id) });
      return;
    }
    const res = await api<{ meetups: MeetupRecord[] }>(`/api/meetups/${encodeURIComponent(id)}/cancel`, { method: 'POST' });
    update({ meetups: res.meetups ?? state.meetups });
  },
};
