export interface GameOption {
  label: string;
  category: 'sports' | 'esports' | 'other';
}

export const GAMES: GameOption[] = [
  // Sports — common at Indian university level
  { label: 'Cricket', category: 'sports' },
  { label: 'Football', category: 'sports' },
  { label: 'Basketball', category: 'sports' },
  { label: 'Volleyball', category: 'sports' },
  { label: 'Badminton', category: 'sports' },
  { label: 'Table Tennis', category: 'sports' },
  { label: 'Tennis', category: 'sports' },
  { label: 'Hockey', category: 'sports' },
  { label: 'Kabaddi', category: 'sports' },
  { label: 'Kho-Kho', category: 'sports' },
  { label: 'Chess', category: 'sports' },
  { label: 'Carrom', category: 'sports' },
  { label: 'Throwball', category: 'sports' },
  { label: 'Athletics', category: 'sports' },
  { label: 'Swimming', category: 'sports' },
  { label: 'Boxing', category: 'sports' },
  { label: 'Wrestling', category: 'sports' },
  { label: 'Weightlifting', category: 'sports' },
  { label: 'Cycling', category: 'sports' },
  { label: 'Archery', category: 'sports' },
  // Esports
  { label: 'BGMI', category: 'esports' },
  { label: 'Valorant', category: 'esports' },
  { label: 'Counter-Strike 2', category: 'esports' },
  { label: 'Free Fire', category: 'esports' },
  { label: 'Call of Duty: Mobile', category: 'esports' },
  { label: 'EA FC (FIFA)', category: 'esports' },
  { label: 'Rocket League', category: 'esports' },
  { label: 'League of Legends', category: 'esports' },
  { label: 'Dota 2', category: 'esports' },
  { label: 'Mobile Legends', category: 'esports' },
  { label: 'Clash Royale', category: 'esports' },
  { label: 'PUBG Mobile', category: 'esports' },
  { label: 'Apex Legends', category: 'esports' },
  { label: 'Street Fighter 6', category: 'esports' },
  { label: 'Tekken 8', category: 'esports' },
  { label: 'Minecraft', category: 'esports' },
  // Other
  { label: 'Other', category: 'other' },
];

export const GAME_LABELS = GAMES.map(g => g.label);
