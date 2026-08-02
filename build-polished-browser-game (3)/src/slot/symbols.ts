// ============ 麻將符號定義 / 賠付表 / 卷軸權重 ============

export type SymbolId =
  | 'fa' | 'zhong' | 'bai'                 // 三元牌（最高賠付）
  | 'tong5' | 'tong2'                      // 筒子（中等）
  | 'tiao5' | 'tiao2'                      // 條子（中低）
  | 'wan8' | 'wan2'                        // 萬字（節奏調節）
  | 'scatter'                              // 胡字奪寶
  | 'wild';                                // 金元寶百搭

export interface SymbolDef {
  id: SymbolId;
  /** 主字（大字） */
  glyph: string;
  /** 上方小字（例如 九 / 一） */
  sub?: string;
  name: string;
  group: '三元牌' | '風牌' | '筒子' | '條子' | '萬字' | '奪寶' | '百搭';
  color: string;
  /** 每一條中獎路的賠付 = 倍數 × 總投注 （3 / 4 / 5 連） */
  pays: [number, number, number];
}

export const SYMBOLS: Record<SymbolId, SymbolDef> = {
  fa:      { id: 'fa',     glyph: '發', name: '發財',   group: '三元牌', color: '#0b7a43', pays: [1.20, 4.00, 25.0] },
  zhong:   { id: 'zhong',  glyph: '中', name: '紅中',   group: '三元牌', color: '#c8102e', pays: [1.00, 3.20, 20.0] },
  bai:     { id: 'bai',    glyph: '□',  name: '白板',   group: '三元牌', color: '#1a5fb4', pays: [0.80, 2.60, 15.0] },

  tong5:   { id: 'tong5',  glyph: '●', sub: '五筒', name: '五筒', group: '筒子', color: '#1e5aa8', pays: [0.20, 0.60, 3.0] },
  tong2:   { id: 'tong2',  glyph: '●', sub: '二筒', name: '二筒', group: '筒子', color: '#2a76c9', pays: [0.16, 0.50, 2.5] },

  tiao5:   { id: 'tiao5',  glyph: '▮', sub: '五條', name: '五條', group: '條子', color: '#0f7b43', pays: [0.13, 0.40, 2.0] },
  tiao2:   { id: 'tiao2',  glyph: '▮', sub: '二條', name: '二條', group: '條子', color: '#149257', pays: [0.10, 0.32, 1.6] },

  wan8:    { id: 'wan8',   glyph: '萬', sub: '八', name: '八萬', group: '萬字', color: '#b3261e', pays: [0.08, 0.25, 1.25] },
  wan2:    { id: 'wan2',   glyph: '萬', sub: '二', name: '二萬', group: '萬字', color: '#d0453b', pays: [0.06, 0.20, 1.00] },

  scatter: { id: 'scatter', glyph: '胡', name: '胡（奪寶）', group: '奪寶', color: '#ffd97a', pays: [2, 10, 50] },
  wild:    { id: 'wild',    glyph: '寶', name: '金元寶（百搭）', group: '百搭', color: '#ffe9a8', pays: [0, 0, 0] },
};

/** 參與 1024 路連線計算的一般符號（不含奪寶與百搭本身） */
export const PAYING_SYMBOLS: SymbolId[] = [
  'fa', 'zhong', 'bai',
  'tong5', 'tong2', 'tiao5', 'tiao2', 'wan8', 'wan2',
];

/** 卷軸權重（數字越大越常出現）—— 低賠付牌出現頻率高 */
export const WEIGHTS: Record<string, number> = {
  fa: 8, zhong: 9, bai: 10,
  tong5: 18, tong2: 19,
  tiao5: 20, tiao2: 21,
  wan8: 24, wan2: 26,
  scatter: 3,
};

/** 只有第 2、3、4 軸（index 1~3）會出現鍍金麻將牌 */
export const GOLD_CHANCE = [0, 0.13, 0.16, 0.13, 0];

export const REELS = 5;
export const ROWS = 4;
export const TOTAL_WAYS = 1024; // 4^5

/** 連消倍數：主遊戲 x1 → x2 → x3 → x5 */
export const BASE_MULTIPLIERS = [1, 2, 3, 5];
/** 連消倍數：免費遊戲 x2 → x4 → x6 → x10 */
export const FREE_MULTIPLIERS = [2, 4, 6, 10];

export function getMultiplier(cascadeIndex: number, isFree: boolean): number {
  const table = isFree ? FREE_MULTIPLIERS : BASE_MULTIPLIERS;
  return table[Math.min(cascadeIndex, table.length - 1)];
}

/** 免費遊戲場次：3 個胡 = 12、4 個 = 14、5 個 = 16 */
export function freeSpinsAwarded(scatters: number): number {
  if (scatters < 3) return 0;
  return 12 + (Math.min(scatters, 5) - 3) * 2;
}
