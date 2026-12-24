import { PlayerStats, SavedGame, UserSettings } from '../types/game';

const SAVED_GAME_KEY = 'kilittas_saved_game_v1';
const STATS_KEY = 'kilittas_stats_v1';
const SETTINGS_KEY = 'kilittas_settings_v1';

export const DEFAULT_STATS: PlayerStats = {
  totalPlayed: 0,
  totalWon: 0,
  currentStreak: 0,
  bestStreak: 0,
  totalBridgesCracked: 0,
  totalScore: 0,
  dailyCompletedDates: [],
  byDifficulty: {
    easy: { played: 0, won: 0, bestSeconds: null },
    medium: { played: 0, won: 0, bestSeconds: null },
    hard: { played: 0, won: 0, bestSeconds: null },
    master: { played: 0, won: 0, bestSeconds: null },
  },
};

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'light',
  palette: 'travertine',
  soundEnabled: true,
  autoEraseNotes: true,
  highlightSameDigits: true,
  highlightMistakes: true,
  zenMode: false,
};

export function loadSavedGame(): SavedGame | null {
  try {
    const raw = localStorage.getItem(SAVED_GAME_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedGame;
    if (!parsed?.puzzle?.initial || !parsed?.board) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveGame(game: SavedGame | null): void {
  try {
    if (!game) {
      localStorage.removeItem(SAVED_GAME_KEY);
      return;
    }
    localStorage.setItem(SAVED_GAME_KEY, JSON.stringify(game));
  } catch {
    // ignore storage quota errors
  }
}

export function loadStats(): PlayerStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return { ...DEFAULT_STATS };
    const parsed = JSON.parse(raw) as Partial<PlayerStats>;
    return {
      ...DEFAULT_STATS,
      ...parsed,
      byDifficulty: {
        ...DEFAULT_STATS.byDifficulty,
        ...(parsed.byDifficulty ?? {}),
      },
    };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

export function saveStats(stats: PlayerStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      return { ...DEFAULT_SETTINGS, theme: prefersDark ? 'dark' : 'light' };
    }
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<UserSettings>) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}
