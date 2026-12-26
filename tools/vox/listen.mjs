// 合唱の下書きを書き出して聴く：js/chip.js に合唱のチャンネル（type: 'vox'）をつないだ写しを一時フォルダに作り、WAV と MP3（ffmpeg）にする
//   node tools/vox/listen.mjs <出力先のフォルダ>        伴奏つき（red-full）と合唱だけ（red-choir）
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { INST } from '../../js/songs.js';
import { RED } from './red.mjs';

const out = process.argv[2] || '.', SR = 48000, TPQ = 48;
mkdirSync(out, { recursive: true });
// 本編につなぐときに js/chip.js へ足す 5 か所
let src = readFileSync(new URL('../../js/chip.js', import.meta.url), 'utf8');
const put = (a, b) => { if (src.split(a).length !== 2) throw new Error(`js/chip.js が変わっていて、つなぐ所が見つからない：${a.slice(0, 60)}`); src = src.replace(a, () => b); };
put('// 4 分音符の長さ（tick）\n', `import { VoxChannel, sing } from ${JSON.stringify(new URL('./vox.mjs', import.meta.url).href)};\n`);
put("poly: ch.type === 'inst', insts", "poly: ch.type === 'inst' || ch.type === 'vox', insts");
put('    out.push({ ...base, ev });\n', "    if (ch.type === 'vox') { out.push({ ...ch, ...base, mml: '', ev: sing(ev, ch.words, ch.voice, song.bpm, (m) => warn(`${ch.id}: ${m}`)) }); continue; }\n    out.push({ ...base, ev });\n");
put("const v = ch.type === 'inst' || ch.type === 'perc' ?", "const v = ch.type === 'vox' ? new VoxChannel(ch, c.inst, this.sr) : ch.type === 'inst' || ch.type === 'perc' ?");
put('if (v instanceof PolyChannel) v.render(L, R, RV,', 'if (v instanceof PolyChannel || v instanceof VoxChannel) v.render(L, R, RV,');
const dir = mkdtempSync(join(tmpdir(), 'vox-')), file = join(dir, 'chip.mjs');
writeFileSync(file, src);
const { ChipSynth, compileSong } = await import(pathToFileURL(file).href);
rmSync(dir, { recursive: true });

function go(name, song) {
  const { song: c, warnings } = compileSong(song, INST);
  if (warnings.length) console.log('注意', warnings);
  const len = ((c.T / TPQ) * 60) / song.bpm + 3.5, n = Math.ceil(len * SR), syn = new ChipSynth(SR);
  syn.message({ song, lib: INST });
  // 1 回だけ流す（終わりでループの頭へ戻さず、余韻にする）
  syn.song.T = 1e9;
  const pcm = Buffer.alloc(44 + n * 4), l = new Float32Array(128), r = new Float32Array(128), t0 = performance.now();
  pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + n * 4, 4); pcm.write('WAVEfmt ', 8); pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(2, 22);
  pcm.writeUInt32LE(SR, 24); pcm.writeUInt32LE(SR * 4, 28); pcm.writeUInt16LE(4, 32); pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(n * 4, 40);
  const q = (x) => Math.max(-32768, Math.min(32767, Math.round(x * 32767)));
  for (let i = 0; i < n; i += 128) {
    syn.render(l, r, 128);
    for (let k = 0; k < 128 && i + k < n; k++) { pcm.writeInt16LE(q(l[k]), 44 + (i + k) * 4); pcm.writeInt16LE(q(r[k]), 46 + (i + k) * 4); }
  }
  console.log(`${name}  ${len.toFixed(1)} 秒  合成 ${((performance.now() - t0) / len).toFixed(0)} ms/秒`);
  writeFileSync(`${out}/${name}.wav`, pcm);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${out}/${name}.wav`, '-codec:a', 'libmp3lame', '-b:a', '192k', `${out}/${name}.mp3`]);
}
go('red-full', RED);
go('red-choir', { ...RED, gain: 0.85, ch: RED.ch.filter((c) => c.type === 'vox') });
