import type { Place } from '../types';

/** Hand-picked places in India. Used for instant search, demo data, and offline use. */
export const PLACES: Place[] = [
  { id: 'hampi', name: 'Hampi', state: 'Karnataka', category: 'heritage', lat: 15.335, lng: 76.462 },
  { id: 'leh', name: 'Leh', state: 'Ladakh', category: 'mountains', lat: 34.1526, lng: 77.5771 },
  { id: 'tawang', name: 'Tawang', state: 'Arunachal Pradesh', category: 'mountains', lat: 27.586, lng: 91.859 },
  { id: 'panaji', name: 'Panaji', state: 'Goa', category: 'beach', lat: 15.4909, lng: 73.8278 },
  { id: 'palolem', name: 'Palolem', state: 'Goa', category: 'beach', lat: 15.01, lng: 74.0233 },
  { id: 'jaipur', name: 'Jaipur', state: 'Rajasthan', category: 'city', lat: 26.9124, lng: 75.7873 },
  { id: 'udaipur', name: 'Udaipur', state: 'Rajasthan', category: 'city', lat: 24.5854, lng: 73.7125 },
  { id: 'jaisalmer', name: 'Jaisalmer', state: 'Rajasthan', category: 'desert', lat: 26.9157, lng: 70.9083 },
  { id: 'pushkar', name: 'Pushkar', state: 'Rajasthan', category: 'heritage', lat: 26.4897, lng: 74.5511 },
  { id: 'jodhpur', name: 'Jodhpur', state: 'Rajasthan', category: 'city', lat: 26.2389, lng: 73.0243 },
  { id: 'mountabu', name: 'Mount Abu', state: 'Rajasthan', category: 'hills', lat: 24.5926, lng: 72.7156 },
  { id: 'ranthambore', name: 'Ranthambore', state: 'Rajasthan', category: 'nature', lat: 26.0173, lng: 76.5026 },
  { id: 'varanasi', name: 'Varanasi', state: 'Uttar Pradesh', category: 'heritage', lat: 25.3176, lng: 82.9739 },
  { id: 'agra', name: 'Agra', state: 'Uttar Pradesh', category: 'heritage', lat: 27.1767, lng: 78.0081 },
  { id: 'rishikesh', name: 'Rishikesh', state: 'Uttarakhand', category: 'mountains', lat: 30.0869, lng: 78.2676 },
  { id: 'nainital', name: 'Nainital', state: 'Uttarakhand', category: 'hills', lat: 29.3803, lng: 79.4636 },
  { id: 'mussoorie', name: 'Mussoorie', state: 'Uttarakhand', category: 'hills', lat: 30.4598, lng: 78.0644 },
  { id: 'manali', name: 'Manali', state: 'Himachal Pradesh', category: 'mountains', lat: 32.2432, lng: 77.1892 },
  { id: 'shimla', name: 'Shimla', state: 'Himachal Pradesh', category: 'hills', lat: 31.1048, lng: 77.1734 },
  { id: 'dharamshala', name: 'Dharamshala', state: 'Himachal Pradesh', category: 'mountains', lat: 32.219, lng: 76.3234 },
  { id: 'kaza', name: 'Kaza', state: 'Himachal Pradesh', category: 'mountains', lat: 32.2267, lng: 78.0715 },
  { id: 'amritsar', name: 'Amritsar', state: 'Punjab', category: 'heritage', lat: 31.634, lng: 74.8723 },
  { id: 'delhi', name: 'Delhi', state: 'Delhi', category: 'city', lat: 28.6139, lng: 77.209 },
  { id: 'mumbai', name: 'Mumbai', state: 'Maharashtra', category: 'city', lat: 19.076, lng: 72.8777 },
  { id: 'lonavala', name: 'Lonavala', state: 'Maharashtra', category: 'hills', lat: 18.7557, lng: 73.4091 },
  { id: 'pune', name: 'Pune', state: 'Maharashtra', category: 'city', lat: 18.5204, lng: 73.8567 },
  { id: 'ajanta', name: 'Ajanta Caves', state: 'Maharashtra', category: 'heritage', lat: 20.5529, lng: 75.7009 },
  { id: 'ellora', name: 'Ellora Caves', state: 'Maharashtra', category: 'heritage', lat: 20.0269, lng: 75.1794 },
  { id: 'gokarna', name: 'Gokarna', state: 'Karnataka', category: 'beach', lat: 14.5479, lng: 74.3188 },
  { id: 'coorg', name: 'Coorg', state: 'Karnataka', category: 'hills', lat: 12.3375, lng: 75.8069 },
  { id: 'mysuru', name: 'Mysuru', state: 'Karnataka', category: 'heritage', lat: 12.2958, lng: 76.6394 },
  { id: 'bengaluru', name: 'Bengaluru', state: 'Karnataka', category: 'city', lat: 12.9716, lng: 77.5946 },
  { id: 'munnar', name: 'Munnar', state: 'Kerala', category: 'hills', lat: 10.0889, lng: 77.0595 },
  { id: 'alleppey', name: 'Alleppey', state: 'Kerala', category: 'backwaters', lat: 9.4981, lng: 76.3388 },
  { id: 'kochi', name: 'Kochi', state: 'Kerala', category: 'city', lat: 9.9312, lng: 76.2673 },
  { id: 'ooty', name: 'Ooty', state: 'Tamil Nadu', category: 'hills', lat: 11.4102, lng: 76.695 },
  { id: 'kodaikanal', name: 'Kodaikanal', state: 'Tamil Nadu', category: 'hills', lat: 10.2381, lng: 77.4892 },
  { id: 'madurai', name: 'Madurai', state: 'Tamil Nadu', category: 'heritage', lat: 9.9252, lng: 78.1198 },
  { id: 'mahabalipuram', name: 'Mahabalipuram', state: 'Tamil Nadu', category: 'heritage', lat: 12.6269, lng: 80.1927 },
  { id: 'puducherry', name: 'Puducherry', state: 'Puducherry', category: 'beach', lat: 11.9416, lng: 79.8083 },
  { id: 'rameswaram', name: 'Rameswaram', state: 'Tamil Nadu', category: 'heritage', lat: 9.2876, lng: 79.3129 },
  { id: 'kanyakumari', name: 'Kanyakumari', state: 'Tamil Nadu', category: 'coast', lat: 8.0883, lng: 77.5385 },
  { id: 'chennai', name: 'Chennai', state: 'Tamil Nadu', category: 'city', lat: 13.0827, lng: 80.2707 },
  { id: 'darjeeling', name: 'Darjeeling', state: 'West Bengal', category: 'hills', lat: 27.036, lng: 88.2627 },
  { id: 'kolkata', name: 'Kolkata', state: 'West Bengal', category: 'city', lat: 22.5726, lng: 88.3639 },
  { id: 'sundarbans', name: 'Sundarbans', state: 'West Bengal', category: 'nature', lat: 21.9497, lng: 88.9 },
  { id: 'gangtok', name: 'Gangtok', state: 'Sikkim', category: 'mountains', lat: 27.3389, lng: 88.6065 },
  { id: 'shillong', name: 'Shillong', state: 'Meghalaya', category: 'hills', lat: 25.5788, lng: 91.8933 },
  { id: 'cherrapunji', name: 'Cherrapunji', state: 'Meghalaya', category: 'nature', lat: 25.2841, lng: 91.7233 },
  { id: 'kaziranga', name: 'Kaziranga', state: 'Assam', category: 'nature', lat: 26.5775, lng: 93.1711 },
  { id: 'ziro', name: 'Ziro Valley', state: 'Arunachal Pradesh', category: 'hills', lat: 27.544, lng: 93.835 },
  { id: 'puri', name: 'Puri', state: 'Odisha', category: 'beach', lat: 19.8135, lng: 85.8312 },
  { id: 'konark', name: 'Konark', state: 'Odisha', category: 'heritage', lat: 19.8876, lng: 86.0945 },
  { id: 'khajuraho', name: 'Khajuraho', state: 'Madhya Pradesh', category: 'heritage', lat: 24.8318, lng: 79.9199 },
  { id: 'orchha', name: 'Orchha', state: 'Madhya Pradesh', category: 'heritage', lat: 25.351, lng: 78.639 },
  { id: 'pachmarhi', name: 'Pachmarhi', state: 'Madhya Pradesh', category: 'hills', lat: 22.4676, lng: 78.4336 },
  { id: 'bodhgaya', name: 'Bodh Gaya', state: 'Bihar', category: 'heritage', lat: 24.6961, lng: 84.9911 },
  { id: 'nalanda', name: 'Nalanda', state: 'Bihar', category: 'heritage', lat: 25.1358, lng: 85.4444 },
  { id: 'portblair', name: 'Port Blair', state: 'Andaman', category: 'beach', lat: 11.6234, lng: 92.7265 },
  { id: 'rannofkutch', name: 'Rann of Kutch', state: 'Gujarat', category: 'desert', lat: 23.8524, lng: 69.7337 },
  { id: 'gir', name: 'Gir', state: 'Gujarat', category: 'nature', lat: 21.1246, lng: 70.797 },
  { id: 'ahmedabad', name: 'Ahmedabad', state: 'Gujarat', category: 'city', lat: 23.0225, lng: 72.5714 },
];

export const PLACE_BY_ID: Record<string, Place> = Object.fromEntries(PLACES.map((p) => [p.id, p]));

export function searchCatalog(query: string, limit = 5): Place[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const starts: Place[] = [];
  const contains: Place[] = [];
  for (const p of PLACES) {
    const name = p.name.toLowerCase();
    const state = (p.state ?? '').toLowerCase();
    if (name.startsWith(q)) starts.push(p);
    else if (name.includes(q) || state.includes(q)) contains.push(p);
  }
  return [...starts, ...contains].slice(0, limit);
}
