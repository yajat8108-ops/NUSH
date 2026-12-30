/* ---------- Memory Cottage Data: Our Path, Daily Jar, Quiz, Letters & Jigsaw Frames ---------- */
const COTTAGE_STONES = [
  { id: 'first_chat', label: 'First Chat', date: 'June 2026', emoji: '💬', mood: 'Origin', bg: 'linear-gradient(135deg,#ffd6e7,#fff1c9)', text: 'A simple message turned into hours of non-stop talking, smiling at our screens, and feeling like we had known each other forever.' },
  { id: 'day16', label: 'Day 16 Card', date: 'July 8, 2026', emoji: '💌', mood: 'Keepsake', img: '/photos/card.jpg', bg: 'linear-gradient(135deg,#ffe5ec,#f3d5ff)', text: 'The handmade Day 16 love card — honest words on paper that you kept tucked away safely.' },
  { id: 'month1', label: 'Month 1 Site', date: 'July 22, 2026', emoji: '🌙', mood: 'Milestone', bg: 'linear-gradient(135deg,#d8e2ff,#f7d9ff)', text: 'Our very first anniversary website with floating 3D hearts, letters, and a promise to keep building little worlds for you.' },
  { id: 'gfday', label: 'GF Day Tape', date: 'Aug 1, 2026', emoji: '📼', mood: 'Scrapbook', bg: 'linear-gradient(135deg,#ffe0b5,#ffd6e0)', text: 'A retro VHS scrapbook tape capturing every candid smile, laugh, and inside joke.' },
  { id: 'escape', label: '8 PM Escape', date: 'Aug 22, 2026', emoji: '🚨', mood: 'Core Chaos', bg: 'linear-gradient(135deg,#d0c4ff,#ffb8c9)', text: 'Getting chased by Open Audi guards, laughing too loud on campus, and our unforgettable first real kiss the very same night.' },
  { id: 'library', label: 'Library Dates', date: 'Sept 2026', emoji: '📚', mood: '0% Studying', bg: 'linear-gradient(135deg,#e2f0cb,#fff1c9)', text: '0% studying, 100% staring across the table, passing notes, and deleting music apps just to hear your voice.' },
  { id: 'hackathon', label: 'Hackathon Win', date: 'Nov 2026', emoji: '🏆', mood: 'Victory', img: '/photos/recap2026/hackathon-squidgame.jpg', bg: 'linear-gradient(135deg,#c9f2c7,#d8e2ff)', text: 'Winning our very first hackathon together at Acropolis Institute in Indore — plus the iconic Squid Game cutout.' },
  { id: 'doomsday', label: 'First Outing', date: 'Dec 25, 2026', emoji: '🎬', mood: 'Solo Date', img: '/photos/recap2026/samvitya-fairylights-2.jpg', bg: 'linear-gradient(135deg,#ffdfba,#ffb3c6)', text: 'Just the two of us stepping out together for Avengers: Doomsday — closing out 2026 with my favorite person.' },
];

const COTTAGE_JAR_NOTES = [
  { id: 'j1', text: 'You make even the quietest days feel warm and bright.' },
  { id: 'j2', text: 'Thank you for every late-night call that turned into morning.' },
  { id: 'j3', text: 'Reminder: drink some water, smile, and know I am proud of you.' },
  { id: 'j4', text: 'My favorite sound is still your laugh when you try not to laugh.' },
  { id: 'j5', text: 'Whenever you feel overwhelmed, picture us sitting on the porch of this little cottage.' },
  { id: 'j6', text: '2 AM Maggi tastes ten times better when we are talking about nothing and everything.' },
  { id: 'j7', text: 'You are my calm, my chaos, and my favorite place to return to.' },
  { id: 'j8', text: 'Even miles apart, we are always under the exact same sky.' },
  { id: 'j9', text: 'I would choose to build a thousand silly games just to see you grin once.' },
  { id: 'j10', text: 'Your smile is still my absolute favorite notification.' },
  { id: 'j11', text: 'Whenever you need a hug, count to three — I am already sending the tightest one.' },
  { id: 'j12', text: 'Here is to every memory behind us and every little house we have yet to build.' },
];

const COTTAGE_QUIZ = [
  { q: 'Best late-night snack together?', opts: ['2 AM Maggi', 'Ice cream', 'Chocolate', 'Chai & biscuits'] },
  { q: 'Favorite kind of date?', opts: ['Movie outing', 'Library sitting', 'Long evening walk', 'All-night call'] },
  { q: 'Who gets ready slower?', opts: ['Nush (5 mins × 6)', 'Yajat', 'Both equally'] },
  { q: 'Our anthem song?', opts: ['Haareya', 'Perfect', 'Cozy lo-fi', 'Your voice!'] },
  { q: 'Best vibe for our dream cottage?', opts: ['Golden hour', 'Cozy rainy night', 'Sunny morning', 'Starry dusk'] },
  { q: 'First thing we do in the cottage?', opts: ['Make Maggi', 'Play Haareya', 'Sit on the porch', 'Open the Memory Jar'] },
];

const COTTAGE_LETTERS = [
  { id: 'l_now', title: 'For Right Now', unlockDate: '2026-01-01', emoji: '💗', body: 'If you are reading this, I hope you know how deeply loved you are. Every room in Marzipan Vale is just a tiny thank-you for being my home.' },
  { id: 'l_newyear', title: 'Happy New Year 2027', unlockDate: '2027-01-01', emoji: '🎆', body: 'A brand new year with you! May 2027 bring more wins, more sunsets, zero guard chases (okay maybe one), and endless laughs together.' },
  { id: 'l_valentine', title: 'Valentine’s Letter', unlockDate: '2027-02-14', emoji: '🌹', body: 'Happy Valentine’s Day, Nush. Every tiny note in this jar and every song on this little piano is yours.' },
  { id: 'l_oneyear', title: 'Our 1-Year Anniversary', unlockDate: '2027-06-22', emoji: '💍', body: 'One whole year of us! From Day 16 cards and apology calculators to this glowing little cottage — I still pick you every single day.' },
];

const COTTAGE_FRAMES = [
  { id: 'f1', title: 'The First Card', img: '/photos/card.jpg', story: 'Day 16 — the handwritten card that started our keepsake shelf.' },
  { id: 'f2', title: 'Hackathon Victory', img: '/photos/recap2026/hackathon-squidgame.jpg', story: 'Acropolis Institute, Indore — our first hackathon win together!' },
  { id: 'f3', title: 'Food Fest Golden Hour', img: '/photos/recap2026/foodfest-traditional-golden.jpg', story: 'Traditional fits, warm light, and the happiest smiles.' },
  { id: 'f4', title: 'Samvitya Fairy Lights', img: '/photos/recap2026/samvitya-fairylights-2.jpg', story: 'Dancing under warm yellow lights and forgetting the whole crowd.' },
];

// Short Haareya repeat-after-me melody phrases
const COTTAGE_SONG_ROUNDS = [
  ['E5', 'E5', 'B4', 'A4'],
  ['E5', 'E5', 'B4', 'A4', 'G4', 'A4'],
  ['E5', 'E5', 'B4', 'A4', 'G4', 'A4', 'B4', 'G4'],
  ['F#4', 'F#4', 'G4', 'F#4', 'D4', 'E4', 'B4', 'A4'],
];
