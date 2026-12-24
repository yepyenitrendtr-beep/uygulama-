export type Difficulty = 'easy' | 'medium' | 'hard' | 'master';

export type GameMode = 'sealed' | 'classic' | 'diagonal';

export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

export type BridgeType = 'sum10' | 'consecutive' | 'parity';

export type StonePalette = 'travertine' | 'iznik' | 'emerald' | 'obsidian';

export interface SealBridge {
  id: string;
  r1: number;
  c1: number;
  r2: number;
  c2: number;
  type: BridgeType;
}

export interface CellCoord {
  r: number;
  c: number;
}

export interface HistoryEntry {
  board: number[][];
  notes: number[][][];
}

export interface SmartHint {
  tier: 1 | 2 | 3;
  target: CellCoord;
  value: number;
  title: string;
  explanation: string;
  highlightCells: CellCoord[];
  highlightBridgeId?: string;
}

export interface PuzzleData {
  id: string;
  mode: GameMode;
  difficulty: Difficulty;
  dateKey?: string;
  initial: number[][];
  solution: number[][];
  bridges: SealBridge[];
}

export interface SavedGame {
  puzzle: PuzzleData;
  board: number[][];
  notes: number[][][];
  mistakes: number;
  maxMistakes: number;
  hintsUsed: number;
  elapsedSeconds: number;
  score: number;
  chiselEnergy: number;
  lockedCells: string[];
  crackedBridgeIds: string[];
  isDaily: boolean;
  savedAt: number;
}

export interface DifficultyRecord {
  played: number;
  won: number;
  bestSeconds: number | null;
}

export interface PlayerStats {
  totalPlayed: number;
  totalWon: number;
  currentStreak: number;
  bestStreak: number;
  totalBridgesCracked: number;
  totalScore: number;
  dailyCompletedDates: string[];
  byDifficulty: Record<Difficulty, DifficultyRecord>;
}

export interface UserSettings {
  theme: 'light' | 'dark';
  palette: StonePalette;
  soundEnabled: boolean;
  autoEraseNotes: boolean;
  highlightSameDigits: boolean;
  highlightMistakes: boolean;
  zenMode: boolean;
}

export const DIFFICULTY_META: Record<
  Difficulty,
  { label: string; clues: number; multiplier: number; maxMistakes: number }
> = {
  easy: { label: 'Başlangıç', clues: 42, multiplier: 1, maxMistakes: 5 },
  medium: { label: 'Orta', clues: 35, multiplier: 1.5, maxMistakes: 4 },
  hard: { label: 'Usta', clues: 29, multiplier: 2.2, maxMistakes: 3 },
  master: { label: 'Mimar', clues: 25, multiplier: 3.0, maxMistakes: 3 },
};

export const MODE_META: Record<
  GameMode,
  { label: string; shortDesc: string; ruleSummary: string }
> = {
  sealed: {
    label: 'Mühürlü',
    shortDesc: 'Pirinç köprülerle bağlı özgün mantık modu',
    ruleSummary:
      'Klasik 1-9 kurallarına ek olarak iki kare arasındaki pirinç mühürlere uyun: 10 (toplamı 10), Δ (ardışık sayılar), = (ikisi de tek veya ikisi de çift).',
  },
  classic: {
    label: 'Klasik',
    shortDesc: 'Saf 9×9 mimari Sudoku deneyimi',
    ruleSummary:
      'Her satır, her sütun ve her 3×3 taş blok 1’den 9’a kadar tüm rakamları tam olarak bir kez içermelidir.',
  },
  diagonal: {
    label: 'Ayna Çapraz',
    shortDesc: 'Çapraz eksenli ve mühürlü çift meydan okuma',
    ruleSummary:
      'Klasik kurallara ve mühür köprülerine ek olarak iki ana köşegen eksen de 1’den 9’a tüm rakamları eksiksiz içermelidir.',
  },
};

export const BRIDGE_META: Record<
  BridgeType,
  { symbol: string; label: string; rule: string }
> = {
  sum10: {
    symbol: '10',
    label: 'Tamamlayıcı',
    rule: 'İki karenin toplamı 10 olmalıdır',
  },
  consecutive: {
    symbol: 'Δ',
    label: 'Ardışık',
    rule: 'İki sayı arasındaki fark 1 olmalıdır',
  },
  parity: {
    symbol: '=',
    label: 'Eşit Parite',
    rule: 'İki sayı da tek ya da ikisi de çift olmalıdır',
  },
};
