import React from 'react';
import { SYMBOLS, SymbolId, PAYING_SYMBOLS, BASE_MULTIPLIERS, FREE_MULTIPLIERS } from '../slot/symbols';
import { TileFace } from './Tile';
import { money } from '../slot/engine';

export const BET_SIZES = [0.01, 0.02, 0.03, 0.05, 0.1, 0.2, 0.3, 0.5, 1, 2];
export const BET_MULTS = [1, 2, 3, 5, 8, 10, 15, 20];
export const AUTO_OPTIONS = [10, 20, 30, 50, 100, 500];
/** 投注總額 = 投注大小 × 投注倍數 × 10 */
export const calcTotalBet = (size: number, mult: number) =>
  Math.round(size * mult * 10 * 100) / 100;

// ============ 通用彈窗外框 ============
const Modal: React.FC<{ title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }> = ({
  title, onClose, children, wide,
}) => (
  <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm">
    <div className={`panel rounded-2xl w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} max-h-[88vh] flex flex-col banner-in`}>
      <div className="flex items-center justify-between px-5 py-3 border-b border-[#f2cf7a]/25">
        <h3 className="font-deco text-2xl gold-text">{title}</h3>
        <button
          onClick={onClose}
          className="btn-dark w-9 h-9 rounded-lg font-bold text-lg leading-none"
          aria-label="關閉"
        >
          ✕
        </button>
      </div>
      <div className="overflow-y-auto px-5 py-4 text-[#f3e2bd]">{children}</div>
    </div>
  </div>
);

// ============ 賠付表 ============
export const PaytableModal: React.FC<{ totalBet: number; onClose: () => void }> = ({ totalBet, onClose }) => {
  const row = (id: SymbolId) => {
    const s = SYMBOLS[id];
    return (
      <div key={id} className="flex items-center gap-3 py-2 border-b border-white/5 last:border-0">
        <div className="w-11 h-[52px] shrink-0">
          <TileFace sym={id} size={44} />
        </div>
        <div className="w-24 shrink-0">
          <div className="font-cn font-bold text-[#ffe6ae] text-sm">{s.name}</div>
          <div className="text-[10px] text-[#c9a86c]">{s.group}</div>
        </div>
        <div className="flex-1 grid grid-cols-3 gap-1.5 text-center font-num text-xs">
          {[3, 4, 5].map((n, i) => (
            <div key={n} className="rounded-md bg-black/35 border border-[#f2cf7a]/15 py-1">
              <div className="text-[10px] text-[#c9a86c]">{n} 連</div>
              <div className="text-[#ffd97a] font-bold">×{s.pays[i]}</div>
              <div className="text-[10px] text-[#9fd6a8]">{money(s.pays[i] * totalBet)}</div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <Modal title="賠付表" onClose={onClose} wide>
      <div className="mb-4 rounded-xl bg-black/35 border border-[#f2cf7a]/25 p-3 text-xs leading-relaxed">
        <p className="text-[#ffd97a] font-bold mb-1 font-cn">1,024 路賠付</p>
        <p>
          從最左邊第 <b>1 軸</b> 開始，連續 <b>3 個以上相鄰軸</b> 出現相同符號，
          不論位於上、中、下任何一列皆算中獎。每軸 4 個位置，
          5 軸共 4×4×4×4×4 = <b className="text-[#ffd97a]">1,024</b> 條賠付路徑。
        </p>
        <p className="mt-1 text-[#c9a86c]">下方數值為「每一條路」的賠付倍數（綠色為以目前總投注 {money(totalBet)} 計算的金額）。</p>
      </div>

      {/* 特殊符號 */}
      <div className="grid sm:grid-cols-2 gap-3 mb-4">
        <div className="rounded-xl bg-gradient-to-b from-[#5b0f16]/70 to-black/40 border border-[#f2cf7a]/30 p-3 flex gap-3">
          <div className="w-12 h-14 shrink-0"><TileFace sym="scatter" size={48} /></div>
          <div className="text-xs">
            <div className="font-cn font-bold text-[#ffd97a]">胡（奪寶 Scatter）</div>
            <p className="mt-1 leading-relaxed">
              不參與一般連線。任意位置出現：<br />
              3 個 → <b>12</b> 次免費遊戲（並派彩 ×2）<br />
              4 個 → <b>14</b> 次（12+2，派彩 ×10）<br />
              5 個 → <b>16</b> 次（12+4，派彩 ×50）
            </p>
          </div>
        </div>
        <div className="rounded-xl bg-gradient-to-b from-[#5b0f16]/70 to-black/40 border border-[#f2cf7a]/30 p-3 flex gap-3">
          <div className="w-12 h-14 shrink-0"><TileFace sym="wild" size={48} /></div>
          <div className="text-xs">
            <div className="font-cn font-bold text-[#ffd97a]">金元寶（百搭 Wild）</div>
            <p className="mt-1 leading-relaxed">
              第 2、3、4 軸可能出現<b className="text-[#ffd764]">鍍金麻將牌</b>。
              金牌參與中獎並被消除後，不會直接消失，
              而是在下一輪掉落補位時<b>原地轉化為百搭</b>，
              可替代除「胡」以外的所有符號。
            </p>
          </div>
        </div>
      </div>

      {/* 倍數表 */}
      <div className="grid sm:grid-cols-2 gap-3 mb-4 text-xs">
        <div className="rounded-xl bg-black/35 border border-[#f2cf7a]/20 p-3">
          <div className="font-cn font-bold text-[#ffd97a] mb-2">主遊戲連消倍數</div>
          <div className="flex gap-2">
            {BASE_MULTIPLIERS.map((m, i) => (
              <div key={i} className="flex-1 text-center rounded-lg bg-[#f2cf7a]/10 border border-[#f2cf7a]/25 py-1.5">
                <div className="text-[10px] text-[#c9a86c]">{i === 0 ? '初始' : `第${i}次連消`}</div>
                <div className="font-num font-bold text-[#ffd97a] text-base">×{m}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-xl bg-black/35 border border-[#ff9f43]/30 p-3">
          <div className="font-cn font-bold text-[#ffb347] mb-2">免費遊戲連消倍數</div>
          <div className="flex gap-2">
            {FREE_MULTIPLIERS.map((m, i) => (
              <div key={i} className="flex-1 text-center rounded-lg bg-[#ff9f43]/10 border border-[#ff9f43]/30 py-1.5">
                <div className="text-[10px] text-[#c9a86c]">{i === 0 ? '初始' : `第${i}次連消`}</div>
                <div className="font-num font-bold text-[#ffb347] text-base">×{m}</div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[10px] text-[#c9a86c]">免費遊戲中倍數永不重置，直到出現未中獎的旋轉。</p>
        </div>
      </div>

      <div className="rounded-xl bg-black/25 border border-[#f2cf7a]/15 p-3">
        {PAYING_SYMBOLS.map(row)}
      </div>
    </Modal>
  );
};

// ============ 遊戲規則 ============
export const RulesModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <Modal title="遊戲規則" onClose={onClose} wide>
    <div className="space-y-3 text-xs leading-relaxed">
      {[
        ['盤面與路數', '5 軸 × 4 列，1,024 路賠付。從第 1 軸起連續 3 軸以上出現相同符號即中獎，與所在列無關。中獎由 RNG 隨機數生成器決定。'],
        ['消除與掉落', '所有形成中獎組合的符號會立即消失，上方符號下落補位並掉入新符號。若新組合再度中獎，會再次消除與補位，理論上可無限延續。'],
        ['連消倍數', '主遊戲：初始 ×1 →第1次連消 ×2 →第2次 ×3 →第3次以後 ×5。單轉最終贏分 = 該回合每次連消贏分 × 對應倍數的總和。'],
        ['鍍金麻將牌', '第 2、3、4 軸可能出現鍍金牌。金牌參與中獎被消除後，會原地轉化為百搭（金元寶），可替代除「胡」以外的所有符號。'],
        ['免費遊戲', '任意位置出現 3 / 4 / 5 個「胡」→ 12 / 14 / 16 次免費遊戲。免費遊戲倍數升級為 ×2 → ×4 → ×6 → ×10，且永不重置直到出現未中獎旋轉。期間再出現 3 個以上「胡」可重新觸發，場次累加。'],
        ['最高潛力', '當盤面在 ×10 倍數狀態下出現連續消除，即使是低分牌也會被大幅放大，最高中獎潛力可達 25,000 倍。'],
      ].map(([t, d]) => (
        <div key={t} className="rounded-xl bg-black/30 border border-[#f2cf7a]/18 p-3">
          <div className="font-cn font-bold text-[#ffd97a] mb-1">{t}</div>
          <p>{d}</p>
        </div>
      ))}

      <div className="rounded-xl bg-black/30 border border-[#f2cf7a]/18 p-3">
        <div className="font-cn font-bold text-[#ffd97a] mb-2">按鍵功能</div>
        <ul className="grid sm:grid-cols-2 gap-x-4 gap-y-1.5">
          {[
            ['旋轉', '進行一次普通旋轉（快捷鍵：空白鍵）'],
            ['極速旋轉', '點擊啟動或停止，減少主遊戲中卷軸旋轉的持續時間'],
            ['自動旋轉', '依所選次數進行自動遊戲，點擊數值以選擇次數'],
            ['聲音', '點擊打開或關閉遊戲聲音'],
            ['＋ / －', '點擊增加或減少投注金額'],
            ['賠付表', '顯示中獎組合以及賠付表'],
            ['現金錢包', '點擊顯示不同錢包的餘額'],
            ['規則', '顯示遊戲規則和按鍵功能'],
            ['投注金額', '點擊顯示投注選項（投注大小／倍數／總額／最大投注）'],
            ['贏獎金額', '顯示本回合累計贏得的金額'],
          ].map(([k, v]) => (
            <li key={k} className="flex gap-2">
              <span className="text-[#ffd97a] font-bold shrink-0 font-cn">{k}</span>
              <span className="text-[#d9c49a]">{v}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  </Modal>
);

// ============ 投注設定 ============
interface BetProps {
  size: number; mult: number;
  onChange: (size: number, mult: number) => void;
  onClose: () => void;
  balance: number;
}
export const BetModal: React.FC<BetProps> = ({ size, mult, onChange, onClose, balance }) => {
  const sizeIdx = Math.max(0, BET_SIZES.indexOf(size));
  const multIdx = Math.max(0, BET_MULTS.indexOf(mult));
  const total = calcTotalBet(size, mult);

  const slider = (
    label: string, idx: number, list: number[], fmt: (v: number) => string,
    onIdx: (i: number) => void
  ) => (
    <div className="mb-4">
      <div className="flex justify-between items-baseline mb-1.5">
        <span className="font-cn text-sm text-[#ffd97a]">{label}</span>
        <span className="font-num font-bold text-lg text-white">{fmt(list[idx])}</span>
      </div>
      <input
        type="range" min={0} max={list.length - 1} step={1} value={idx}
        onChange={(e) => onIdx(Number(e.target.value))}
        style={{ ['--pct' as string]: `${(idx / (list.length - 1)) * 100}%` }}
        className="w-full"
      />
    </div>
  );

  return (
    <Modal title="投注金額" onClose={onClose}>
      {slider('投注大小', sizeIdx, BET_SIZES, (v) => money(v), (i) => onChange(BET_SIZES[i], mult))}
      {slider('投注倍數', multIdx, BET_MULTS, (v) => `×${v}`, (i) => onChange(size, BET_MULTS[i]))}

      <div className="rounded-xl bg-black/40 border border-[#f2cf7a]/30 p-3 flex items-center justify-between mb-4">
        <div>
          <div className="text-[11px] text-[#c9a86c] font-cn">投注總額</div>
          <div className="font-num text-2xl font-bold gold-text">{money(total)}</div>
        </div>
        <div className="text-right">
          <div className="text-[11px] text-[#c9a86c] font-cn">餘額</div>
          <div className="font-num text-lg text-[#9fd6a8]">{money(balance)}</div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2 mb-4">
        {[0.5, 1, 2, 5].map((f) => (
          <button
            key={f}
            onClick={() => {
              const target = total * f;
              let best = BET_SIZES[0], bestM = BET_MULTS[0], diff = Infinity;
              for (const s of BET_SIZES) for (const m of BET_MULTS) {
                const d = Math.abs(calcTotalBet(s, m) - target);
                if (d < diff) { diff = d; best = s; bestM = m; }
              }
              onChange(best, bestM);
            }}
            className="btn-dark rounded-lg py-2 text-xs font-bold font-num"
          >
            ×{f}
          </button>
        ))}
      </div>

      <button
        onClick={() => onChange(BET_SIZES[BET_SIZES.length - 1], BET_MULTS[BET_MULTS.length - 1])}
        className="btn-gold w-full rounded-xl py-3 font-cn font-bold text-base"
      >
        最大投注
      </button>
    </Modal>
  );
};

// ============ 自動旋轉 ============
export const AutoModal: React.FC<{ onPick: (n: number) => void; onClose: () => void }> = ({ onPick, onClose }) => (
  <Modal title="自動旋轉" onClose={onClose}>
    <p className="text-xs text-[#c9a86c] mb-3 font-cn">點擊數值以選擇自動旋轉的次數，中途可隨時點擊停止。</p>
    <div className="grid grid-cols-3 gap-3">
      {AUTO_OPTIONS.map((n) => (
        <button
          key={n}
          onClick={() => { onPick(n); onClose(); }}
          className="btn-gold rounded-xl py-4 font-num font-bold text-xl"
        >
          {n}
        </button>
      ))}
    </div>
  </Modal>
);

// ============ 現金錢包 ============
export const WalletModal: React.FC<{ balance: number; onClose: () => void; onTopUp: () => void }> = ({
  balance, onClose, onTopUp,
}) => (
  <Modal title="現金錢包" onClose={onClose}>
    <div className="space-y-3">
      {[
        { n: '主錢包（現金）', v: balance, c: '#9fd6a8', main: true },
        { n: '獎金錢包', v: 0, c: '#ffd97a' },
        { n: '免費遊戲券', v: 0, c: '#ff9f43' },
      ].map((w) => (
        <div key={w.n} className={`rounded-xl p-4 flex items-center justify-between border ${w.main ? 'bg-[#f2cf7a]/10 border-[#f2cf7a]/40' : 'bg-black/30 border-white/10'}`}>
          <span className="font-cn text-sm">{w.n}</span>
          <span className="font-num font-bold text-xl" style={{ color: w.c }}>{money(w.v)}</span>
        </div>
      ))}
      <button onClick={onTopUp} className="btn-gold w-full rounded-xl py-3 font-cn font-bold">
        補充遊戲幣（示範用 +10,000）
      </button>
      <p className="text-[10px] text-[#c9a86c] text-center font-cn">本遊戲為娛樂示範，所有金額皆為虛擬遊戲幣。</p>
    </div>
  </Modal>
);
