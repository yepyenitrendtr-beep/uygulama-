import {
  BRIDGE_META,
  BridgeType,
  CellCoord,
  DIFFICULTY_META,
  Difficulty,
  GameMode,
  PuzzleData,
  SealBridge,
  SmartHint,
} from '../types/game';

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createEmptyBoard(): number[][] {
  return Array.from({ length: 9 }, () => Array(9).fill(0));
}

export function createEmptyNotes(): number[][][] {
  return Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => []));
}

export function cloneBoard(board: number[][]): number[][] {
  return board.map((row) => [...row]);
}

export function cloneNotes(notes: number[][][]): number[][][] {
  return notes.map((row) => row.map((cell) => [...cell]));
}

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isValidPlacement(
  board: number[][],
  row: number,
  col: number,
  val: number,
  diagonal: boolean
): boolean {
  for (let i = 0; i < 9; i++) {
    if (i !== col && board[row][i] === val) return false;
    if (i !== row && board[i][col] === val) return false;
  }

  const br = Math.floor(row / 3) * 3;
  const bc = Math.floor(col / 3) * 3;
  for (let r = br; r < br + 3; r++) {
    for (let c = bc; c < bc + 3; c++) {
      if ((r !== row || c !== col) && board[r][c] === val) return false;
    }
  }

  if (diagonal) {
    if (row === col) {
      for (let i = 0; i < 9; i++) {
        if (i !== row && board[i][i] === val) return false;
      }
    }
    if (row + col === 8) {
      for (let i = 0; i < 9; i++) {
        if (i !== row && board[i][8 - i] === val) return false;
      }
    }
  }

  return true;
}

function getCandidates(
  board: number[][],
  row: number,
  col: number,
  diagonal: boolean
): number[] {
  if (board[row][col] !== 0) return [];
  const res: number[] = [];
  for (let v = 1; v <= 9; v++) {
    if (isValidPlacement(board, row, col, v, diagonal)) res.push(v);
  }
  return res;
}

function findBestEmptyCell(
  board: number[][],
  diagonal: boolean
): { r: number; c: number; candidates: number[] } | null {
  let best: { r: number; c: number; candidates: number[] } | null = null;
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] === 0) {
        const candidates = getCandidates(board, r, c, diagonal);
        if (candidates.length === 0) {
          return { r, c, candidates: [] };
        }
        if (!best || candidates.length < best.candidates.length) {
          best = { r, c, candidates };
          if (candidates.length === 1) return best;
        }
      }
    }
  }
  return best;
}

function fillBoard(board: number[][], rng: () => number, diagonal: boolean): boolean {
  const next = findBestEmptyCell(board, diagonal);
  if (!next) return true;
  if (next.candidates.length === 0) return false;

  const order = shuffle(next.candidates, rng);
  for (const val of order) {
    board[next.r][next.c] = val;
    if (fillBoard(board, rng, diagonal)) return true;
    board[next.r][next.c] = 0;
  }
  return false;
}

function countSolutions(board: number[][], diagonal: boolean, limit = 2): number {
  const next = findBestEmptyCell(board, diagonal);
  if (!next) return 1;
  if (next.candidates.length === 0) return 0;

  let count = 0;
  for (const val of next.candidates) {
    board[next.r][next.c] = val;
    count += countSolutions(board, diagonal, limit - count);
    board[next.r][next.c] = 0;
    if (count >= limit) return count;
  }
  return count;
}

export function checkBridgeStatus(
  board: number[][],
  bridge: SealBridge
): 'open' | 'satisfied' | 'violated' {
  const a = board[bridge.r1][bridge.c1];
  const b = board[bridge.r2][bridge.c2];
  if (a === 0 || b === 0) return 'open';

  if (bridge.type === 'sum10') {
    return a + b === 10 ? 'satisfied' : 'violated';
  }
  if (bridge.type === 'consecutive') {
    return Math.abs(a - b) === 1 ? 'satisfied' : 'violated';
  }
  return a % 2 === b % 2 ? 'satisfied' : 'violated';
}

function getBridgePartnerValue(val: number, type: BridgeType): number | null {
  if (type === 'sum10') {
    const partner = 10 - val;
    return partner >= 1 && partner <= 9 ? partner : null;
  }
  return null;
}

function generateBridges(
  solution: number[][],
  initial: number[][],
  difficulty: Difficulty,
  rng: () => number
): SealBridge[] {
  const targetCount =
    difficulty === 'easy'
      ? 10
      : difficulty === 'medium'
        ? 12
        : difficulty === 'hard'
          ? 14
          : 15;

  const candidateBridges: SealBridge[] = [];

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const neighbors: [number, number][] = [];
      if (c + 1 < 9) neighbors.push([r, c + 1]);
      if (r + 1 < 9) neighbors.push([r + 1, c]);

      for (const [nr, nc] of neighbors) {
        // Skip bridges where BOTH cells are already given
        if (initial[r][c] !== 0 && initial[nr][nc] !== 0) continue;

        const a = solution[r][c];
        const b = solution[nr][nc];

        if (a + b === 10) {
          candidateBridges.push({
            id: `${r}-${c}_${nr}-${nc}`,
            r1: r,
            c1: c,
            r2: nr,
            c2: nc,
            type: 'sum10',
          });
        } else if (Math.abs(a - b) === 1) {
          candidateBridges.push({
            id: `${r}-${c}_${nr}-${nc}`,
            r1: r,
            c1: c,
            r2: nr,
            c2: nc,
            type: 'consecutive',
          });
        } else if (a % 2 === b % 2) {
          candidateBridges.push({
            id: `${r}-${c}_${nr}-${nc}`,
            r1: r,
            c1: c,
            r2: nr,
            c2: nc,
            type: 'parity',
          });
        }
      }
    }
  }

  // Prioritize sum10 and consecutive so bridges feel tactile and deduction-rich
  const sum10 = shuffle(
    candidateBridges.filter((b) => b.type === 'sum10'),
    rng
  );
  const consecutive = shuffle(
    candidateBridges.filter((b) => b.type === 'consecutive'),
    rng
  );
  const parity = shuffle(
    candidateBridges.filter((b) => b.type === 'parity'),
    rng
  );

  const ordered = [
    ...sum10.slice(0, 6),
    ...consecutive.slice(0, 6),
    ...parity.slice(0, 6),
    ...sum10.slice(6),
    ...consecutive.slice(6),
    ...parity.slice(6),
  ];

  const chosen: SealBridge[] = [];
  const usedCells = new Set<string>();

  for (const bridge of ordered) {
    if (chosen.length >= targetCount) break;
    const k1 = `${bridge.r1},${bridge.c1}`;
    const k2 = `${bridge.r2},${bridge.c2}`;
    // Keep visual layout airy: avoid overlapping bridge clusters on the same cell
    if (usedCells.has(k1) || usedCells.has(k2)) continue;
    chosen.push(bridge);
    usedCells.add(k1);
    usedCells.add(k2);
  }

  return chosen;
}

export function generatePuzzle(
  difficulty: Difficulty,
  mode: GameMode,
  options?: { dateKey?: string }
): PuzzleData {
  const dateKey = options?.dateKey;
  const seed = dateKey
    ? hashString(`kilittas-daily-${dateKey}-${mode}-${difficulty}`)
    : (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
  const rng = createRng(seed);
  const diagonal = mode === 'diagonal';

  const solution = createEmptyBoard();

  // For standard modes, seed the 3 independent diagonal boxes first for speed
  if (!diagonal) {
    for (let box = 0; box < 3; box++) {
      const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rng);
      let idx = 0;
      for (let r = box * 3; r < box * 3 + 3; r++) {
        for (let c = box * 3; c < box * 3 + 3; c++) {
          solution[r][c] = nums[idx++];
        }
      }
    }
  } else {
    // Seed main diagonal randomly for quick diagonal generation
    const diagNums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rng);
    for (let i = 0; i < 9; i++) solution[i][i] = diagNums[i];
  }

  if (!fillBoard(solution, rng, diagonal)) {
    // Safe fallback restart without pre-seed
    const clean = createEmptyBoard();
    fillBoard(clean, rng, diagonal);
    for (let r = 0; r < 9; r++) solution[r] = clean[r];
  }

  const initial = cloneBoard(solution);
  const targetClues = DIFFICULTY_META[difficulty].clues;

  // Symmetric cell-pair removal for balanced architectural board beauty
  const positions: [number, number][] = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      positions.push([r, c]);
    }
  }
  const shuffledPositions = shuffle(positions, rng);

  let remaining = 81;
  let attempts = 0;
  const maxAttempts = diagonal ? 110 : 140;

  for (const [r, c] of shuffledPositions) {
    if (remaining <= targetClues || attempts >= maxAttempts) break;
    if (initial[r][c] === 0) continue;

    const mr = 8 - r;
    const mc = 8 - c;
    const isCenter = r === mr && c === mc;

    const backup1 = initial[r][c];
    const backup2 = initial[mr][mc];

    if (!isCenter && initial[mr][mc] !== 0 && remaining - 2 >= targetClues - 1) {
      initial[r][c] = 0;
      initial[mr][mc] = 0;
      attempts++;

      const copy = cloneBoard(initial);
      if (countSolutions(copy, diagonal, 2) === 1) {
        remaining -= 2;
      } else {
        initial[r][c] = backup1;
        initial[mr][mc] = backup2;
      }
    } else {
      initial[r][c] = 0;
      attempts++;
      const copy = cloneBoard(initial);
      if (countSolutions(copy, diagonal, 2) === 1) {
        remaining -= 1;
      } else {
        initial[r][c] = backup1;
      }
    }
  }

  const bridges =
    mode === 'classic' ? [] : generateBridges(solution, initial, difficulty, rng);

  return {
    id: dateKey ? `daily-${dateKey}` : `puzzle-${seed.toString(16)}`,
    mode,
    difficulty,
    dateKey,
    initial,
    solution,
    bridges,
  };
}

export function getCompletedUnits(
  board: number[][],
  solution: number[][],
  diagonal: boolean
): {
  rows: number[];
  cols: number[];
  boxes: number[];
  mainDiag: boolean;
  antiDiag: boolean;
} {
  const rows: number[] = [];
  const cols: number[] = [];
  const boxes: number[] = [];

  for (let r = 0; r < 9; r++) {
    let ok = true;
    for (let c = 0; c < 9; c++) {
      if (board[r][c] !== solution[r][c]) {
        ok = false;
        break;
      }
    }
    if (ok) rows.push(r);
  }

  for (let c = 0; c < 9; c++) {
    let ok = true;
    for (let r = 0; r < 9; r++) {
      if (board[r][c] !== solution[r][c]) {
        ok = false;
        break;
      }
    }
    if (ok) cols.push(c);
  }

  for (let b = 0; b < 9; b++) {
    const br = Math.floor(b / 3) * 3;
    const bc = (b % 3) * 3;
    let ok = true;
    for (let r = br; r < br + 3; r++) {
      for (let c = bc; c < bc + 3; c++) {
        if (board[r][c] !== solution[r][c]) {
          ok = false;
          break;
        }
      }
      if (!ok) break;
    }
    if (ok) boxes.push(b);
  }

  let mainDiag = false;
  let antiDiag = false;
  if (diagonal) {
    mainDiag = true;
    antiDiag = true;
    for (let i = 0; i < 9; i++) {
      if (board[i][i] !== solution[i][i]) mainDiag = false;
      if (board[i][8 - i] !== solution[i][8 - i]) antiDiag = false;
    }
  }

  return { rows, cols, boxes, mainDiag, antiDiag };
}

export function isBoardSolved(board: number[][], solution: number[][]): boolean {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] !== solution[r][c]) return false;
    }
  }
  return true;
}

export function countDigitsOnBoard(board: number[][]): Record<number, number> {
  const counts: Record<number, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
    6: 0,
    7: 0,
    8: 0,
    9: 0,
  };
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const v = board[r][c];
      if (v >= 1 && v <= 9) counts[v]++;
    }
  }
  return counts;
}

export function computeSmartHint(
  board: number[][],
  puzzle: PuzzleData,
  selected: CellCoord | null
): SmartHint | null {
  const diagonal = puzzle.mode === 'diagonal';

  // 0. If there is a wrong user entry, guide the player to fix it first
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] !== 0 && board[r][c] !== puzzle.solution[r][c]) {
        return {
          tier: 1,
          target: { r, c },
          value: puzzle.solution[r][c],
          title: 'Hatalı Yerleşim Tespit Edildi',
          explanation: `${r + 1}. satır, ${c + 1}. sütundaki ${board[r][c]} değeri çözümle uyuşmuyor. Doğru rakam ${puzzle.solution[r][c]} olmalı.`,
          highlightCells: [{ r, c }],
        };
      }
    }
  }

  // 1. Signature Seal Bridge deduction (sum10 direct partner!)
  for (const bridge of puzzle.bridges) {
    if (bridge.type !== 'sum10') continue;
    const v1 = board[bridge.r1][bridge.c1];
    const v2 = board[bridge.r2][bridge.c2];
    if (v1 !== 0 && v2 === 0) {
      const partner = getBridgePartnerValue(v1, bridge.type);
      if (partner && partner === puzzle.solution[bridge.r2][bridge.c2]) {
        return {
          tier: 1,
          target: { r: bridge.r2, c: bridge.c2 },
          value: partner,
          title: 'Tamamlayıcı Mühür İpucu',
          explanation: `Pirinç "10" mührü iki komşu karenin toplamını 10 yapar. Komşu karede ${v1} olduğu için bu kare kesinlikle ${partner} olmalıdır.`,
          highlightCells: [
            { r: bridge.r1, c: bridge.c1 },
            { r: bridge.r2, c: bridge.c2 },
          ],
          highlightBridgeId: bridge.id,
        };
      }
    }
    if (v2 !== 0 && v1 === 0) {
      const partner = getBridgePartnerValue(v2, bridge.type);
      if (partner && partner === puzzle.solution[bridge.r1][bridge.c1]) {
        return {
          tier: 1,
          target: { r: bridge.r1, c: bridge.c1 },
          value: partner,
          title: 'Tamamlayıcı Mühür İpucu',
          explanation: `Pirinç "10" mührü iki komşu karenin toplamını 10 yapar. Komşu karede ${v2} olduğu için bu kare kesinlikle ${partner} olmalıdır.`,
          highlightCells: [
            { r: bridge.r1, c: bridge.c1 },
            { r: bridge.r2, c: bridge.c2 },
          ],
          highlightBridgeId: bridge.id,
        };
      }
    }
  }

  // 2. Naked Single (only one candidate fits in cell)
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] === 0) {
        const cands = getCandidates(board, r, c, diagonal);
        if (cands.length === 1) {
          const peers: CellCoord[] = [];
          for (let i = 0; i < 9; i++) {
            peers.push({ r, c: i });
            peers.push({ r: i, c });
          }
          return {
            tier: 1,
            target: { r, c },
            value: cands[0],
            title: 'Tek Aday (Kesin Hamle)',
            explanation: `${r + 1}. satır, ${c + 1}. sütun ve bulunduğu 3×3 blok incelendiğinde bu kareye yalnızca ${cands[0]} gelebilir.`,
            highlightCells: peers,
          };
        }
      }
    }
  }

  // 3. Hidden Single in row / col / box
  for (let r = 0; r < 9; r++) {
    for (let d = 1; d <= 9; d++) {
      const spots: CellCoord[] = [];
      for (let c = 0; c < 9; c++) {
        if (board[r][c] === 0 && isValidPlacement(board, r, c, d, diagonal)) {
          spots.push({ r, c });
        }
      }
      if (spots.length === 1 && !board[r].includes(d)) {
        return {
          tier: 1,
          target: spots[0],
          value: d,
          title: 'Gizli Tekli (Satır)',
          explanation: `${r + 1}. satırda ${d} rakamının yerleşebileceği tek uygun kare burasıdır.`,
          highlightCells: Array.from({ length: 9 }, (_, c) => ({ r, c })),
        };
      }
    }
  }

  for (let c = 0; c < 9; c++) {
    for (let d = 1; d <= 9; d++) {
      const spots: CellCoord[] = [];
      for (let r = 0; r < 9; r++) {
        if (board[r][c] === 0 && isValidPlacement(board, r, c, d, diagonal)) {
          spots.push({ r, c });
        }
      }
      const hasDigit = board.some((row) => row[c] === d);
      if (spots.length === 1 && !hasDigit) {
        return {
          tier: 1,
          target: spots[0],
          value: d,
          title: 'Gizli Tekli (Sütun)',
          explanation: `${c + 1}. sütunda ${d} rakamının yerleşebileceği tek uygun kare burasıdır.`,
          highlightCells: Array.from({ length: 9 }, (_, r) => ({ r, c })),
        };
      }
    }
  }

  for (let b = 0; b < 9; b++) {
    const br = Math.floor(b / 3) * 3;
    const bc = (b % 3) * 3;
    const blockCells: CellCoord[] = [];
    for (let r = br; r < br + 3; r++) {
      for (let c = bc; c < bc + 3; c++) blockCells.push({ r, c });
    }
    for (let d = 1; d <= 9; d++) {
      if (blockCells.some(({ r, c }) => board[r][c] === d)) continue;
      const spots = blockCells.filter(
        ({ r, c }) => board[r][c] === 0 && isValidPlacement(board, r, c, d, diagonal)
      );
      if (spots.length === 1) {
        return {
          tier: 1,
          target: spots[0],
          value: d,
          title: 'Gizli Tekli (3×3 Blok)',
          explanation: `İşaretli 3×3 taş blok içinde ${d} rakamı yalnızca bu kareye yerleşebilir.`,
          highlightCells: blockCells,
        };
      }
    }
  }

  // 4. Bridge consecutive/parity clue or selected empty cell fallback
  for (const bridge of puzzle.bridges) {
    const v1 = board[bridge.r1][bridge.c1];
    const v2 = board[bridge.r2][bridge.c2];
    if ((v1 !== 0 && v2 === 0) || (v2 !== 0 && v1 === 0)) {
      const target = v1 === 0 ? { r: bridge.r1, c: bridge.c1 } : { r: bridge.r2, c: bridge.c2 };
      const meta = BRIDGE_META[bridge.type];
      return {
        tier: 1,
        target,
        value: puzzle.solution[target.r][target.c],
        title: `${meta.label} Mühür İpucu`,
        explanation: `${meta.rule}. Bu karedeki doğru rakam ${puzzle.solution[target.r][target.c]} olarak belirleniyor.`,
        highlightCells: [
          { r: bridge.r1, c: bridge.c1 },
          { r: bridge.r2, c: bridge.c2 },
        ],
        highlightBridgeId: bridge.id,
      };
    }
  }

  if (selected && board[selected.r][selected.c] === 0) {
    return {
      tier: 1,
      target: selected,
      value: puzzle.solution[selected.r][selected.c],
      title: 'Kilit Taşı İpucu',
      explanation: `Seçtiğiniz ${selected.r + 1}. satır, ${selected.c + 1}. sütun karesinin çözüm rakamı ${puzzle.solution[selected.r][selected.c]}’dir.`,
      highlightCells: [selected],
    };
  }

  const fallback = findBestEmptyCell(board, diagonal);
  if (fallback) {
    return {
      tier: 1,
      target: { r: fallback.r, c: fallback.c },
      value: puzzle.solution[fallback.r][fallback.c],
      title: 'Kilit Taşı İpucu',
      explanation: `En dar olasılığa sahip ${fallback.r + 1}. satır, ${fallback.c + 1}. sütun karesi ${puzzle.solution[fallback.r][fallback.c]} olmalıdır.`,
      highlightCells: [{ r: fallback.r, c: fallback.c }],
    };
  }

  return null;
}

export function formatTime(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
