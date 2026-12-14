import { CAMERA_EVENTS as EV, storyAt, T, wallAt } from './timeline';

/**
 * موسيقى ومؤثرات تُولَّد داخل المتصفح (Web Audio) — بلا ملفات صوتية للتحميل.
 * تبدأ مشغّلة تلقائياً؛ وإن منعها المتصفح قبل أول تفاعل تبدأ مع أول لمسة، ويمكن كتمها أو تشغيلها من أي لحظة.
 */
export type Score = {
  mute: () => void;
  stopSoon: () => void;
  transition: () => void;
  /** هل سمح المتصفح بتشغيل الصوت فعلاً؟ (بعض المتصفحات تمنعه قبل أول لمسة) */
  running: () => boolean;
};

export function startScore(atTime: number, offline?: OfflineAudioContext): Score | null {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC && !offline) return null;
  // offline: لتصدير الصوت إلى ملف (معاينة الفيديو) دون تشغيله
  const ctx: BaseAudioContext = offline ?? new AC!();
  // قد يرفض المتصفح التشغيل قبل أول تفاعل؛ نتجاهل الرفض (يُعاد التشغيل مع أول لمسة)
  if (!offline) void (ctx as AudioContext).resume().catch(() => undefined);
  const now = ctx.currentTime + 0.05;
  // الأحداث مكتوبة بزمن القصة؛ نحولها للزمن الحقيقي (بعد الإبطاء والتسريع) قبل جدولتها
  const at = (sec: number) => now + Math.max(0, wallAt(sec) - atTime);
  const future = (sec: number) => wallAt(sec) >= atTime - 0.05;

  const master = ctx.createGain();
  master.gain.setValueAtTime(0, now);
  master.gain.linearRampToValueAtTime(0.9, now + 0.6);
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.ratio.value = 3;
  // مرشح عام: يُغلق أثناء الإبطاء السينمائي فيبدو الصوت كأنه تباطأ مع الصورة
  const tone = ctx.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = 18000;
  master.connect(tone).connect(comp).connect(ctx.destination);

  // صدى قاعة صغير مولّد
  const verb = ctx.createConvolver();
  const len = Math.floor(ctx.sampleRate * 2.6);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
  }
  verb.buffer = ir;
  const wet = ctx.createGain();
  wet.gain.value = 0.42;
  verb.connect(wet).connect(master);
  const bus = ctx.createGain();
  bus.connect(master);
  bus.connect(verb);

  const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const noise = () => {
    const n = ctx.createBufferSource();
    n.buffer = noiseBuf;
    n.loop = true;
    return n;
  };

  /* 1) خلفية موسيقية تتصاعد: وتر D صغير ← F ← Bb ← A مع فلتر ينفتح */
  const chords = [
    { t: 0, notes: [146.83, 174.61, 220.0] },
    { t: 4.6, notes: [174.61, 220.0, 261.63] },
    { t: 8.6, notes: [116.54, 146.83, 174.61, 233.08] },
    { t: 12.4, notes: [110.0, 164.81, 220.0, 277.18] },
  ];
  const padFilter = ctx.createBiquadFilter();
  padFilter.type = 'lowpass';
  padFilter.Q.value = 0.7;
  padFilter.frequency.setValueAtTime(350 + 120 * Math.min(atTime, 15), now);
  padFilter.frequency.linearRampToValueAtTime(2600, at(T.end));
  const padGain = ctx.createGain();
  padGain.gain.setValueAtTime(0.0001, now);
  padGain.gain.linearRampToValueAtTime(0.05 + 0.006 * Math.min(atTime, 15), now + 0.8);
  padGain.gain.linearRampToValueAtTime(0.13, at(T.end - 0.4));
  padGain.gain.linearRampToValueAtTime(0.0001, at(T.end + 2.4));
  padFilter.connect(padGain).connect(bus);
  chords.forEach((c, i) => {
    const end = chords[i + 1]?.t ?? T.end + 2.5;
    if (!future(end)) return;
    c.notes.forEach((f) => {
      [-6, 6].forEach((det) => {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = f;
        o.detune.value = det;
        const g = ctx.createGain();
        const s = at(c.t), e = at(end);
        g.gain.setValueAtTime(0.0001, s);
        g.gain.linearRampToValueAtTime(0.16, s + 1.2);
        g.gain.setValueAtTime(0.16, Math.max(s + 1.2, e - 0.8));
        g.gain.linearRampToValueAtTime(0.0001, e + 0.6);
        o.connect(g).connect(padFilter);
        o.start(s);
        o.stop(e + 0.7);
      });
    });
  });

  /* 2) بيئة مجهرية: همس عالي التردد وومضات بلورية أثناء تجمع الجزيئات */
  if (future(0) || atTime < 9) {
    const n = noise();
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 3200;
    bp.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.025, now + 1.2);
    g.gain.linearRampToValueAtTime(0.0001, at(9.6));
    n.connect(bp).connect(g).connect(bus);
    n.start(now);
    n.stop(at(10));
    for (let i = 0; i < 26; i++) {
      const ts = 1.2 + i * 0.13 + Math.random() * 0.5;
      if (!future(ts) || ts > 5) continue;
      ping(1400 + Math.random() * 2200, at(ts), 0.025, 0.5);
    }
  }

  function ping(freq: number, when: number, vol: number, dur: number) {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(vol, when + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g).connect(bus);
    o.start(when);
    o.stop(when + dur + 0.05);
  }

  /* 3) تجمّع كل مكوّن: نغمة ناعمة صاعدة */
  const blooms: [number, number[]][] = [
    [T.membrane[0], [587.33, 880]],
    [T.spectrin[0], [659.25, 987.77]],
    [T.hemoglobin[0], [698.46, 1046.5]],
    [T.flash - 0.15, [880, 1318.5, 1760]],
  ];
  blooms.forEach(([ts, fs]) => {
    if (!future(ts)) return;
    fs.forEach((f, k) => {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = f;
      const g = ctx.createGain();
      const s = at(ts) + k * 0.06;
      g.gain.setValueAtTime(0.0001, s);
      g.gain.linearRampToValueAtTime(0.045, s + 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 2.6);
      o.connect(g).connect(bus);
      o.start(s);
      o.stop(s + 2.7);
    });
  });

  /* 4) انطلاق الخلية: اندفاع هوائي */
  if (future(T.launch - 0.4)) {
    const n = noise();
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.2;
    const s = at(T.launch - 0.4);
    bp.frequency.setValueAtTime(180, s);
    bp.frequency.exponentialRampToValueAtTime(1400, s + 1.3);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, s);
    g.gain.linearRampToValueAtTime(0.22, s + 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, s + 1.9);
    n.connect(bp).connect(g).connect(bus);
    n.start(s);
    n.stop(s + 2);
  }

  /* 5) داخل الشريان: تيار سائل ونبض قلب هادئ (72 نبضة/دقيقة) */
  const flowStart = future(T.vessel[0]) ? T.vessel[0] : storyAt(atTime);
  if (flowStart < T.end) {
    const n = noise();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 520;
    const g = ctx.createGain();
    const s = at(flowStart);
    g.gain.setValueAtTime(0.0001, s);
    g.gain.linearRampToValueAtTime(0.12, s + 1);
    g.gain.linearRampToValueAtTime(0.0001, at(T.end + 0.8));
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 1.2;
    const lfoG = ctx.createGain();
    lfoG.gain.value = 0.05;
    lfo.connect(lfoG).connect(g.gain);
    n.connect(lp).connect(g).connect(bus);
    n.start(s);
    lfo.start(s);
    n.stop(at(T.end + 1));
    lfo.stop(at(T.end + 1));
    for (let b = T.vessel[0]; b < T.end - 0.3; b += 60 / 72) {
      if (!future(b)) continue;
      thump(at(b), 0.32);
      thump(at(b + 0.28), 0.2);
    }
  }

  function thump(when: number, vol: number) {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(78, when);
    o.frequency.exponentialRampToValueAtTime(42, when + 0.18);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(vol, when + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.32);
    o.connect(g).connect(master);
    o.start(when);
    o.stop(when + 0.35);
  }

  /* 5ب) مؤثرات تتفاعل مع الكاميرا */
  const whoosh = (when: number, dir: number, dur: number, lo: number, hi: number, vol: number) => {
    const n = noise();
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(lo, when);
    bp.frequency.exponentialRampToValueAtTime(hi, when + dur * 0.55);
    bp.frequency.exponentialRampToValueAtTime(lo * 1.4, when + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(vol, when + dur * 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    const pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime(-0.8 * dir, when);
    pan.pan.linearRampToValueAtTime(0.8 * dir, when + dur);
    n.connect(bp).connect(g).connect(pan).connect(bus);
    n.start(when);
    n.stop(when + dur + 0.05);
  };
  // Whip pans: اندفاع هوائي ينتقل بين السماعتين في اتجاه حركة الكاميرا
  EV.whips.forEach(({ t, dir }) => future(t - 0.25) && whoosh(at(t - 0.25), dir, 0.55, 260, 3200, 0.3));
  // دوران الكاميرا: حفيف أطول وأعمق
  EV.orbits.forEach((t) => future(t) && whoosh(at(t), 1, 1.3, 140, 900, 0.12));
  // Speed-ramp transition
  if (future(EV.ramp - 0.25)) whoosh(at(EV.ramp - 0.25), -1, 0.6, 200, 2400, 0.22);
  // قطع على الحركة: ضربة طبل قصيرة
  if (future(EV.cut)) {
    const w0 = at(EV.cut);
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(150, w0);
    o.frequency.exponentialRampToValueAtTime(58, w0 + 0.22);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, w0);
    g.gain.exponentialRampToValueAtTime(0.42, w0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, w0 + 0.4);
    o.connect(g).connect(bus);
    o.start(w0);
    o.stop(w0 + 0.45);
    whoosh(w0 - 0.02, 1, 0.18, 2000, 6000, 0.12);
  }
  // الإبطاء لحظة اكتمال الخلية: يغلق المرشح ثم ينفتح مع عودة السرعة
  if (future(EV.slowmo[1])) {
    const a0 = at(EV.slowmo[0]), a1 = at(EV.slowmo[1]);
    tone.frequency.setValueAtTime(18000, a0);
    tone.frequency.exponentialRampToValueAtTime(650, a0 + (a1 - a0) * 0.45);
    tone.frequency.exponentialRampToValueAtTime(18000, a1);
  }
  // مرور الخلايا قرب الكاميرا في لقطة FPV: انخفاض نغمي (دوبلر)
  EV.passes.forEach((t, i) => {
    if (!future(t)) return;
    const w0 = at(t);
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(420 - i * 40, w0);
    o.frequency.exponentialRampToValueAtTime(230 - i * 20, w0 + 0.45);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, w0);
    g.gain.exponentialRampToValueAtTime(0.06, w0 + 0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, w0 + 0.5);
    const pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime(i % 2 ? 0.7 : -0.7, w0);
    pan.pan.linearRampToValueAtTime(i % 2 ? -0.7 : 0.7, w0 + 0.5);
    o.connect(g).connect(pan).connect(bus);
    o.start(w0);
    o.stop(w0 + 0.55);
    whoosh(w0, i % 2 ? -1 : 1, 0.5, 300, 1600, 0.1);
  });
  // صعود قبل الـ Dolly Zoom: ضجيج يرتفع ونغمة تنزلق للأعلى
  if (future(EV.riser[1])) {
    const r0 = at(EV.riser[0]), r1 = at(EV.riser[1]);
    const n = noise();
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(300, r0);
    hp.frequency.exponentialRampToValueAtTime(5500, r1);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, r0);
    g.gain.exponentialRampToValueAtTime(0.14, r1);
    g.gain.exponentialRampToValueAtTime(0.0001, r1 + 0.2);
    n.connect(hp).connect(g).connect(bus);
    n.start(r0);
    n.stop(r1 + 0.25);
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(110, r0);
    o.frequency.exponentialRampToValueAtTime(440, r1);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, r0);
    og.gain.exponentialRampToValueAtTime(0.035, r1);
    og.gain.exponentialRampToValueAtTime(0.0001, r1 + 0.15);
    o.connect(og).connect(padFilter);
    o.start(r0);
    o.stop(r1 + 0.2);
  }
  // إيقاع خفيف يرافق الرحلة داخل الشريان ويشتد مع السرعة
  for (let b = T.launch; b < T.end - 0.2; b += 0.25) {
    if (!future(b)) continue;
    const w0 = at(b);
    const n = noise();
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7000;
    const g = ctx.createGain();
    const v = 0.012 + 0.02 * ((b - T.launch) / (T.end - T.launch));
    g.gain.setValueAtTime(0.0001, w0);
    g.gain.exponentialRampToValueAtTime(v, w0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, w0 + 0.06);
    n.connect(hp).connect(g).connect(master);
    n.start(w0);
    n.stop(w0 + 0.08);
  }

  /* 6) الانتقال إلى الموقع: صعود ثم ضربة عميقة ولمعة */
  let transitionPlayed = false;
  const transition = (when = ctx.currentTime) => {
    if (transitionPlayed) return;
    transitionPlayed = true;
    const sw = noise();
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(400, when);
    hp.frequency.exponentialRampToValueAtTime(5000, when + 0.6);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(0.12, when + 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.75);
    sw.connect(hp).connect(g).connect(bus);
    sw.start(when);
    sw.stop(when + 0.8);
    const boom = when + 0.55;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(70, boom);
    o.frequency.exponentialRampToValueAtTime(32, boom + 1.1);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.0001, boom);
    bg.gain.exponentialRampToValueAtTime(0.5, boom + 0.02);
    bg.gain.exponentialRampToValueAtTime(0.0001, boom + 1.6);
    o.connect(bg).connect(master);
    o.start(boom);
    o.stop(boom + 1.7);
    [1318.5, 1760, 2637].forEach((f, k) => ping(f, boom + 0.05 + k * 0.05, 0.03, 2.2));
  };
  if (future(T.red[0] - 0.55)) {
    if (offline) transition(at(T.red[0] - 0.55));
    else {
      const id = window.setTimeout(() => transition(), (wallAt(T.red[0] - 0.55) - atTime) * 1000);
      ctx.addEventListener('statechange', () => ctx.state === 'closed' && window.clearTimeout(id));
    }
  }

  const fadeAndClose = (sec: number) => {
    const t0 = ctx.currentTime;
    master.gain.cancelScheduledValues(t0);
    master.gain.setValueAtTime(master.gain.value, t0);
    master.gain.linearRampToValueAtTime(0, t0 + sec);
    if (!offline) window.setTimeout(() => void (ctx as AudioContext).close().catch(() => undefined), sec * 1000 + 150);
  };

  return {
    mute: () => fadeAndClose(0.25),
    stopSoon: () => fadeAndClose(2.6),
    transition: () => transition(),
    running: () => (offline ? true : (ctx as AudioContext).state === 'running'),
  };
}
