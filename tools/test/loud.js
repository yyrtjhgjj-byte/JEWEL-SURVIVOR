// ラン中の音量：BGM・効果音・出口を別々に録って、大きさ（LUFS。ITU-R BS.1770 のゲート付き）と頂点を出す。数字は設定の BGM・効果音とも最大のとき
// 使い方：node tools/test/loud.js [秒数（既定 20）] ["名前|URL の続き" …]   （SET=0.8,0.8 で設定のつまみを変える。1 分ほど）
// 目安（js/audio.js の BUS・LEVEL）：出口の平均 −16〜−20、忙しい場面で効果音が BGM より 3〜5 大きい、頂点は −1 dB 以下
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8123', SET = (process.env.SET || '1,1').split(',').map(Number);
const B = 'ruby:evo,sapphire:evo,emerald:evo,garnet:evo';
const JOBS = process.argv.slice(3).length ? process.argv.slice(3) : ['序盤|auto=ruby&stage=wastes&t=60', '中盤|auto=ruby&stage=magma&t=300&build=ruby,opal,garnet', `終盤|auto=ruby&stage=void&t=540&build=${B}`, `竜|auto=ruby&stage=izumo&build=${B}`];
// K 特性の 2 段のフィルターをかけて、0.4 秒ごとの大きさを取り、−70 と（平均 −10）より小さい所を除いて平均する
function lufs(L, R, sr) {
  const pass = (x, [b0, b1, b2, a1, a2]) => { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; };
  const k1 = Math.tan(Math.PI * 1681.974450955533 / sr), q1 = 0.7071752369554196, vh = 10 ** (3.999843853973347 / 20), vb = vh ** 0.4996667741545416, a0 = 1 + k1 / q1 + k1 * k1;
  const shelf = [(vh + vb * k1 / q1 + k1 * k1) / a0, 2 * (k1 * k1 - vh) / a0, (vh - vb * k1 / q1 + k1 * k1) / a0, 2 * (k1 * k1 - 1) / a0, (1 - k1 / q1 + k1 * k1) / a0];
  const k2 = Math.tan(Math.PI * 38.13547087602444 / sr), q2 = 0.5003270373238773, d = 1 + k2 / q2 + k2 * k2, high = [1, -2, 1, 2 * (k2 * k2 - 1) / d, (1 - k2 / q2 + k2 * k2) / d];
  const ch = [L, R].map((x) => pass(pass(x, shelf), high)), n = Math.round(sr * 0.4), hop = Math.round(sr * 0.1), P = [];
  for (let s = 0; s + n <= L.length; s += hop) { let e = 0; for (const c of ch) for (let i = s; i < s + n; i++) e += c[i] * c[i]; P.push(e / n); }
  const db = (p) => -0.691 + 10 * Math.log10(p + 1e-12), mean = (l) => l.reduce((a, b) => a + b, 0) / (l.length || 1);
  const g1 = P.filter((p) => db(p) > -70), g2 = g1.filter((p) => db(p) > db(mean(g1)) - 10);
  let top = 0; for (const x of [L, R]) for (const v of x) top = Math.max(top, Math.abs(v));
  return [g2.length ? db(mean(g2)) : -99, 20 * Math.log10(top + 1e-9)];
}
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), out = [], q = [...JOBS];
  await Promise.all([0, 1, 2, 3].map(async () => {
    for (let job; (job = q.shift());) {
      const [name, url] = job.split('|'), p = await (await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
      p.on('pageerror', (e) => console.log('ERR', name, e.message));
      await p.goto(`${BASE}/?bot&god&norender&${url}`);
      await p.waitForFunction(() => window.__game, null, { timeout: 30000 });
      const r = await p.evaluate(async ([sec, name, set]) => {
        const { audio: A } = await import('/js/audio.js'), wait = (ms) => new Promise((f) => setTimeout(f, ms));
        [window.__save.settings.bgm, window.__save.settings.sfx] = set;
        A.unlock(); await A.ctx.resume();
        for (let i = 0; i < 60 && !A.chip; i++) await wait(100);
        A.applyVolume();
        if (name.startsWith('竜')) window.__game.startDuel();
        await wait(name.startsWith('竜') ? 6000 : 3000);
        const c = A.ctx, code = `registerProcessor('rec', class extends AudioWorkletProcessor { constructor() { super(); this.b = new Float32Array(48000 * 6); this.n = 0; } process(i) { const x = i[0]; if (x && x[0]) { for (let s = 0; s < 128; s++) for (let k = 0; k < 6; k++) this.b[(this.n + s) * 6 + k] = x[k] ? x[k][s] : 0; this.n += 128; if (this.n >= 48000) { this.port.postMessage(this.b); this.b = new Float32Array(48000 * 6); this.n = 0; } } return true; } });`;
        await c.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
        const n = new AudioWorkletNode(c, 'rec', { numberOfInputs: 1, channelCount: 6, channelCountMode: 'explicit', channelInterpretation: 'discrete' }), m = c.createChannelMerger(6), z = c.createGain(), P = [];
        [A.bgmBus, A.sfxBus, A.out].forEach((x, i) => { const g = c.createGain(), s = c.createChannelSplitter(2); g.channelCount = 2; g.channelCountMode = 'explicit'; x.connect(g).connect(s); s.connect(m, 0, i * 2); s.connect(m, 1, i * 2 + 1); });
        m.connect(n); z.gain.value = 0; n.connect(z).connect(c.destination);
        n.port.onmessage = (e) => P.push(e.data);
        await wait(sec * 1000);
        const u = new Uint8Array(P.length * 48000 * 24); P.forEach((a, i) => u.set(new Uint8Array(a.buffer), i * 48000 * 24));
        let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
        return { sr: c.sampleRate, d: btoa(s) };
      }, [+process.argv[2] || 20, name, SET]);
      const raw = Buffer.from(r.d, 'base64'), F = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), N = F.length / 6, ch = Array.from({ length: 6 }, (_, k) => Float32Array.from({ length: N }, (_, i) => F[i * 6 + k]));
      out.push([name, ...[0, 2, 4].map((k) => lufs(ch[k], ch[k + 1], r.sr))]);
      await p.context().close();
    }
  }));
  await b.close();
  console.log('場面\tBGM\t効果音\t差\t出口\t出口の頂点');
  for (const [n, g, s, o] of out) console.log(`${n}\t${g[0].toFixed(1)}\t${s[0].toFixed(1)}\t${(s[0] - g[0]).toFixed(1)}\t${o[0].toFixed(1)}\t${o[1].toFixed(1)}`);
  const bad = out.filter(([, , , o]) => o[1] > -1), av = out.reduce((a, x) => a + x[3][0], 0) / out.length;
  console.log(bad.length ? `NG 頂点が −1 dB を超える：${bad.map((x) => x[0]).join('・')}` : `ok 頂点は −1 dB 以下、出口の平均 ${av.toFixed(1)} LUFS`);
})();
