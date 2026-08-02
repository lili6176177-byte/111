// 程序化東方風格音效引擎（Web Audio API，無需外部音檔）

class SlotAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  public enabled = true;

  private musicTimer: number | null = null;
  private step = 0;
  private nextTime = 0;
  private playing = false;
  public intense = false; // 免費遊戲時更熱鬧

  init() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? 1 : 0;
      this.master.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.32;
      this.musicGain.connect(this.master);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.85;
      this.sfxGain.connect(this.master);
    } catch {
      /* 不支援音訊 */
    }
  }

  resume() {
    this.init();
    if (this.ctx?.state === 'suspended') this.ctx.resume();
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    this.init();
    if (this.master && this.ctx) this.master.gain.setValueAtTime(on ? 1 : 0, this.ctx.currentTime);
  }

  private tone(
    freq: number, dur: number, type: OscillatorType = 'triangle',
    vol = 0.2, delay = 0, sweepTo?: number
  ) {
    if (!this.ctx || !this.sfxGain || !this.enabled) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (sweepTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, sweepTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol = 0.2, hp = 800, delay = 0) {
    if (!this.ctx || !this.sfxGain || !this.enabled) return;
    const t = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = hp;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.sfxGain);
    src.start(t);
  }

  /** 麻將牌碰撞（竹木清脆聲） */
  tileClack(pitch = 1) {
    this.noise(0.05, 0.28, 2600);
    this.tone(520 * pitch, 0.07, 'square', 0.10);
    this.tone(1180 * pitch, 0.05, 'triangle', 0.07, 0.005);
  }

  spinStart() {
    this.tone(180, 0.35, 'sawtooth', 0.10, 0, 820);
    this.noise(0.3, 0.10, 1200);
  }

  reelStop(index: number) {
    this.tileClack(1 + index * 0.05);
    this.tone(150 - index * 8, 0.12, 'sine', 0.18);
  }

  /** 連消時逐級升調的清脆金音 */
  cascadeChime(level: number) {
    const penta = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
    const base = penta[Math.min(level, penta.length - 1)];
    this.tone(base, 0.28, 'triangle', 0.22);
    this.tone(base * 2, 0.22, 'sine', 0.12, 0.02);
    this.noise(0.12, 0.10, 4200);
  }

  /** 中獎金幣叮噹 */
  coin(i = 0) {
    const penta = [880, 987.77, 1174.66, 1318.51, 1567.98];
    this.tone(penta[i % penta.length], 0.16, 'triangle', 0.14, i * 0.035);
    this.tone(penta[i % penta.length] * 2, 0.10, 'sine', 0.07, i * 0.035 + 0.01);
  }

  /** 金牌轉百搭 */
  wildTransform() {
    this.tone(300, 0.5, 'sawtooth', 0.14, 0, 1600);
    this.tone(1200, 0.4, 'sine', 0.12, 0.06);
    this.noise(0.35, 0.14, 3000);
  }

  /** 奪寶銅鑼 */
  gong() {
    if (!this.ctx || !this.sfxGain || !this.enabled) return;
    const t = this.ctx.currentTime;
    [146.83, 220, 293.66, 415.3, 587.33].forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = i % 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f * (1 + Math.random() * 0.01), t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.22 / (i + 1), t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2 - i * 0.15);
      osc.connect(g); g.connect(this.sfxGain!);
      osc.start(t); osc.stop(t + 2.4);
    });
    this.noise(0.5, 0.18, 900);
  }

  /** 大獎鞭炮＋鑼鼓 */
  fanfare() {
    const notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      this.tone(n, 0.3, 'triangle', 0.2, i * 0.09);
      this.tone(n / 2, 0.32, 'sawtooth', 0.08, i * 0.09);
    });
    for (let i = 0; i < 14; i++) this.noise(0.06, 0.16, 2200, 0.05 + i * 0.055);
    this.gong();
  }

  click() {
    this.tone(760, 0.05, 'square', 0.09);
    this.noise(0.03, 0.09, 3000);
  }

  /** 爆炸聲（消除時） */
  explosion(size: 'small' | 'medium' | 'large' = 'medium') {
    if (!this.ctx || !this.sfxGain || !this.enabled) return;
    const t = this.ctx.currentTime;
    const vol = size === 'large' ? 0.35 : size === 'medium' ? 0.25 : 0.15;
    const dur = size === 'large' ? 0.5 : size === 'medium' ? 0.35 : 0.25;
    
    // 低頻爆炸聲
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + dur);
    
    // 噪音層
    this.noise(dur, vol * 0.8, 600);
    
    // 高頻碎片聲
    const osc2 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(800, t);
    osc2.frequency.exponentialRampToValueAtTime(200, t + dur * 0.5);
    g2.gain.setValueAtTime(vol * 0.3, t);
    g2.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.5);
    osc2.connect(g2);
    g2.connect(this.sfxGain);
    osc2.start(t);
    osc2.stop(t + dur * 0.5);
  }

  // ============ 語音播報 ============
  private speakQueue: string[] = [];
  private speaking = false;
  
  speak(text: string, priority = false) {
    if (!this.enabled) return;
    // 检查浏览器是否支持语音合成
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    
    if (priority) {
      this.speakQueue.unshift(text);
    } else {
      this.speakQueue.push(text);
    }
    this.processSpeakQueue();
  }
  
  private processSpeakQueue() {
    if (this.speaking || this.speakQueue.length === 0) return;
    
    const text = this.speakQueue.shift();
    if (!text) return;
    
    this.speaking = true;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = 1.1;
    utterance.pitch = 1.0;
    utterance.volume = 0.9;
    
    // 尝试找到中文语音
    const voices = window.speechSynthesis.getVoices();
    const zhVoice = voices.find(v => v.lang.includes('zh') || v.lang.includes('CN'));
    if (zhVoice) utterance.voice = zhVoice;
    
    utterance.onend = () => {
      this.speaking = false;
      this.processSpeakQueue();
    };
    utterance.onerror = () => {
      this.speaking = false;
      this.processSpeakQueue();
    };
    
    window.speechSynthesis.speak(utterance);
  }
  
  /** 播報倍數 */
  speakMultiplier(mult: number, isFree = false) {
    if (mult <= 1) return;
    const prefix = isFree ? '免费游戏' : '';
    let text = '';
    if (mult >= 10) text = `${prefix}十倍！`;
    else if (mult >= 6) text = `${prefix}六倍！`;
    else if (mult >= 5) text = `${prefix}五倍！`;
    else if (mult >= 4) text = `${prefix}四倍！`;
    else if (mult >= 3) text = `${prefix}三倍！`;
    else if (mult >= 2) text = `${prefix}双倍！`;
    
    if (text) this.speak(text, mult >= 5);
  }
  
  /** 播報大獎 */
  speakWin(amount: number, multiplier: number) {
    if (amount <= 0) return;
    if (multiplier >= 5) {
      this.speak(`恭喜获得${multiplier}倍奖励！`, true);
    } else if (amount >= 100) {
      this.speak(`恭喜中奖！`, false);
    }
  }

  // ============ 五聲音階背景樂 ============
  startMusic() {
    this.resume();
    if (this.playing || !this.ctx) return;
    this.playing = true;
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.1;

    const loop = () => {
      if (!this.playing || !this.ctx) return;
      const spb = 60 / 96 / 2; // 8分音符
      while (this.nextTime < this.ctx.currentTime + 0.25) {
        this.musicStep(this.step, this.nextTime);
        this.step = (this.step + 1) % 32;
        this.nextTime += spb;
      }
      this.musicTimer = window.setTimeout(loop, 60);
    };
    loop();
  }

  stopMusic() {
    this.playing = false;
    if (this.musicTimer) { clearTimeout(this.musicTimer); this.musicTimer = null; }
  }

  private musicStep(step: number, t: number) {
    if (!this.ctx || !this.musicGain || !this.enabled) return;
    const beat = step % 8;

    // 太鼓
    if (beat === 0 || beat === 4 || (this.intense && beat === 6)) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(120, t);
      o.frequency.exponentialRampToValueAtTime(45, t + 0.14);
      g.gain.setValueAtTime(0.34, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      o.connect(g); g.connect(this.musicGain);
      o.start(t); o.stop(t + 0.2);
    }

    // 木魚
    if (beat % 2 === 1) {
      const len = Math.floor(this.ctx.sampleRate * 0.03);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const s = this.ctx.createBufferSource(); s.buffer = buf;
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400;
      const g = this.ctx.createGain(); g.gain.setValueAtTime(0.1, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
      s.connect(f); f.connect(g); g.connect(this.musicGain);
      s.start(t);
    }

    // 古箏五聲音階旋律
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
    const melody = [0, 2, 4, 3, 5, 4, 2, 1, 0, 2, 5, 4, 3, 2, 1, 3];
    if (step % 2 === 0) {
      const idx = melody[(step / 2) % melody.length];
      const f = scale[idx] * (this.intense ? 2 : 1);
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass'; flt.frequency.value = 3200;
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(this.intense ? 0.15 : 0.1, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      o.connect(flt); flt.connect(g); g.connect(this.musicGain);
      o.start(t); o.stop(t + 0.55);
    }

    // 低音
    if (beat === 0 || beat === 5) {
      const roots = [65.41, 65.41, 73.42, 87.31];
      const f = roots[Math.floor(step / 8) % roots.length];
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f, t);
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass'; flt.frequency.value = 500;
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
      o.connect(flt); flt.connect(g); g.connect(this.musicGain);
      o.start(t); o.stop(t + 0.45);
    }
  }
}

export const audio = new SlotAudio();
