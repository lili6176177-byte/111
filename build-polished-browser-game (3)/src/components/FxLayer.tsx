import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

export interface FxHandle {
  burst: (x: number, y: number, color: string, count?: number) => void;
  coinRain: (strength?: number) => void;
  ring: (x: number, y: number, color: string) => void;
}

interface P {
  x: number; y: number; vx: number; vy: number; g: number;
  size: number; life: number; max: number; color: string;
  rot: number; vr: number; type: 'spark' | 'coin' | 'petal';
  active: boolean;
}

interface Ring { x: number; y: number; r: number; max: number; color: string; a: number; }

export const FxLayer = forwardRef<FxHandle, { intense?: boolean }>(function FxLayer({ intense }, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const parts = useRef<P[]>([]);
  const rings = useRef<Ring[]>([]);
  const ambient = useRef<P[]>([]);
  const intenseRef = useRef(!!intense);
  intenseRef.current = !!intense;

  useEffect(() => {
    for (let i = 0; i < 300; i++) {
      parts.current.push({
        x: 0, y: 0, vx: 0, vy: 0, g: 900, size: 3, life: 0, max: 1,
        color: '#ffd97a', rot: 0, vr: 0, type: 'spark', active: false,
      });
    }
  }, []);

  const spawn = (cfg: Partial<P>) => {
    const p = parts.current.find((q) => !q.active);
    if (!p) return;
    Object.assign(p, {
      g: 900, size: 3, color: '#ffd97a', rot: Math.random() * 6.28,
      vr: (Math.random() - 0.5) * 12, type: 'spark', active: true,
    }, cfg);
    p.life = p.max;
  };

  useImperativeHandle(ref, () => ({
    burst: (x, y, color, count = 16) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 120 + Math.random() * 380;
        spawn({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120,
          size: 2 + Math.random() * 4, color, max: 0.5 + Math.random() * 0.5,
          type: 'spark', g: 1100,
        });
      }
      for (let i = 0; i < Math.max(2, count / 5); i++) {
        const a = Math.random() * Math.PI * 2;
        spawn({
          x, y, vx: Math.cos(a) * (90 + Math.random() * 200),
          vy: Math.sin(a) * 150 - 260, size: 9 + Math.random() * 7,
          color: '#ffd764', max: 0.9 + Math.random() * 0.5, type: 'coin', g: 1500,
        });
      }
    },
    ring: (x, y, color) => rings.current.push({ x, y, r: 6, max: 130, color, a: 1 }),
    coinRain: (strength = 1) => {
      const W = window.innerWidth;
      const n = Math.floor(50 * strength);
      for (let i = 0; i < n; i++) {
        spawn({
          x: Math.random() * W, y: -30 - Math.random() * 400,
          vx: (Math.random() - 0.5) * 90, vy: 180 + Math.random() * 320,
          size: 10 + Math.random() * 12, color: Math.random() > 0.35 ? '#ffd764' : '#ff5f5f',
          max: 2.6, type: 'coin', g: 620,
        });
      }
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // 環境金塵
    for (let i = 0; i < 46; i++) {
      ambient.current.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        vx: (Math.random() - 0.5) * 16,
        vy: -8 - Math.random() * 22,
        g: 0, size: 1 + Math.random() * 2.6, life: 1, max: 1,
        color: Math.random() > 0.4 ? 'rgba(255,215,120,' : 'rgba(255,140,90,',
        rot: 0, vr: 0, type: 'petal', active: true,
      });
    }

    const drawCoin = (p: P) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      const sq = Math.abs(Math.cos(p.rot * 1.4));
      ctx.scale(0.35 + sq * 0.65, 1);
      const g = ctx.createLinearGradient(0, -p.size, 0, p.size);
      g.addColorStop(0, '#fff3c4');
      g.addColorStop(0.5, p.color);
      g.addColorStop(1, '#9a6a12');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(120,80,10,.75)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = 'rgba(120,80,10,.6)';
      const hs = p.size * 0.3;
      ctx.fillRect(-hs / 2, -hs / 2, hs, hs);
      ctx.restore();
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      // 環境
      ctx.save();
      for (const a of ambient.current) {
        a.x += a.vx * dt;
        a.y += a.vy * dt * (intenseRef.current ? 1.7 : 1);
        if (a.y < -20) { a.y = window.innerHeight + 20; a.x = Math.random() * window.innerWidth; }
        if (a.x < -20) a.x = window.innerWidth + 20;
        if (a.x > window.innerWidth + 20) a.x = -20;
        const tw = 0.25 + 0.4 * Math.abs(Math.sin(now * 0.001 + a.x));
        ctx.fillStyle = `${a.color}${tw})`;
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 光環
      for (let i = rings.current.length - 1; i >= 0; i--) {
        const r = rings.current[i];
        r.r += 460 * dt;
        r.a = Math.max(0, 1 - r.r / r.max);
        if (r.a <= 0) { rings.current.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = r.a;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 4 * r.a + 1;
        ctx.shadowColor = r.color;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 粒子
      for (const p of parts.current) {
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) { p.active = false; continue; }
        p.vy += p.g * dt;
        p.vx *= 0.995;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        const alpha = Math.min(1, p.life / p.max * 1.6);

        ctx.save();
        ctx.globalAlpha = alpha;
        if (p.type === 'coin') {
          drawCoin(p);
        } else {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
          ctx.fillRect(-p.size * 1.6, -p.size * 0.45, p.size * 3.2, p.size * 0.9);
        }
        ctx.restore();
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: 40 }}
    />
  );
});
