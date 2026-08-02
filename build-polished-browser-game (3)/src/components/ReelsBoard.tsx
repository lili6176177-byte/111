import {
  forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState,
} from 'react';
import { Grid, randomFace } from '../slot/engine';
import { SymbolId, REELS, ROWS } from '../slot/symbols';
import { TileFace, TileView } from './Tile';
import { audio } from '../slot/audio';

export interface BoardHandle {
  spin: (finalGrid: Grid, turbo: boolean) => Promise<void>;
  centers: (ids: string[]) => { x: number; y: number }[];
  boardRect: () => DOMRect | null;
}

interface Props {
  grid: Grid;
  winIds: Set<string>;
  explodeIds: Set<string>;
  convertIds: Set<string>;
  /** 有中獎時，未中獎的牌變暗 */
  dimNonWinners: boolean;
  onSize?: (cw: number, ch: number) => void;
}

const GAP = 6;
const STRIP_LEN = 22; // 1 補位 + 4 結果 + 17 隨機

const easeOutBack = (t: number, s = 1.15) => {
  const p = t - 1;
  return p * p * ((s + 1) * p + s) + 1;
};

export const ReelsBoard = forwardRef<BoardHandle, Props>(function ReelsBoard(
  { grid, winIds, explodeIds, convertIds, dimNonWinners }, ref
) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const stripRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tileRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const prevIds = useRef<Set<string>>(new Set());
  /** 旋轉落定時不套用「掉落」動畫（改由滾動帶交接） */
  const noDropRef = useRef(false);

  const [w, setW] = useState(0);
  const [h, setH] = useState(0);
  const [strips, setStrips] = useState<{ sym: SymbolId; golden: boolean }[][]>([]);
  const [revealed, setRevealed] = useState<boolean[]>([true, true, true, true, true]);
  const [spinning, setSpinning] = useState(false);
  const [landing, setLanding] = useState<number>(-1);

  // ---- 尺寸自適應 ----
  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const r = entries[0].contentRect;
      setW(r.width);
      setH(r.height);
    });
    ro.observe(el);
    setW(el.clientWidth);
    setH(el.clientHeight);
    return () => ro.disconnect();
  }, []);

  const { cellW, cellH, boardW, boardH, pitch } = useMemo(() => {
    const availW = Math.max(220, w);
    const availH = Math.max(180, h);
    let cw = (availW - GAP * (REELS + 1)) / REELS;
    let ch = cw * 1.16;
    const maxH = (availH - GAP * (ROWS + 1)) / ROWS;
    if (ch > maxH) { ch = maxH; cw = ch / 1.16; }
    cw = Math.min(cw, 132);
    ch = cw * 1.16;
    return {
      cellW: cw,
      cellH: ch,
      boardW: cw * REELS + GAP * (REELS + 1),
      boardH: ch * ROWS + GAP * (ROWS + 1),
      pitch: ch + GAP,
    };
  }, [w, h]);

  const posX = (reel: number) => GAP + reel * (cellW + GAP);
  const posY = (row: number) => GAP + row * (cellH + GAP);

  // ---- 判斷新生成的牌（用於掉落動畫） ----
  const createdInfo = useMemo(() => {
    const created = new Map<string, { spawnY: number; delay: number }>();
    if (noDropRef.current) return created;
    for (let r = 0; r < REELS; r++) {
      const col = grid[r] || [];
      const news = col.filter((c) => !prevIds.current.has(c.id));
      const k = news.length;
      col.forEach((c, row) => {
        if (!prevIds.current.has(c.id)) {
          created.set(c.id, {
            spawnY: posY(row) - k * pitch - 12,
            delay: r * 22 + (k - 1 - row) * 26,
          });
        }
      });
    }
    return created;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grid, cellH, cellW]);

  useEffect(() => {
    const s = new Set<string>();
    for (const col of grid) for (const c of col) s.add(c.id);
    prevIds.current = s;
  }, [grid]);

  // ---- 旋轉動畫 ----
  useImperativeHandle(ref, () => ({
    boardRect: () => boardRef.current?.getBoundingClientRect() ?? null,
    centers: (ids: string[]) =>
      ids
        .map((id) => tileRefs.current.get(id))
        .filter(Boolean)
        .map((el) => {
          const r = (el as HTMLDivElement).getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        }),
    spin: (finalGrid: Grid, turbo: boolean) =>
      new Promise<void>((resolve) => {
        // 建立每一軸的滾動帶：[補位, 結果x4, 隨機...]
        const built = finalGrid.map((col) => {
          const arr: { sym: SymbolId; golden: boolean }[] = [randomFace()];
          for (const c of col) arr.push({ sym: c.sym, golden: c.golden });
          for (let i = 0; i < STRIP_LEN - 5; i++) arr.push(randomFace());
          return arr;
        });

        noDropRef.current = true;
        setStrips(built);
        setRevealed([false, false, false, false, false]);
        setSpinning(true);
        audio.spinStart();

        const startFrom = -(STRIP_LEN - 4) * pitch;
        const target = -pitch;
        const stagger = turbo ? 42 : 105;
        const baseDur = turbo ? 340 : 780;
        const stepDur = turbo ? 55 : 135;

        const t0 = performance.now();
        const done = [false, false, false, false, false];
        const lastY = [0, 0, 0, 0, 0];

        const frame = (now: number) => {
          let allDone = true;
          for (let r = 0; r < REELS; r++) {
            const el = stripRefs.current[r];
            const begin = r * stagger;
            const dur = baseDur + r * stepDur;
            const t = (now - t0 - begin) / dur;

            if (t <= 0) {
              if (el) el.style.transform = `translate3d(0, ${startFrom}px, 0)`;
              allDone = false;
              continue;
            }
            if (t >= 1) {
              if (!done[r]) {
                done[r] = true;
                if (el) {
                  el.style.transform = `translate3d(0, ${target}px, 0)`;
                  el.style.filter = 'none';
                }
                setRevealed((prev) => {
                  const n = [...prev];
                  n[r] = true;
                  return n;
                });
                setLanding(r);
                audio.reelStop(r);
              }
              continue;
            }

            allDone = false;
            const e = easeOutBack(t);
            const y = startFrom + (target - startFrom) * e;
            const v = Math.abs(y - lastY[r]);
            lastY[r] = y;
            if (el) {
              el.style.transform = `translate3d(0, ${y}px, 0)`;
              const blur = Math.min(9, v * 0.34);
              el.style.filter = blur > 0.6 ? `blur(${blur.toFixed(2)}px)` : 'none';
            }
          }

          if (!allDone) requestAnimationFrame(frame);
          else {
            setSpinning(false);
            setTimeout(() => { noDropRef.current = false; }, 0);
            setTimeout(() => setLanding(-1), 320);
            resolve();
          }
        };

        requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(frame)));
      }),
  }));

  const stripWindowH = pitch * ROWS - GAP;

  return (
    <div ref={wrapRef} className="relative w-full h-full flex items-center justify-center">
      <div
        ref={boardRef}
        className="relative gold-frame rounded-2xl"
        style={{ width: boardW, height: boardH }}
      >
        {/* 卷軸柱背景 */}
        {Array.from({ length: REELS }).map((_, r) => (
          <div
            key={`slot-${r}`}
            className="reel-slot absolute"
            style={{ left: posX(r), top: GAP, width: cellW, height: stripWindowH }}
          />
        ))}

        {/* 已停止的牌（含連消掉落） */}
        {grid.map((col, r) =>
          col.map((cell, row) => {
            if (!revealed[r]) return null;
            const info = createdInfo.get(cell.id);
            return (
              <TileView
                key={cell.id}
                sym={cell.sym}
                golden={cell.golden}
                x={posX(r)}
                y={posY(row)}
                w={cellW}
                h={cellH}
                spawnY={info?.spawnY}
                delay={info?.delay ?? 0}
                winning={winIds.has(cell.id)}
                exploding={explodeIds.has(cell.id)}
                converting={convertIds.has(cell.id)}
                dimmed={dimNonWinners && !winIds.has(cell.id)}
                registerRef={(el) => {
                  if (el) tileRefs.current.set(cell.id, el);
                  else tileRefs.current.delete(cell.id);
                }}
              />
            );
          })
        )}

        {/* 旋轉中的滾動帶 */}
        {strips.map((strip, r) =>
          revealed[r] ? null : (
            <div
              key={`strip-${r}`}
              className="absolute overflow-hidden rounded-[10px]"
              style={{ left: posX(r), top: GAP, width: cellW, height: stripWindowH }}
            >
              <div
                ref={(el) => { stripRefs.current[r] = el; }}
                className="absolute left-0 top-0 w-full"
                style={{ willChange: 'transform, filter' }}
              >
                {strip.map((f, i) => (
                  <div
                    key={i}
                    className="absolute left-0"
                    style={{ top: i * pitch, width: cellW, height: cellH }}
                  >
                    <TileFace sym={f.sym} golden={f.golden} size={Math.min(cellW, cellH)} />
                  </div>
                ))}
              </div>
            </div>
          )
        )}

        {/* 落定閃光 */}
        {landing >= 0 && (
          <div
            key={`flash-${landing}`}
            className="absolute pointer-events-none rounded-[10px]"
            style={{
              left: posX(landing), top: GAP, width: cellW, height: stripWindowH,
              background: 'linear-gradient(180deg, rgba(255,225,150,.35), rgba(255,180,80,0) 60%)',
              animation: 'floatUp .32s ease-out forwards',
            }}
          />
        )}

        {/* 旋轉中遮罩上下漸層（增加景深） */}
        <div
          className="absolute inset-0 pointer-events-none rounded-2xl"
          style={{
            background:
              'linear-gradient(180deg, rgba(0,0,0,.55) 0%, rgba(0,0,0,0) 12%, rgba(0,0,0,0) 88%, rgba(0,0,0,.55) 100%)',
            opacity: spinning ? 1 : 0.45,
            transition: 'opacity .3s',
          }}
        />
      </div>
    </div>
  );
});
