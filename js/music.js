/* ============================================================
   music.js — 分层生成式配乐 · v3
   ------------------------------------------------------------
   没有音频文件。整首曲子是当场算出来的：
   一条共同的拍子，几层各自进出的声部，
   一个随剧情收紧的参数。

   一切以五声为骨：宫、商、角、徵、羽。
   调高落在 F 上——最低那个音是 F，最高那个音也是 F。

   v3 换掉了所有音色：不再是正弦加低通，
   而是一件一件地把乐器搭出来（拨、吹、拉、打、编钟、笙）：
     拨：古筝（按音、揉弦、刮奏）、琵琶（轮指）、古琴（低音）
     吹：笛（气口、吐音、指颤）、箫（更低、更多气）
     拉：二胡（滑把、揉弦、收句往下掉）
     打：堂鼓、木鱼、梆子、锣
     编钟：不谐和分音，一敲很久
     笙：三支簧片挤在一个共鸣腔里，垫和弦
   每一件都不是采样，是算出来的；所以同一句弹两遍不会一模一样。

   屋子、两只耳朵、一句动机、前后两段，都还在。
   ============================================================ */
(function (global) {
  'use strict';

  const A = {
    ctx: null,
    bus: null,          // 当前主题的总线（换主题时整条淡出）
    rev: null,          // 混响
    revSend: null,
    timer: null,
    nextStepAt: 0,      // 下一个八分音符的时刻
    step: 0,
    themeId: '',
    theme: null,
    bars: 0,
    startBar: 0,
    tension: 0.38,
    wanted: '',         // 还没拿到音频上下文时先记着要放哪首
    muted: false,
    prevLead: 0,        // 二胡的上一把位，用来滑
    lastGliss: 0,
  };

  /* 总电平。曲子是垫在底下的，但不能低到听不见——
     这个数是拿分析器量出来的：稳定段峰值落在 -20 dBFS 上下。 */
  const LEVEL = 4.0;

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* 音阶。gong/zhi 是五声的正侧两面，yu 是羽，
     minor 是自然小调（用在断点那一章），miyako 是都节（里间/核验）。 */
  const SCALES = {
    gong: [0, 2, 4, 7, 9],
    shang: [0, 2, 5, 7, 9],
    yu: [0, 3, 5, 7, 10],
    minor: [0, 2, 3, 5, 7, 8, 10],
    miyako: [0, 1, 5, 7, 8],
  };

  /* 取音阶第 n 级（可越界，自动升八度），oct 是整体八度偏移 */
  function deg(scale, n, oct) {
    const L = scale.length;
    const o = Math.floor(n / L) + (oct || 0);
    return scale[((n % L) + L) % L] + o * 12;
  }

  /* ---------- 十六首 ----------
     prog 用音级写，不是音高；换根音整首就换调。
     layers 决定起手几层；perc: none / wood / gu / brush / drive
     mel  每首一句，八个音级；负数是往下走。
     room 0..1 屋子大小；lead 主旋律音量；swing 摇摆量（0..1）
     ply  拨弦（琶音与阶梯动机）；v 主旋律那件；padv 垫底那件
     bell 有编钟点板；gliss 进曲时有没有那一道刮奏 */
  const THEMES = {
    mail: {
      name: '邮件', bpm: 52, root: 41, scale: 'yu', vol: 1.02,
      prog: [0, 0, 5, 3], pad: 0.85, arp: 0, perc: 'none',
      lift: 3, air: 0.5, room: 0.62, lead: 0.5, swing: 0,
      mel: [4, 2, 0, -1, 0, 2, 4, 5],
      ply: 'qin', v: 'xiao', padv: 'sheng', gliss: 0.4,
    },
    login: {
      name: '登录', bpm: 64, root: 41, scale: 'yu', vol: 1.06,
      prog: [0, 0, 3, 5], pad: 0.5, arp: 1, perc: 'wood',
      lift: 4, air: 0.35, room: 0.4, lead: 0.42, swing: 0.18,
      mel: [0, 2, 4, 2, 5, 4, 2, 0],
      ply: 'qin', v: 'xiao', padv: 'sheng', gliss: 0.5,
    },
    hall: {
      name: '记忆殿', bpm: 58, root: 41, scale: 'gong', vol: 1.0,
      prog: [0, 4, 2, 0], pad: 0.95, arp: 0, perc: 'none',
      lift: 3, air: 0.8, room: 0.95, lead: 0.3, swing: 0,
      mel: [2, 4, 5, 4, 2, 0, -1, 0],
      ply: 'zheng', v: 'xiao', padv: 'sheng', bell: 1, gliss: 0.7,
    },
    void: {
      name: '无', bpm: 46, root: 36, scale: 'yu', vol: 1.15,
      prog: [0, 0], pad: 0.7, arp: 0, perc: 'none',
      lift: 1, air: 0.9, room: 1, lead: 0.18, swing: 0,
      mel: [0, -1, 0, 0, 0, -2, 0, 0],
      ply: 'qin', v: 'xiao', padv: 'sheng', gliss: 0,
    },
    counter: {
      name: '柜台', bpm: 72, root: 41, scale: 'minor', vol: 1.04, echo: 1,
      prog: [0, 5, 4, 0], pad: 0.55, arp: 1, perc: 'wood',
      lift: 4, air: 0.3, room: 0.38, lead: 0.55, swing: 0.22,
      mel: [4, 5, 4, 2, 0, 2, -1, 0],
      ply: 'zheng', v: 'dizi', padv: 'sheng', gliss: 0.55,
    },
    ch2: {
      name: '抵押', bpm: 78, root: 41, scale: 'minor', vol: 0.96, echo: 1,
      prog: [0, 3, 5, 4], pad: 0.62, arp: 1, perc: 'wood',
      lift: 4, air: 0.25, room: 0.42, lead: 0.5, swing: 0.2,
      mel: [0, 3, 5, 3, 2, 0, -1, 0],
      ply: 'pipa', v: 'erhu', padv: 'sheng', gliss: 0.5,
    },
    chase: {
      name: '断点', bpm: 126, root: 41, scale: 'minor', vol: 0.72,
      prog: [0, 0, 5, 6], pad: 0.45, arp: 1, perc: 'drive',
      lift: 5, air: 0.2, room: 0.28, lead: 0.6, swing: 0,
      mel: [0, 0, 3, 5, 5, 3, 7, 3],
      ply: 'pipa', v: 'pipa', padv: 'sheng', gliss: 0.3,
    },
    deep: {
      name: '根目录', bpm: 56, root: 38, scale: 'yu', vol: 1.1,
      prog: [0, 5, 0, 3], pad: 0.8, arp: 0, perc: 'none',
      lift: 2, air: 0.7, room: 0.82, lead: 0.34, swing: 0,
      mel: [-1, 0, 2, 0, -1, -3, -1, 0],
      ply: 'qin', v: 'xiao', padv: 'sheng', gliss: 0.35,
    },
    moyun: {
      name: '墨韵', bpm: 60, root: 41, scale: 'gong', vol: 1.0,
      prog: [0, 3, 4, 0], pad: 0.5, arp: 1, perc: 'none',
      lift: 4, air: 0.45, room: 0.7, lead: 0.58, swing: 0.1,
      mel: [4, 2, 4, 5, 7, 5, 4, 2],
      ply: 'zheng', v: 'zheng', padv: 'sheng', gliss: 0.8,
    },
    final: {
      name: '回响', bpm: 68, root: 41, scale: 'minor', vol: 0.8, echo: 1,
      prog: [0, 4, 5, 3], pad: 0.85, arp: 1, perc: 'gu',
      lift: 4, air: 0.6, room: 0.88, lead: 0.55, swing: 0.12,
      mel: [0, 2, 4, 5, 7, 5, 4, 2],
      ply: 'zheng', v: 'erhu', padv: 'sheng', bell: 1, gliss: 0.9,
    },

    /* ---- v2 新曲 ---- */
    paper: {
      name: '纸的眼睛', bpm: 50, root: 44, scale: 'miyako', vol: 1.0,
      prog: [0, 0, 3, 1], pad: 0.9, arp: 1, perc: 'none',
      lift: 2, air: 0.85, room: 1, lead: 0.46, swing: 0,
      mel: [0, 1, 0, -1, 3, 1, 0, -1],
      ply: 'zheng', v: 'dizi', padv: 'sheng', bell: 1, gliss: 0.25,
    },
    night: {
      name: '守夜', bpm: 44, root: 37, scale: 'gong', vol: 1.0,
      prog: [0, 2, 0, 4], pad: 0.95, arp: 0, perc: 'brush',
      lift: 2, air: 0.95, room: 0.92, lead: 0.32, swing: 0.3,
      mel: [2, 0, -1, 0, 2, 4, 2, 0],
      ply: 'qin', v: 'xiao', padv: 'sheng', gliss: 0,
    },
    hands: {
      name: '手', bpm: 68, root: 41, scale: 'yu', vol: 0.88,
      prog: [0, 5, 3, 0], pad: 0.5, arp: 1, perc: 'wood',
      lift: 4, air: 0.3, room: 0.36, lead: 0.5, swing: 0.26,
      mel: [3, 2, 0, 2, 3, 5, 3, 2],
      ply: 'zheng', v: 'zheng', padv: 'sheng', gliss: 0.45,
    },
    verify: {
      name: '核验', bpm: 86, root: 40, scale: 'miyako', vol: 1.1,
      prog: [0, 1, 0, 4], pad: 0.55, arp: 1, perc: 'brush',
      lift: 5, air: 0.3, room: 0.32, lead: 0.48, swing: 0,
      mel: [0, 1, 4, 1, 0, -1, 1, 0],
      ply: 'pipa', v: 'pipa', padv: 'sheng', gliss: 0.3,
    },
    hollow: {
      name: '空行', bpm: 42, root: 35, scale: 'yu', vol: 1.15,
      prog: [0, 5], pad: 0.75, arp: 0, perc: 'none',
      lift: 1, air: 1, room: 1, lead: 0.14, swing: 0,
      mel: [0, 0, -1, 0, 0, -3, 0, 0],
      ply: 'qin', v: 'xiao', padv: 'sheng', bell: 1, gliss: 0,
    },
    tide: {
      name: '收摊', bpm: 62, root: 41, scale: 'gong', vol: 1.18,
      prog: [0, 4, 2, 5], pad: 0.6, arp: 1, perc: 'brush',
      lift: 3, air: 0.5, room: 0.6, lead: 0.52, swing: 0.24,
      mel: [4, 4, 2, 4, 5, 4, 2, 0],
      ply: 'zheng', v: 'dizi', padv: 'sheng', gliss: 0.6,
    },
    street: {
      name: '街上', bpm: 54, root: 41, scale: 'minor', vol: 1.1, echo: 1,
      prog: [0, 3, 0, 5], pad: 0.7, arp: 0, perc: 'brush',
      lift: 3, air: 0.75, room: 0.8, lead: 0.44, swing: 0.14,
      mel: [0, 2, 3, 2, 0, -1, 0, 2],
      ply: 'qin', v: 'erhu', padv: 'sheng', gliss: 0.3,
    },
    duty: {
      name: '当班', bpm: 74, root: 41, scale: 'gong', vol: 1.16,
      prog: [0, 5, 3, 4], pad: 0.58, arp: 1, perc: 'wood',
      lift: 4, air: 0.28, room: 0.4, lead: 0.5, swing: 0.16,
      mel: [0, 2, 4, 5, 4, 2, 0, -1],
      ply: 'pipa', v: 'dizi', padv: 'sheng', gliss: 0.5,
    },
  };

  /* ---------- 屋子：卷积混响 ---------- */
  function makeRoom(ctx, sec, decay) {
    const sr = ctx.sampleRate;
    const len = Math.max(1, Math.floor(sr * sec));
    const buf = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const k = i / len;
        // 前 40ms 是空的：那一段是屋子里的距离，不是回声
        const pre = i < sr * 0.04 ? 0 : 1;
        const n = (Math.random() * 2 - 1) * pre;
        // 一点点低通：石头屋子不会把高频还给你
        lp = lp * 0.72 + n * 0.28;
        d[i] = lp * Math.pow(1 - k, decay);
      }
    }
    return buf;
  }

  function room() {
    if (!A.ctx) return null;
    if (A.rev) return A.rev;
    try {
      A.rev = A.ctx.createConvolver();
      A.rev.buffer = makeRoom(A.ctx, 3.4, 2.6);
      A.rev.normalize = true;
      const out = A.ctx.createGain();
      out.gain.value = 0.9;
      A.rev.connect(out);
      out.connect(global.Snd && global.Snd.music ? global.Snd.music : A.ctx.destination);
      A.revSend = A.ctx.createGain();
      A.revSend.gain.value = 0.5;
      A.revSend.connect(A.rev);
    } catch (e) { A.rev = null; }
    return A.rev;
  }

  /* ---------- 基础 ---------- */
  function ctxOk() {
    return A.ctx && A.ctx.state !== 'suspended';
  }

  /* 白噪就一条，两秒，谁来谁切一段 —— 别每个音都新建 */
  let NOISE = null, NOISE_CTX = null;
  function noiseBuf() {
    if (NOISE && NOISE_CTX === A.ctx) return NOISE;
    const sr = A.ctx.sampleRate, n = Math.floor(sr * 2);
    const b = A.ctx.createBuffer(1, n, sr);
    const d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      last = last * 0.35 + w * 0.65;      // 略带一点颗粒，不像电视雪花
      d[i] = last;
    }
    NOISE = b; NOISE_CTX = A.ctx;
    return b;
  }

  function env(g, t, peak, atk, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }

  /* 左右：pan 为 null 时不建节点，省一点 */
  function out(node, pan, wet) {
    let n = node;
    if (pan != null && A.ctx.createStereoPanner) {
      const p = A.ctx.createStereoPanner();
      p.pan.value = clamp(pan, -1, 1);
      n.connect(p); n = p;
    }
    n.connect(A.bus);
    if (wet && A.revSend) {
      const g = A.ctx.createGain();
      g.gain.value = wet;
      n.connect(g); g.connect(A.revSend);
    }
  }

  /* 揉弦：拉弦与长音用。cents 是摆幅，delay 是进来多久之后才开始抖 */
  function vib(oscs, t, dur, rate, cents, delay) {
    if (!A.ctx.createOscillator) return;
    const lfo = A.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = rate;
    const d = A.ctx.createGain();
    const d0 = t + (delay || 0.2);
    d.gain.setValueAtTime(0.0001, t);
    d.gain.linearRampToValueAtTime(cents, d0 + 0.3);
    // 收尾慢慢停，别硬切
    d.gain.setValueAtTime(cents, t + Math.max(d0 + 0.35, dur - 0.2));
    d.gain.linearRampToValueAtTime(0.0001, t + dur);
    lfo.connect(d);
    oscs.forEach((o) => d.connect(o.detune));
    lfo.start(t); lfo.stop(t + dur + 0.02);
  }

  /* ============================================================
     乐器。每一件都是"参数 + 几根振荡器"，不是采样。
     ============================================================ */

  /* 古筝：一弦。起手按音（从低半音推上来），尾巴交给屋子。 */
  function zheng(f, t, dur, gain, pan, wet) {
    if (!ctxOk()) return;
    const c = A.ctx;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.Q.value = 1.2;
    lp.frequency.setValueAtTime(Math.min(15000, f * 16), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(760, f * 5.2), t + dur * 0.85);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    const parts = [[1, 1, 'triangle'], [2.004, 0.32, 'sine'], [3.01, 0.12, 'sine'], [4.22, 0.05, 'sine']];
    const oscs = [];
    parts.forEach((p) => {
      const o = c.createOscillator();
      o.type = p[2];
      // 按音：先低一点，四十毫秒内推到位
      o.frequency.setValueAtTime(f * p[0] * 0.945, t);
      o.frequency.exponentialRampToValueAtTime(f * p[0], t + 0.05);
      const og = c.createGain();
      og.gain.value = p[1];
      o.connect(og); og.connect(lp);
      o.start(t); o.stop(t + dur + 0.03);
      oscs.push(o);
    });
    if (dur > 0.5) vib(oscs, t, dur, 5.4, 5, 0.24);
    lp.connect(g);
    out(g, pan, wet);
  }

  /* 琵琶：轮指。一串很短的拨，密到听成一条线。 */
  function pipa(f, t, dur, gain, pan, wet) {
    if (!ctxOk()) return;
    const c = A.ctx;
    const n = Math.max(1, Math.round(dur / 0.062));
    for (let i = 0; i < n; i++) {
      const tt = t + i * (dur / n);
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = Math.min(5200, f * 4.2);
      bp.Q.value = 2.4;
      const g = c.createGain();
      const gg = gain * (0.55 + 0.45 * (i === 0 ? 1.6 : 1));
      g.gain.setValueAtTime(0.0001, tt);
      g.gain.linearRampToValueAtTime(gg, tt + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.075);
      o.connect(bp); bp.connect(g);
      out(g, pan, wet);
      o.start(tt); o.stop(tt + 0.09);
    }
  }

  /* 古琴：低音那根弦。几乎只有基音，尾巴比屋子还长。 */
  function qin(f, t, dur, gain, pan, wet) {
    if (!ctxOk()) return;
    const c = A.ctx;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(f * 1.004, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.14);
    const o2 = c.createOscillator();
    o2.type = 'triangle';
    o2.frequency.value = f * 2;
    const g2 = c.createGain();
    g2.gain.setValueAtTime(0.0001, t);
    g2.gain.linearRampToValueAtTime(gain * 0.2, t + 0.02);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.7);
    o.connect(g); o2.connect(g2); g2.connect(g);
    out(g, pan == null ? 0 : pan, wet);
    o.start(t); o.stop(t + dur + 0.02);
    o2.start(t); o2.stop(t + dur * 0.8);
  }

  /* 笛：吐音起头，指颤在后面，气声在更后面。 */
  function dizi(f, t, dur, gain, pan, wet) {
    if (!ctxOk()) return;
    const c = A.ctx;
    const o1 = c.createOscillator(); o1.type = 'sine';
    const o2 = c.createOscillator(); o2.type = 'triangle';
    [o1, o2].forEach((o, i) => {
      const mul = i ? 2 : 1;
      o.frequency.setValueAtTime(f * mul * 0.972, t);
      o.frequency.exponentialRampToValueAtTime(f * mul, t + 0.055);
    });
    const mix = c.createGain(); mix.gain.value = 1;
    const g2 = c.createGain(); g2.gain.value = 0.16;
    o1.connect(mix); o2.connect(g2); g2.connect(mix);
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = Math.min(4800, f * 3.2);
    bp.Q.value = 0.85;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.05);
    g.gain.linearRampToValueAtTime(gain * 0.8, t + Math.min(dur * 0.5, 0.6));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    mix.connect(bp); bp.connect(g);
    out(g, pan, wet);

    // 气声：笛子不带这个就像长笛
    const n = c.createBufferSource();
    n.buffer = noiseBuf();
    const nb = c.createBiquadFilter();
    nb.type = 'bandpass';
    nb.frequency.value = Math.min(6400, f * 4.4);
    nb.Q.value = 0.7;
    const ng = c.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(gain * 0.17, t + 0.06);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(dur, 1.2));
    n.connect(nb); nb.connect(ng);
    out(ng, pan, (wet || 0) * 0.6);
    n.start(t, Math.random() * 0.5, Math.min(dur, 1.4) + 0.05);

    if (dur > 0.45) vib([o1, o2], t, dur, 5.6, 7, 0.26);
    o1.start(t); o1.stop(t + dur + 0.02);
    o2.start(t); o2.stop(t + dur + 0.02);
  }

  /* 箫：比笛低一个头，气更多，颤更慢，起音更迟。 */
  function xiao(f, t, dur, gain, pan, wet) {
    if (!ctxOk()) return;
    const c = A.ctx;
    const o1 = c.createOscillator(); o1.type = 'sine';
    const o2 = c.createOscillator(); o2.type = 'triangle';
    [o1, o2].forEach((o, i) => {
      const mul = i ? 2 : 1;
      o.frequency.setValueAtTime(f * mul * 0.985, t);
      o.frequency.exponentialRampToValueAtTime(f * mul, t + 0.1);
    });
    const mix = c.createGain(); mix.gain.value = 1;
    const g2 = c.createGain(); g2.gain.value = 0.1;
    o1.connect(mix); o2.connect(g2); g2.connect(mix);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = Math.min(3200, f * 4);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.13);
    g.gain.linearRampToValueAtTime(gain * 0.82, t + Math.min(dur * 0.6, 1.0));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    mix.connect(lp); lp.connect(g);
    out(g, pan, wet);

    const n = c.createBufferSource();
    n.buffer = noiseBuf();
    const nb = c.createBiquadFilter();
    nb.type = 'bandpass';
    nb.frequency.value = Math.min(4200, f * 3.4);
    nb.Q.value = 0.55;
    const ng = c.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(gain * 0.26, t + 0.16);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(dur, 2.0));
    n.connect(nb); nb.connect(ng);
    out(ng, pan, (wet || 0) * 0.7);
    n.start(t, Math.random() * 0.6, Math.min(dur, 2.2) + 0.05);

    if (dur > 0.6) vib([o1, o2], t, dur, 4.4, 9, 0.35);
    o1.start(t); o1.stop(t + dur + 0.02);
    o2.start(t); o2.stop(t + dur + 0.02);
  }

  /* 二胡：滑把进来，揉弦，收句往下掉半个音——那是哭腔。 */
  function erhu(f, t, dur, gain, pan, wet) {
    if (!ctxOk()) return;
    const c = A.ctx;
    const o = c.createOscillator();
    o.type = 'sawtooth';
    const prev = A.prevLead;
    const from = (prev && Math.abs(prev - f) < f * 0.5) ? prev : f * 1.06;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.12);
    // 收句：最后 15% 掉下去
    const fall = t + Math.max(dur * 0.85, 0.15);
    o.frequency.setValueAtTime(f, Math.max(t + 0.13, fall - 0.02));
    o.frequency.linearRampToValueAtTime(f * 0.984, t + dur);
    A.prevLead = f;

    // 琴筒的共鸣：一个带通当"筒音"，一个低通把锯齿磨圆
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = Math.min(2600, f * 3.4);
    bp.Q.value = 1.5;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 3400;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.15);
    g.gain.linearRampToValueAtTime(gain * 0.86, t + dur * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(bp); bp.connect(lp); lp.connect(g);
    vib([o], t, dur, 6.2, 11, 0.22);
    out(g, pan, wet);
    o.start(t); o.stop(t + dur + 0.02);
  }

  /* 编钟：不谐和的一串分音。一敲，屋子就装不下了。 */
  function bianzhong(f, t, dur, gain, pan, wet) {
    if (!ctxOk()) return;
    const c = A.ctx;
    const parts = [[1, 0.55, 1], [2.0, 0.28, 0.7], [2.76, 0.19, 0.5], [5.4, 0.09, 0.3], [8.93, 0.04, 0.18]];
    parts.forEach((p) => {
      const o = c.createOscillator();
      o.type = 'sine';
      o.frequency.value = f * p[0] * (1 + (Math.random() - 0.5) * 0.0025);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain * p[1], t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.2, dur * p[2]));
      o.connect(g);
      out(g, pan, wet);
      o.start(t); o.stop(t + Math.max(0.25, dur * p[2]) + 0.05);
    });
  }

  /* 笙：三支簧片差几个音分，挤在一个共鸣腔里。垫和弦的那件。 */
  function sheng(f, t, dur, gain, pan, wet) {
    if (!ctxOk()) return;
    const c = A.ctx;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 820 + A.tension * 2400;
    const pk = c.createBiquadFilter();
    pk.type = 'peaking';
    pk.frequency.value = 1500;
    pk.Q.value = 1.4;
    pk.gain.value = 5;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + Math.min(0.9, dur * 0.35));
    g.gain.linearRampToValueAtTime(gain * 0.9, t + dur * 0.7);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    [-7, 0, 6].forEach((cents) => {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.detune.value = cents;
      const og = c.createGain();
      og.gain.value = 0.33;
      o.connect(og); og.connect(lp);
      o.start(t); o.stop(t + dur + 0.03);
    });
    lp.connect(pk); pk.connect(g);
    out(g, pan, wet);
  }

  /* 堂鼓：一下，皮松，音高往下走 */
  function gu(t, gain, pan) {
    if (!ctxOk()) return;
    const c = A.ctx;
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(118, t);
    o.frequency.exponentialRampToValueAtTime(54, t + 0.2);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    o.connect(g); out(g, pan || 0, 0.12);
    o.start(t); o.stop(t + 0.36);

    // 鼓皮的那一下"啪"
    const n = c.createBufferSource();
    n.buffer = noiseBuf();
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 900;
    const ng = c.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(gain * 0.35, t + 0.003);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    n.connect(lp); lp.connect(ng); out(ng, pan || 0, 0.1);
    n.start(t, Math.random() * 1.5, 0.12);
  }

  /* 木鱼：两块硬木。就一声，比标点还短。 */
  function wood(t, gain, pan) {
    if (!ctxOk()) return;
    const c = A.ctx;
    [[1180, 1, 0.05], [1760, 0.5, 0.035]].forEach((p) => {
      const o = c.createOscillator();
      o.type = 'sine';
      o.frequency.value = p[0] * (1 + (Math.random() - 0.5) * 0.01);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain * p[1], t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t + p[2]);
      o.connect(g); out(g, pan == null ? -0.12 : pan, 0.14);
      o.start(t); o.stop(t + p[2] + 0.01);
    });
  }

  /* 锣：一串谁也算不准的分音，散开得比屋子还久 */
  function gong(t, gain) {
    if (!ctxOk()) return;
    const c = A.ctx;
    const parts = [1, 1.51, 2.13, 2.92, 3.71, 4.83, 6.1];
    parts.forEach((r, i) => {
      const fq = 62 * r * (1 + (Math.random() - 0.5) * 0.01);
      if (fq > 4000) return;
      const o = c.createOscillator();
      o.type = 'sine';
      o.frequency.value = fq;
      const g = c.createGain();
      const d = 3.6 * (1 - i * 0.1);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain * (0.5 / (1 + i * 0.4)), t + 0.02 + i * 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); out(g, (i % 2 ? 0.3 : -0.3), 0.8);
      o.start(t); o.stop(t + d + 0.05);
    });
  }

  /* 刮奏：从下往上扫一遍五声。筝最有名的那一下。 */
  function gliss(rootMidi, scale, t, dir, gain, pan) {
    const n = 10;
    for (let i = 0; i < n; i++) {
      const k = dir > 0 ? i : n - 1 - i;
      const m = rootMidi + deg(scale, k, 1);
      zheng(mtof(m), t + i * 0.038, 1.15,
        gain * (0.35 + 0.65 * (i / n)), clamp((pan || 0) + (i / n - 0.5) * 0.5, -1, 1), 0.55);
    }
  }

  /* 气：房间里的那点东西。布朗噪声，比白噪更像屋子。 */
  function air(t, dur, gain) {
    if (!ctxOk()) return;
    const c = A.ctx;
    const n = c.createBufferSource();
    n.buffer = noiseBuf();
    n.loop = true;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 340 + A.tension * 560;
    f.Q.value = 0.5;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 1.4);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    n.connect(f); f.connect(g);
    out(g, null, 0.9);
    n.start(t, Math.random(), dur + 0.1);
    n.stop(t + dur + 0.05);
  }

  /* 打击乐还剩一个刷子（不是中国乐器，但街上需要它） */
  function brush(t, gain, pan) {
    if (!ctxOk()) return;
    const c = A.ctx;
    const n = c.createBufferSource();
    n.buffer = noiseBuf();
    const f = c.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 0.5;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    n.connect(f); f.connect(g);
    out(g, pan == null ? 0.2 : pan, 0.5);
    n.start(t, Math.random() * 1.5, 0.16);
  }

  const VOICES = { zheng, pipa, qin, dizi, xiao, erhu, bianzhong, sheng };

  /* 同一句三音动机：全曲共用。移位、倒影，或者只留一个音。 */
  const MOTIF = [0, 2, -1];

  /* 另一句，只有四个音：一、五、下七、四。
     它不解释，也不重复；隔八小节在答句里露一次。 */
  const REF = [0, 4, 6, 3];

  function motifNote(scale, base, k, oct) {
    const shape = k < 0 ? MOTIF.map((n) => -n) : MOTIF;
    return base + deg(scale, shape[Math.abs(k) % shape.length], oct);
  }

  function rootMidiOf(th, scale, bar) {
    return th.root + deg(scale, th.prog[bar % th.prog.length], 0);
  }

  /* ---------- 一首曲子的一个八分音符 ---------- */
  function scheduleStep(step, t) {
    const th = A.theme;
    if (!th) return;
    const scale = SCALES[th.scale];
    const sub = step % 8;
    const bar = Math.floor(step / 8);
    const beat = 60 / th.bpm;
    const dur8 = beat / 2;
    const sinceBar = bar - (A.startBar || 0);
    const phrase = Math.floor(bar / 8);       // 第几段
    const inB = phrase % 2 === 1;             // 前段 / 后段
    const hum = (Math.random() * 2 - 1) * 0.008;   // 人味：早一点或者晚一点

    /* 每层依次进场：垫 → 低音 → 拨 → 打 → 主旋律 */
    const enterPad = sinceBar >= 0;
    const enterBass = sinceBar >= 1;
    const enterArp = sinceBar >= 2 && th.arp;
    const enterPerc = sinceBar >= 3 || th.perc === 'drive';
    const enterLead = sinceBar >= 4 && th.lead > 0.25;

    /* 三十二小节一轮：第二十四到二十七小节把手撤开，
       只剩垫底和一口气。人待久了，会以为屋子刚才在换气。 */
    const cyc = A.bars % 32;
    const breath = cyc >= 24 && cyc < 28;
    if (breath && sub === 0 && cyc === 24) {
      if (th.gliss) gliss(rootMidiOf(th, scale, bar), scale, t, -1, 0.035, 0.2);
      air(t, beat * 8, 0.06 * (th.air || 0.5) + 0.02);
    }
    if (cyc === 28 && sub === 0 && th.room > 0.5) gong(t, 0.035);

    const chordRoot = th.prog[bar % th.prog.length];
    const rootMidi = th.root + deg(scale, chordRoot, 0);
    const ply = VOICES[th.ply] || zheng;
    const leadV = VOICES[th.v] || dizi;
    const padV = VOICES[th.padv] || sheng;

    /* 进曲：先来一道刮奏，或者一声锣。一个场景是从这儿开始的。 */
    if (bar === 0 && sub === 0) {
      if (th.gliss) gliss(rootMidi, scale, t, 1, 0.05 * th.gliss, -0.2);
      if (th.room > 0.75) gong(t, 0.05);
    }

    if (sub === 0) {
      if (enterPad) {
        // 垫：三根弦按五声叠，不是一个三度堆起来的和弦
        const notes = [0, 2, 4].map((n) => mtof(rootMidi + deg(scale, n, 0)));
        notes.forEach((f, i) => padV(f, t, beat * 4.05, 0.085 * th.pad, (i - 1) * 0.14, 0.3));
        // 张力高的时候往里塞一个半音，让它开始不舒服
        if (A.tension > 0.72) {
          padV(mtof(rootMidi + deg(scale, 2, 0) + 1), t, beat * 4.05, 0.05, 0.2, 0.4);
        }
      }
      if (enterBass) qin(mtof(rootMidi - 12), t, beat * 2.4, 0.17, -0.05, 0.22);
      if (A.bars % 6 === 0) air(t, beat * 8, 0.045 * th.air);
      // 编钟点板：四小节一下，只点根音
      if (th.bell && bar % 4 === 0 && sinceBar >= 1) {
        bianzhong(mtof(rootMidi + 12), t, beat * 5, 0.055, 0.34, 0.85);
      }
    }

    /* 低音的第二下，在第三拍。古琴不重击，只是再拨一下。 */
    if (sub === 4 && enterBass) qin(mtof(rootMidi - 12), t, beat * 1.4, 0.1, 0.06, 0.2);

    /* 琶音：上行的四音，越紧张越密；后段改成下行的回环 */
    if (enterArp && !breath && (sub % 2 === 0 || A.tension > 0.55)) {
      const up = [0, 2, 4, 2];
      const down = [4, 2, 0, 2];
      const seq = inB ? down : up;
      const n = seq[(step / 2) % seq.length | 0] + (A.tension > 0.6 ? 2 : 0);
      const pan = (inB ? -1 : 1) * ((step % 4 === 0) ? 0.34 : 0.18);
      const ad = (th.ply === 'pipa') ? dur8 * 0.9 : dur8 * 2.4;
      ply(mtof(rootMidi + deg(scale, n, 1)), t + hum, ad,
        0.05 * (0.5 + A.tension), pan, 0.28);
    }

    /* 阶梯动机：每四小节，沿音阶往上抬一级 —— 破云阶的走法 */
    if (sub === 0 && bar % 4 === 0 && sinceBar >= 2 && !breath) {
      const liftIdx = (A.bars / 4 | 0) % Math.max(1, th.lift);
      const base = chordRoot + liftIdx;
      for (let i = 0; i < 4; i++) {
        const ld = (th.ply === 'pipa') ? dur8 * 1.1 : dur8 * 3.2;
        const lg = (th.ply === 'pipa') ? 0.03 : 0.048;
        ply(mtof(th.root + deg(scale, base + i, 1)), t + i * dur8 * 0.5,
          ld, lg, (i - 1.5) * 0.14, 0.32);
      }
    }

    /* 主旋律：前段一句，后段同一句翻过来。动机藏在里面。
       两个八分音符一个音，落在 0 / 2 / 4 / 6 上。 */
    if (enterLead && th.mel && sub % 2 === 0 && !breath || (sub === 0)) {
      const idx = (sub / 2 + (inB ? 4 : 0)) % th.mel.length;
      let nn = th.mel[idx];
      if (inB) nn = nn + (idx % 2 ? -1 : 1);          // 后段微调，不是同一句
      const f = mtof(th.root + deg(scale, nn + 2, 1));
      const g0 = 0.07 * th.lead * (inB ? 1.08 : 1) * (0.9 + Math.random() * 0.2);
      const pan = inB ? 0.24 : -0.22;
      // 偶尔倚音：正音之前蹭一下下面那个音，四分之一拍的工夫
      if (bar % 4 === 2 && idx === 2) {
        leadV(f * 0.944, t + hum, dur8 * 0.42, g0 * 0.45, pan - 0.05, 0.4);
      }
      leadV(f, t + hum, dur8 * 6.2, g0, pan, 0.42);
      /* 一遍答句：晚一个八分，轻一半，落在另一边 */
      if (inB) leadV(f * 1.5, t + dur8 * 1.0, dur8 * 3.4, g0 * 0.36, -pan, 0.55);
    }

    /* 那句骨架：后段的第六小节，交给主旋律那件自己说一遍 */
    if (enterLead && th.echo && inB && sub === 2 && bar % 8 === 6 && !breath) {
      REF.forEach((d, i) => {
        (VOICES[th.v] || dizi)(mtof(th.root + deg(scale, d, 1)),
          t + i * dur8 * 1.05, dur8 * 2.8, 0.046 * th.lead, 0.3 - i * 0.12, 0.5);
      });
    }

    /* 动机回声：每段最后一小节，把三个音一个一个放出来 */
    if (enterLead && sub === 6 && bar % 8 === 7) {
      for (let i = 0; i < 3; i++) {
        bianzhong(mtof(th.root + motifNote(scale, chordRoot, i, 1)),
          t + i * dur8 * 0.66, dur8 * 3, 0.03, (i - 1) * 0.34, 0.8);
      }
    }

    if (th.perc === 'none' || !enterPerc || breath) return;
    const drive = th.perc === 'drive';
    const swing = th.swing ? dur8 * th.swing * 0.5 : 0;
    const ts = (sub % 2 === 1) ? t + swing : t;

    if (th.perc === 'wood') {
      if (sub === 0 || sub === 4) wood(t, 0.1, -0.14);
      if (sub === 6) wood(ts, 0.045, 0.18);
      if (sub === 2 && A.tension > 0.5) wood(ts, 0.06, 0.18);
    } else if (th.perc === 'gu') {
      if (sub === 0 || sub === 4) gu(t, drive ? 0.2 : 0.15, 0);
      if (sub === 6) gu(ts, 0.06, 0.1);
      if (sub === 2 || sub === 6) wood(ts, 0.05, 0.2);
    } else if (th.perc === 'brush') {
      if (sub === 2 || sub === 6) brush(ts, 0.07, 0.18);
      if (sub % 2 === 1) brush(ts, 0.022, -0.2);
      if (sub === 0) gu(t, 0.07, 0);
    } else if (drive) {
      if (sub === 0 || sub === 4) gu(t, 0.22, 0);
      if (sub === 2 || sub === 6) {
        gu(ts, 0.1, 0.12);
        wood(ts, 0.09, -0.16);
      }
      if (sub % 2 === 1) brush(ts, 0.028, 0.24);
      if (A.tension > 0.6 && sub % 2 === 0) brush(t, 0.02, -0.24);
    }
  }

  /* ---------- 走拍 ---------- */
  function tick() {
    if (!ctxOk() || !A.theme) return;
    const dur8 = 60 / A.theme.bpm / 2;
    while (A.nextStepAt < A.ctx.currentTime + 0.18) {
      scheduleStep(A.step, A.nextStepAt);
      A.nextStepAt += dur8;
      A.step++;
      if (A.step % 8 === 0) A.bars++;
    }
  }

  function startClock() {
    if (A.timer) return;
    A.nextStepAt = A.ctx.currentTime + 0.08;
    A.timer = setInterval(tick, 25);
  }

  function stopClock() {
    if (A.timer) { clearInterval(A.timer); A.timer = null; }
  }

  /* ---------- 对外 ---------- */
  const Music = {
    themes: THEMES,
    voices: VOICES,

    /* 由 audio.js 在音频上下文建好后调用 */
    boot() {
      A.ctx = global.Snd && global.Snd.ctx;
      if (!A.ctx) return;
      room();
      if (A.wanted) {
        const w = A.wanted; A.wanted = '';
        this.play(w);
      }
    },

    /* 换曲：整条总线交叉淡变，拍子不断 */
    play(id, opt) {
      opt = opt || {};
      if (!THEMES[id]) id = 'counter';
      if (A.themeId === id && A.timer && !opt.restart) return;
      const first = !A.themeId;
      A.themeId = id;
      A.theme = THEMES[id];
      A.startBar = 0;
      A.prevLead = 0;

      if (!A.ctx || !global.Snd) { A.wanted = id; return; }
      if (A.ctx.state === 'suspended') { A.wanted = id; return; }

      room();

      // 新总线，旧总线淡出后拔掉
      const old = A.bus;
      const bus = A.ctx.createGain();
      bus.gain.value = 0.0001;
      bus.connect(global.Snd.music || A.ctx.destination);
      bus.gain.linearRampToValueAtTime(LEVEL * (A.theme.vol || 1), A.ctx.currentTime + (opt.fade == null ? (first ? 2.2 : 1.6) : opt.fade));
      A.bus = bus;

      // 屋子按主题给：大屋子多一点，小屋子几乎干
      if (A.revSend) {
        const want = clamp((A.theme.room == null ? 0.5 : A.theme.room) * 0.85, 0, 0.9);
        A.revSend.gain.cancelScheduledValues(A.ctx.currentTime);
        A.revSend.gain.setTargetAtTime(want, A.ctx.currentTime, 0.4);
      }

      if (old) {
        try {
          old.gain.cancelScheduledValues(A.ctx.currentTime);
          old.gain.setValueAtTime(old.gain.value, A.ctx.currentTime);
          old.gain.linearRampToValueAtTime(0.0001, A.ctx.currentTime + (opt.fade || 1.6));
          setTimeout(() => { try { old.disconnect(); } catch (e) {} }, (opt.fade || 1.6) * 1000 + 200);
        } catch (e) {}
      }

      // 换曲时把拍的相位对回小节头，避免两首错拍
      A.step = 0;
      A.bars = 0;
      A.nextStepAt = A.ctx.currentTime + 0.1;
      startClock();
    },

    stop(fade) {
      A.themeId = '';
      A.theme = null;
      A.wanted = '';
      stopClock();
      const old = A.bus;
      A.bus = null;
      if (old && A.ctx) {
        const t = A.ctx.currentTime;
        try {
          old.gain.cancelScheduledValues(t);
          old.gain.setValueAtTime(old.gain.value, t);
          old.gain.linearRampToValueAtTime(0.0001, t + (fade || 0.8));
          setTimeout(() => { try { old.disconnect(); } catch (e) {} }, (fade || 0.8) * 1000 + 200);
        } catch (e) {}
      }
    },

    /* 0..1，越高越紧：滤波打开、琶音变密、打击进来、和声开始不干净 */
    tension(v) {
      if (v == null) return A.tension;
      A.tension = Math.max(0, Math.min(1, v));
      return A.tension;
    },

    get current() { return A.themeId; },
    get theme() { return A.theme; },

    /* 自检用：不发声，纯算一首曲子的前两小节，返回音高与层数 */
    describe(id) {
      const th = THEMES[id];
      if (!th) return null;
      const scale = SCALES[th.scale];
      const chords = [];
      for (let bar = 0; bar < 2; bar++) {
        const r = th.root + deg(scale, th.prog[bar % th.prog.length], 0);
        chords.push([0, 2, 4].map((n) => Math.round(mtof(r + deg(scale, n, 0)) * 100) / 100));
      }
      const mel = (th.mel || []).map((n) => Math.round(mtof(th.root + deg(scale, n + 2, 1)) * 100) / 100);
      return {
        id, bpm: th.bpm, chords, root: th.root, prog: th.prog.length, perc: th.perc,
        lead: th.lead, room: th.room, mel, motif: MOTIF.slice(),
        ply: th.ply, v: th.v, padv: th.padv, bell: !!th.bell, gliss: th.gliss || 0,
      };
    },
  };

  global.Music = Music;
})(window);
