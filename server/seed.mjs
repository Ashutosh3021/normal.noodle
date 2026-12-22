// Starter content for the SQLite database: demo travellers and their diary pages.
// Demo accounts cannot sign in; they exist so the feed and friends screens are never empty.

const DEMO_USERS = [
  ['u_meera', 'Meera', 'meera_wanders', 'Bengaluru', 12.9716, 77.5946],
  ['u_aarav', 'Aarav', 'aaravontheroad', 'Mumbai', 19.076, 72.8777],
  ['u_rohan', 'Rohan', 'rohanroams', 'Delhi', 28.6139, 77.209],
  ['u_isha', 'Isha', 'isha.east', 'Kolkata', 22.5726, 88.3639],
  ['u_kabir', 'Kabir', 'kabir_by_train', 'Pune', 18.5204, 73.8567],
  ['u_ananya', 'Ananya', 'ananya_south', 'Chennai', 13.0827, 80.2707],
  ['u_dev', 'Dev', 'dev_in_desert', 'Jaipur', 26.9124, 75.7873],
  ['u_tara', 'Tara', 'tara.backwaters', 'Kochi', 9.9312, 76.2673],
];

const DEMO_FOLLOWS = {
  u_meera: ['u_aarav', 'u_tara', 'u_kabir'],
  u_aarav: ['u_meera', 'u_rohan', 'u_dev'],
  u_rohan: ['u_kabir', 'u_isha'],
  u_isha: ['u_rohan', 'u_meera'],
  u_kabir: ['u_aarav', 'u_dev', 'u_tara'],
  u_ananya: ['u_tara', 'u_meera'],
  u_dev: ['u_kabir', 'u_aarav'],
  u_tara: ['u_ananya', 'u_meera', 'u_kabir'],
};

const DEMO_MARKS = {
  u_meera: [['coorg', 'visited'], ['ooty', 'visited'], ['jaipur', 'visited'], ['hampi', 'visited'], ['munnar', 'planned'], ['puducherry', 'planned'], ['gokarna', 'planned']],
  u_aarav: [['tawang', 'visited'], ['palolem', 'visited'], ['mumbai', 'visited'], ['leh', 'planned'], ['ziro', 'planned']],
  u_rohan: [['rishikesh', 'visited'], ['leh', 'visited'], ['delhi', 'visited'], ['hampi', 'planned'], ['varanasi', 'planned']],
  u_isha: [['sundarbans', 'visited'], ['shillong', 'visited'], ['kolkata', 'visited'], ['darjeeling', 'planned'], ['ziro', 'planned']],
  u_kabir: [['hampi', 'visited'], ['varanasi', 'visited'], ['darjeeling', 'visited'], ['pune', 'visited'], ['udaipur', 'planned'], ['jaisalmer', 'planned']],
  u_ananya: [['puducherry', 'visited'], ['rameswaram', 'visited'], ['chennai', 'visited'], ['munnar', 'planned'], ['alleppey', 'planned']],
  u_dev: [['jaisalmer', 'visited'], ['udaipur', 'visited'], ['jaipur', 'visited'], ['rannofkutch', 'planned'], ['jodhpur', 'planned']],
  u_tara: [['munnar', 'visited'], ['alleppey', 'visited'], ['kochi', 'visited'], ['hampi', 'planned'], ['ooty', 'planned']],
};

// id, author, place, visitedOn, rating, cost, transport, note, hoursAgo, baseLikes, baseSaves
const DEMO_ENTRIES = [
  ['d1', 'u_meera', 'jaipur', '2026-12-19', 4, 9500, 'flight', 'Amber Fort before the tour buses. Pyaaz kachori at Rawat, then a long nap.', 3, 12, 2],
  ['d2', 'u_meera', 'coorg', '2026-11-14', 5, 6800, 'bike', 'Coffee estates, misty mornings and zero phone signal. Rode from Bengaluru in 4 hours with two chai stops.', 5, 42, 12],
  ['d3', 'u_dev', 'udaipur', '2026-12-18', 4, 7800, 'train', 'Lake sunset from Amrabi ghat. City Palace is crowded before 11 am.', 8, 15, 3],
  ['d4', 'u_aarav', 'tawang', '2026-10-02', 5, 24000, 'flight', 'Monastery at 10,000 ft. The drive from Guwahati is long, but the prayer flags at dawn are worth it.', 20, 88, 26],
  ['d5', 'u_kabir', 'darjeeling', '2026-11-25', 5, 8800, 'train', 'Toy train to Ghum. Kanchenjunga showed up on both mornings, which felt unfair to everyone else.', 30, 51, 14],
  ['d6', 'u_isha', 'sundarbans', '2026-11-28', 4, 9200, 'train', 'Boat at 6 am. Saw a mangrove deer and the last mangrove stretch before the sea. Carry mosquito repellent.', 40, 31, 9],
  ['d7', 'u_kabir', 'hampi', '2026-12-06', 5, 4500, 'train', 'Cycled between ruins for two days. Sunset from Matanga Hill is the best free view in India.', 60, 57, 18],
  ['d8', 'u_tara', 'munnar', '2026-11-20', 4, 5600, 'bus', 'Tea carpet for days. Took the Kolukkumalai jeep at 4 am. Cold, worth it.', 80, 22, 7],
  ['d9', 'u_rohan', 'rishikesh', '2026-12-10', 4, 5200, 'car', 'Ganga at sunset and a quiet ashram stay. The rafting is busy, but fun.', 95, 48, 11],
  ['d10', 'u_dev', 'jaisalmer', '2026-11-02', 5, 11500, 'car', 'Desert camp, stars till 2 am. The fort hotel is a maze in the best way.', 120, 66, 24],
  ['d11', 'u_ananya', 'puducherry', '2026-12-01', 4, 3800, 'bus', 'French quarter walk, filter coffee, and the sea wall at night. Easy weekend from Chennai.', 140, 19, 5],
  ['d12', 'u_meera', 'ooty', '2026-09-18', 4, 4100, 'bus', 'Toy train was fully booked, but the road up is calm and green.', 180, 27, 6],
  ['d13', 'u_kabir', 'varanasi', '2026-10-22', 5, 7200, 'train', 'Ghats at 5.30 am. Boats, temple bells, and a warm kachori breakfast after.', 200, 92, 30],
  ['d14', 'u_aarav', 'palolem', '2026-08-30', 3, 8500, 'flight', 'Monsoon was quiet. Half the shacks were shut, but the beach was ours.', 260, 24, 4],
  ['d15', 'u_isha', 'shillong', '2026-07-12', 5, 14200, 'flight', 'Living root bridges near Cherrapunji and cold evening music in the cafés.', 300, 37, 10],
  ['d16', 'u_tara', 'alleppey', '2026-12-15', 4, 6200, 'bus', 'Houseboat for one night. Food on board was home style.', 340, 44, 15],
  ['d17', 'u_rohan', 'leh', '2026-08-08', 5, 32000, 'bike', 'Manali–Leh highway on a rented Himalayan. Pangong at sunrise. Take two extra days for acclimatisation.', 400, 120, 44],
  ['d18', 'u_ananya', 'rameswaram', '2026-11-09', 4, 4800, 'train', 'Long stone corridor and the sea on both sides from the bridge.', 450, 21, 6],
];

export function seedDatabase(db, places) {
  const count = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  if (count > 0) return;
  const now = Date.now();
  const insertPlace = db.prepare(
    'INSERT INTO places (id, name, state, category, lat, lng) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING',
  );
  for (const p of places) insertPlace.run(p.id, p.name, p.state ?? null, p.category ?? null, p.lat, p.lng);

  db.exec('BEGIN');
  try {
    const insertUser = db.prepare(
      `INSERT INTO users (id, email, username, display_name, password_hash, password_salt, home_place_id, home_label, home_lat, home_lng, is_demo, created_at)
       VALUES (?, NULL, ?, ?, NULL, NULL, NULL, ?, ?, ?, 1, ?)`,
    );
    for (const [id, name, username, homeLabel, lat, lng] of DEMO_USERS) {
      insertUser.run(id, username, name, homeLabel, lat, lng, now);
    }
    const insertMark = db.prepare('INSERT OR IGNORE INTO marks (user_id, place_id, status, created_at) VALUES (?, ?, ?, ?)');
    let t = now - 30 * 24 * 3600_000;
    for (const [userId, list] of Object.entries(DEMO_MARKS)) {
      for (const [placeId, status] of list) {
        insertMark.run(userId, placeId, status, t);
        t += 600_000;
      }
    }
    const insertFollow = db.prepare('INSERT OR IGNORE INTO follows (follower_id, followee_id, created_at) VALUES (?, ?, ?)');
    for (const [follower, list] of Object.entries(DEMO_FOLLOWS)) {
      for (const followee of list) insertFollow.run(follower, followee, now);
    }
    const insertEntry = db.prepare(
      `INSERT INTO entries (id, user_id, place_id, visited_on, rating, cost, transport, note, visibility, photos, created_at, base_likes, base_saves)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'public', '[]', ?, ?, ?)`,
    );
    for (const [id, author, placeId, visitedOn, rating, cost, transport, note, hoursAgo, likes, saves] of DEMO_ENTRIES) {
      insertEntry.run(id, author, placeId, visitedOn, rating, cost, transport, note, now - hoursAgo * 3600_000, likes, saves);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
