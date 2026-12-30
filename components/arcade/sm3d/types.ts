export type ChapterId = 'library' | 'escape' | 'kiss' | 'hackathon' | 'finale';
export type Phase = 'title' | 'playing' | 'paused' | 'chapter_clear' | 'gameover' | 'victory';
export type OutfitSet = 'auto' | 'samvitya' | 'traditional' | 'squid';
export type ResolvedFit = Exclude<OutfitSet, 'auto'>;

export const OUTFIT_LABELS: Record<OutfitSet, string> = {
  auto: '✨ Auto Fit',
  samvitya: '🧥 Samvitya Puffers',
  traditional: '🪔 Traditional Fits',
  squid: '🟥 Squid Game Set',
};

export interface ChapterMeta {
  id: ChapterId; num: number; title: string; date: string; emoji: string;
  sticker: string; stickerDesc: string; accent: string; fit: ResolvedFit;
  objective: string; how: string[]; storyBeat: string; photo?: string;
}

export const CHAPTERS: ChapterMeta[] = [
  { id: 'library', num: 1, title: 'Central Library', date: 'Sept 2026', emoji: '📚', sticker: 'Folded Note', stickerDesc: 'Fine: 100 forehead kisses', accent: '#f5b041', fit: 'traditional',
    objective: 'Fill the love meter without getting caught',
    storyBeat: 'We called it a study date. We spent 0% on books and 100% smiling across the desk.',
    how: ['Hold Space (or the Stare button) to steal looks', 'Let go when the librarian says “hm?”, or risk it for ×3', 'E passes a note · Q (or tap a shelf) drops a book as a distraction'] },
  { id: 'escape', num: 2, title: '8 PM Escape', date: 'Daily Mission', emoji: '🚨', sticker: '2 AM Maggi', stickerDesc: 'Outran the 8 PM guards to GB-2', accent: '#ff7096', fit: 'samvitya',
    objective: 'Sneak together to the GB-2 gate',
    storyBeat: 'Guards kicked us out of Open Audi at 8 PM every night — and we just kept finding a longer walk back.',
    how: ['Drag anywhere, WASD or joystick to move; Space to dash', 'Torch beams fill the alert bar; bushes hide you', 'Tap the ground (or Q) to toss a pebble and lure a guard'] },
  { id: 'kiss', num: 3, title: 'Past AB-2', date: 'Aug 22, 2026', emoji: '💋', sticker: 'Aug 22 Spark', stickerDesc: 'Our first sacred kiss under fireflies', accent: '#e082ff', fit: 'traditional',
    objective: 'Move closer, one heartbeat at a time',
    storyBeat: 'Just past AB-2, the whole campus went quiet and time paused for just the two of us.',
    photo: '/photos/recap2026/foodfest-traditional-golden.jpg',
    how: ['Tap anywhere (or Space) as the pink ring meets the gold halo', 'The last beat: hold to lean in, release in the gold zone', 'Move your pointer and the fireflies follow'] },
  { id: 'hackathon', num: 4, title: 'Indore Hackathon', date: 'Nov 2026 · 02:00 AM', emoji: '🏆', sticker: 'Squid Game Cutout', stickerDesc: 'First win + 2 AM Maggi break!', accent: '#4cd9a9', fit: 'squid',
    objective: 'Ship the build: catch commits, dodge bugs',
    storyBeat: 'Fueled by 2:00 AM cheese Maggi and zero sleep — we walked out of Indore with our first trophy.',
    photo: '/photos/recap2026/hackathon-squidgame.jpg',
    how: ['Drag anywhere or use ← → to move, Space to dash', 'Maggi heals and doubles points; chai gives a bug shield', '8 catches in a row pulls everything toward you'] },
  { id: 'finale', num: 5, title: 'Samvitya Finale', date: 'Dec 2026', emoji: '🎡', sticker: 'Doomsday Ticket', stickerDesc: 'Fairy lights, Ferris wheel & Dec 25', accent: '#ffd166', fit: 'samvitya',
    objective: 'Collect the lights of the night',
    storyBeat: 'Under yellow fairy lights and a turning Ferris wheel, I still couldn’t stop looking at you.',
    photo: '/photos/recap2026/samvitya-fairylights-1.jpg',
    how: ['Drag anywhere or use ← → to move, Space to dash', 'Hibiscus doubles points; 8 in a row pulls lights to you', 'Tap the sky to set off fireworks'] },
];

export interface SaveData { bestScore: number; stickers: string[]; }
const SAVE_KEY = 'nush_stolen_minutes_3d_v1';

export function loadSave(): SaveData {
  try {
    const p = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    return { bestScore: typeof p?.bestScore === 'number' ? p.bestScore : 0, stickers: Array.isArray(p?.stickers) ? p.stickers : [] };
  } catch { return { bestScore: 0, stickers: [] }; }
}
export function persistSave(d: SaveData) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(d)); } catch { /* storage unavailable */ }
}
