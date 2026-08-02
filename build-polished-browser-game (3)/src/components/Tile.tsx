import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { SymbolId, SYMBOLS } from '../slot/symbols';

// ============ 純視覺牌面 ============
interface FaceProps {
  sym: SymbolId;
  golden?: boolean;
  size: number;
}

export const TileFace: React.FC<FaceProps> = ({ sym, golden, size }) => {
  const def = SYMBOLS[sym];
  const isWild = sym === 'wild';
  const isScatter = sym === 'scatter';

  const cls = [
    'tile-body w-full h-full',
    golden ? 'tile-gold' : '',
    isWild ? 'tile-wild' : '',
    isScatter ? 'tile-scatter' : '',
  ].join(' ');

  const mainSize = def.sub ? size * 0.42 : size * 0.58;
  
  // 二萬、八萬特殊配色：上黑下紅
  const isWanzi = sym === 'wan2' || sym === 'wan8';
  const subColor = isWanzi ? '#1a1a1a' : def.color;  // 上面小字黑色
  const glyphColor = isWanzi ? '#c8102e' : (isScatter ? '#ffd97a' : def.color);  // 下面大字紅色
  
  // 條子牌（二條、五條）和筒子牌（二筒、五筒）特殊圖案渲染
  const isTiao = sym === 'tiao2' || sym === 'tiao5';
  const isTong = sym === 'tong2' || sym === 'tong5';
  const isFa = sym === 'fa';      // 發財
  const isBai = sym === 'bai';    // 白板

  return (
    <div className={cls} style={{ width: '100%', height: '100%' }}>
      <div className="tile-face">
        {isWild ? (
          // 金元寶百搭：上面「百搭」兩個字，下面元寶
          <div className="flex flex-col items-center justify-center leading-none">
            {/* 上面：百搭 */}
            <span
              className="font-cn font-black"
              style={{
                fontSize: size * 0.26,
                color: '#b47a12',
                textShadow: '1px 1px 0 rgba(255,255,255,0.5)',
                marginBottom: size * 0.02,
              }}
            >
              百搭
            </span>
            {/* 下面：元寶 */}
            <svg width={size * 0.45} height={size * 0.32} viewBox="0 0 100 72" aria-hidden>
              <defs>
                <linearGradient id="goldTop" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fff8e7" />
                  <stop offset="30%" stopColor="#ffd764" />
                  <stop offset="70%" stopColor="#e5a835" />
                  <stop offset="100%" stopColor="#b47a12" />
                </linearGradient>
                <linearGradient id="goldBody" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffd764" />
                  <stop offset="50%" stopColor="#e5a835" />
                  <stop offset="100%" stopColor="#b47a12" />
                </linearGradient>
              </defs>
              {/* 元寶底部 */}
              <ellipse cx="50" cy="55" rx="38" ry="12" fill="#9a6a12" />
              {/* 元寶主體 */}
              <path
                d="M20 50 Q15 35 30 25 Q40 18 50 18 Q60 18 70 25 Q85 35 80 50 Q75 62 50 65 Q25 62 20 50 Z"
                fill="url(#goldBody)" stroke="#8a5a0a" strokeWidth="1.5"
              />
              {/* 元寶上部弧形 */}
              <ellipse cx="50" cy="25" rx="22" ry="10" fill="url(#goldTop)" stroke="#8a5a0a" strokeWidth="1" />
              {/* 元寶中間凸起 */}
              <ellipse cx="50" cy="35" rx="15" ry="8" fill="#fff4c8" opacity="0.6" />
              {/* 高光 */}
              <ellipse cx="35" cy="30" rx="8" ry="4" fill="#ffffff" opacity="0.4" />
            </svg>
          </div>
        ) : isScatter ? (
          // 胡字奪寶：紅色胡字 + 旋轉黃色光圍繞（無背景）
          <div className="flex items-center justify-center leading-none relative w-full h-full">
            {/* 旋轉的黃色光暈 */}
            <div 
              className="absolute"
              style={{
                width: size * 0.85,
                height: size * 0.85,
                animation: 'spin 2s linear infinite',
              }}
            >
              <svg width="100%" height="100%" viewBox="0 0 100 100" aria-hidden>
                <defs>
                  <linearGradient id="glowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#ffd764" stopOpacity="0.9" />
                    <stop offset="50%" stopColor="#ffb347" stopOpacity="0.6" />
                    <stop offset="100%" stopColor="#ffd764" stopOpacity="0.9" />
                  </linearGradient>
                </defs>
                {/* 四個弧形光暈 */}
                <path d="M50 5 Q75 5 90 25" stroke="url(#glowGrad)" strokeWidth="4" fill="none" strokeLinecap="round" />
                <path d="M95 50 Q95 75 75 90" stroke="url(#glowGrad)" strokeWidth="4" fill="none" strokeLinecap="round" />
                <path d="M50 95 Q25 95 10 75" stroke="url(#glowGrad)" strokeWidth="4" fill="none" strokeLinecap="round" />
                <path d="M5 50 Q5 25 25 10" stroke="url(#glowGrad)" strokeWidth="4" fill="none" strokeLinecap="round" />
              </svg>
            </div>
            {/* 紅色胡字 */}
            <span
              className="font-cn font-black relative z-10"
              style={{
                fontSize: size * 0.55,
                color: '#d92b2b',
                textShadow: '0 0 8px rgba(255, 200, 100, 0.6)',
              }}
            >
              胡
            </span>
          </div>
        ) : isTiao ? (
          // 條子牌圖案（二條、五條）
          <div className="flex items-center justify-center leading-none">
            <svg width={size * 0.7} height={size * 0.55} viewBox="0 0 70 55" aria-hidden>
              {sym === 'tiao2' ? (
                // 二條：兩條綠色豎線
                <>
                  <rect x="22" y="8" width="10" height="38" rx="4" fill="#0a5c36" stroke="#ffffff" strokeWidth="1.5"/>
                  <rect x="38" y="8" width="10" height="38" rx="4" fill="#0a5c36" stroke="#ffffff" strokeWidth="1.5"/>
                </>
              ) : (
                // 五條：四條綠色＋中間一條紅色
                <>
                  <rect x="12" y="6" width="9" height="18" rx="3" fill="#0a5c36" stroke="#ffffff" strokeWidth="1"/>
                  <rect x="12" y="30" width="9" height="18" rx="3" fill="#0a5c36" stroke="#ffffff" strokeWidth="1"/>
                  <rect x="49" y="6" width="9" height="18" rx="3" fill="#0a5c36" stroke="#ffffff" strokeWidth="1"/>
                  <rect x="49" y="30" width="9" height="18" rx="3" fill="#0a5c36" stroke="#ffffff" strokeWidth="1"/>
                  <rect x="30" y="16" width="10" height="22" rx="3" fill="#c8102e" stroke="#ffffff" strokeWidth="1.5"/>
                </>
              )}
            </svg>
          </div>
        ) : isTong ? (
          // 筒子牌圖案（二筒、五筒）
          <div className="flex items-center justify-center leading-none">
            <svg width={size * 0.65} height={size * 0.65} viewBox="0 0 65 65" aria-hidden>
              {sym === 'tong2' ? (
                // 二筒：兩個綠色圓圈
                <>
                  <circle cx="32" cy="18" r="11" fill="#0a5c36" stroke="#ffffff" strokeWidth="2"/>
                  <circle cx="32" cy="47" r="11" fill="#0a5c36" stroke="#ffffff" strokeWidth="2"/>
                </>
              ) : (
                // 五筒：四個綠色＋中間一個紅色
                <>
                  <circle cx="18" cy="18" r="9" fill="#0a5c36" stroke="#ffffff" strokeWidth="1.5"/>
                  <circle cx="47" cy="18" r="9" fill="#0a5c36" stroke="#ffffff" strokeWidth="1.5"/>
                  <circle cx="18" cy="47" r="9" fill="#0a5c36" stroke="#ffffff" strokeWidth="1.5"/>
                  <circle cx="47" cy="47" r="9" fill="#0a5c36" stroke="#ffffff" strokeWidth="1.5"/>
                  <circle cx="32" cy="32" r="10" fill="#c8102e" stroke="#ffffff" strokeWidth="2"/>
                </>
              )}
            </svg>
          </div>
        ) : isFa ? (
          // 發財：綠色「發」字
          <div className="flex items-center justify-center leading-none">
            <span
              className="font-cn font-black"
              style={{
                fontSize: size * 0.6,
                color: '#0b7a43',
                textShadow: '2px 2px 0 rgba(0,0,0,0.15), -1px -1px 0 rgba(255,255,255,0.3)',
              }}
            >
              發
            </span>
          </div>
        ) : isBai ? (
          // 白板：藍色邊框長方形
          <div className="flex items-center justify-center leading-none">
            <svg width={size * 0.5} height={size * 0.7} viewBox="0 0 50 70" aria-hidden>
              <rect
                x="6" y="8" width="38" height="54" rx="4"
                fill="#f8f5f0"
                stroke="#1a5fb4"
                strokeWidth="4"
              />
              <rect
                x="10" y="12" width="30" height="46" rx="2"
                fill="none"
                stroke="#1a5fb4"
                strokeWidth="1.5"
              />
            </svg>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center leading-none">
            {def.sub && (
              <span
                className="tile-glyph font-cn"
                style={{ fontSize: size * 0.26, color: subColor, opacity: 0.92 }}
              >
                {def.sub}
              </span>
            )}
            <span
              className="tile-glyph font-cn"
              style={{
                fontSize: mainSize,
                color: glyphColor,
                marginTop: def.sub ? size * 0.01 : 0,
              }}
            >
              {def.glyph}
            </span>
            {isScatter && (
              <span
                className="font-cn tracking-widest"
                style={{ fontSize: size * 0.13, color: '#ffb347', marginTop: size * 0.02 }}
              >
                奪寶
              </span>
            )}
          </div>
        )}

        {golden && (
          <span
            className="absolute font-cn"
            style={{
              bottom: size * 0.03, fontSize: size * 0.11, color: '#5c3406',
              letterSpacing: '0.15em', fontWeight: 900,
            }}
          >
            金
          </span>
        )}
      </div>
    </div>
  );
};

// ============ 帶掉落／彈跳動畫的格子 ============
interface TileViewProps {
  sym: SymbolId;
  golden: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  /** 新生成的牌：從盤面上方落下 */
  spawnY?: number;
  delay: number;
  winning: boolean;
  exploding: boolean;
  converting: boolean;
  dimmed: boolean;
  registerRef?: (el: HTMLDivElement | null) => void;
}

export const TileView: React.FC<TileViewProps> = ({
  sym, golden, x, y, w, h, spawnY, delay, winning, exploding, converting, dimmed, registerRef,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    registerRef?.(el);
    const startY = spawnY !== undefined ? spawnY : y;
    el.style.transform = `translate3d(${x}px, ${startY}px, 0)`;
    if (spawnY !== undefined) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (!ref.current) return;
          ref.current.style.transition = `transform 430ms cubic-bezier(.28,1.32,.42,1) ${delay}ms`;
          ref.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        });
      });
    }
    mounted.current = true;
    return () => registerRef?.(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || !mounted.current) return;
    el.style.transition = `transform 380ms cubic-bezier(.26,1.3,.45,1) ${delay}ms`;
    el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }, [x, y, delay]);

  const inner = [
    'w-full h-full',
    winning && !exploding ? 'tile-win' : '',
    exploding ? 'tile-pop' : '',
    converting ? 'tile-flip' : '',
    spawnY === undefined && !winning ? '' : '',
  ].join(' ');

  return (
    <div
      ref={ref}
      className="tile-shell"
      style={{
        width: w,
        height: h,
        opacity: dimmed ? 0.34 : 1,
        filter: dimmed ? 'saturate(.5) brightness(.75)' : undefined,
        zIndex: winning ? 6 : 2,
      }}
    >
      <div className={inner}>
        <TileFace sym={sym} golden={golden} size={Math.min(w, h)} />
      </div>
    </div>
  );
};
