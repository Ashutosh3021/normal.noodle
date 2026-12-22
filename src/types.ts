export type MarkStatus = 'visited' | 'planned';

export type Transport = 'train' | 'bus' | 'flight' | 'car' | 'bike' | 'walk' | 'other';

export type Visibility = 'public' | 'followers' | 'private';

export interface Place {
  id: string;
  name: string;
  state?: string;
  category?: string;
  lat: number;
  lng: number;
  /** only for places that came from OpenStreetMap search */
  osmType?: string;
  osmId?: number;
}

export interface Mark {
  placeId: string;
  status: MarkStatus;
  createdAt: number;
}

export interface DiaryEntry {
  id: string;
  placeId: string;
  authorId: string;
  visitedOn: string;
  rating: number;
  cost: number | null;
  transport: Transport;
  note: string;
  photos: string[];
  visibility: Visibility;
  createdAt: number;
}

export interface Profile {
  name: string;
  username: string;
  homePlaceId: string | null;
}

export interface RouteLeg {
  distanceM: number;
  durationS: number;
}

export interface RouteResult {
  /** [lat, lng] pairs */
  coordinates: [number, number][];
  distanceM: number;
  durationS: number;
  legs: RouteLeg[];
}

export interface Trip {
  id: string;
  title: string;
  placeIds: string[];
  mode: RouteMode;
  distanceM: number;
  durationS: number;
  legs: RouteLeg[];
  coordinates: [number, number][];
  createdAt: number;
}

export type RouteMode = 'fastest' | 'shortest';

export interface DemoUser {
  id: string;
  name: string;
  username: string;
  homeLabel: string;
  home: { lat: number; lng: number };
}

export interface DemoEntry extends DiaryEntry {
  likes: number;
  saves: number;
}

export interface MeetupResult {
  friendId: string;
  destinationId: string;
  meeting: { lat: number; lng: number; label: string };
  routeA: RouteResult;
  routeB: RouteResult;
  timeA: number;
  timeB: number;
  approximate: boolean;
}

export interface RankedEntry extends DemoEntry {
  score: number;
  topSignal: string;
}

export interface SessionUser {
  id: string;
  name: string;
  username: string;
  email?: string;
  homePlaceId: string | null;
  isDemo?: boolean;
}

export interface SocialUser {
  id: string;
  name: string;
  username: string;
  homeLabel: string;
  home: { lat: number; lng: number };
  isDemo: boolean;
  marks: { placeId: string; status: MarkStatus }[];
  counts: { visited: number; planned: number };
  canCompare: boolean;
}

export interface SocialData {
  users: SocialUser[];
  entries: DemoEntry[];
  graph: Record<string, string[]>;
}

export interface MeetupRecord {
  id: string;
  fromUser: string;
  toUser: string;
  destinationId: string;
  meeting: { lat: number; lng: number; label: string };
  routeA: RouteResult;
  routeB: RouteResult;
  timeA: number;
  timeB: number;
  approximate: boolean;
  status: 'proposed' | 'accepted' | 'declined';
  createdAt: number;
}
