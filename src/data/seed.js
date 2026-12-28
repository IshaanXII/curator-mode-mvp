// Seed data for the Curator Mode prototype.
// Track metadata is used for demonstration only. All audio previews in /public/audio
// are original synthesized loops created for this academic prototype.

export const USERS = [
  { id: 'aisha', name: 'Aisha', fullName: 'Aisha Verma', role: 'MSc student · Delhi', initial: 'A', color: '#F4A261', plan: 'Premium', demo: true },
  { id: 'mohit', name: 'Mohit', fullName: 'Mohit Bansal', role: 'Product designer · Gurugram', initial: 'M', color: '#4EA8DE', plan: 'Premium', demo: true },
  { id: 'priya', name: 'Priya', fullName: 'Priya Nair', role: 'Doctor · Noida', initial: 'P', color: '#E76F9A', plan: 'Premium', demo: true },
  { id: 'surbhi', name: 'Surbhi', fullName: 'Surbhi Jain', role: 'Primary teacher · Ghaziabad', initial: 'S', color: '#F2C14E', plan: 'Premium Family', demo: true },
  { id: 'danish', name: 'Danish', fullName: 'Danish Qureshi', role: 'Cycling club organiser · Faridabad', initial: 'D', color: '#5CC8A1', plan: 'Premium', demo: true },
  { id: 'tushar', name: 'Tushar', fullName: 'Tushar Rawat', role: 'Student & radio co-host · Delhi', initial: 'T', color: '#B388EB', plan: 'Free', demo: true },
  { id: 'arjun', name: 'Arjun', fullName: 'Arjun Mehta', role: 'Partner', initial: 'A', color: '#7FB7BE', plan: 'Premium', demo: false },
];

export const USER_BY_ID = Object.fromEntries(USERS.map((u) => [u.id, u]));

export const SONGS = [
  { id: 't1', title: 'Dreams', artist: 'Fleetwood Mac', album: 'Rumours', duration: 257, year: 1977, genre: 'Classic Rock', audio: 'warm_groove', art: ['#f6c453', '#22443a'] },
  { id: 't2', title: 'Everybody Wants to Rule the World', artist: 'Tears for Fears', album: 'Songs from the Big Chair', duration: 251, year: 1985, genre: 'New Wave', audio: 'synth_nights', art: ['#4cc9f0', '#1d3557'] },
  { id: 't3', title: 'Good Days', artist: 'SZA', album: 'Good Days', duration: 279, year: 2020, genre: 'R&B', audio: 'dreamy_pop', art: ['#b8f2e6', '#3a5a40'] },
  { id: 't4', title: 'Lovely Day', artist: 'Bill Withers', album: 'Menagerie', duration: 254, year: 1977, genre: 'Soul', audio: 'warm_groove', art: ['#ffb703', '#fb8500'] },
  { id: 't5', title: 'This Must Be the Place', artist: 'Talking Heads', album: 'Speaking in Tongues', duration: 296, year: 1983, genre: 'Art Pop', audio: 'indie_sun', art: ['#9d8189', '#2b2d42'] },
  { id: 't6', title: 'Epic', artist: 'Faith No More', album: 'The Real Thing', duration: 294, year: 1989, genre: 'Alt Metal', explicit: true, audio: 'anthem_rock', art: ['#8338ec', '#1a1a2e'] },
  { id: 't7', title: 'September', artist: 'Earth, Wind & Fire', album: 'The Best of Earth, Wind & Fire, Vol. 1', duration: 215, year: 1978, genre: 'Disco Funk', audio: 'party_funk', art: ['#ffd166', '#d62828'] },
  { id: 't8', title: 'Kesariya', artist: 'Arijit Singh & Pritam', album: 'Brahmastra', duration: 268, year: 2022, genre: 'Bollywood', audio: 'desi_warm', art: ['#ffafcc', '#6d597a'] },
  { id: 't9', title: 'Sunflower', artist: 'Post Malone & Swae Lee', album: 'Spider-Man: Into the Spider-Verse', duration: 158, year: 2018, genre: 'Hip-Hop', explicit: true, audio: 'lofi_study', art: ['#f4d35e', '#3d405b'] },
  { id: 't10', title: 'Heat Waves', artist: 'Glass Animals', album: 'Dreamland', duration: 238, year: 2020, genre: 'Indie Pop', audio: 'dreamy_pop', art: ['#ff8fab', '#3c096c'] },
  { id: 't11', title: 'Night Changes', artist: 'One Direction', album: 'FOUR', duration: 226, year: 2014, genre: 'Pop', audio: 'romance_piano', art: ['#90e0ef', '#023e8a'] },
  { id: 't12', title: 'Pehla Nasha', artist: 'Udit Narayan & Sadhana Sargam', album: 'Jo Jeeta Wohi Sikandar', duration: 261, year: 1992, genre: 'Bollywood', audio: 'romance_piano', art: ['#ffe5ec', '#c9184a'] },
  { id: 't13', title: 'Blinding Lights', artist: 'The Weeknd', album: 'After Hours', duration: 200, year: 2019, genre: 'Synth-Pop', audio: 'synth_nights', art: ['#ff006e', '#1b263b'] },
  { id: 't14', title: 'Baarishein', artist: 'Anuv Jain', album: 'Baarishein', duration: 203, year: 2019, genre: 'Indie Hindi', audio: 'lofi_study', art: ['#a8dadc', '#457b9d'] },
  { id: 't15', title: 'Levitating', artist: 'Dua Lipa', album: 'Future Nostalgia', duration: 203, year: 2020, genre: 'Dance Pop', audio: 'party_funk', art: ['#f72585', '#4361ee'] },
  { id: 't16', title: 'Uptown Funk', artist: 'Mark Ronson ft. Bruno Mars', album: 'Uptown Special', duration: 270, year: 2014, genre: 'Funk Pop', audio: 'party_funk', art: ['#ffbe0b', '#3a0ca3'] },
  { id: 't17', title: 'Chaiyya Chaiyya', artist: 'Sukhwinder Singh & Sapna Awasthi', album: 'Dil Se', duration: 412, year: 1998, genre: 'Bollywood', audio: 'desi_warm', art: ['#f4a261', '#264653'] },
  { id: 't18', title: 'Bohemian Rhapsody', artist: 'Queen', album: 'A Night at the Opera', duration: 355, year: 1975, genre: 'Classic Rock', audio: 'anthem_rock', art: ['#e9c46a', '#1d3557'] },
  { id: 't19', title: 'As It Was', artist: 'Harry Styles', album: "Harry's House", duration: 167, year: 2022, genre: 'Pop', audio: 'indie_sun', art: ['#ffcad4', '#5e548e'] },
  { id: 't20', title: 'Kun Faya Kun', artist: 'A.R. Rahman, Javed Ali & Mohit Chauhan', album: 'Rockstar', duration: 474, year: 2011, genre: 'Sufi', audio: 'desi_warm', art: ['#bde0fe', '#3a5a40'] },
  { id: 't21', title: 'Eye of the Tiger', artist: 'Survivor', album: 'Eye of the Tiger', duration: 245, year: 1982, genre: 'Rock Anthem', audio: 'anthem_rock', art: ['#ffb703', '#023047'] },
  { id: 't22', title: 'Titanium', artist: 'David Guetta ft. Sia', album: 'Nothing but the Beat', duration: 245, year: 2011, genre: 'EDM', audio: 'synth_nights', art: ['#8ecae6', '#023047'] },
  { id: 't23', title: 'Stronger', artist: 'Kanye West', album: 'Graduation', duration: 311, year: 2007, genre: 'Hip-Hop', explicit: true, audio: 'radio_morning', art: ['#c77dff', '#240046'] },
  { id: 't24', title: 'Tera Yaar Hoon Main', artist: 'Arijit Singh', album: 'Sonu Ke Titu Ki Sweety', duration: 264, year: 2018, genre: 'Bollywood', audio: 'romance_piano', art: ['#ffd6a5', '#9d4edd'] },
  { id: 't25', title: 'Ride', artist: 'Twenty One Pilots', album: 'Blurryface', duration: 214, year: 2015, genre: 'Alt Pop', audio: 'anthem_rock', art: ['#ff9f1c', '#2b2d42'] },
  { id: 't26', title: 'Dancing Queen', artist: 'ABBA', album: 'Arrival', duration: 231, year: 1976, genre: 'Disco', audio: 'party_funk', art: ['#ffd166', '#118ab2'] },
  { id: 't27', title: 'Channa Mereya', artist: 'Arijit Singh', album: 'Ae Dil Hai Mushkil', duration: 289, year: 2016, genre: 'Bollywood', audio: 'desi_warm', art: ['#cdb4db', '#4a4e69'] },
  { id: 't28', title: 'Here Comes the Sun', artist: 'The Beatles', album: 'Abbey Road', duration: 185, year: 1969, genre: 'Classic Rock', audio: 'indie_sun', art: ['#ffe066', '#2a9d8f'] },
  { id: 't29', title: 'Shape of You', artist: 'Ed Sheeran', album: '÷ (Divide)', duration: 233, year: 2017, genre: 'Pop', audio: 'warm_groove', art: ['#a8dadc', '#1d3557'] },
  { id: 't30', title: 'Naatu Naatu', artist: 'M.M. Keeravani, Rahul Sipligunj & Kaala Bhairava', album: 'RRR', duration: 215, year: 2022, genre: 'Telugu Cinema', audio: 'desi_warm', art: ['#f77f00', '#6a040f'] },
  { id: 't31', title: 'Anti-Hero', artist: 'Taylor Swift', album: 'Midnights', duration: 200, year: 2022, genre: 'Pop', audio: 'dreamy_pop', art: ['#c9ada7', '#22223b'] },
  { id: 't32', title: 'Tum Hi Ho', artist: 'Arijit Singh', album: 'Aashiqui 2', duration: 262, year: 2013, genre: 'Bollywood', audio: 'romance_piano', art: ['#b8c0ff', '#3d348b'] },
];

export const SONG_BY_ID = Object.fromEntries(SONGS.map((s) => [s.id, s]));

const now = Date.now();
const hoursAgo = (h) => new Date(now - h * 3600 * 1000).toISOString();
const daysAgo = (d) => hoursAgo(d * 24);
const minsAgo = (m) => new Date(now - m * 60 * 1000).toISOString();

let _id = 0;
export const uid = (prefix = 'id') => `${prefix}_${Date.now().toString(36)}_${(++_id).toString(36)}`;

function track(songId, addedBy, when, extra = {}) {
  return { songId, addedBy, addedAt: when, viaReview: false, ...extra };
}

export const COVER_INFO = {
  'flat-4': { a: '#F4A261', b: '#2A9D8F', c: '#E76F51', motif: 'sunset' },
  matchday: { a: '#1DB954', b: '#0B3D2E', c: '#B7FF5A', motif: 'pitch' },
  us: { a: '#FF8FAB', b: '#9D4EDD', c: '#FFC6FF', motif: 'heart' },
  'family-party': { a: '#FFBE0B', b: '#D62828', c: '#8338EC', motif: 'marigold' },
  'sunday-ride': { a: '#48CAE4', b: '#023E8A', c: '#FFB703', motif: 'ride' },
  'du-show': { a: '#7B2CBF', b: '#240046', c: '#FF9E00', motif: 'radio' },
};

export function createInitialState() {
  return {
    currentUserId: 'aisha',
    activeTab: {},
    playlists: [
      {
        id: 'flat-4',
        title: 'Flat 4',
        description: 'Dinner, dishes, Sunday slow mornings. The flat’s soundtrack — minus the 8-bit remixes.',
        ownerId: 'aisha',
        collaboratorIds: ['mohit', 'priya', 'danish'],
        collaboratorCount: 4,
        reviewEnabled: true,
        tracks: [
          track('t3', 'aisha', daysAgo(28)),
          track('t4', 'mohit', daysAgo(21)),
          track('t7', 'priya', daysAgo(17)),
          track('t8', 'aisha', daysAgo(14)),
          track('t14', 'mohit', daysAgo(10), { viaReview: true, suggestionId: 's5' }),
          track('t9', 'danish', daysAgo(8)),
          track('t10', 'priya', daysAgo(6)),
          track('t11', 'aisha', daysAgo(4)),
          track('t12', 'mohit', daysAgo(2)),
        ],
      },
      {
        id: 'matchday',
        title: 'Matchday',
        description: 'Warm-up songs for the Sunday football squad. Loud, fast, no ballads.',
        ownerId: 'mohit',
        collaboratorIds: ['aisha', 'danish', 'tushar', 'priya'],
        collaboratorCount: 14,
        reviewEnabled: false,
        tracks: [
          track('t21', 'mohit', daysAgo(40)),
          track('t23', 'mohit', daysAgo(33)),
          track('t22', 'aisha', daysAgo(25)),
          track('t16', 'danish', daysAgo(19)),
          track('t25', 'tushar', daysAgo(12)),
          track('t29', 'priya', daysAgo(8)),
          track('t7', 'mohit', daysAgo(5)),
          track('t18', 'danish', daysAgo(2)),
        ],
      },
      {
        id: 'us',
        title: 'Us',
        description: 'Two cities, one playlist. Songs that feel like a message at 1 a.m.',
        ownerId: 'priya',
        collaboratorIds: ['arjun'],
        collaboratorCount: 2,
        reviewEnabled: false,
        tracks: [
          track('t32', 'priya', daysAgo(60)),
          track('t12', 'arjun', daysAgo(52)),
          track('t11', 'priya', daysAgo(44)),
          track('t8', 'arjun', daysAgo(31)),
          track('t27', 'priya', daysAgo(22)),
          track('t24', 'arjun', daysAgo(15)),
          track('t14', 'priya', daysAgo(9)),
          track('t20', 'arjun', daysAgo(3)),
        ],
      },
      {
        id: 'family-party',
        title: 'Big Fat Family Party',
        description: 'Three generations, one dance floor. If it’s on here, it has to work for everyone.',
        ownerId: 'surbhi',
        collaboratorIds: ['aisha', 'mohit', 'danish', 'tushar', 'priya'],
        collaboratorCount: 30,
        reviewEnabled: true,
        tracks: [
          track('t7', 'surbhi', daysAgo(60)),
          track('t26', 'surbhi', daysAgo(55)),
          track('t17', 'aisha', daysAgo(48)),
          track('t30', 'danish', daysAgo(40)),
          track('t8', 'priya', daysAgo(35)),
          track('t16', 'mohit', daysAgo(28)),
          track('t29', 'tushar', daysAgo(24)),
          track('t15', 'aisha', daysAgo(19)),
          track('t28', 'priya', daysAgo(13)),
          track('t4', 'surbhi', daysAgo(9)),
        ],
      },
      {
        id: 'sunday-ride',
        title: 'Sunday Ride',
        description: '5:30 a.m. pedals, empty roads, sunrise by kilometre twelve.',
        ownerId: 'danish',
        collaboratorIds: ['aisha', 'mohit', 'tushar', 'priya'],
        collaboratorCount: 22,
        reviewEnabled: false,
        tracks: [
          track('t10', 'danish', daysAgo(50)),
          track('t13', 'mohit', daysAgo(35)),
          track('t22', 'aisha', daysAgo(26)),
          track('t21', 'danish', daysAgo(20)),
          track('t23', 'tushar', daysAgo(14)),
          track('t25', 'danish', daysAgo(8)),
          track('t9', 'aisha', daysAgo(5)),
          track('t19', 'priya', daysAgo(2)),
        ],
      },
      {
        id: 'du-show',
        title: 'DU Show Prep',
        description: 'Campus radio warm-up tracks and interview stings for Thursday’s show.',
        ownerId: 'tushar',
        collaboratorIds: ['aisha', 'mohit', 'priya'],
        collaboratorCount: 6,
        reviewEnabled: false,
        tracks: [
          track('t3', 'tushar', daysAgo(12)),
          track('t1', 'aisha', daysAgo(9)),
          track('t5', 'mohit', daysAgo(7)),
          track('t2', 'tushar', daysAgo(4)),
          track('t7', 'priya', daysAgo(3)),
          track('t4', 'tushar', daysAgo(1)),
        ],
      },
    ],
    suggestions: [
      { id: 's1', playlistId: 'flat-4', songId: 't1', suggestedBy: 'mohit', createdAt: hoursAgo(2), status: 'pending', decidedBy: null, decidedAt: null },
      { id: 's2', playlistId: 'flat-4', songId: 't5', suggestedBy: 'danish', createdAt: hoursAgo(5), status: 'pending', decidedBy: null, decidedAt: null },
      { id: 's3', playlistId: 'flat-4', songId: 't2', suggestedBy: 'priya', createdAt: hoursAgo(26), status: 'pending', decidedBy: null, decidedAt: null },
      { id: 's4', playlistId: 'flat-4', songId: 't13', suggestedBy: 'mohit', createdAt: daysAgo(2), status: 'declined', decidedBy: 'aisha', decidedAt: daysAgo(2) },
      { id: 's5', playlistId: 'flat-4', songId: 't14', suggestedBy: 'mohit', createdAt: daysAgo(10), status: 'approved', decidedBy: 'aisha', decidedAt: daysAgo(10) },
      { id: 's6', playlistId: 'family-party', songId: 't7', suggestedBy: 'aisha', createdAt: hoursAgo(3), status: 'pending', decidedBy: null, decidedAt: null },
      { id: 's7', playlistId: 'family-party', songId: 't16', suggestedBy: 'danish', createdAt: hoursAgo(6), status: 'pending', decidedBy: null, decidedAt: null },
      { id: 's8', playlistId: 'family-party', songId: 't29', suggestedBy: 'priya', createdAt: hoursAgo(27), status: 'pending', decidedBy: null, decidedAt: null },
      { id: 's9', playlistId: 'family-party', songId: 't30', suggestedBy: 'tushar', createdAt: daysAgo(2), status: 'pending', decidedBy: null, decidedAt: null },
    ],
    notifications: [
      {
        id: 'n1',
        userId: 'aisha',
        type: 'digest',
        playlistId: 'flat-4',
        title: '3 songs are waiting in Flat 4',
        body: 'Review before tonight’s dinner.',
        createdAt: hoursAgo(2),
        read: false,
      },
      {
        id: 'n2',
        userId: 'mohit',
        type: 'suggestion_sent',
        playlistId: 'flat-4',
        suggestionId: 's1',
        title: 'Your suggestion is in',
        body: 'Aisha will review “Dreams”. We’ll tell you when it’s decided.',
        createdAt: hoursAgo(2),
        read: false,
      },
      {
        id: 'n3',
        userId: 'priya',
        type: 'suggestion_sent',
        playlistId: 'flat-4',
        suggestionId: 's3',
        title: 'Your suggestion is in',
        body: 'Aisha will review “Everybody Wants to Rule the World”. We’ll tell you when it’s decided.',
        createdAt: hoursAgo(26),
        read: false,
      },
      {
        id: 'n4',
        userId: 'mohit',
        type: 'decision_approved',
        playlistId: 'flat-4',
        suggestionId: 's5',
        title: 'Added to Flat 4',
        body: '“Baarishein” is now in the playlist. Nice one.',
        createdAt: daysAgo(10),
        read: true,
      },
      {
        id: 'n5',
        userId: 'mohit',
        type: 'decision_declined',
        playlistId: 'flat-4',
        suggestionId: 's4',
        title: 'Not added this time',
        body: 'Aisha didn’t add “Blinding Lights” to Flat 4. You can suggest another.',
        createdAt: daysAgo(2),
        read: true,
      },
      {
        id: 'n6',
        userId: 'surbhi',
        type: 'digest',
        playlistId: 'family-party',
        title: '4 songs are waiting in Big Fat Family Party',
        body: 'Clear the queue before the weekend.',
        createdAt: hoursAgo(3),
        read: false,
      },
      {
        id: 'n7',
        userId: 'danish',
        type: 'suggestion_sent',
        playlistId: 'family-party',
        suggestionId: 's7',
        title: 'Your suggestion is in',
        body: 'Surbhi will review “Uptown Funk”. We’ll tell you when it’s decided.',
        createdAt: hoursAgo(6),
        read: false,
      },
    ],
    events: [
      { id: 'e1', ts: daysAgo(2), userId: 'aisha', name: 'suggestion_declined', meta: { playlistId: 'flat-4', suggestionId: 's4' } },
      { id: 'e2', ts: daysAgo(10), userId: 'aisha', name: 'suggestion_approved', meta: { playlistId: 'flat-4', suggestionId: 's5' } },
    ],
    feedback: [],
    recentlyAddedSuggestionIds: [],
  };
}

export function fmtDuration(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function timeAgo(iso) {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}
