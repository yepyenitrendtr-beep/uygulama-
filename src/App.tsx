import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Eraser,
  Lightbulb,
  Moon,
  Pause,
  Pencil,
  Play,
  Settings,
  Sun,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GameOverModal, InfoModal, VictoryModal } from './components/Modals';
import { OfflineBanner } from './components/OfflineBanner';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SudokuBoard } from './components/SudokuBoard';
import {
  checkBridgeStatus,
  cloneBoard,
  cloneNotes,
  computeSmartHint,
  countDigitsOnBoard,
  createEmptyNotes,
  formatTime,
  generatePuzzle,
  getCompletedUnits,
  getTodayKey,
  isBoardSolved,
} from './engine/sudokuEngine';
import {
  BRIDGE_META,
  CellCoord,
  DIFFICULTY_META,
  Difficulty,
  GameMode,
  GamePhase,
  HistoryEntry,
  MODE_META,
  PlayerStats,
  PuzzleData,
  SavedGame,
  SealBridge,
  SmartHint,
  UserSettings,
} from './types/game';
import { soundEngine } from './utils/audio';
import {
  DEFAULT_STATS,
  loadSavedGame,
  loadSettings,
  loadStats,
  saveGame,
  saveSettings,
  saveStats,
} from './utils/storage';

const STUDIO_LIGHT_SRC = '/src/assets/images/kilittas_studio_light_1798114348213.jpg';
const STUDIO_DARK_SRC = '/src/assets/images/kilittas_studio_dark_1798114348616.jpg';

const SIMPLE_DIFFICULTIES: { id: Difficulty; label: string }[] = [
  { id: 'easy', label: 'Kolay' },
  { id: 'medium', label: 'Orta' },
  { id: 'hard', label: 'Zor' },
];

export default function App() {
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [stats, setStats] = useState<PlayerStats>(() => loadStats());
  const [savedGame, setSavedGame] = useState<SavedGame | null>(() => loadSavedGame());

  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [selectedMode, setSelectedMode] = useState<GameMode>('sealed');
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('medium');

  const [puzzle, setPuzzle] = useState<PuzzleData | null>(null);
  const [board, setBoard] = useState<number[][]>([]);
  const [notes, setNotes] = useState<number[][][]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [selected, setSelected] = useState<CellCoord | null>(null);

  const [notesMode, setNotesMode] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [maxMistakes, setMaxMistakes] = useState(4);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [score, setScore] = useState(0);
  const [isDaily, setIsDaily] = useState(false);

  const [lockedCells, setLockedCells] = useState<Set<string>>(() => new Set());
  const [crackedBridgeIds, setCrackedBridgeIds] = useState<Set<string>>(() => new Set());
  const [completedUnitKeys, setCompletedUnitKeys] = useState<Set<string>>(() => new Set());
  const [flashingCells, setFlashingCells] = useState<Set<string>>(() => new Set());
  const [errorCell, setErrorCell] = useState<string | null>(null);

  const [activeHint, setActiveHint] = useState<SmartHint | null>(null);
  const [bridgeCallout, setBridgeCallout] = useState<SealBridge | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [infoModalTab, setInfoModalTab] = useState<'rules' | 'stats' | 'settings' | null>(null);
  const [heroImgError, setHeroImgError] = useState(false);

  const toastTimerRef = useRef<number | null>(null);
  const todayKey = useMemo(() => getTodayKey(), []);
  const isDailyDoneToday = stats.dailyCompletedDates.includes(todayKey);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', settings.theme === 'dark' ? '#0B1120' : '#F7F8FA');
    }
    saveSettings(settings);
    setHeroImgError(false);
  }, [settings]);

  useEffect(() => {
    soundEngine.setEnabled(settings.soundEnabled);
  }, [settings.soundEnabled]);

  useEffect(() => {
    saveStats(stats);
  }, [stats]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (!puzzle || (phase !== 'PLAYING' && phase !== 'PAUSED')) return;
    const payload: SavedGame = {
      puzzle,
      board,
      notes,
      mistakes,
      maxMistakes,
      hintsUsed,
      elapsedSeconds,
      score,
      chiselEnergy: 0,
      lockedCells: Array.from(lockedCells),
      crackedBridgeIds: Array.from(crackedBridgeIds),
      isDaily,
      savedAt: Date.now(),
    };
    saveGame(payload);
    setSavedGame(payload);
  }, [
    puzzle,
    board,
    notes,
    mistakes,
    maxMistakes,
    hintsUsed,
    elapsedSeconds,
    score,
    lockedCells,
    crackedBridgeIds,
    isDaily,
    phase,
  ]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2200);
  }, []);

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const startNewGame = useCallback(
    (mode: GameMode, difficulty: Difficulty, daily = false) => {
      const nextPuzzle = generatePuzzle(
        difficulty,
        mode,
        daily ? { dateKey: todayKey } : undefined
      );
      setPuzzle(nextPuzzle);
      setBoard(cloneBoard(nextPuzzle.initial));
      setNotes(createEmptyNotes());
      setHistory([]);
      setSelected({ r: 4, c: 4 });
      setNotesMode(false);
      setMistakes(0);
      setMaxMistakes(DIFFICULTY_META[difficulty].maxMistakes);
      setHintsUsed(0);
      setElapsedSeconds(0);
      setScore(0);
      setIsDaily(daily);
      setLockedCells(new Set());
      setCrackedBridgeIds(new Set());
      setCompletedUnitKeys(new Set());
      setFlashingCells(new Set());
      setActiveHint(null);
      setBridgeCallout(null);
      setPhase('PLAYING');

      setStats((prev) => ({
        ...prev,
        totalPlayed: prev.totalPlayed + 1,
        byDifficulty: {
          ...prev.byDifficulty,
          [difficulty]: {
            ...prev.byDifficulty[difficulty],
            played: prev.byDifficulty[difficulty].played + 1,
          },
        },
      }));
      soundEngine.playTap();
    },
    [todayKey]
  );

  const resumeSavedGame = useCallback(() => {
    if (!savedGame) return;
    setPuzzle(savedGame.puzzle);
    setBoard(cloneBoard(savedGame.board));
    setNotes(cloneNotes(savedGame.notes));
    setHistory([]);
    setSelected({ r: 4, c: 4 });
    setNotesMode(false);
    setMistakes(savedGame.mistakes);
    setMaxMistakes(savedGame.maxMistakes);
    setHintsUsed(savedGame.hintsUsed);
    setElapsedSeconds(savedGame.elapsedSeconds);
    setScore(savedGame.score);
    setIsDaily(savedGame.isDaily);
    setLockedCells(new Set(savedGame.lockedCells ?? []));
    setCrackedBridgeIds(new Set(savedGame.crackedBridgeIds ?? []));
    const units = getCompletedUnits(
      savedGame.board,
      savedGame.puzzle.solution,
      savedGame.puzzle.mode === 'diagonal'
    );
    const unitKeys = new Set<string>();
    units.rows.forEach((r) => unitKeys.add(`r-${r}`));
    units.cols.forEach((c) => unitKeys.add(`c-${c}`));
    units.boxes.forEach((b) => unitKeys.add(`b-${b}`));
    if (units.mainDiag) unitKeys.add('d-main');
    if (units.antiDiag) unitKeys.add('d-anti');
    setCompletedUnitKeys(unitKeys);
    setActiveHint(null);
    setBridgeCallout(null);
    setPhase('PLAYING');
    soundEngine.playTap();
  }, [savedGame]);

  const finalizeSolvedBoard = useCallback(
    (nextCrackedSize: number, nextScore: number) => {
      if (!puzzle) return;
      const mult = DIFFICULTY_META[puzzle.difficulty].multiplier;
      const timeBonus = Math.max(0, Math.round((600 - elapsedSeconds) * mult));
      const finalScore = nextScore + timeBonus + Math.round(300 * mult);
      setScore(finalScore);
      saveGame(null);
      setSavedGame(null);

      setStats((prev) => {
        const prevDiff = prev.byDifficulty[puzzle.difficulty];
        const nextStreak = prev.currentStreak + 1;
        const nextDaily =
          isDaily && !prev.dailyCompletedDates.includes(todayKey)
            ? [...prev.dailyCompletedDates, todayKey]
            : prev.dailyCompletedDates;

        return {
          totalPlayed: prev.totalPlayed,
          totalWon: prev.totalWon + 1,
          currentStreak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
          totalBridgesCracked: prev.totalBridgesCracked + nextCrackedSize,
          totalScore: prev.totalScore + finalScore,
          dailyCompletedDates: nextDaily,
          byDifficulty: {
            ...prev.byDifficulty,
            [puzzle.difficulty]: {
              ...prevDiff,
              won: prevDiff.won + 1,
              bestSeconds:
                prevDiff.bestSeconds === null
                  ? elapsedSeconds
                  : Math.min(prevDiff.bestSeconds, elapsedSeconds),
            },
          },
        };
      });

      setPhase('VICTORY');
      soundEngine.playVictory();
    },
    [puzzle, elapsedSeconds, isDaily, todayKey]
  );

  const handleDigitInput = useCallback(
    (digit: number) => {
      if (phase !== 'PLAYING' || !puzzle || !selected) return;
      const { r, c } = selected;
      if (puzzle.initial[r][c] !== 0) return;

      if (notesMode) {
        if (board[r][c] !== 0) return;
        setHistory((prev) => [
          ...prev.slice(-29),
          { board: cloneBoard(board), notes: cloneNotes(notes) },
        ]);
        const nextNotes = cloneNotes(notes);
        const list = nextNotes[r][c];
        const idx = list.indexOf(digit);
        if (idx >= 0) list.splice(idx, 1);
        else {
          list.push(digit);
          list.sort((a, b) => a - b);
        }
        setNotes(nextNotes);
        soundEngine.playNote();
        return;
      }

      if (board[r][c] === digit) return;

      setHistory((prev) => [
        ...prev.slice(-29),
        { board: cloneBoard(board), notes: cloneNotes(notes) },
      ]);

      const nextBoard = cloneBoard(board);
      const nextNotes = cloneNotes(notes);
      nextBoard[r][c] = digit;
      nextNotes[r][c] = [];
      setActiveHint(null);

      if (digit !== puzzle.solution[r][c]) {
        setBoard(nextBoard);
        setNotes(nextNotes);
        setErrorCell(`${r},${c}`);
        window.setTimeout(() => setErrorCell(null), 260);
        soundEngine.playError();

        if (!settings.zenMode) {
          const nextMistakes = mistakes + 1;
          setMistakes(nextMistakes);
          if (nextMistakes >= maxMistakes) {
            setStats((prev) => ({ ...prev, currentStreak: 0 }));
            saveGame(null);
            setSavedGame(null);
            setPhase('GAME_OVER');
          }
        }
        return;
      }

      if (settings.autoEraseNotes) {
        const br = Math.floor(r / 3) * 3;
        const bc = Math.floor(c / 3) * 3;
        for (let i = 0; i < 9; i++) {
          nextNotes[r][i] = nextNotes[r][i].filter((v) => v !== digit);
          nextNotes[i][c] = nextNotes[i][c].filter((v) => v !== digit);
        }
        for (let rr = br; rr < br + 3; rr++) {
          for (let cc = bc; cc < bc + 3; cc++) {
            nextNotes[rr][cc] = nextNotes[rr][cc].filter((v) => v !== digit);
          }
        }
      }

      setBoard(nextBoard);
      setNotes(nextNotes);

      const mult = DIFFICULTY_META[puzzle.difficulty].multiplier;
      let earned = Math.round(50 * mult);
      let newBridgeCount = 0;

      const nextCracked = new Set(crackedBridgeIds);
      puzzle.bridges.forEach((bridge) => {
        if (
          !nextCracked.has(bridge.id) &&
          checkBridgeStatus(nextBoard, bridge) === 'satisfied'
        ) {
          nextCracked.add(bridge.id);
          newBridgeCount++;
          earned += Math.round(120 * mult);
        }
      });

      if (newBridgeCount > 0) {
        setCrackedBridgeIds(nextCracked);
        showToast(newBridgeCount === 1 ? 'Mühür tamamlandı' : `${newBridgeCount} mühür tamamlandı`);
        soundEngine.playBridgeSeal();
      } else {
        soundEngine.playPlace();
      }

      const units = getCompletedUnits(
        nextBoard,
        puzzle.solution,
        puzzle.mode === 'diagonal'
      );
      const nextUnitKeys = new Set(completedUnitKeys);
      const flash = new Set<string>();
      const nextLocked = new Set(lockedCells);
      let unitBonusCount = 0;

      const markUnit = (coords: CellCoord[], unitKey: string) => {
        if (nextUnitKeys.has(unitKey)) return;
        nextUnitKeys.add(unitKey);
        unitBonusCount++;
        coords.forEach(({ r: rr, c: cc }) => {
          const k = `${rr},${cc}`;
          flash.add(k);
          nextLocked.add(k);
        });
      };

      units.rows.forEach((rr) =>
        markUnit(
          Array.from({ length: 9 }, (_, cc) => ({ r: rr, c: cc })),
          `r-${rr}`
        )
      );
      units.cols.forEach((cc) =>
        markUnit(
          Array.from({ length: 9 }, (_, rr) => ({ r: rr, c: cc })),
          `c-${cc}`
        )
      );
      units.boxes.forEach((b) => {
        const br = Math.floor(b / 3) * 3;
        const bc = (b % 3) * 3;
        const cells: CellCoord[] = [];
        for (let rr = br; rr < br + 3; rr++) {
          for (let cc = bc; cc < bc + 3; cc++) cells.push({ r: rr, c: cc });
        }
        markUnit(cells, `b-${b}`);
      });
      if (units.mainDiag) {
        markUnit(
          Array.from({ length: 9 }, (_, i) => ({ r: i, c: i })),
          'd-main'
        );
      }
      if (units.antiDiag) {
        markUnit(
          Array.from({ length: 9 }, (_, i) => ({ r: i, c: 8 - i })),
          'd-anti'
        );
      }

      if (unitBonusCount > 0) {
        setCompletedUnitKeys(nextUnitKeys);
        setLockedCells(nextLocked);
        setFlashingCells(flash);
        window.setTimeout(() => setFlashingCells(new Set()), 500);
        earned += Math.round(150 * unitBonusCount * mult);
        soundEngine.playUnitComplete();
      }

      const nextScore = score + earned;
      setScore(nextScore);

      if (isBoardSolved(nextBoard, puzzle.solution)) {
        finalizeSolvedBoard(nextCracked.size, nextScore);
      }
    },
    [
      phase,
      puzzle,
      selected,
      notesMode,
      board,
      notes,
      mistakes,
      maxMistakes,
      settings.zenMode,
      settings.autoEraseNotes,
      crackedBridgeIds,
      completedUnitKeys,
      lockedCells,
      score,
      showToast,
      finalizeSolvedBoard,
    ]
  );

  const handleErase = useCallback(() => {
    if (phase !== 'PLAYING' || !puzzle || !selected) return;
    const { r, c } = selected;
    if (puzzle.initial[r][c] !== 0) return;
    if (board[r][c] === 0 && notes[r][c].length === 0) return;

    setHistory((prev) => [
      ...prev.slice(-29),
      { board: cloneBoard(board), notes: cloneNotes(notes) },
    ]);
    const nextBoard = cloneBoard(board);
    const nextNotes = cloneNotes(notes);
    nextBoard[r][c] = 0;
    nextNotes[r][c] = [];
    setBoard(nextBoard);
    setNotes(nextNotes);
    soundEngine.playErase();
  }, [phase, puzzle, selected, board, notes]);

  const handleUndo = useCallback(() => {
    if (phase !== 'PLAYING' || history.length === 0) return;
    const last = history[history.length - 1];
    setBoard(last.board);
    setNotes(last.notes);
    setHistory((prev) => prev.slice(0, -1));
    setActiveHint(null);
    soundEngine.playTap();
  }, [phase, history]);

  const handleSmartHint = useCallback(() => {
    if (phase !== 'PLAYING' || !puzzle) return;
    if (activeHint) {
      const { r, c } = activeHint.target;
      setSelected({ r, c });
      if (notesMode) setNotesMode(false);
      const nextBoard = cloneBoard(board);
      nextBoard[r][c] = activeHint.value;
      const nextNotes = cloneNotes(notes);
      nextNotes[r][c] = [];
      setHistory((prev) => [
        ...prev.slice(-29),
        { board: cloneBoard(board), notes: cloneNotes(notes) },
      ]);
      setBoard(nextBoard);
      setNotes(nextNotes);
      setHintsUsed((h) => h + 1);
      setActiveHint(null);

      const nextCracked = new Set(crackedBridgeIds);
      puzzle.bridges.forEach((bridge) => {
        if (
          !nextCracked.has(bridge.id) &&
          checkBridgeStatus(nextBoard, bridge) === 'satisfied'
        ) {
          nextCracked.add(bridge.id);
        }
      });
      setCrackedBridgeIds(nextCracked);
      soundEngine.playPlace();

      if (isBoardSolved(nextBoard, puzzle.solution)) {
        finalizeSolvedBoard(nextCracked.size, score);
      }
      return;
    }

    const hint = computeSmartHint(board, puzzle, selected);
    if (!hint) return;
    setSelected(hint.target);
    setActiveHint(hint);
    setHintsUsed((h) => h + 1);
    soundEngine.playBridgeSeal();
  }, [
    phase,
    puzzle,
    activeHint,
    board,
    notes,
    selected,
    notesMode,
    crackedBridgeIds,
    score,
    finalizeSolvedBoard,
  ]);

  useEffect(() => {
    if (phase !== 'PLAYING' || infoModalTab) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key >= '1' && e.key <= '9') {
        e.preventDefault();
        handleDigitInput(Number(e.key));
        return;
      }
      if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        e.preventDefault();
        handleErase();
        return;
      }
      if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setNotesMode((v) => !v);
        soundEngine.playTap();
        return;
      }
      if (e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
        return;
      }
      if (e.key.toLowerCase() === 'h') {
        e.preventDefault();
        handleSmartHint();
        return;
      }
      if (!selected) return;
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelected({ r: (selected.r + 8) % 9, c: selected.c });
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelected({ r: (selected.r + 1) % 9, c: selected.c });
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSelected({ r: selected.r, c: (selected.c + 8) % 9 });
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSelected({ r: selected.r, c: (selected.c + 1) % 9 });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, infoModalTab, selected, handleDigitInput, handleErase, handleUndo, handleSmartHint]);

  const digitCounts = useMemo(
    () => (board.length === 9 ? countDigitsOnBoard(board) : {}),
    [board]
  );

  const heroSrc = settings.theme === 'dark' ? STUDIO_DARK_SRC : STUDIO_LIGHT_SRC;

  // =========================================================================
  // MINIMALIST STUDIO TITLE SCREEN
  // =========================================================================
  if (phase === 'TITLE_MENU') {
    return (
      <div className="min-h-screen flex flex-col bg-[#F7F8FA] dark:bg-[#0B1120] text-slate-900 dark:text-slate-50 transition-colors">
        {/* Clean single-row top bar */}
        <header className="w-full max-w-6xl mx-auto flex items-center justify-between gap-6 px-5 sm:px-10 h-16 pt-safe">
          <span className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0">
            KilitTaş
          </span>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setInfoModalTab('stats')}
              aria-label="İstatistikler"
              className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
            >
              <Trophy className="w-[18px] h-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => setInfoModalTab('settings')}
              aria-label="Ayarlar"
              className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
            >
              <Settings className="w-[18px] h-[18px]" />
            </button>
            <button
              type="button"
              onClick={() =>
                updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
              }
              aria-label="Tema değiştir"
              className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
            >
              {settings.theme === 'dark' ? (
                <Sun className="w-[18px] h-[18px]" />
              ) : (
                <Moon className="w-[18px] h-[18px]" />
              )}
            </button>
            <PWAInstallButton compact />
          </div>
        </header>

        {/* Airy 2-column gallery hero */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-10 py-6 sm:py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left: Clean title, 3-level selector, 1 dominant CTA */}
          <div className="lg:col-span-5 order-2 lg:order-1 space-y-8">
            <div className="space-y-3">
              <h1 className="font-display text-[clamp(2.6rem,5.4vw,4.25rem)] leading-[1.03] font-semibold tracking-tight text-slate-900 dark:text-slate-50 [text-wrap:balance]">
                KilitTaş
              </h1>
              <p className="text-base sm:text-lg text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed">
                Pirinç mühürlerle zenginleştirilmiş sade ve özgün Sudoku.
              </p>
            </div>

            {/* Minimal mode switch */}
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80">
                {(['sealed', 'classic', 'diagonal'] as GameMode[]).map((mode) => {
                  const active = selectedMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        setSelectedMode(mode);
                        soundEngine.playTap();
                      }}
                      className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-50 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {MODE_META[mode].label}
                    </button>
                  );
                })}
              </div>

              {/* Clean 3-option difficulty row */}
              <div className="flex items-center gap-2">
                {SIMPLE_DIFFICULTIES.map((d) => {
                  const active = selectedDifficulty === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setSelectedDifficulty(d.id);
                        soundEngine.playTap();
                      }}
                      className={`min-h-[44px] flex-1 max-w-[116px] rounded-xl border text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-950'
                          : 'border-slate-300/90 bg-transparent text-slate-600 hover:border-slate-500 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-500'
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Single confident primary CTA + quiet secondary links */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={() => startNewGame(selectedMode, selectedDifficulty, false)}
                  className="min-h-[54px] px-10 rounded-2xl bg-[#0F4C81] hover:bg-[#0c3f6b] dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 text-base font-semibold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  Oyna
                </button>
                {savedGame && (
                  <button
                    type="button"
                    onClick={resumeSavedGame}
                    className="min-h-[54px] px-6 rounded-2xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-white dark:hover:bg-slate-900 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Devam Et · {formatTime(savedGame.elapsedSeconds)}
                  </button>
                )}
              </div>

              <div className="flex items-center gap-5 text-xs font-medium text-slate-500 dark:text-slate-400">
                <button
                  type="button"
                  onClick={() => startNewGame('sealed', 'medium', true)}
                  className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer min-h-[36px]"
                >
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isDailyDoneToday ? 'Günlük (Tamamlandı)' : 'Günlük Bulmaca'}</span>
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setInfoModalTab('rules')}
                  className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer min-h-[36px]"
                >
                  Nasıl Oynanır?
                </button>
              </div>
            </div>
          </div>

          {/* Right: Pure studio photography centerpiece */}
          <div className="lg:col-span-7 order-1 lg:order-2">
            <div className="relative aspect-[4/3] w-full rounded-[28px] overflow-hidden bg-slate-200 dark:bg-slate-900 shadow-[0_32px_70px_-30px_rgba(15,23,42,0.28)] dark:shadow-[0_32px_70px_-24px_rgba(0,0,0,0.8)]">
              {!heroImgError ? (
                <img
                  src={heroSrc}
                  alt="KilitTaş porselen ve pirinç geometrik taş düzeni"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-800 dark:to-slate-950 flex items-center justify-center">
                  <span className="font-display text-4xl font-semibold text-slate-600 dark:text-slate-400">
                    KilitTaş
                  </span>
                </div>
              )}
            </div>

            {selectedMode !== 'classic' && (
              <div className="mt-4 flex items-center justify-center lg:justify-start gap-4 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  <strong className="font-semibold text-amber-800 dark:text-amber-400">10</strong> toplamı 10
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="font-semibold text-amber-800 dark:text-amber-400">Δ</strong> ardışık
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="font-semibold text-amber-800 dark:text-amber-400">=</strong> tek / çift
                </span>
              </div>
            )}
          </div>
        </main>

        {infoModalTab && (
          <InfoModal
            initialTab={infoModalTab}
            stats={stats}
            settings={settings}
            onUpdateSettings={updateSettings}
            onResetStats={() => setStats({ ...DEFAULT_STATS })}
            onClose={() => setInfoModalTab(null)}
          />
        )}
        <OfflineBanner />
      </div>
    );
  }

  // =========================================================================
  // CALM, FOCUSED PLAY SCREEN
  // =========================================================================
  if (!puzzle) return null;

  const isPaused = phase === 'PAUSED';
  const totalBridges = puzzle.bridges.length;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] dark:bg-[#0B1120] text-slate-900 dark:text-slate-50 transition-colors">
      {/* Slim minimal game header */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between gap-2 px-3 sm:px-6 h-14 pt-safe">
        <button
          type="button"
          onClick={() => {
            setPhase('TITLE_MENU');
            soundEngine.playTap();
          }}
          aria-label="Ana menüye dön"
          className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
          <span>{isDaily ? 'Günlük' : DIFFICULTY_META[puzzle.difficulty].label}</span>
          {!settings.zenMode && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                {mistakes}/{maxMistakes}
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className="font-semibold text-slate-900 dark:text-slate-50">
            {formatTime(elapsedSeconds)}
          </span>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setPhase(isPaused ? 'PLAYING' : 'PAUSED');
              soundEngine.playTap();
            }}
            aria-label={isPaused ? 'Devam et' : 'Duraklat'}
            className="min-w-[42px] min-h-[42px] rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            {isPaused ? <Play className="w-[18px] h-[18px]" /> : <Pause className="w-[18px] h-[18px]" />}
          </button>
          <button
            type="button"
            onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
            aria-label={settings.soundEnabled ? 'Sesi kapat' : 'Sesi aç'}
            className="min-w-[42px] min-h-[42px] rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            {settings.soundEnabled ? (
              <Volume2 className="w-[18px] h-[18px]" />
            ) : (
              <VolumeX className="w-[18px] h-[18px]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setInfoModalTab('settings')}
            aria-label="Ayarlar"
            className="min-w-[42px] min-h-[42px] rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            <Settings className="w-[18px] h-[18px]" />
          </button>
        </div>
      </header>

      {/* Main spacious play canvas */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-3 sm:px-6 py-2 sm:py-6 lg:py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-center">
        {/* Board focal anchor */}
        <div className="lg:col-span-7 flex flex-col items-center gap-3">
          <SudokuBoard
            puzzle={puzzle}
            board={board}
            notes={notes}
            selected={selected}
            lockedCells={lockedCells}
            flashingCells={flashingCells}
            errorCell={errorCell}
            activeHint={activeHint}
            highlightSameDigits={settings.highlightSameDigits}
            highlightMistakes={settings.highlightMistakes}
            palette={settings.palette}
            isPaused={isPaused}
            onSelectCell={(r, c) => {
              setSelected({ r, c });
              setBridgeCallout(null);
              soundEngine.playTap();
            }}
            onBridgeClick={(bridge) => {
              setBridgeCallout(bridge);
              soundEngine.playTap();
            }}
          />

          {/* Quiet 1-line helper slot */}
          <div className="w-full max-w-[520px] min-h-[32px] flex items-center justify-center text-center">
            {activeHint ? (
              <div className="w-full rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 px-4 py-2.5 flex items-center justify-between gap-3 text-left animate-fade-up">
                <p className="text-xs text-amber-900 dark:text-amber-200 leading-snug">
                  {activeHint.explanation}
                </p>
                <button
                  type="button"
                  onClick={handleSmartHint}
                  className="shrink-0 min-h-[36px] px-3 rounded-xl bg-amber-700 hover:bg-amber-800 dark:bg-amber-400 dark:text-slate-950 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  Uygula
                </button>
              </div>
            ) : bridgeCallout ? (
              <p className="text-xs text-slate-600 dark:text-slate-300 animate-fade-up">
                <strong className="text-amber-800 dark:text-amber-400">
                  {BRIDGE_META[bridgeCallout.type].symbol}
                </strong>{' '}
                {BRIDGE_META[bridgeCallout.type].rule}
              </p>
            ) : toastMsg ? (
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 animate-fade-up">
                {toastMsg}
              </p>
            ) : totalBridges > 0 ? (
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                10 toplamı 10 · Δ ardışık · = aynı parite
              </p>
            ) : null}
          </div>
        </div>

        {/* Minimal right controls */}
        <div className="lg:col-span-5 w-full max-w-[520px] lg:max-w-[340px] mx-auto space-y-5 pb-safe">
          {/* 4 clean action buttons */}
          <div className="grid grid-cols-4 gap-2">
            <ToolButton
              icon={<Undo2 className="w-5 h-5" />}
              label="Geri"
              disabled={history.length === 0 || isPaused}
              onClick={handleUndo}
            />
            <ToolButton
              icon={<Eraser className="w-5 h-5" />}
              label="Sil"
              disabled={isPaused}
              onClick={handleErase}
            />
            <ToolButton
              icon={<Pencil className="w-5 h-5" />}
              label="Not"
              active={notesMode}
              disabled={isPaused}
              onClick={() => {
                setNotesMode((v) => !v);
                soundEngine.playTap();
              }}
            />
            <ToolButton
              icon={<Lightbulb className="w-5 h-5" />}
              label="İpucu"
              active={Boolean(activeHint)}
              disabled={isPaused}
              onClick={handleSmartHint}
            />
          </div>

          {/* Spacious tactile keypad */}
          <div className="grid grid-cols-9 lg:grid-cols-3 gap-1.5 sm:gap-2.5">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
              const remaining = 9 - (digitCounts[num] ?? 0);
              const done = remaining <= 0;
              return (
                <button
                  key={num}
                  type="button"
                  disabled={isPaused}
                  onClick={() => handleDigitInput(num)}
                  aria-label={`${num} rakamı, ${remaining} kaldı`}
                  className={`min-h-[54px] lg:min-h-[72px] rounded-xl lg:rounded-2xl flex flex-col items-center justify-center transition-colors duration-100 cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                    done
                      ? 'bg-transparent text-slate-300 dark:text-slate-700'
                      : 'bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-slate-50 hover:border-[#0F4C81] dark:hover:border-sky-400 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.06)]'
                  }`}
                >
                  <span className="text-xl lg:text-[26px] font-medium tabular-nums leading-none">
                    {num}
                  </span>
                  {!done && (
                    <span className="mt-1 hidden lg:block text-[10px] tabular-nums text-slate-400 dark:text-slate-500 leading-none">
                      {remaining}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={() => startNewGame(puzzle.mode, puzzle.difficulty, false)}
              className="min-h-[40px] px-4 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
            >
              Yeni Tahta
            </button>
          </div>
        </div>
      </main>

      {phase === 'VICTORY' && (
        <VictoryModal
          mode={puzzle.mode}
          difficulty={puzzle.difficulty}
          elapsedSeconds={elapsedSeconds}
          mistakes={mistakes}
          score={score}
          crackedBridges={crackedBridgeIds.size}
          totalBridges={totalBridges}
          isDaily={isDaily}
          currentStreak={stats.currentStreak}
          onPlayAgain={() => startNewGame(puzzle.mode, puzzle.difficulty, false)}
          onGoHome={() => setPhase('TITLE_MENU')}
        />
      )}

      {phase === 'GAME_OVER' && (
        <GameOverModal
          onRestart={() => startNewGame(puzzle.mode, puzzle.difficulty, isDaily)}
          onGoHome={() => setPhase('TITLE_MENU')}
        />
      )}

      {infoModalTab && (
        <InfoModal
          initialTab={infoModalTab}
          stats={stats}
          settings={settings}
          onUpdateSettings={updateSettings}
          onResetStats={() => setStats({ ...DEFAULT_STATS })}
          onClose={() => setInfoModalTab(null)}
        />
      )}

      <OfflineBanner />
    </div>
  );
}

function ToolButton({
  icon,
  label,
  onClick,
  active = false,
  disabled = false,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`min-h-[54px] rounded-xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
        active
          ? 'bg-[#0F4C81] text-white dark:bg-sky-400 dark:text-slate-950'
          : 'bg-slate-200/60 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800'
      }`}
    >
      {icon}
      <span className="text-[11px] font-medium leading-none">{label}</span>
    </button>
  );
}
