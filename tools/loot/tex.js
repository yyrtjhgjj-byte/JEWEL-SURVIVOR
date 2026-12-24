// 戦利品の刻印（白いほど深く彫る）
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); return [c, x]; };
const TAU = Math.PI * 2;
export const TEX = {
  // 金塊：尾をくわえた蛇の輪と、純度の数字
  gold() {
    const [c, x] = cv(2048, 1068); x.translate(580, 534); x.lineCap = 'round';
    const R = 330, H = -0.62, N = 300, len = TAU - 0.22;
    const at = (t) => { const a = H - 0.1 - t * len; return [Math.cos(a) * R, Math.sin(a) * R, a]; };
    const wd = (t) => 92 * Math.pow(Math.min(1, (1 - t) * 1.25 + 0.12), 0.8) * (0.86 + 0.14 * Math.min(1, t * 12));
    x.strokeStyle = '#fff'; x.fillStyle = '#fff';
    for (let i = 0; i < N; i++) { const [px, py] = at(i / N), [qx, qy] = at((i + 1.2) / N); x.lineWidth = wd(i / N); x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy); x.stroke(); }
    // 頭：尾の先をかむ
    const [hx, hy, ha] = at(0); x.save(); x.translate(hx, hy); x.rotate(ha + Math.PI / 2); x.beginPath(); x.moveTo(-30, -46); x.bezierCurveTo(30, -66, 84, -48, 118, -8); x.lineTo(70, 2); x.lineTo(112, 22); x.bezierCurveTo(70, 56, 20, 60, -30, 46); x.closePath(); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.arc(42, -22, 11, 0, TAU); x.fill(); x.restore();
    // うろこ：彫り残した線
    x.strokeStyle = '#000'; x.lineWidth = 7;
    for (let i = 6; i < 60; i++) { const t = i / 64, [px, py, a] = at(t), w = wd(t) * 0.5; x.save(); x.translate(px, py); x.rotate(a - Math.PI / 2); x.beginPath(); x.moveTo(8, -w); x.quadraticCurveTo(-16, 0, 8, w); x.stroke(); x.restore(); }
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '700 330px "Space Grotesk", sans-serif'; x.fillText('Au', 800, -100);
    x.font = '700 200px "Space Grotesk", sans-serif'; x.fillText('999.9', 800, 170);
    const [d, y] = cv(1024, 534); y.filter = 'blur(2px)'; y.drawImage(c, 0, 0, 1024, 534); c.width = c.height = 1; return d;
  },
};
