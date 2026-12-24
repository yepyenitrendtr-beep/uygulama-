import { useMemo } from 'react';
import { checkBridgeStatus } from '../engine/sudokuEngine';
import {
  BRIDGE_META,
  CellCoord,
  PuzzleData,
  SealBridge,
  SmartHint,
  StonePalette,
} from '../types/game';

interface SudokuBoardProps {
  puzzle: PuzzleData;
  board: number[][];
  notes: number[][][];
  selected: CellCoord | null;
  lockedCells: Set<string>;
  flashingCells: Set<string>;
  errorCell: string | null;
  activeHint: SmartHint | null;
  highlightSameDigits: boolean;
  highlightMistakes: boolean;
  palette: StonePalette;
  isPaused: boolean;
  onSelectCell: (r: number, c: number) => void;
  onBridgeClick: (bridge: SealBridge) => void;
}

const PALETTE_ACCENTS: Record<
  StonePalette,
  {
    frame: string;
    blockBorder: string;
    selectedBg: string;
    selectedRing: string;
    userDigit: string;
    lockedBg: string;
  }
> = {
  travertine: {
    frame: 'border-slate-900/90 dark:border-slate-600/80',
    blockBorder: 'border-slate-800/85 dark:border-slate-500/85',
    selectedBg: 'bg-[#0F4C81]/14 dark:bg-sky-400/20',
    selectedRing: 'ring-[1.5px] ring-inset ring-[#0F4C81] dark:ring-sky-400',
    userDigit: 'text-[#0F4C81] dark:text-sky-300',
    lockedBg: 'bg-amber-50/55 dark:bg-amber-400/[0.06]',
  },
  iznik: {
    frame: 'border-[#0F4C81] dark:border-sky-400/70',
    blockBorder: 'border-[#0F4C81]/85 dark:border-sky-500/70',
    selectedBg: 'bg-[#0284C7]/16 dark:bg-sky-400/22',
    selectedRing: 'ring-[1.5px] ring-inset ring-[#0369A1] dark:ring-sky-300',
    userDigit: 'text-[#0369A1] dark:text-sky-300',
    lockedBg: 'bg-sky-50/65 dark:bg-sky-400/[0.08]',
  },
  emerald: {
    frame: 'border-emerald-900/90 dark:border-emerald-500/65',
    blockBorder: 'border-emerald-900/80 dark:border-emerald-500/55',
    selectedBg: 'bg-emerald-700/14 dark:bg-emerald-400/20',
    selectedRing: 'ring-[1.5px] ring-inset ring-emerald-700 dark:ring-emerald-400',
    userDigit: 'text-emerald-800 dark:text-emerald-300',
    lockedBg: 'bg-emerald-50/60 dark:bg-emerald-400/[0.07]',
  },
  obsidian: {
    frame: 'border-slate-900 dark:border-amber-400/60',
    blockBorder: 'border-slate-800/85 dark:border-slate-500/85',
    selectedBg: 'bg-amber-500/16 dark:bg-amber-400/20',
    selectedRing: 'ring-[1.5px] ring-inset ring-amber-700 dark:ring-amber-400',
    userDigit: 'text-amber-800 dark:text-amber-300',
    lockedBg: 'bg-amber-50/65 dark:bg-amber-400/[0.08]',
  },
};

export function SudokuBoard({
  puzzle,
  board,
  notes,
  selected,
  lockedCells,
  flashingCells,
  errorCell,
  activeHint,
  highlightSameDigits,
  highlightMistakes,
  palette,
  isPaused,
  onSelectCell,
  onBridgeClick,
}: SudokuBoardProps) {
  const accent = PALETTE_ACCENTS[palette];
  const selectedVal = selected ? board[selected.r][selected.c] : 0;

  const hintSet = useMemo(() => {
    const s = new Set<string>();
    if (activeHint) {
      activeHint.highlightCells.forEach(({ r, c }) => s.add(`${r},${c}`));
    }
    return s;
  }, [activeHint]);

  const conflictSet = useMemo(() => {
    const s = new Set<string>();
    if (!highlightMistakes) return s;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const v = board[r][c];
        if (v !== 0 && puzzle.initial[r][c] === 0 && v !== puzzle.solution[r][c]) {
          s.add(`${r},${c}`);
        }
      }
    }
    return s;
  }, [board, puzzle, highlightMistakes]);

  return (
    <div className="relative w-full max-w-[520px] mx-auto select-none">
      {/* Porcelain / slate precision bezel */}
      <div
        className={`relative aspect-square w-full rounded-2xl border-2 ${accent.frame} bg-white dark:bg-[#111827] shadow-[0_24px_60px_-24px_rgba(15,23,42,0.22)] dark:shadow-[0_24px_60px_-18px_rgba(0,0,0,0.75)] overflow-hidden transition-colors`}
      >
        <div
          className={`grid grid-cols-9 grid-rows-9 w-full h-full transition-[filter,opacity] duration-200 ${
            isPaused ? 'blur-md opacity-25 pointer-events-none' : 'opacity-100'
          }`}
          role="grid"
          aria-label="KilitTaş Sudoku Tahtası"
        >
          {board.map((row, r) =>
            row.map((val, c) => {
              const key = `${r},${c}`;
              const isGiven = puzzle.initial[r][c] !== 0;
              const isSelected = selected?.r === r && selected?.c === c;
              const isPeer =
                selected &&
                !isSelected &&
                (selected.r === r ||
                  selected.c === c ||
                  (Math.floor(selected.r / 3) === Math.floor(r / 3) &&
                    Math.floor(selected.c / 3) === Math.floor(c / 3)) ||
                  (puzzle.mode === 'diagonal' &&
                    ((selected.r === selected.c && r === c) ||
                      (selected.r + selected.c === 8 && r + c === 8))));

              const isSameDigit =
                highlightSameDigits && selectedVal !== 0 && val === selectedVal && !isSelected;
              const isError = conflictSet.has(key);
              const isShaking = errorCell === key;
              const isLocked = lockedCells.has(key);
              const isFlashing = flashingCells.has(key);
              const isHintTarget = activeHint?.target.r === r && activeHint?.target.c === c;
              const isHintPeer = hintSet.has(key) && !isHintTarget;
              const isDiagCell =
                puzzle.mode === 'diagonal' && (r === c || r + c === 8);
              const boxIndex = Math.floor(r / 3) * 3 + Math.floor(c / 3);
              const isAltBox = boxIndex % 2 === 1;

              const cellNotes = notes[r][c];

              const borderClasses = [
                c === 2 || c === 5
                  ? `border-r-[1.75px] ${accent.blockBorder}`
                  : c < 8
                    ? 'border-r border-slate-200/90 dark:border-slate-800'
                    : '',
                r === 2 || r === 5
                  ? `border-b-[1.75px] ${accent.blockBorder}`
                  : r < 8
                    ? 'border-b border-slate-200/90 dark:border-slate-800'
                    : '',
              ].join(' ');

              let bgClass = isAltBox
                ? 'bg-slate-50/70 dark:bg-slate-800/30'
                : 'bg-white dark:bg-[#111827]';

              if (isDiagCell && !isSelected) {
                bgClass = 'bg-amber-50/40 dark:bg-amber-500/[0.05]';
              }
              if (isLocked && !isSelected) {
                bgClass = accent.lockedBg;
              }
              if (isPeer) {
                bgClass = 'bg-slate-100/90 dark:bg-slate-800/70';
              }
              if (isHintPeer) {
                bgClass = 'bg-amber-100/55 dark:bg-amber-500/15';
              }
              if (isSameDigit) {
                bgClass = 'bg-sky-100/80 dark:bg-sky-500/20';
              }
              if (isError && !isSelected) {
                bgClass = 'bg-rose-50 dark:bg-rose-950/60';
              }
              if (isHintTarget) {
                bgClass = 'bg-amber-100 dark:bg-amber-400/25 ring-[1.5px] ring-inset ring-amber-600 dark:ring-amber-400';
              }
              if (isSelected) {
                bgClass = `${accent.selectedBg} ${accent.selectedRing}`;
              }

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onSelectCell(r, c)}
                  aria-label={`${r + 1}. satır, ${c + 1}. sütun${val ? `, değer ${val}` : ', boş'}${isGiven ? ' (sabit)' : ''}`}
                  aria-selected={isSelected}
                  className={`relative flex items-center justify-center w-full h-full cursor-pointer transition-colors duration-100 focus:outline-none ${borderClasses} ${bgClass} ${
                    isFlashing ? 'animate-unit-shimmer' : ''
                  } ${isShaking ? 'animate-gentle-shake' : ''}`}
                >
                  {val !== 0 ? (
                    <span
                      className={`tabular-nums leading-none text-[clamp(1.15rem,4.8vw,1.85rem)] sm:text-[1.8rem] ${
                        isError
                          ? 'text-rose-600 dark:text-rose-400 font-semibold'
                          : isGiven
                            ? 'text-slate-900 dark:text-slate-100 font-semibold'
                            : `${accent.userDigit} font-medium`
                      } ${!isGiven ? 'animate-seal-pop' : ''}`}
                    >
                      {val}
                    </span>
                  ) : cellNotes.length > 0 ? (
                    <span className="grid grid-cols-3 grid-rows-3 w-[82%] h-[82%] items-center justify-items-center pointer-events-none">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                        <span
                          key={n}
                          className={`text-[clamp(0.45rem,1.7vw,0.65rem)] leading-none tabular-nums font-medium ${
                            cellNotes.includes(n)
                              ? 'text-slate-500 dark:text-slate-400 opacity-100'
                              : 'opacity-0'
                          }`}
                        >
                          {n}
                        </span>
                      ))}
                    </span>
                  ) : null}
                </button>
              );
            })
          )}
        </div>

        {/* Precision-machined brass bridge rivets */}
        {!isPaused && puzzle.bridges.length > 0 && (
          <div className="pointer-events-none absolute inset-0" aria-hidden={false}>
            {puzzle.bridges.map((bridge) => {
              const status = checkBridgeStatus(board, bridge);
              const meta = BRIDGE_META[bridge.type];
              const isHinted = activeHint?.highlightBridgeId === bridge.id;
              const leftPct = ((bridge.c1 + bridge.c2 + 1) / 2) * (100 / 9);
              const topPct = ((bridge.r1 + bridge.r2 + 1) / 2) * (100 / 9);

              let styleClass =
                'bg-[#FDF8EC] text-amber-900 border-amber-700/70 dark:bg-slate-800 dark:text-amber-300 dark:border-amber-400/70 shadow-xs';
              if (status === 'satisfied') {
                styleClass =
                  'bg-emerald-700 text-white border-emerald-100 dark:bg-emerald-400 dark:text-slate-950 dark:border-emerald-200 shadow-sm scale-105';
              } else if (status === 'violated') {
                styleClass =
                  'bg-rose-600 text-white border-rose-100 dark:bg-rose-500 dark:text-white dark:border-rose-200 animate-gentle-shake';
              }
              if (isHinted) {
                styleClass += ' ring-2 ring-amber-500 dark:ring-amber-300 scale-110';
              }

              return (
                <button
                  key={bridge.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onBridgeClick(bridge);
                  }}
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                  }}
                  title={`${meta.label}: ${meta.rule}`}
                  aria-label={`${meta.label} mührü (${meta.symbol}): ${meta.rule}`}
                  className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 z-10 min-w-[20px] h-[20px] sm:min-w-[22px] sm:h-[22px] px-1 rounded-full border-[1.5px] flex items-center justify-center text-[9.5px] sm:text-[10.5px] font-bold leading-none tabular-nums cursor-pointer transition-transform duration-150 hover:scale-115 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${styleClass}`}
                >
                  {meta.symbol}
                </button>
              );
            })}
          </div>
        )}

        {isPaused && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 dark:bg-[#0B1120]/80 backdrop-blur-xs">
            <p className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-50">
              Duraklatıldı
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Devam etmek için oynat simgesine dokunun
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
