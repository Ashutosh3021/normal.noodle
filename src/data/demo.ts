import type { DemoEntry, DemoUser } from '../types';

/** Demo travellers. The frontend has no backend yet, so these stand in for other users. */
export const DEMO_USERS: DemoUser[] = [
  { id: 'u_meera', name: 'Meera', username: 'meera_wanders', homeLabel: 'Bengaluru', home: { lat: 12.9716, lng: 77.5946 } },
  { id: 'u_aarav', name: 'Aarav', username: 'aaravontheroad', homeLabel: 'Mumbai', home: { lat: 19.076, lng: 72.8777 } },
  { id: 'u_rohan', name: 'Rohan', username: 'rohanroams', homeLabel: 'Delhi', home: { lat: 28.6139, lng: 77.209 } },
  { id: 'u_isha', name: 'Isha', username: 'isha.east', homeLabel: 'Kolkata', home: { lat: 22.5726, lng: 88.3639 } },
  { id: 'u_kabir', name: 'Kabir', username: 'kabir_by_train', homeLabel: 'Pune', home: { lat: 18.5204, lng: 73.8567 } },
  { id: 'u_ananya', name: 'Ananya', username: 'ananya_south', homeLabel: 'Chennai', home: { lat: 13.0827, lng: 80.2707 } },
  { id: 'u_dev', name: 'Dev', username: 'dev_in_desert', homeLabel: 'Jaipur', home: { lat: 26.9124, lng: 75.7873 } },
  { id: 'u_tara', name: 'Tara', username: 'tara.backwaters', homeLabel: 'Kochi', home: { lat: 9.9312, lng: 76.2673 } },
];

export const DEMO_USER_BY_ID: Record<string, DemoUser> = Object.fromEntries(
  DEMO_USERS.map((u) => [u.id, u]),
);

/** Who follows whom among demo users. Used for "friend of a friend" ranking. */
export const DEMO_FOLLOWS: Record<string, string[]> = {
  u_meera: ['u_aarav', 'u_tara', 'u_kabir'],
  u_aarav: ['u_meera', 'u_rohan', 'u_dev'],
  u_rohan: ['u_kabir', 'u_isha'],
  u_isha: ['u_rohan', 'u_meera'],
  u_kabir: ['u_aarav', 'u_dev', 'u_tara'],
  u_ananya: ['u_tara', 'u_meera'],
  u_dev: ['u_kabir', 'u_aarav'],
  u_tara: ['u_ananya', 'u_meera', 'u_kabir'],
};

/** Marks that demo users have on the map. */
export const DEMO_MARKS: Record<string, { placeId: string; status: 'visited' | 'planned' }[]> = {
  u_meera: [
    { placeId: 'coorg', status: 'visited' },
    { placeId: 'ooty', status: 'visited' },
    { placeId: 'jaipur', status: 'visited' },
    { placeId: 'hampi', status: 'visited' },
    { placeId: 'munnar', status: 'planned' },
    { placeId: 'puducherry', status: 'planned' },
    { placeId: 'gokarna', status: 'planned' },
  ],
  u_aarav: [
    { placeId: 'tawang', status: 'visited' },
    { placeId: 'palolem', status: 'visited' },
    { placeId: 'mumbai', status: 'visited' },
    { placeId: 'leh', status: 'planned' },
    { placeId: 'ziro', status: 'planned' },
  ],
  u_rohan: [
    { placeId: 'rishikesh', status: 'visited' },
    { placeId: 'leh', status: 'visited' },
    { placeId: 'delhi', status: 'visited' },
    { placeId: 'hampi', status: 'planned' },
    { placeId: 'varanasi', status: 'planned' },
  ],
  u_isha: [
    { placeId: 'sundarbans', status: 'visited' },
    { placeId: 'shillong', status: 'visited' },
    { placeId: 'kolkata', status: 'visited' },
    { placeId: 'darjeeling', status: 'planned' },
    { placeId: 'ziro', status: 'planned' },
  ],
  u_kabir: [
    { placeId: 'hampi', status: 'visited' },
    { placeId: 'varanasi', status: 'visited' },
    { placeId: 'darjeeling', status: 'visited' },
    { placeId: 'pune', status: 'visited' },
    { placeId: 'udaipur', status: 'planned' },
    { placeId: 'jaisalmer', status: 'planned' },
  ],
  u_ananya: [
    { placeId: 'puducherry', status: 'visited' },
    { placeId: 'rameswaram', status: 'visited' },
    { placeId: 'chennai', status: 'visited' },
    { placeId: 'munnar', status: 'planned' },
    { placeId: 'alleppey', status: 'planned' },
  ],
  u_dev: [
    { placeId: 'jaisalmer', status: 'visited' },
    { placeId: 'udaipur', status: 'visited' },
    { placeId: 'jaipur', status: 'visited' },
    { placeId: 'rannofkutch', status: 'planned' },
    { placeId: 'jodhpur', status: 'planned' },
  ],
  u_tara: [
    { placeId: 'munnar', status: 'visited' },
    { placeId: 'alleppey', status: 'visited' },
    { placeId: 'kochi', status: 'visited' },
    { placeId: 'hampi', status: 'planned' },
    { placeId: 'ooty', status: 'planned' },
  ],
};

const HOUR = 60 * 60 * 1000;
const NOW = Date.now();

function entry(
  id: string,
  authorId: string,
  placeId: string,
  visitedOn: string,
  rating: number,
  cost: number,
  transport: DemoEntry['transport'],
  note: string,
  hoursAgo: number,
  likes: number,
  saves: number,
): DemoEntry {
  return {
    id,
    authorId,
    placeId,
    visitedOn,
    rating,
    cost,
    transport,
    note,
    photos: [],
    visibility: 'public',
    createdAt: NOW - hoursAgo * HOUR,
    likes,
    saves,
  };
}

export const DEMO_ENTRIES: DemoEntry[] = [
  entry('d1', 'u_meera', 'jaipur', '2026-12-19', 4, 9500, 'flight', 'Amber Fort before the tour buses. Pyaaz kachori at Rawat, then a long nap.', 3, 12, 2),
  entry('d2', 'u_meera', 'coorg', '2026-11-14', 5, 6800, 'bike', 'Coffee estates, misty mornings and zero phone signal. Rode from Bengaluru in 4 hours with two chai stops.', 5, 42, 12),
  entry('d3', 'u_dev', 'udaipur', '2026-12-18', 4, 7800, 'train', 'Lake sunset from Amrabi ghat. City Palace is crowded before 11 am.', 8, 15, 3),
  entry('d4', 'u_aarav', 'tawang', '2026-10-02', 5, 24000, 'flight', 'Monastery at 10,000 ft. The drive from Guwahati is long, but the prayer flags at dawn are worth it.', 20, 88, 26),
  entry('d5', 'u_kabir', 'darjeeling', '2026-11-25', 5, 8800, 'train', 'Toy train to Ghum. Kanchenjunga showed up on both mornings, which felt unfair to everyone else.', 30, 51, 14),
  entry('d6', 'u_isha', 'sundarbans', '2026-11-28', 4, 9200, 'train', 'Boat at 6 am. Saw a mangrove deer and the last mangrove stretch before the sea. Carry mosquito repellent.', 40, 31, 9),
  entry('d7', 'u_kabir', 'hampi', '2026-12-06', 5, 4500, 'train', 'Cycled between ruins for two days. Sunset from Matanga Hill is the best free view in India.', 60, 57, 18),
  entry('d8', 'u_tara', 'munnar', '2026-11-20', 4, 5600, 'bus', 'Tea carpet for days. Took the Kolukkumalai jeep at 4 am. Cold, worth it.', 80, 22, 7),
  entry('d9', 'u_rohan', 'rishikesh', '2026-12-10', 4, 5200, 'car', 'Ganga at sunset and a quiet ashram stay. The rafting is busy, but fun.', 95, 48, 11),
  entry('d10', 'u_dev', 'jaisalmer', '2026-11-02', 5, 11500, 'car', 'Desert camp, stars till 2 am. The fort hotel is a maze in the best way.', 120, 66, 24),
  entry('d11', 'u_ananya', 'puducherry', '2026-12-01', 4, 3800, 'bus', 'French quarter walk, filter coffee, and the sea wall at night. Easy weekend from Chennai.', 140, 19, 5),
  entry('d12', 'u_meera', 'ooty', '2026-09-18', 4, 4100, 'bus', 'Toy train was fully booked, but the road up is calm and green.', 180, 27, 6),
  entry('d13', 'u_kabir', 'varanasi', '2026-10-22', 5, 7200, 'train', 'Ghats at 5.30 am. Boats, temple bells, and a warm kachori breakfast after.', 200, 92, 30),
  entry('d14', 'u_aarav', 'palolem', '2026-08-30', 3, 8500, 'flight', 'Monsoon was quiet. Half the shacks were shut, but the beach was ours.', 260, 24, 4),
  entry('d15', 'u_isha', 'shillong', '2026-07-12', 5, 14200, 'flight', 'Living root bridges near Cherrapunji and cold evening music in the cafés.', 300, 37, 10),
  entry('d16', 'u_tara', 'alleppey', '2026-12-15', 4, 6200, 'bus', 'Houseboat for one night. Food on board was home style.', 340, 44, 15),
  entry('d17', 'u_rohan', 'leh', '2026-08-08', 5, 32000, 'bike', 'Manali–Leh highway on a rented Himalayan. Pangong at sunrise. Take two extra days for acclimatisation.', 400, 120, 44),
  entry('d18', 'u_ananya', 'rameswaram', '2026-11-09', 4, 4800, 'train', 'Long stone corridor and the sea on both sides from the bridge.', 450, 21, 6),
];

/** Marks I start with, so the first look shows the diary idea. Clear them from Profile. */
export const DEFAULT_MY_MARKS: { placeId: string; status: 'visited' | 'planned' }[] = [
  { placeId: 'hampi', status: 'visited' },
  { placeId: 'munnar', status: 'visited' },
  { placeId: 'leh', status: 'planned' },
  { placeId: 'udaipur', status: 'planned' },
];

export const DEFAULT_MY_ENTRY = {
  id: 'my-hampi',
  placeId: 'hampi',
  visitedOn: '2026-11-21',
  rating: 5,
  cost: 4500,
  transport: 'train' as const,
  note: 'Two days on a cycle between the ruins. Matanga Hill at sunset, and dosa at the stall near the bus stand. Go before 8 am to have the stone chariot to yourself.',
  photos: [],
  visibility: 'public' as const,
};

export const DEFAULT_FOLLOWS = ['u_meera', 'u_kabir'];
