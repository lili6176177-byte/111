import {
  SymbolId, SYMBOLS, PAYING_SYMBOLS, WEIGHTS, GOLD_CHANCE, REELS, ROWS,
} from './symbols';

// ============ RNG 隨機數生成器 ============
/** 可替換為加密級 RNG；此處使用 crypto 增強的均勻分佈亂數 */
export const rng = (): number => {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] / 4294967296;
  }
  return Math.random();
};

// ============ 盤面資料結構 ============
export interface Cell {
  id: string;
  sym: SymbolId;
  golden: boolean;
}
/** grid[reel][row]，row 0 為最上方 */
export type Grid = Cell[][];

let uidCounter = 0;
export const newId = () => `t${(++uidCounter).toString(36)}`;

const WEIGHT_ENTRIES = Object.entries(WEIGHTS) as [SymbolId, number][];
const WEIGHT_TOTAL = WEIGHT_ENTRIES.reduce((s, [, w]) => s + w, 0);

export function randomSymbol(): SymbolId {
  let r = rng() * WEIGHT_TOTAL;
  for (const [id, w] of WEIGHT_ENTRIES) {
    r -= w;
    if (r <= 0) return id;
  }
  return 'wan2';
}

export function makeCell(reel: number): Cell {
  const sym = randomSymbol();
  // 只有中間三軸可能出現鍍金麻將牌，且奪寶符號不會鍍金
  const canGold = sym !== 'scatter' && rng() < GOLD_CHANCE[reel];
  return { id: newId(), sym, golden: canGold };
}

export function makeGrid(): Grid {
  const grid: Grid = [];
  for (let r = 0; r < REELS; r++) {
    const col: Cell[] = [];
    for (let y = 0; y < ROWS; y++) col.push(makeCell(r));
    grid.push(col);
  }
  return grid;
}

// ============ 1024 路中獎判定 ============
export interface WayWin {
  sym: SymbolId;
  len: number;        // 連續軸數 3~5
  ways: number;       // 中獎路數
  win: number;        // 該組合贏分（未乘連消倍數）
  cellIds: string[];  // 參與中獎的格子
}

export interface EvalResult {
  wins: WayWin[];
  baseWin: number;       // 所有連線贏分總和（未乘倍數）
  scatterCount: number;
  scatterWin: number;
  scatterIds: string[];
  winCellIds: Set<string>;
}

/**
 * 從最左邊第 1 軸開始，連續 3 個以上相鄰軸出現相同符號即中獎，
 * 不論位於哪一列。路數 = 各軸符號數量相乘（最高 4×4×4×4×4 = 1024 路）。
 * 百搭（金元寶）可替代除奪寶（胡）以外的所有符號。
 */
export function evaluate(grid: Grid, totalBet: number): EvalResult {
  const wins: WayWin[] = [];
  const winCellIds = new Set<string>();
  let baseWin = 0;

  for (const sym of PAYING_SYMBOLS) {
    const perReel: Cell[][] = [];
    for (let r = 0; r < REELS; r++) {
      const matched = grid[r].filter((c) => c.sym === sym || c.sym === 'wild');
      if (matched.length === 0) break;
      perReel.push(matched);
    }
    if (perReel.length < 3) continue;

    const len = perReel.length;
    let ways = 1;
    for (let r = 0; r < len; r++) ways *= perReel[r].length;

    const payPerWay = SYMBOLS[sym].pays[len - 3];
    if (payPerWay <= 0) continue;

    const win = payPerWay * ways * totalBet;
    const cellIds: string[] = [];
    for (let r = 0; r < len; r++) for (const c of perReel[r]) cellIds.push(c.id);

    // 全百搭的軸組合不重複計分（避免同一組合被每個符號各算一次）
    const allWild = perReel.every((col) => col.every((c) => c.sym === 'wild'));
    if (allWild) continue;

    wins.push({ sym, len, ways, win, cellIds });
    baseWin += win;
    cellIds.forEach((id) => winCellIds.add(id));
  }

  // 奪寶符號（胡）：不參與連線，任意位置計數
  const scatterIds: string[] = [];
  for (let r = 0; r < REELS; r++)
    for (const c of grid[r]) if (c.sym === 'scatter') scatterIds.push(c.id);

  const scatterCount = scatterIds.length;
  const scatterWin =
    scatterCount >= 3 ? SYMBOLS.scatter.pays[Math.min(scatterCount, 5) - 3] * totalBet : 0;

  wins.sort((a, b) => b.win - a.win);
  return { wins, baseWin, scatterCount, scatterWin, scatterIds, winCellIds };
}

// ============ 連消掉落 ============
export interface CascadeResult {
  grid: Grid;
  removedIds: string[];
  /** 參與中獎後原地轉化為百搭的金牌 */
  convertedIds: string[];
  createdIds: string[];
}

/**
 * 中獎符號立即消失，上方符號下落補位，最上方掉入全新符號。
 * 鍍金麻將牌若參與中獎並被消除，不會直接消失，而是原地轉化為百搭（Wild）。
 */
export function cascade(grid: Grid, winCellIds: Set<string>): CascadeResult {
  const removedIds: string[] = [];
  const convertedIds: string[] = [];
  const createdIds: string[] = [];
  const next: Grid = [];

  for (let r = 0; r < REELS; r++) {
    const survivors: Cell[] = [];
    for (const cell of grid[r]) {
      const isWinning = winCellIds.has(cell.id);
      if (!isWinning) {
        survivors.push(cell);
        continue;
      }
      if (cell.golden) {
        // 金牌 → 原地轉化為百搭，保留在盤面上
        convertedIds.push(cell.id);
        survivors.push({ id: cell.id, sym: 'wild', golden: false });
      } else {
        removedIds.push(cell.id);
      }
    }

    const missing = ROWS - survivors.length;
    const fresh: Cell[] = [];
    for (let i = 0; i < missing; i++) {
      const c = makeCell(r);
      fresh.push(c);
      createdIds.push(c.id);
    }
    // 新符號從上方補位，舊符號往下落
    next.push([...fresh, ...survivors]);
  }

  return { grid: next, removedIds, convertedIds, createdIds };
}

/** 用於旋轉動畫的隨機牌面 */
export function randomFace(): { sym: SymbolId; golden: boolean } {
  const sym = randomSymbol();
  return { sym, golden: sym !== 'scatter' && rng() < 0.08 };
}

export const money = (v: number) =>
  v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
