// =====================================================================
//  オーディオ：ぜんぶ WebAudio で その場で 合成（ファイル不要）
//  BGM は js/chip.js のチップ音源（AudioWorklet）で、js/songs.js の楽譜を鳴らす
// =====================================================================
import { save } from './save.js';
import { SONGS, INST } from './songs.js';
import { diagNote } from './diag.js';

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
// ペンタトニック（ひろうたびに 音が あがっていく ドパミン音階）
const PENTA = [0, 2, 4, 7, 9];

// 音量のそろえ方。目安は、携帯ゲームの全体の大きさ −16 LUFS 前後・頂点 −1 dB 以下（tools/test/loud.js で測る）。
// BUS は設定のつまみが最大（1）のときの倍率。BGM がよく聞こえるように、BGM は −20 LUFS ほど、忙しい場面の効果音はそれより少し下にする（ユーザーが試聴のつまみで決めた釣り合い）。CEIL は出口の頂点を抑えたあとの倍率
const BUS = { bgm: 1.2, sfx: 1.52 }, CEIL = 0.96;
// 効果音ごとの足し引き（dB）。合成の音量の決め方がばらばらなので、役割でそろえる：危険の知らせ（警告・被弾・秒読み）は BGM に埋もれない程度に、
// 大きな出来事は BGM の少し上、撃つ・当たる・拾うなど鳴り続ける音は BGM の下（とくに攻撃が当たる音は小さく）
const LEVEL = {
  warning: 5.6, hurt: 6.6, countdown: 3.6, countTick: 3.6, gameOver: 1.6,
  levelUp: -3, jackpot: 4, milestone: 2, fever: 2, chestOpen: 2, tap: 2, flip: 1, jpFanfare: -4,
  shoot: 1.1, hit: 1.9, crit: -2.1, kill: 2.6,
  pickup: -0.9, coin: 0.1, coinDrop: 0.1, clink: 0.1, magnet: -1.9, heal: 0.1,
  bomb: -2.5, gemBomb: -2.5, thunder: -1.5, roar: -2.5, slash: -2.5, gnaw: -2.5, splash: 3.5, whoosh: 7.5, bladeBreak: -3.5, dan: -2.5,
  drum: 0.5, taiko: -4.5, deep: -5.5, choir: -2.5, eagle: -2.5, gulp: -2.5, organ: -2.5, crown: -2.5,
};
const levelOf = (key) => 10 ** ((LEVEL[key.replace(/[\d._]+$/, '')] || 0) / 20);

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.ready = false;
    this.last = {};
    this.pickupStep = 0;
    this.pickupT = 0;
    this.bgmTrack = null;
    // BGM の音源（AudioWorkletNode か、使えないときの代わり）。曲・速さは port に送る
    this.chip = null;
    this.tempo = 1;
    // いまの曲の拍（bgmBeat）と、後から入る楽器が重なったか（layerBgm）
    this.beats = null;
    this.layered = false;
    this.nodeCount = 0; // 作った音声ノードの数（動作の記録 diag.js 用）
    this.samples = new Map(); // 録音した効果音（sample）
    this.held = false; // 裏に回って止めている間
    this.fixes = 0; // 見張りが音を立て直した回数（動作の記録用）
    this.sfxPlays = 0; // 音源の中で鳴らした効果音の数（動作の記録用）
    this.sfxSent = new Set(); // 音源へ渡し済みの録音
  }

  // BGM の速さの倍率（フィーバー中は速くなる）
  get tempoMul() { return this.tempo; }
  set tempoMul(v) {
    if (v === this.tempo) return;
    this.tempo = v;
    if (this.chip) this.chip.port.postMessage({ tempo: v });
  }

  // iOS は ユーザー操作の中で よばないと 音が でない
  unlock() {
    if (this.ready) {
      // 電話や Siri のあと 'interrupted' のままになることがあるので、動いていなければ再開
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      // iOS 17+ のマナーモードでも 音を だす
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
    } catch (e) { /* ignore */ }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const c = this.ctx;
    this.master = c.createGain();
    this.master.gain.value = 0.9;
    // 出口の見張り（watch）。コンプレッサーの前と後の波形を少しだけ読む
    this.probeIn = c.createAnalyser();
    this.probeOut = c.createAnalyser();
    this.probeIn.fftSize = this.probeOut.fftSize = 256;
    this.probeBuf = new Float32Array(256);
    this.master.connect(this.probeIn);
    this.makeComp();
    this.sfxBus = c.createGain();
    this.bgmBus = c.createGain();
    this.sfxBus.connect(this.master);
    this.bgmBus.connect(this.master);
    this.applyVolume();
    // ノイズ
    const len = c.sampleRate;
    this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // 無音を ならして iOS を おこす
    const o = c.createOscillator();
    const g = c.createGain();
    g.gain.value = 0.0001;
    o.connect(g).connect(c.destination);
    o.onended = () => { o.disconnect(); g.disconnect(); };
    o.start();
    o.stop(c.currentTime + 0.05);
    this.ready = true;
    this.initChip();
    if (this.pendingTrack) this.playBgm(this.pendingTrack);
    if (!this.watchT) this.watchT = setInterval(() => { try { this.watch(); } catch (e) { /* 見張りの失敗でゲームを止めない */ } }, 1000);
  }

  // 最後の音量の調整（大きい音が重なっても割れないように）。壊れたら作り直すので関数にしてある
  makeComp() {
    const c = this.ctx;
    this.comp = c.createDynamicsCompressor();
    // 頂点だけを抑える（ふだんの音はそのまま通す）。ブラウザのコンプレッサーは、しきい値に合わせて全体を持ち上げるので、CEIL で戻す
    this.comp.threshold.value = -9;
    this.comp.knee.value = 6;
    this.comp.ratio.value = 14;
    this.comp.attack.value = 0.002;
    this.comp.release.value = 0.16;
    this.out = c.createGain();
    this.out.gain.value = CEIL;
    this.master.connect(this.comp).connect(this.out).connect(c.destination);
    this.out.connect(this.probeOut);
  }

  // 音の見張り（1 秒ごと）：画面に出ているのに音が止まっていたら立て直す。
  // ・止まったまま（suspended・interrupted）：再開する
  // ・動いているはずなのに時計が進まない：音の部品をまるごと作り直す
  // ・出口に数でない値（NaN）が混ざった：コンプレッサーはそれで壊れて無音のままになるので、作り直す
  watch() {
    const c = this.ctx;
    if (!c || !this.ready || this.held || document.hidden) { this.clock = null; return; }
    if (c.state === 'closed') { this.rebuild('closed'); return; }
    if (c.state !== 'running') { c.resume().catch(() => {}); this.clock = null; return; }
    const now = performance.now(), t = c.currentTime;
    const k = this.clock;
    if (k && t === k.t && now - k.at > 900) {
      if (++k.n >= 3) { this.rebuild('stall'); return; }
    } else this.clock = { t, at: now, n: 0 };
    const bad = (a) => { a.getFloatTimeDomainData(this.probeBuf); for (let i = 0; i < this.probeBuf.length; i++) if (!Number.isFinite(this.probeBuf[i])) return true; return false; };
    if (bad(this.probeOut) && !bad(this.probeIn)) this.fixComp();
  }
  fixComp() {
    try { this.master.disconnect(); this.comp.disconnect(); this.out.disconnect(); } catch (e) { /* もう外れていてもよい */ }
    this.master.connect(this.probeIn);
    this.makeComp();
    this.note('comp');
  }
  rebuild(why) {
    // 作り直しても直らないときに、作り直しを延々とくり返さない（1 分に 3 回まで）
    const now = performance.now();
    this.rebuilds = (this.rebuilds || []).filter((t) => now - t < 60000);
    if (this.rebuilds.length >= 3) { this.clock = null; return; }
    this.rebuilds.push(now);
    const old = this.ctx;
    const track = this.bgmTrack;
    this.ready = false;
    this.chip = null;
    this.samples = new Map();
    this.vg = {};
    this.clock = null;
    this.beats = null;
    if (this.old) { try { this.old.stop(); } catch (e) { /* 旧曲の音源も作り直す */ } this.old = null; }
    this.bgmTrack = null;
    this.pendingTrack = track && !track.old ? track.name : null;
    try { old.close(); } catch (e) { /* 閉じられなくても新しく作る */ }
    this.unlock();
    this.note(why);
  }
  note(why) {
    this.fixes++;
    diagNote({ kind: 'audio', why, state: this.ctx ? this.ctx.state : '', bgm: this.bgmTrack ? this.bgmTrack.name : this.pendingTrack || '' });
  }

  // BGM の音源を用意する。AudioWorklet で動かし、使えなければメインスレッドの ScriptProcessor で同じ音源を動かす
  initChip() {
    const c = this.ctx;
    const ready = (node) => {
      this.chip = node;
      node.port.postMessage({ tempo: this.tempo });
      if (this.bgmTrack) node.port.postMessage({ song: SONGS[this.bgmTrack.name], lib: INST, name: this.bgmTrack.name });
    };
    const fallback = () => import('./chip.js').then(({ ChipSynth }) => {
      const syn = new ChipSynth(c.sampleRate);
      const sp = c.createScriptProcessor(2048, 0, 2);
      sp.onaudioprocess = (e) => {
        const o = e.outputBuffer;
        syn.render(o.getChannelData(0), o.getChannelData(1), o.length);
      };
      sp.connect(this.bgmBus);
      syn.onStart = (m) => this.onStart(m);
      syn.onLayer = () => { this.layered = true; };
      ready({ port: { postMessage: (m) => syn.message(m) } });
    }).catch(() => {});
    if (!c.audioWorklet || !window.AudioWorkletNode) { fallback(); return; }
    // 版の番号（?v=。index.html が付ける）を引き継ぐ。Worklet の読み込みには index.html の対応表が効かない
    const url = new URL('./chip.js', import.meta.url);
    url.search = new URL(import.meta.url).search;
    c.audioWorklet.addModule(url).then(() => {
      // 出力は 2 つ：BGM（ステレオ）と効果音（モノラル。sample が合図を送り、音源の中で混ぜる）
      const node = new AudioWorkletNode(c, 'chip', { numberOfInputs: 0, numberOfOutputs: 2, outputChannelCount: [2, 1] });
      // 音源の中の例外・非数（chip.js の reset）。続けて起きても記録があふれないよう、1 分に 1 回まで残す
      node.port.onmessage = (e) => {
        if (e.data && e.data.started) this.onStart(e.data.started);
        if (e.data && e.data.layered) this.layered = true;
        if (!e.data || !e.data.error) return;
        console.warn('chip:', e.data.error);
        const now = performance.now();
        if (this.chipErrAt && now - this.chipErrAt < 60000) return;
        this.chipErrAt = now;
        this.note(`chip: ${String(e.data.error).slice(0, 80)}`);
      };
      // 音源が止まったとき（もう呼ばれない）は、音声ごと作り直す
      node.onprocessorerror = () => { if (this.chip === node) this.rebuild('chip'); };
      node.connect(this.bgmBus, 0);
      node.connect(this.sfxBus, 1);
      node.sfx = true;
      this.sfxSent = new Set();
      ready(node);
    }).catch(fallback);
  }

  applyVolume() {
    if (!this.ctx) return;
    this.sfxBus.gain.value = save.settings.sfx * BUS.sfx;
    this.bgmBus.gain.value = save.settings.bgm * BUS.bgm;
  }

  suspend() { this.held = true; if (this.ctx && this.ctx.state === 'running') this.ctx.suspend(); }
  resume() { this.held = false; if (this.ctx && this.ctx.state !== 'running' && this.ctx.state !== 'closed') this.ctx.resume().catch(() => {}); }

  // 効果音はすべて、1 度だけ録音（OfflineAudioContext）して、あとは録音を 1 つの音声ノードで鳴らす。
  // 合成すると 1 回に 2〜14 個のノードを作るが、録音なら 1 個で済む（終盤は 1 秒に数百のノードを作っていて、
  // iOS で落ちる原因の候補）。音は合成と同じ。録音ができるまでは、その場で合成して鳴らす。
  // key は録音の名前（音の高さなどが違えば別の key）、dur は録音の長さ（秒）、synth(bus, when) は合成
  sample(key, dur, synth) {
    if (!this.ready) return;
    const pool = this.samples;
    const buf = pool.get(key);
    if (buf) {
      // 音源（AudioWorklet）が使えるなら、録音を 1 度だけ渡して、あとは合図だけ送る（音声ノードを作らない）
      const chip = this.chip;
      if (chip && chip.sfx) {
        if (!this.sfxSent.has(key)) {
          const d = buf.getChannelData(0).slice();
          chip.port.postMessage({ sfxBuf: key, data: d }, [d.buffer]);
          this.sfxSent.add(key);
        }
        chip.port.postMessage({ sfxPlay: key });
        this.sfxPlays++;
        return;
      }
      const s = this.ctx.createBufferSource();
      s.buffer = buf;
      s.connect(this.sfxBus);
      s.onended = () => s.disconnect();
      this.nodeCount += 1;
      s.start(this.ctx.currentTime);
      return;
    }
    if (!pool.has(key)) this.bake(pool, key, dur, synth);
    // 録音ができるまでの 1 回目：音量の足し引きを通して、その場で合成する
    const bus = this.sfxBus;
    this.sfxBus = this.levelBus(levelOf(key));
    try { synth(this.sfxBus, 0); } finally { this.sfxBus = bus; }
  }
  levelBus(k) {
    if (k === 1) return this.sfxBus;
    if (this.levelCtx !== this.ctx) { this.levelCtx = this.ctx; this.levels = new Map(); }
    let g = this.levels.get(k);
    if (!g) { g = this.ctx.createGain(); g.gain.value = k; g.connect(this.sfxBus); this.levels.set(k, g); }
    return g;
  }
  bake(pool, key, dur, synth) {
    pool.set(key, null);
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OAC) return;
    let off;
    // 動作の記録用：録音を始めた数・終わった数・作れなかった数（同時にたくさん走ると iPhone で音が止まる、という疑いを確かめる）
    const B = this.bakes || (this.bakes = { made: 0, done: 0, fail: 0 });
    try { off = new OAC(1, Math.ceil(this.ctx.sampleRate * dur), this.ctx.sampleRate); } catch (e) { B.fail++; return; }
    B.made++;
    // 合成の行き先を録音用に差し替えて、同じ合成を 1 回だけ流す
    const keep = [this.ctx, this.sfxBus, this.nodeCount];
    this.ctx = off;
    this.sfxBus = off.destination;
    try { synth(off.destination, 0); } catch (e) { /* 録音できなければ合成のまま */ }
    [this.ctx, this.sfxBus, this.nodeCount] = keep;
    // 録音中に曲が変わっていたら、捨てた方の入れ物に入るだけ（今の曲の録音には混ざらない）
    const done = (b) => {
      B.done++;
      if (!b) return;
      // 数でない値が混ざった録音は使わない（出口のコンプレッサーを壊すため）
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) if (!Number.isFinite(d[i])) return;
      const lv = levelOf(key);
      if (lv !== 1) for (let i = 0; i < d.length; i++) d[i] *= lv;
      pool.set(key, b);
    };
    const p = off.startRendering();
    if (p && p.then) p.then(done).catch(() => {});
    else off.oncomplete = (e) => done(e.renderedBuffer);
  }

  // 同じ音が 鳴りすぎないように
  throttle(name, gap) {
    const now = performance.now();
    if (this.last[name] && now - this.last[name] < gap) return false;
    this.last[name] = now;
    return true;
  }

  tone(freq, dur, { type = 'sine', vol = 0.2, when = 0, slide = 0, attack = 0.004, bus, detune = 0 } = {}) {
    if (!this.ready) return;
    const c = this.ctx;
    const t = c.currentTime + when;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (detune) o.detune.value = detune;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus || this.sfxBus);
    // 鳴り終わったら切り離す（iOS の Safari は、つないだままの音声ノードを解放しないことがあり、メモリが増え続ける）
    o.onended = () => { o.disconnect(); g.disconnect(); };
    this.nodeCount += 2;
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  noise(dur, { vol = 0.2, when = 0, freq = 2000, q = 1, type = 'bandpass', slide = 0, bus } = {}) {
    if (!this.ready) return;
    const c = this.ctx;
    const t = c.currentTime + when;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (slide) f.frequency.exponentialRampToValueAtTime(slide, t + dur);
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(bus || this.sfxBus);
    s.onended = () => { s.disconnect(); f.disconnect(); g.disconnect(); };
    this.nodeCount += 3;
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.02);
  }

  // ------------------------------------------------------------------ SFX
  // 大きい音（爆発・MIRACLE）の重なりを抑える：グループごとに同時に鳴る数の上限を設け、
  // 重なっている数に応じて新しい音を小さくする（戻り値は音量の倍率。0 なら鳴らさない）
  voice(group, max, dur) {
    if (!this.ctx) return 0;
    const now = this.ctx.currentTime;
    const vg = this.vg || (this.vg = {});
    const L = (vg[group] || []).filter((t) => t > now);
    vg[group] = L;
    if (L.length >= max) return 0;
    L.push(now + dur);
    return 1 / (1 + 0.6 * (L.length - 1));
  }

  // 高さが毎回少し変わる音は、録音を何通りか作って選ぶ
  shoot() {
    if (!this.throttle('shoot', 70)) return;
    this.sample(`shoot${Math.floor(Math.random() * 4)}`, 0.1, () => this.tone(900 + Math.random() * 200, 0.07, { type: 'square', vol: 0.035, slide: 500 }));
  }
  hit() {
    if (!this.throttle('hit', 35)) return;
    this.sample(`hit${Math.floor(Math.random() * 6)}`, 0.08, () => this.noise(0.05, { vol: 0.12, freq: 2500 + Math.random() * 1500, q: 2 }));
  }
  crit() {
    if (!this.throttle('crit', 60)) return;
    this.sample('crit', 0.16, () => {
      this.tone(1800, 0.12, { type: 'triangle', vol: 0.08 });
      this.tone(2700, 0.1, { type: 'sine', vol: 0.05, when: 0.02 });
    });
  }
  kill() {
    if (!this.throttle('kill', 40)) return;
    this.sample(`kill${Math.floor(Math.random() * 6)}`, 0.16, () => {
      const f = 500 + Math.random() * 300;
      this.tone(f, 0.12, { type: 'triangle', vol: 0.09, slide: f * 2.2 });
    });
  }
  pickup() {
    if (!this.throttle('pickup', 28)) return;
    const now = performance.now();
    if (now - this.pickupT > 450) this.pickupStep = 0;
    this.pickupT = now;
    const s = this.pickupStep++;
    const oct = Math.floor(s / 5) % 3;
    const note = 76 + PENTA[s % 5] + oct * 12;
    this.sample(`pickup${note}`, 0.12, () => {
      this.tone(mtof(note), 0.09, { type: 'sine', vol: 0.09 });
      this.tone(mtof(note + 12), 0.06, { type: 'triangle', vol: 0.03, when: 0.01 });
    });
  }
  // 宝石どうしが当たる音（砂場）。k は強さ 0〜1。高さを何通りか録音しておく
  clink(k = 0.5) {
    if (!this.throttle('clink', 40)) return;
    const note = 88 + [0, 2, 4, 7, 9, 12][(Math.random() * 6) | 0];
    const v = k > 0.6 ? 2 : k > 0.3 ? 1 : 0;
    this.sample(`clink${note}_${v}`, 0.14, () => {
      const vol = [0.025, 0.045, 0.07][v];
      this.tone(mtof(note), 0.1, { type: 'sine', vol });
      this.tone(mtof(note) * 2.76, 0.05, { type: 'sine', vol: vol * 0.5 });
    });
  }
  coin() {
    if (!this.throttle('coin', 50)) return;
    this.sample('coin', 0.32, () => {
      this.tone(mtof(83), 0.06, { type: 'square', vol: 0.05 });
      this.tone(mtof(88), 0.22, { type: 'square', vol: 0.05, when: 0.06 });
    });
  }
  // コハクの金貨が地面に落ちた音（拾った音の coin と分ける）：低めの金属が短く鳴って、小さく跳ねる
  coinDrop() {
    if (!this.throttle('coinDrop', 50)) return;
    const i = (Math.random() * 3) | 0;
    this.sample(`coinDrop${i}`, 0.24, () => {
      const f = [740, 830, 930][i];
      this.noise(0.03, { vol: 0.07, freq: 3200, q: 0.8 });
      this.tone(210, 0.05, { type: 'sine', vol: 0.06, slide: 110 });
      for (const [at, v] of [[0, 1], [0.085, 0.45], [0.135, 0.22]]) {
        this.tone(f, 0.08, { type: 'triangle', vol: 0.055 * v, when: at });
        this.tone(f * 2.32, 0.06, { type: 'sine', vol: 0.045 * v, when: at });
        this.tone(f * 4.25, 0.03, { type: 'sine', vol: 0.02 * v, when: at });
      }
    });
  }
  // マグネット・ロードストーン：低い所から吸い上げる音と、吸い寄せられた粒が当たる音
  magnet() {
    this.sample('magnet', 0.85, () => {
      this.noise(0.6, { vol: 0.2, freq: 260, slide: 5200, q: 2.4 });
      this.tone(95, 0.55, { type: 'sine', vol: 0.2, slide: 520, attack: 0.12 });
      this.tone(97, 0.55, { type: 'triangle', vol: 0.07, slide: 1040, attack: 0.12 });
      for (let i = 0; i < 6; i++) this.tone(1500 + (i * 370) % 900, 0.05, { type: 'triangle', vol: 0.05, when: 0.42 + i * 0.045 });
    });
  }
  // タイムストップ：時計の刻みが 3 回、だんだん遅く低くなって止まる
  timeStop() {
    this.sample('timeStop', 1.25, () => {
      [[0, 2600, 0.2], [0.13, 2050, 0.2], [0.31, 1500, 0.18]].forEach(([at, f, v]) => {
        this.noise(0.03, { vol: v * 1.4, freq: f * 1.6, q: 3, when: at });
        this.tone(f, 0.05, { type: 'square', vol: 0.07, when: at });
      });
      this.tone(720, 0.5, { type: 'triangle', vol: 0.11, slide: 60, when: 0.42 });
      this.noise(0.45, { vol: 0.1, freq: 3600, slide: 160, q: 1.4, when: 0.42 });
      this.tone(64, 0.32, { type: 'sine', vol: 0.26, slide: 40, when: 0.86 });
      this.tone(230, 0.2, { type: 'triangle', vol: 0.16, slide: 120, when: 0.86 });
      this.noise(0.05, { vol: 0.14, freq: 700, q: 1, when: 0.86 });
    });
  }
  heal() {
    this.sample('heal', 0.4, () => [72, 76, 79, 84].forEach((n, i) => this.tone(mtof(n), 0.18, { type: 'sine', vol: 0.08, when: i * 0.05 })));
  }
  hurt() {
    if (!this.throttle('hurt', 120)) return;
    this.sample('hurt', 0.2, () => {
      this.tone(220, 0.15, { type: 'sawtooth', vol: 0.08, slide: 90 });
      this.noise(0.12, { vol: 0.15, freq: 600, q: 0.8 });
    });
  }
  // オートコレクトでは戦闘中にレベルアップが続くので、重なった分は鳴らさない
  levelUp() {
    if (!this.throttle('levelUp', 120)) return;
    this.sample('levelUp', 0.8, () => {
      [72, 76, 79, 84, 88, 91, 96].forEach((n, i) => {
        this.tone(mtof(n), 0.22, { type: 'square', vol: 0.05, when: i * 0.055 });
        this.tone(mtof(n), 0.3, { type: 'sine', vol: 0.08, when: i * 0.055 });
      });
      this.noise(0.6, { vol: 0.05, freq: 8000, type: 'highpass', when: 0.1 });
    });
  }
  select() {
    if (!this.throttle('select', 120)) return;
    this.sample('select', 0.5, () => {
      this.tone(mtof(84), 0.1, { type: 'square', vol: 0.06 });
      this.tone(mtof(91), 0.2, { type: 'square', vol: 0.06, when: 0.07 });
      this.tone(mtof(96), 0.3, { type: 'sine', vol: 0.08, when: 0.14 });
    });
  }
  tap() {
    this.sample('tap', 0.1, () => this.tone(mtof(88), 0.06, { type: 'triangle', vol: 0.08 }));
  }
  cardFlip(i = 0) {
    this.sample(`flip${i}`, 0.12, () => {
      this.tone(mtof(79 + i * 4), 0.08, { type: 'triangle', vol: 0.07 });
      this.noise(0.06, { vol: 0.05, freq: 5000, type: 'highpass' });
    });
  }
  bigWin() {
    // じゃーん！
    this.sample('bigWin', 1.4, () => {
      const chord = [60, 64, 67, 72, 76, 79, 84];
      chord.forEach((n, i) => this.tone(mtof(n), 1.2, { type: i % 2 ? 'square' : 'sawtooth', vol: 0.035, when: 0.02 * i }));
      [84, 88, 91, 96, 100].forEach((n, i) => this.tone(mtof(n), 0.15, { type: 'sine', vol: 0.08, when: 0.3 + i * 0.07 }));
      this.noise(1.0, { vol: 0.08, freq: 9000, type: 'highpass', when: 0.05 });
    });
  }
  drumroll(dur = 1.2) {
    this.sample(`drum${dur}`, dur + 0.1, () => {
      for (let t = 0; t < dur; t += 0.045) {
        this.noise(0.05, { vol: 0.05 + (t / dur) * 0.12, freq: 1500, q: 1, when: t });
      }
    });
  }
  slotTick(i = 0) {
    if (!this.throttle('slot', 40)) return;
    this.sample(`slot${i % 12}`, 0.08, () => this.tone(mtof(72 + (i % 12)), 0.05, { type: 'square', vol: 0.04 }));
  }
  chestOpen() {
    if (!this.throttle('chestOpen', 150)) return;
    this.sample('chestOpen', 0.7, () => {
      this.noise(0.3, { vol: 0.2, freq: 400, slide: 4000, q: 1 });
      [67, 72, 76, 79, 84].forEach((n, i) => this.tone(mtof(n), 0.25, { type: 'square', vol: 0.05, when: 0.15 + i * 0.06 }));
    });
  }
  evolve() {
    this.sample('evolve', 2, () => {
      this.noise(1.2, { vol: 0.15, freq: 200, slide: 9000, q: 2 });
      [60, 67, 72, 79, 84, 91, 96].forEach((n, i) => this.tone(mtof(n), 0.6, { type: 'sawtooth', vol: 0.03, when: 0.4 + i * 0.05 }));
      this.tone(mtof(48), 1.5, { type: 'sine', vol: 0.2, when: 0.4 });
    });
  }
  // max：大きい音のグループで同時に鳴らす数の上限（灼熱鉱脈の噴火は 2）
  bomb(force, max = 3) {
    if (!force && !this.throttle('bomb', 90)) return;
    const k = force ? 1 : this.voice('loud', max, 0.7); // 復活などは必ず鳴らす
    if (!k) return;
    // 重なりで小さくする音量（k）は数通りなので、それぞれ録音する
    this.sample(`bomb${k.toFixed(2)}`, 1.05, () => {
      this.noise(1.0, { vol: 0.35 * k, freq: 3000, slide: 80, q: 0.5, type: 'lowpass' });
      this.tone(120, 0.8, { type: 'sine', vol: 0.3 * k, slide: 30 });
      this.tone(mtof(96), 0.5, { type: 'triangle', vol: 0.06 * k });
    });
  }
  // アイテムのボム：短い爆発と、宝石のかけらが散る高い音
  gemBomb() {
    this.sample('gemBomb', 0.95, () => {
      this.noise(0.32, { vol: 0.3, freq: 2200, slide: 140, q: 0.6, type: 'lowpass' });
      this.tone(170, 0.3, { type: 'sine', vol: 0.26, slide: 48 });
      [103, 98, 108, 95, 101, 91, 105, 96].forEach((n, i) => {
        this.tone(mtof(n), 0.2, { type: 'sine', vol: 0.05 - i * 0.004, when: 0.07 + i * 0.055 });
        this.tone(mtof(n) * 2.76, 0.06, { type: 'sine', vol: 0.018, when: 0.07 + i * 0.055 });
      });
    });
  }
  thunder() {
    if (!this.throttle('thunder', 90)) return;
    this.sample('thunder', 0.4, () => {
      this.noise(0.35, { vol: 0.2, freq: 5000, slide: 300, q: 0.7 });
      this.tone(90, 0.3, { type: 'square', vol: 0.05, slide: 40 });
    });
  }
  // ジュエルシーフの登場：忍び足の低いつま弾き 4 つと、抱えた原石がきらっと光る音
  thief() {
    this.sample('thief', 0.95, () => {
      [[0, 57], [0.11, 60], [0.22, 59], [0.33, 63]].forEach(([at, n]) => {
        this.tone(mtof(n), 0.13, { type: 'triangle', vol: 0.2, when: at });
        this.tone(mtof(n + 12), 0.07, { type: 'square', vol: 0.035, when: at });
        this.noise(0.025, { vol: 0.09, freq: 1500, q: 1.2, when: at });
      });
      [[0.5, 95], [0.58, 102]].forEach(([at, n]) => {
        this.tone(mtof(n), 0.32, { type: 'sine', vol: 0.075, when: at });
        this.tone(mtof(n) * 2.76, 0.1, { type: 'sine', vol: 0.025, when: at });
      });
    });
  }
  // 竜の咆哮（k：大きさ）
  roar(k = 1) {
    const v = (Math.round(k * 4) / 4 || 0.25) * 1.4;
    this.sample(`roar${v}`, 1.7, () => {
      // 低い唸り 2 本と、声（上がってから落ちる）2 本
      this.tone(92, 1.45, { type: 'sawtooth', vol: 0.15 * v, slide: 40, attack: 0.09 });
      this.tone(61, 1.45, { type: 'sawtooth', vol: 0.16 * v, slide: 33, attack: 0.09 });
      [[150, 265, 95, 0.12], [159, 283, 101, 0.09]].forEach(([p0, p1, p2, m]) => {
        this.tone(p0, 0.34, { type: 'sawtooth', vol: m * v, slide: p1, attack: 0.05 });
        this.tone(p1, 1.1, { type: 'sawtooth', vol: m * v, slide: p2, attack: 0.03, when: 0.22 });
      });
      this.noise(1.35, { vol: 0.34 * v, freq: 900, slide: 170, q: 0.8, type: 'lowpass' });
      this.noise(0.9, { vol: 0.12 * v, freq: 2300, slide: 600, q: 2.2, when: 0.08 });
    });
  }
  // 刀の一閃：空を切る音と、鋼の余韻
  slash() {
    if (!this.throttle('slash', 90)) return;
    this.sample('slash', 0.9, () => {
      this.noise(0.17, { vol: 0.34, freq: 7600, slide: 1500, q: 0.9 });
      this.noise(0.05, { vol: 0.3, freq: 9000, q: 0.6, type: 'highpass', when: 0.015 });
      [3180, 4710, 6420].forEach((f, i) => this.tone(f, 0.75 - i * 0.14, { type: 'triangle', vol: 0.05 - i * 0.012, slide: f * 0.985, when: 0.02 }));
      this.tone(210, 0.2, { type: 'sine', vol: 0.22, slide: 52, when: 0.03 });
    });
  }
  // 木をかじる：硬い歯が入る音と、裂ける音
  gnaw() {
    this.sample(`gnaw${Math.floor(Math.random() * 3)}`, 0.5, () => {
      const f = 210 + Math.random() * 60;
      this.tone(f, 0.09, { type: 'square', vol: 0.16, slide: f * 0.5, attack: 0.001 });
      this.noise(0.05, { vol: 0.4, freq: 1700, slide: 700, q: 1.4 });
      for (let i = 0; i < 5; i++) this.noise(0.022, { vol: 0.24 - i * 0.03, freq: 2600 - i * 260 + Math.random() * 500, q: 2.6, when: 0.05 + i * 0.034 + Math.random() * 0.012 });
      this.tone(92, 0.22, { type: 'sine', vol: 0.34, slide: 48 });
    });
  }
  // 七つの息：七つの管のオルガン（ホ短調の 5 音）に、吹き出す火の音を重ねる
  organ(i = 0, up = 0) {
    const f = [164.8, 196, 220, 246.9, 293.7, 329.6, 392][i] * 2 ** (up / 12);
    this.sample(`organ${i}.${up}_`, 0.9, () => {
      for (const [k, v] of [[0.5, 0.1], [1, 0.12], [2, 0.07], [3, 0.035], [4, 0.025]]) this.tone(f * k, 0.55, { type: 'triangle', vol: v, slide: f * k * 0.995, attack: 0.012 });
      this.noise(0.5, { vol: 0.24, freq: 900, q: 0.5, slide: 260 });
    });
  }
  // 冠の鐘
  bell(i = 0, up = 0) {
    const f = [329.6, 392, 440, 493.9, 587.3, 659.3, 784][i] * 2 * 2 ** (up / 12);
    this.sample(`crown${i}.${up}_`, 1, () => { for (const [k, v, d] of [[1, 0.13, 0.8], [2.76, 0.05, 0.4], [5.4, 0.025, 0.2]]) this.tone(f * k, d, { vol: v, slide: f * k }); });
  }
  // 敵の弾幕：0 輪、1 細かい連射、2 自機ねらい、3 大玉、4 花火が弾ける
  danmaku(k = 0) {
    if (!this.throttle(`danmaku${k}`, [90, 62, 90, 160, 70][k])) return;
    if (k === 1) { const i = Math.floor(Math.random() * 3); this.sample(`dan1_${i}`, 0.08, () => this.tone(1180 + i * 140, 0.045, { type: 'square', vol: 0.03, slide: 700 })); return; }
    if (k === 0) { this.sample('dan0', 0.3, () => { this.tone(640, 0.2, { type: 'triangle', vol: 0.12, slide: 300 }); this.tone(1280, 0.12, { vol: 0.05, slide: 620 }); }); return; }
    if (k === 2) { this.sample('dan2', 0.3, () => { this.tone(1040, 0.2, { type: 'triangle', vol: 0.12, slide: 520 }); this.tone(1560, 0.1, { type: 'square', vol: 0.025, slide: 900 }); }); return; }
    if (k === 3) { this.sample('dan3', 0.6, () => { this.tone(210, 0.42, { vol: 0.3, slide: 70 }); this.noise(0.16, { vol: 0.12, freq: 700, q: 0.8, slide: 240 }); }); return; }
    this.sample('dan4', 0.5, () => { this.noise(0.32, { vol: 0.16, freq: 2400, q: 0.6, slide: 700 }); this.tone(420, 0.24, { type: 'triangle', vol: 0.14, slide: 130 }); });
  }
  // 大鷲の一声：高く伸びて、下がる
  eagle() {
    this.sample('eagle', 1.3, () => {
      [[0, 0.62, 2350, 1720], [0.5, 0.7, 2140, 1380]].forEach(([at, d, a, b]) => { this.tone(a, d, { type: 'sawtooth', vol: 0.055, slide: b, when: at, attack: 0.03 }); this.tone(a * 1.012, d, { type: 'triangle', vol: 0.12, slide: b * 1.01, when: at, attack: 0.03 }); this.noise(d * 0.7, { vol: 0.05, freq: a * 1.4, slide: b, q: 5, when: at }); });
    });
  }
  // 水の底：低くこもった響きと、泡
  deep() {
    this.sample('deep', 2.2, () => {
      this.tone(58, 2, { type: 'sine', vol: 0.34, slide: 38, attack: 0.12 }); this.noise(1.9, { vol: 0.14, freq: 240, slide: 90, q: 0.8 });
      for (let i = 0; i < 9; i++) this.tone(300 + ((i * 137) % 260), 0.09, { type: 'sine', vol: 0.06, slide: 620 + ((i * 91) % 300), when: 0.2 + i * 0.17 });
    });
  }
  // 死者の声：低い息のような和音
  choir() {
    if (!this.throttle('choir', 300)) return;
    this.sample('choir', 1.1, () => { [[196, 0.09], [233, 0.075], [294, 0.07], [392, 0.03]].forEach(([f, v], i) => this.tone(f, 1, { type: 'triangle', vol: v, slide: f * 0.94, attack: 0.12 + i * 0.02 })); this.noise(0.9, { vol: 0.05, freq: 700, slide: 420, q: 2 }); });
  }
  // 太鼓の一打
  taiko(k = 1) {
    const v = Math.max(1, Math.round(k * 4)) / 4;
    this.sample(`taiko${v}`, 0.75, () => {
      this.tone(128, 0.6, { type: 'sine', vol: 0.5 * v, slide: 54, attack: 0.002 });
      this.tone(236, 0.16, { type: 'triangle', vol: 0.16 * v, slide: 92, attack: 0.002 });
      this.noise(0.05, { vol: 0.2 * v, freq: 900, slide: 260, q: 0.7, type: 'lowpass' });
    });
  }
  // ごくり、と飲む音
  gulp() {
    this.sample(`gulp${Math.floor(Math.random() * 3)}`, 0.24, () => {
      const f = 150 + Math.random() * 40;
      this.tone(f, 0.1, { type: 'sine', vol: 0.3, slide: f * 2.1, attack: 0.012 });
      this.tone(f * 1.9, 0.09, { type: 'sine', vol: 0.2, slide: f * 0.8, when: 0.09 });
      this.noise(0.06, { vol: 0.05, freq: 700, slide: 1500, q: 3, when: 0.04 });
    });
  }
  // 刃が欠ける
  bladeBreak() {
    this.sample('bladeBreak', 1.5, () => {
      this.noise(0.04, { vol: 0.42, freq: 6800, q: 0.7 });
      [2637, 3951, 5274, 7040, 8869].forEach((f, i) => this.tone(f, 1.35 - i * 0.2, { type: i % 2 ? 'sine' : 'triangle', vol: 0.12 - i * 0.017, slide: f * 0.994, attack: 0.001 }));
      this.tone(190, 0.3, { type: 'sine', vol: 0.3, slide: 45 });
    });
  }
  whoosh() {
    if (!this.throttle('whoosh', 120)) return;
    this.sample('whoosh', 0.3, () => this.noise(0.25, { vol: 0.08, freq: 600, slide: 3000, q: 3 }));
  }
  splash() {
    if (!this.throttle('splash', 150)) return;
    this.sample('splash', 0.45, () => this.noise(0.4, { vol: 0.12, freq: 1200, slide: 300, q: 1 }));
  }
  miracle() {
    // MIRACLE の音は爆発と同じグループで重なりを抑える（効果そのものは制限しない）
    if (!this.throttle('miracle', 70)) return;
    const k = this.voice('loud', 3, 0.46);
    if (!k) return;
    this.sample(`miracle${k.toFixed(2)}`, 0.5, () => [84, 88, 91, 96, 100, 103, 108].forEach((n, i) => this.tone(mtof(n), 0.25, { type: 'sine', vol: 0.07 * k, when: i * 0.035 })));
  }
  jackpot() {
    this.sample('jackpot', 0.95, () => {
      for (let i = 0; i < 14; i++) this.tone(mtof(i % 2 ? 88 : 83), 0.08, { type: 'square', vol: 0.05, when: i * 0.06 });
    });
    this.bigWin();
  }
  warning() {
    this.sample('warning', 1.3, () => {
      for (let i = 0; i < 3; i++) {
        this.tone(880, 0.35, { type: 'sawtooth', vol: 0.06, slide: 440, when: i * 0.45 });
        this.tone(660, 0.35, { type: 'square', vol: 0.03, slide: 330, when: i * 0.45 });
      }
    });
  }
  fever() {
    this.sample('fever', 0.85, () => {
      [72, 76, 79, 83, 84, 88, 91, 95, 96].forEach((n, i) => this.tone(mtof(n), 0.18, { type: 'square', vol: 0.05, when: i * 0.04 }));
      this.noise(0.8, { vol: 0.08, freq: 400, slide: 12000, q: 2 });
    });
  }
  milestone() {
    this.sample('milestone', 0.4, () => [79, 84, 88].forEach((n, i) => this.tone(mtof(n), 0.2, { type: 'square', vol: 0.05, when: i * 0.08 })));
  }
  bossDie() {
    this.sample('bossDie', 1.55, () => {
      for (let i = 0; i < 6; i++) this.noise(0.5, { vol: 0.2, freq: 800 - i * 100, q: 0.5, type: 'lowpass', when: i * 0.12 });
      this.tone(60, 1.5, { type: 'sine', vol: 0.3, slide: 25 });
    });
  }
  // ブレイク：硬い殻が割れて崩れ落ちる（撃破の bigWin と分けるので、和音は鳴らさない）
  bossBreak() {
    this.sample('bossBreak', 1.0, () => {
      this.noise(0.05, { vol: 0.42, freq: 5200, q: 0.7 });
      this.noise(0.4, { vol: 0.28, freq: 1800, slide: 110, q: 0.6, type: 'lowpass' });
      this.tone(150, 0.45, { type: 'sine', vol: 0.32, slide: 38 });
      this.tone(620, 0.3, { type: 'sawtooth', vol: 0.05, slide: 90 });
      [3900, 2950, 3400, 2500, 2850, 2050, 2300, 1650].forEach((f, i) => {
        this.noise(0.04, { vol: 0.13 - i * 0.012, freq: f * 1.5, q: 5, when: 0.09 + i * 0.065 });
        this.tone(f, 0.07, { type: 'triangle', vol: 0.05 - i * 0.004, when: 0.09 + i * 0.065 });
      });
    });
  }
  gameOver() {
    this.sample('gameOver', 1.4, () => [67, 64, 60, 55].forEach((n, i) => this.tone(mtof(n), 0.5, { type: 'triangle', vol: 0.1, when: i * 0.28 })));
  }
  capsule(rank) {
    this.sample(`capsule${rank}`, 0.2, () => this.tone(mtof(72 + rank * 5), 0.15, { type: 'square', vol: 0.06 }));
    if (rank >= 2) this.bigWin();
  }
  // BOSS モードの 3・2・1
  countdown() {
    this.sample('countdown', 0.25, () => {
      this.tone(mtof(84), 0.12, { type: 'square', vol: 0.05 });
      this.tone(mtof(96), 0.18, { type: 'sine', vol: 0.07, when: 0.02 });
    });
  }
  countTick() {
    if (!this.throttle('count', 45)) return;
    this.sample('countTick', 0.06, () => this.tone(mtof(96), 0.03, { type: 'square', vol: 0.025 }));
  }

  // ---- ジュエル・スロット（slot.js）
  // レバーを引いてリールが回り出す
  slotSpin() {
    this.sample('slotSpin', 0.6, () => {
      this.noise(0.09, { vol: 0.35, freq: 600, type: 'lowpass' });
      this.tone(110, 0.12, { type: 'sine', vol: 0.3, slide: 60 });
      for (let i = 0; i < 16; i++) this.tone(1400 - i * 30, 0.018, { type: 'square', vol: 0.03 * (1 - i / 18), when: 0.06 + i * 0.03 });
    });
  }
  // リールが止まる：重い音と金属の音
  slotStop(i = 0) {
    this.sample(`slotStop${i}`, 0.3, () => {
      this.tone(170 - i * 15, 0.16, { type: 'sine', vol: 0.4, slide: 70 });
      this.noise(0.05, { vol: 0.22, freq: 3500, type: 'highpass' });
      this.tone(mtof(86 + i * 3), 0.12, { type: 'triangle', vol: 0.07, when: 0.01 });
    });
  }
  // リーチ：上がっていく音
  slotReach() {
    this.sample('slotReach', 1.4, () => {
      for (let i = 0; i < 14; i++) this.tone(mtof(70 + i), 0.08, { type: 'square', vol: 0.06, when: i * 0.085 });
      this.noise(1.25, { vol: 0.1, freq: 300, slide: 6000, q: 3 });
    });
  }
  // 当たりの列（k 本目ほど高い鐘の音）
  slotLine(k = 0) {
    const n = 84 + [0, 4, 7, 12, 16][k % 5];
    this.sample(`slotLine${k % 5}`, 0.7, () => {
      this.tone(mtof(n), 0.6, { type: 'sine', vol: 0.16 });
      this.tone(mtof(n) * 2.76, 0.3, { type: 'sine', vol: 0.04 });
      this.tone(mtof(n + 12), 0.15, { type: 'square', vol: 0.03, when: 0.02 });
    });
  }
  // 小さな当たり：コインの音とさっと上がる音
  slotWin() {
    this.sample('slotWin', 0.6, () => {
      [76, 79, 84, 88].forEach((n, i) => this.tone(mtof(n), 0.16, { type: 'square', vol: 0.07, when: i * 0.06 }));
      for (let i = 0; i < 5; i++) this.noise(0.05, { vol: 0.12, freq: 7000 + i * 600, q: 4, when: 0.1 + i * 0.07 });
    });
  }
  // はずれ
  slotLose() {
    this.sample('slotLose', 0.4, () => [64, 59].forEach((n, i) => this.tone(mtof(n), 0.18, { type: 'triangle', vol: 0.09, when: i * 0.12 })));
  }
  // 大当たりのファンファーレ（金管のような 3 打ちと長い和音）とコインがじゃらじゃら落ちる音
  slotBig() {
    this.sample('slotBig', 2.6, () => {
      const hits = [[67, 72, 76], [67, 72, 76], [69, 74, 77], [72, 76, 79, 84]];
      hits.forEach((ch, i) => ch.forEach((n) => {
        const last = i === hits.length - 1;
        this.tone(mtof(n), last ? 1.3 : 0.14, { type: 'sawtooth', vol: last ? 0.05 : 0.06, when: [0, 0.16, 0.32, 0.56][i] });
        this.tone(mtof(n - 12), last ? 1.3 : 0.14, { type: 'square', vol: 0.025, when: [0, 0.16, 0.32, 0.56][i] });
      }));
      for (let i = 0; i < 26; i++) this.noise(0.06, { vol: 0.1, freq: 6000 + (i % 5) * 900, q: 5, when: 0.6 + i * 0.065 });
      this.noise(1.6, { vol: 0.07, freq: 9000, type: 'highpass', when: 0.56 });
    });
  }
  // ジャックポット（slot.js の jackpot が順に鳴らす）
  // 入り：サイレンが 2 往復、JACKPOT の文字が 1 つ落ちるごとに金属の打音、最後に地鳴り
  slotJackpot() {
    this.sample('jpIntro', 2.2, () => {
      for (let i = 0; i < 4; i++) {
        const up = i % 2 === 0;
        this.tone(up ? 620 : 1320, 0.36, { type: 'sawtooth', vol: 0.07, slide: up ? 1320 : 620, when: i * 0.36 });
        this.tone(up ? 310 : 660, 0.36, { type: 'square', vol: 0.04, slide: up ? 660 : 310, when: i * 0.36 });
      }
      [79, 81, 83, 84, 86, 88, 91].forEach((n, i) => {
        this.tone(mtof(n + 12), 0.5, { type: 'triangle', vol: 0.09, when: 0.2 + i * 0.09 });
        this.tone(mtof(n + 24) * 1.007, 0.35, { type: 'sine', vol: 0.05, when: 0.2 + i * 0.09 });
        this.noise(0.08, { vol: 0.12, freq: 7000, q: 2, when: 0.2 + i * 0.09 });
      });
      this.tone(55, 1.2, { type: 'sine', vol: 0.32, slide: 30, when: 0.85 });
      this.noise(1.1, { vol: 0.25, freq: 2400, slide: 90, q: 0.6, type: 'lowpass', when: 0.85 });
    });
  }
  // 数え上げの間：だんだん強くなるスネアのロールと、上がっていくうなり
  jpRoll(dur = 3.2) {
    this.sample(`jpRoll${dur}`, dur + 0.1, () => {
      for (let t = 0; t < dur; t += 0.04) this.noise(0.05, { vol: 0.05 + (t / dur) * 0.2, freq: 2200, q: 0.9, when: t });
      this.tone(110, dur, { type: 'sawtooth', vol: 0.05, slide: 440, attack: 0.3 });
      this.tone(220, dur, { type: 'square', vol: 0.025, slide: 880, attack: 0.3 });
    });
  }
  // 額が決まった瞬間：金管の「タ・タ・タ・ターン」、ティンパニ、シンバル、鐘の駆け上がり
  jpFanfare() {
    this.sample('jpFanfare', 3.4, () => {
      const stab = [[60, 64, 67, 72], [60, 64, 67, 72], [60, 64, 67, 72], [65, 69, 72, 77], [67, 71, 74, 79], [72, 76, 79, 84]];
      const at = [0, 0.13, 0.26, 0.42, 0.62, 0.86];
      stab.forEach((ch, i) => {
        const last = i === stab.length - 1;
        for (const n of ch) {
          this.tone(mtof(n), last ? 2.2 : 0.12, { type: 'sawtooth', vol: last ? 0.05 : 0.06, when: at[i] });
          this.tone(mtof(n - 12), last ? 2.2 : 0.12, { type: 'square', vol: 0.03, when: at[i] });
        }
        this.tone(last ? 65 : 98, last ? 1.4 : 0.25, { type: 'sine', vol: last ? 0.35 : 0.22, slide: last ? 40 : 70, when: at[i] });
      });
      this.noise(2.4, { vol: 0.22, freq: 7500, type: 'highpass', when: 0.86 });
      this.noise(0.5, { vol: 0.2, freq: 4000, q: 0.7, when: 0.86 });
      [84, 88, 91, 96, 100, 103, 108, 112].forEach((n, i) => this.tone(mtof(n), 0.6, { type: 'sine', vol: 0.07, when: 1.0 + i * 0.07 }));
    });
  }
  // 花火：打ち上げの笛と破裂、はぜる音
  jpPop() {
    if (!this.throttle('jpPop', 250)) return;
    const k = Math.floor(Math.random() * 3);
    this.sample(`jpPop${k}`, 1.2, () => {
      this.tone(900 + k * 200, 0.3, { type: 'sine', vol: 0.03, slide: 2600 + k * 300 });
      this.noise(0.5, { vol: 0.28, freq: 1800, slide: 200, q: 0.6, type: 'lowpass', when: 0.3 });
      for (let i = 0; i < 9; i++) this.noise(0.03, { vol: 0.08, freq: 5000 + Math.random() * 4000, q: 4, when: 0.45 + i * 0.06 + Math.random() * 0.03 });
    });
  }

  // ------------------------------------------------------------------ BGM
  // resume：前に止めたところから流す（ボス戦のあと、ステージの曲に戻るとき）
  // skip：前奏を飛ばして、くり返しの頭から（流れている曲でも、頭へ飛ぶ）
  playBgm(name, resume = false, skip = false) {
    // 一度流れた曲は、ジュークボックスで聴けるようにする
    if (SONGS[name]) (save.seen.bgm || (save.seen.bgm = {}))[name] = true;
    if (!this.ready) { this.pendingTrack = name; return; }
    if (this.bgmTrack && this.bgmTrack.name === name && !this.bgmTrack.old && !skip) return;
    if (!SONGS[name]) { this.stopBgm(); return; }
    if (this.old) this.old.stop();
    this.bgmTrack = { name };
    this.beats = null;
    if (this.chip) this.chip.port.postMessage({ song: SONGS[name], lib: INST, name, resume, skip });
  }
  // これから流す曲を、先に音源へ渡して少しずつ組み立てておく（流し始めで音が途切れないように）
  prepBgm(...names) { if (this.chip) for (const name of names) this.chip.port.postMessage({ prep: SONGS[name], lib: INST, name }); }
  // 鳴っている曲の次の小節の頭から、後から入る楽器（songs.js の layer: 1）を重ねる。重なったら this.layered が立つ。
  // name は、はじめからその楽器が入っている形の曲（音声を作り直したときと、もう流れていないときは、これを流す）
  layerBgm(name) {
    const t = this.ready && this.chip && this.bgmTrack;
    if (!t || t.old || SONGS[t.name].ch !== SONGS[name].ch) { this.playBgm(name, false, true); return; }
    (save.seen.bgm || (save.seen.bgm = {}))[name] = true;
    this.bgmTrack = { name };
    this.chip.port.postMessage({ layer: 1 });
  }
  // 曲が鳴りはじめた（音源からの知らせ）
  onStart(m) { this.layered = !!SONGS[m.name].layer; if (this.bgmTrack && this.bgmTrack.name === m.name) this.beats = { t: this.ctx.currentTime, ...m, b: 0 }; }
  // いまの曲の頭から数えた拍（4 の倍数が小節の頭）。まだ鳴っていない・音が出ないときは -1（音の時計で数えるので、ゲームが止まっても曲とずれない）
  bgmBeat() {
    const j = this.beats, c = this.ctx;
    if (!j || !c) return -1;
    j.b += ((c.currentTime - j.t) * SONGS[j.name].bpm * this.tempo) / 60;
    j.t = c.currentTime;
    return j.at * 4 + j.b;
  }
  // いまの所の転調の高さ（半音。songs.js の keys：[[小節, 高さ], …]）。曲に合わせて鳴らす効果音に使う
  bgmKey() {
    const b = this.bgmBeat(), j = this.beats, K = b >= 0 && SONGS[j.name].keys;
    if (!K) return 0;
    let bar = b / 4;
    if (bar >= j.end) bar = j.loop + ((bar - j.end) % (j.end - j.loop));
    return K.reduce((k, [at, up]) => (bar >= at ? up : k), 0);
  }
  // 旧曲（ジュークボックスの「旧曲」）。js/bgm-old.js はこのときに読み込む
  playOldBgm(name) {
    if (!this.ready) return;
    this.stopBgm();
    this.bgmTrack = { name, old: true };
    import('./bgm-old.js').then(({ OldBgm }) => {
      const t = this.bgmTrack;
      if (!t || !t.old || t.name !== name) return;
      if (!this.old) this.old = new OldBgm(this);
      this.old.play(name);
    }).catch(() => {});
  }
  stopBgm() {
    this.bgmTrack = null;
    this.beats = null;
    if (this.old) this.old.stop();
    if (this.chip) this.chip.port.postMessage({ stop: true });
  }
}

export const audio = new AudioEngine();
// フィーバー中の BGM の速さ（ゲームのフィーバーと、ジュークボックスの FEVER）
export const FEVER_TEMPO = 1.18;
