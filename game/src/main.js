// Lantern Tide Market — fish the night tide, sell at dawn.
// Cast with the mouse (aim + hold for power), hook on the bite flash,
// then reel by holding and releasing to keep line tension in the green.
import { SPECIES, SPOTS, BAITS, pickSpecies } from './species.js';
import { wakeAudio, sfx } from './audio.js';

const cv = document.getElementById('sea'), g = cv.getContext('2d');
const W = 1280, H = 720, WATER_Y = 330;
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let seed = Number(params.get('seed') || 7);
const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

const S = {
  mode: 'aim', // aim | flying | waiting | bite | fighting | landed | shop | dawn
  t: 0, night: 0, target: 220, coins: 24, earned: 0, caught: 0,
  spot: 0, bait: 0, rod: 1, lantern: 1, castsLeft: 14,
  mouse: { x: 900, y: 300 }, power: 0, charging: false,
  bob: { x: 0, y: 0, vx: 0, vy: 0 }, waitT: 0, biteT: 0,
  fish: null, tension: 0.4, progress: 0, log: [], msg: 'Aim with the mouse. Hold to charge the cast, release to throw. Sell 220 coins by dawn!',
  banner: '', bannerT: 0, ripples: [], stars: [], school: [],
};
for (let i = 0; i < 140; i++) S.stars.push({ x: rnd() * W, y: rnd() * 280, r: rnd() * 1.6 + 0.4, tw: rnd() * 6 });
for (let i = 0; i < 16; i++) S.school.push({ x: 420 + rnd() * 800, y: WATER_Y + 40 + rnd() * 300, sp: SPECIES[i % 12], dir: rnd() > 0.5 ? 1 : -1, ph: rnd() * 6, s: 0.4 + rnd() * 0.45 });

function depthAt(x) { return Math.min(1, Math.max(0.1, (x - 380) / 860)); }
function say(m) { S.msg = m; }
function banner(m) { S.banner = m; S.bannerT = 2.4; }

function cast() {
  const p = 0.35 + S.power * 0.65;
  S.bob = { x: 300, y: 238, vx: 260 + p * 620, vy: -240 - p * 160 };
  S.mode = 'flying'; S.castsLeft--; sfx.cast();
}
function landBob() {
  S.mode = 'waiting'; S.waitT = 1.2 + rnd() * 3.2; sfx.splash();
  S.ripples.push({ x: S.bob.x, y: WATER_Y + 6, r: 4, a: 0.8 });
  say('The bobber settles. Watch it — click the instant it flashes gold.');
}
function bite() {
  const sp = pickSpecies(SPOTS[S.spot].id, BAITS[S.bait].id, depthAt(S.bob.x), rnd());
  const kg = sp.kg[0] + rnd() * (sp.kg[1] - sp.kg[0]);
  S.fish = { sp, kg, x: S.bob.x, y: WATER_Y + 60 + sp.depth * 220, surge: 0 };
  S.mode = 'bite'; S.biteT = 0.85; sfx.bite();
  say('BITE! Click now to set the hook!');
}
function hook() {
  S.mode = 'fighting'; S.tension = 0.45; S.progress = 0.08;
  say('Hold mouse / SPACE to reel. Keep tension in the green — red snaps the line!');
}
function landFish() {
  const f = S.fish, value = Math.round(f.sp.price * (0.6 + f.kg / f.sp.kg[1]) * (1 + S.lantern * 0.05));
  S.coins += value; S.earned += value; S.caught++;
  S.log.unshift({ name: f.sp.name, kg: f.kg.toFixed(1), value, hue: f.sp.hue });
  S.mode = 'landed'; sfx.coin();
  banner(`${f.sp.name} · ${f.kg.toFixed(1)} kg · +${value} coins`);
  say('Sold at the lantern stall. Press B for bait & gear, or cast again.');
  checkDawn();
}
function loseFish(why) {
  S.mode = 'aim'; S.fish = null; sfx.snap(); banner(why);
  say('Cast again — deeper water and better bait find bigger fish.');
  checkDawn();
}
function checkDawn() {
  if (S.castsLeft <= 0 && S.mode !== 'fighting') { S.mode = 'dawn'; sfx.dawn(); }
}

let holding = false;
cv.addEventListener('mousemove', e => { const r = cv.getBoundingClientRect(); S.mouse.x = (e.clientX - r.left) * W / r.width; S.mouse.y = (e.clientY - r.top) * H / r.height; });
cv.addEventListener('mousedown', () => { wakeAudio(); holding = true;
  if (S.mode === 'aim') { S.charging = true; S.power = 0; }
  else if (S.mode === 'bite') hook();
  else if (S.mode === 'landed') S.mode = 'aim';
  else if (S.mode === 'shop') shopClick();
});
addEventListener('mouseup', () => { holding = false;
  if (S.mode === 'aim' && S.charging) { S.charging = false; cast(); }
});
addEventListener('keydown', e => {
  wakeAudio();
  if (e.code === 'Space') { holding = true; if (S.mode === 'bite') hook(); e.preventDefault(); }
  if (e.key === 'a' || e.key === 'A') { S.spot = (S.spot + 2) % 3; say(SPOTS[S.spot].name + ' — ' + SPOTS[S.spot].note); }
  if (e.key === 'd' || e.key === 'D') { S.spot = (S.spot + 1) % 3; say(SPOTS[S.spot].name + ' — ' + SPOTS[S.spot].note); }
  if (e.key === 'b' || e.key === 'B') S.mode = S.mode === 'shop' ? 'aim' : 'shop';
  if (e.key >= '1' && e.key <= '4') buyBait(Number(e.key) - 1);
  if (e.key === 'r' || e.key === 'R') buyRod();
  if (e.key === 'l' || e.key === 'L') buyLantern();
  if (e.key === 'Enter' && S.mode === 'dawn') location.reload();
});
addEventListener('keyup', e => { if (e.code === 'Space') holding = false; });

function buyBait(i) { const b = BAITS[i]; if (S.coins >= b.cost) { S.coins -= b.cost; S.bait = i; say('Bait: ' + b.name + ' — ' + b.note); sfx.coin(); } else say('Not enough coins for ' + b.name); }
function buyRod() { const c = 40 * S.rod; if (S.coins >= c && S.rod < 3) { S.coins -= c; S.rod++; say('Rod upgraded to tier ' + S.rod + ' — wider green zone.'); sfx.coin(); } else say(S.rod >= 3 ? 'Rod is max tier.' : 'Rod upgrade costs ' + c + ' coins.'); }
function buyLantern() { const c = 30 * S.lantern; if (S.coins >= c && S.lantern < 3) { S.coins -= c; S.lantern++; say('Lantern tier ' + S.lantern + ' — fish sell for more.'); sfx.coin(); } else say(S.lantern >= 3 ? 'Lantern is max tier.' : 'Lantern upgrade costs ' + c + ' coins.'); }
function shopClick() {
  const { x, y } = S.mouse;
  BAITS.forEach((b, i) => { if (x > 760 && x < 1240 && y > 150 + i * 62 && y < 202 + i * 62) buyBait(i); });
  if (x > 760 && x < 990 && y > 410 && y < 462) buyRod();
  if (x > 1010 && x < 1240 && y > 410 && y < 462) buyLantern();
}

function update(dt) {
  S.t += dt; S.night = Math.min(1, (14 - S.castsLeft) / 14);
  if (S.bannerT > 0) S.bannerT -= dt;
  for (const f of S.school) { f.x += f.dir * (14 + f.s * 16) * dt; f.ph += dt * 3; if (f.x > 1260) f.dir = -1; if (f.x < 400) f.dir = 1; }
  S.ripples = S.ripples.filter(r => (r.r += dt * 46, r.a -= dt * 0.7, r.a > 0));
  if (S.mode === 'aim' && S.charging) S.power = Math.min(1, S.power + dt * 0.85);
  if (S.mode === 'flying') {
    S.bob.vy += 900 * dt; S.bob.x += S.bob.vx * dt; S.bob.y += S.bob.vy * dt;
    if (S.bob.y >= WATER_Y + 4) { S.bob.y = WATER_Y + 4; landBob(); }
  }
  if (S.mode === 'waiting') { S.waitT -= dt; if (rnd() < dt * 0.7) S.ripples.push({ x: S.bob.x + (rnd() - 0.5) * 60, y: WATER_Y + 8, r: 3, a: 0.5 }); if (S.waitT <= 0) bite(); }
  if (S.mode === 'bite') { S.biteT -= dt; if (S.biteT <= 0) loseFish('It slipped the hook…'); }
  if (S.mode === 'fighting') {
    const f = S.fish; f.surge = Math.max(0, f.surge - dt) + (rnd() < dt * (0.25 + f.sp.fight * 0.5) ? 0.5 + rnd() * 0.6 : 0);
    S.tension += ((holding ? 0.55 : -0.5) + f.surge * f.sp.fight * 0.55) * dt * (1.15 - S.rod * 0.12);
    S.tension = Math.max(0, Math.min(1.15, S.tension));
    if (holding && S.tension > 0.3 && S.tension < 0.82) { S.progress += dt * (0.16 + S.rod * 0.03); if (rnd() < dt * 8) sfx.reel(); }
    if (S.tension >= 1.05) loseFish('Line snapped under the strain!');
    else if (S.progress >= 1) landFish();
    if (S.fish) { S.fish.x = S.bob.x + Math.sin(S.t * 5) * 26; S.fish.y = WATER_Y + 70 + f.sp.depth * 200 - S.progress * 130; }
  }
}

// ---------- drawing ----------
function rr(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function text(s, x, y, size = 20, color = '#fff7e6', align = 'left', weight = 600) {
  g.font = `${weight} ${size}px Georgia, serif`; g.textAlign = align; g.fillStyle = color; g.fillText(s, x, y);
}
function drawFish(x, y, s, hue, dir = 1, leap = 0) {
  g.save(); g.translate(x, y); g.rotate(leap); g.scale(dir * s, s);
  g.fillStyle = hue; g.beginPath(); g.ellipse(0, 0, 34, 13, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(-30, 0); g.lineTo(-52, -16); g.lineTo(-52, 16); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(-4, -11); g.lineTo(10, -24); g.lineTo(16, -9); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(8, 3, 20, 6, 0, 0, 7); g.fill();
  g.fillStyle = '#10203a'; g.beginPath(); g.arc(22, -3, 3.4, 0, 7); g.fill();
  g.strokeStyle = 'rgba(16,32,58,.5)'; g.lineWidth = 2; g.beginPath(); g.arc(12, 0, 9, -1, 1); g.stroke();
  g.restore();
}
function drawScene() {
  const dawnMix = S.mode === 'dawn' ? 1 : S.night * 0.35;
  const sky = g.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, dawnMix > 0.6 ? '#7a5a8c' : '#0b1638'); sky.addColorStop(0.7, dawnMix > 0.6 ? '#e8906b' : '#27406e'); sky.addColorStop(1, '#3d5a86');
  g.fillStyle = sky; g.fillRect(0, 0, W, WATER_Y);
  for (const st of S.stars) { g.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(S.t + st.tw)); g.fillStyle = '#fff'; g.fillRect(st.x, st.y, st.r, st.r); }
  g.globalAlpha = 1;
  // moon + halo
  const mg = g.createRadialGradient(1080, 86, 10, 1080, 86, 150);
  mg.addColorStop(0, 'rgba(255,244,200,.85)'); mg.addColorStop(0.25, 'rgba(255,244,200,.25)'); mg.addColorStop(1, 'rgba(255,244,200,0)');
  g.fillStyle = mg; g.fillRect(900, 0, 380, 280);
  g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(1080, 86, 42, 0, 7); g.fill();
  g.fillStyle = 'rgba(210,190,150,.5)'; g.beginPath(); g.arc(1064, 74, 8, 0, 7); g.arc(1096, 98, 6, 0, 7); g.fill();
  // distant hills + lighthouse
  g.fillStyle = '#16294e'; g.beginPath(); g.moveTo(0, WATER_Y); g.lineTo(0, 268); g.quadraticCurveTo(300, 208, 560, 262); g.quadraticCurveTo(900, 300, 1280, 252); g.lineTo(1280, WATER_Y); g.fill();
  g.fillStyle = '#f4e8d8'; g.fillRect(1196, 196, 18, 62); g.fillStyle = '#d8544e'; g.fillRect(1196, 210, 18, 10); g.fillRect(1196, 232, 18, 10);
  g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(1205, 190, 7, 0, 7); g.fill();
  // water
  const wa = g.createLinearGradient(0, WATER_Y, 0, H);
  wa.addColorStop(0, '#2c5f7c'); wa.addColorStop(0.35, '#173d5c'); wa.addColorStop(1, '#081c33');
  g.fillStyle = wa; g.fillRect(0, WATER_Y, W, H - WATER_Y);
  // moon glitter path
  for (let i = 0; i < 46; i++) { const y = WATER_Y + 12 + i * 8, w = 26 + i * 3.4 * Math.abs(Math.sin(S.t * 1.4 + i)); g.fillStyle = `rgba(255,240,190,${0.20 - i * 0.003})`; g.fillRect(1080 - w / 2 + Math.sin(i * 7 + S.t * 2) * 14, y, w, 3); }
  // wave lines
  g.strokeStyle = 'rgba(190,230,255,.20)'; g.lineWidth = 2;
  for (let row = 0; row < 7; row++) { g.beginPath(); for (let x = 360; x <= W; x += 24) { const y = WATER_Y + 26 + row * 52 + Math.sin(x / 70 + S.t * 1.6 + row) * 4; x === 360 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
  // fish school under the surface
  for (const f of S.school) drawFish(f.x, f.y + Math.sin(f.ph) * 6, f.s, f.sp.hue, f.dir);
  // pier
  g.fillStyle = '#4a3220'; g.fillRect(0, 300, 380, 22);
  g.fillStyle = '#5d4028'; for (let x = 8; x < 380; x += 46) g.fillRect(x, 300, 40, 8);
  g.fillStyle = '#3a2718'; [30, 150, 270, 356].forEach(x => g.fillRect(x, 322, 16, 210));
  // lanterns on posts + reflections
  [70, 210, 340].forEach((x, i) => {
    g.strokeStyle = '#2c1c10'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, 300); g.lineTo(x, 196); g.stroke();
    const fl = 0.85 + Math.sin(S.t * 7 + i * 2) * 0.15;
    const lg = g.createRadialGradient(x, 182, 4, x, 182, 96 * fl);
    lg.addColorStop(0, 'rgba(255,190,90,.95)'); lg.addColorStop(0.3, 'rgba(255,150,60,.35)'); lg.addColorStop(1, 'rgba(255,150,60,0)');
    g.fillStyle = lg; g.fillRect(x - 100, 82, 200, 200);
    g.fillStyle = '#ffb347'; rr(x - 13, 164, 26, 36, 9); g.fill();
    g.fillStyle = '#fff0c0'; rr(x - 7, 170, 14, 24, 6); g.fill();
    g.fillStyle = 'rgba(255,170,80,.20)'; for (let k = 0; k < 8; k++) g.fillRect(x - 16 + Math.sin(S.t * 3 + k) * 8, WATER_Y + 18 + k * 22, 32, 4);
  });
  // fisher silhouette
  g.fillStyle = '#10182e';
  g.beginPath(); g.arc(292, 224, 17, 0, 7); g.fill();                       // head
  g.fillRect(262, 206, 62, 8); g.fillRect(278, 188, 34, 20);               // hat
  g.beginPath(); g.moveTo(276, 240); g.lineTo(312, 240); g.lineTo(320, 302); g.lineTo(268, 302); g.fill(); // coat
  g.fillRect(276, 300, 13, 4); g.fillRect(300, 300, 13, 4);
  // rod + line
  const tipX = 470, tipY = 150 + (S.mode === 'fighting' ? S.tension * 46 : 0);
  g.strokeStyle = '#1a1208'; g.lineWidth = 5; g.beginPath(); g.moveTo(306, 252); g.quadraticCurveTo(400, 196, tipX, tipY); g.stroke();
  let lineEnd = null;
  if (S.mode === 'flying' || S.mode === 'waiting' || S.mode === 'bite') lineEnd = S.bob;
  if (S.mode === 'fighting' || S.mode === 'landed') lineEnd = S.fish || S.bob;
  if (lineEnd) {
    const sag = S.mode === 'fighting' ? 8 : 70;
    g.strokeStyle = 'rgba(255,250,230,.9)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(tipX, tipY); g.quadraticCurveTo((tipX + lineEnd.x) / 2, Math.max(tipY, lineEnd.y) + sag, lineEnd.x, lineEnd.y); g.stroke();
  }
  if (S.mode === 'waiting' || S.mode === 'bite' || S.mode === 'flying') {
    const flash = S.mode === 'bite' && Math.sin(S.t * 22) > 0;
    g.fillStyle = flash ? '#ffe45e' : '#e84e4e'; g.beginPath(); g.arc(S.bob.x, S.bob.y, flash ? 13 : 9, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(S.bob.x, S.bob.y - 4, 5, 0, 7); g.fill();
    if (S.mode === 'bite') text('BITE!', S.bob.x, S.bob.y - 34, 34, '#ffe45e', 'center', 800);
  }
  for (const r of S.ripples) { g.strokeStyle = `rgba(220,245,255,${r.a})`; g.lineWidth = 2; g.beginPath(); g.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, 7); g.stroke(); }
  if ((S.mode === 'fighting' || S.mode === 'landed') && S.fish) {
    const leap = S.mode === 'landed' ? -0.7 : Math.sin(S.t * 6) * 0.35;
    drawFish(S.fish.x, S.fish.y, 0.85 + S.fish.kg * 0.13, S.fish.sp.hue, -1, leap);
    for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(220,245,255,.8)'; g.fillRect(S.fish.x + Math.sin(i * 2.4 + S.t * 9) * 44, S.fish.y + 16 + (i % 4) * 7, 4, 4); }
  }
  if (S.mode === 'aim') { // aim arc preview
    g.strokeStyle = 'rgba(255,233,168,.55)'; g.setLineDash([6, 8]); g.lineWidth = 3; g.beginPath();
    let x = 300, y = 238, vx = 260 + (0.35 + Math.max(S.power, 0.45) * 0.65) * 620, vy = -240 - (0.35 + Math.max(S.power, 0.45) * 0.65) * 160;
    g.moveTo(x, y); for (let i = 0; i < 60 && y < WATER_Y; i++) { vy += 900 * 0.045; x += vx * 0.045; y += vy * 0.045; g.lineTo(x, y); }
    g.stroke(); g.setLineDash([]);
    g.strokeStyle = '#ffe9a8'; g.beginPath(); g.ellipse(x, WATER_Y + 6, 30, 9, 0, 0, 7); g.stroke();
  }
}
function panel(x, y, w, h) { g.fillStyle = 'rgba(8,18,38,.78)'; rr(x, y, w, h, 14); g.fill(); g.strokeStyle = 'rgba(255,200,110,.55)'; g.lineWidth = 2; g.stroke(); }
function drawHUD() {
  panel(18, 14, 560, 92);
  text('🏮 Lantern Tide Market', 36, 52, 30, '#ffd97a', 'left', 800);
  text(`Catch ${S.caught}   ·   Coins ${S.coins}   ·   Sold ${S.earned}/${S.target}   ·   Casts ${S.castsLeft}`, 36, 88, 21, '#fff7e6');
  // night progress
  g.fillStyle = 'rgba(255,255,255,.18)'; rr(600, 26, 300, 16, 8); g.fill();
  g.fillStyle = '#ffb347'; rr(600, 26, 300 * S.night, 16, 8); g.fill();
  text('🌙 night → dawn 🌅', 750, 66, 18, '#cfe4ff', 'center');
  text(SPOTS[S.spot].name + '  (A/D)', 750, 92, 19, '#ffd97a', 'center', 700);
  // catch log
  panel(972, 118, 292, 250);
  text('🧺 Tonight’s catch log', 992, 150, 21, '#ffd97a', 'left', 800);
  if (!S.log.length) text('No fish yet — first cast!', 992, 186, 18, '#cfe4ff');
  S.log.slice(0, 6).forEach((e, i) => {
    drawFish(1018, 184 + i * 30, 0.42, e.hue, 1);
    text(`${e.name} ${e.kg}kg`, 1052, 191 + i * 30, 17, '#fff7e6');
    text(`+${e.value}`, 1246, 191 + i * 30, 17, '#ffe45e', 'right', 800);
  });
  text(`Day’s worth so far: ${S.earned} coins`, 992, 352, 18, '#aef2e2', 'left', 700);
  // bait + gear strip
  panel(18, 612, 700, 92);
  text(`Bait: ${BAITS[S.bait].name}   Rod tier ${S.rod}   Lantern tier ${S.lantern}   [B] shop`, 36, 646, 20, '#ffd97a', 'left', 700);
  text(S.msg, 36, 682, 19, '#fff7e6');
  if (S.mode === 'aim' && S.charging) {
    g.fillStyle = 'rgba(255,255,255,.2)'; rr(430, 540, 420, 22, 10); g.fill();
    g.fillStyle = S.power > 0.85 ? '#ff7a5e' : '#ffd97a'; rr(430, 540, 420 * S.power, 22, 10); g.fill();
    text('CAST POWER', 640, 532, 18, '#fff', 'center', 800);
  }
  if (S.mode === 'fighting') {
    panel(390, 500, 500, 96);
    text('LINE TENSION — hold/release in the green!', 640, 532, 20, '#fff', 'center', 800);
    g.fillStyle = '#e84e4e'; rr(420, 546, 440, 20, 9); g.fill();
    g.fillStyle = '#57d977'; rr(420 + 440 * 0.3, 546, 440 * 0.52, 20, 9); g.fill();
    g.fillStyle = '#fff'; g.fillRect(420 + 440 * Math.min(1, S.tension) - 3, 540, 6, 32);
    text(`Reeling in… ${Math.round(S.progress * 100)}%`, 640, 590, 18, '#aef2e2', 'center', 700);
  }
  if (S.bannerT > 0 && S.banner) {
    g.fillStyle = 'rgba(8,18,38,.82)'; rr(290, 118, 700, 62, 16); g.fill();
    g.strokeStyle = '#ffd97a'; g.lineWidth = 2; g.stroke();
    text(S.banner, 640, 159, 30, '#ffe45e', 'center', 800);
  }
}
function drawShop() {
  g.fillStyle = 'rgba(4,10,24,.55)'; g.fillRect(0, 0, W, H);
  panel(720, 96, 540, 500);
  text('🏮 Lantern Stall — bait & gear', 752, 140, 27, '#ffd97a', 'left', 800);
  BAITS.forEach((b, i) => {
    g.fillStyle = S.bait === i ? 'rgba(255,200,110,.28)' : 'rgba(255,255,255,.07)';
    rr(760, 156 + i * 62, 480, 52, 10); g.fill();
    text(`${i + 1}. ${b.name}`, 780, 190 + i * 62, 21, '#fff7e6', 'left', 700);
    text(b.cost ? b.cost + 'c' : 'free', 1220, 190 + i * 62, 20, '#ffe45e', 'right', 800);
    text(b.note, 780, 208 + i * 62 - 14, 15, '#cfe4ff');
  });
  g.fillStyle = 'rgba(255,255,255,.07)'; rr(760, 410, 230, 52, 10); g.fill(); rr(1010, 410, 230, 52, 10); g.fill();
  text(`R: Rod tier ${S.rod}→${Math.min(3, S.rod + 1)} (${40 * S.rod}c)`, 776, 444, 19, '#fff7e6', 'left', 700);
  text(`L: Lantern ${S.lantern}→${Math.min(3, S.lantern + 1)} (${30 * S.lantern}c)`, 1026, 444, 19, '#fff7e6', 'left', 700);
  text(`Coins: ${S.coins}   ·   B to close`, 752, 512, 20, '#aef2e2', 'left', 700);
  text('Better bait + the right spot = rarer, pricier fish.', 752, 548, 18, '#cfe4ff');
}
function drawDawn() {
  g.fillStyle = 'rgba(20,12,30,.45)'; g.fillRect(0, 0, W, H);
  panel(340, 170, 600, 360);
  const win = S.earned >= S.target;
  text(win ? '🌅 Dawn market — target met!' : '🌅 Dawn breaks over the pier', 640, 238, 34, '#ffd97a', 'center', 800);
  text(`Fish caught: ${S.caught}      Sold for: ${S.earned} coins`, 640, 296, 24, '#fff7e6', 'center');
  text(win ? 'The stall keeper bows. Best night on the tide!' : `Target was ${S.target}. Deeper casts, glow bait, reef spot.`, 640, 342, 20, '#cfe4ff', 'center');
  S.log.slice(0, 4).forEach((e, i) => text(`${e.name} · ${e.kg} kg · +${e.value}`, 640, 392 + i * 32, 20, '#ffe9a8', 'center'));
  text('Press ENTER to fish another night', 640, 500, 20, '#aef2e2', 'center', 700);
}
function draw() {
  drawScene(); drawHUD();
  if (S.mode === 'shop') drawShop();
  if (S.mode === 'dawn') drawDawn();
}

// Screenshot states: real game states, seeded, so the cover proves the whole loop.
function stageShot(name) {
  S.caught = 4; S.coins = 137; S.earned = 164; S.castsLeft = 9; S.rod = 2; S.lantern = 2; S.bait = 3;
  S.log = [
    { name: 'Ember Snapper', kg: '1.8', value: 31, hue: '#ff9a6b' },
    { name: 'Moon Trevally', kg: '2.4', value: 38, hue: '#e8f4ff' },
    { name: 'Glass Eel', kg: '0.9', value: 27, hue: '#aef2e2' },
    { name: 'Paper Koi', kg: '1.5', value: 46, hue: '#fff3e0' },
  ];
  if (name === 'start' || name === 'cover') {
    S.mode = 'fighting'; S.tension = 0.56; S.progress = 0.62;
    S.fish = { sp: SPECIES[10], kg: 5.6, x: 880, y: WATER_Y + 66, surge: 0.4 };
    S.bob = { x: 880, y: WATER_Y + 66 };
    banner('Dawn Tuna on the line — 5.6 kg!');
    say('Hold mouse / SPACE to reel. Keep tension in the green!');
  } else if (name === 'play') {
    S.mode = 'bite'; S.bob = { x: 940, y: WATER_Y + 4 }; S.biteT = 0.8;
    say('BITE! Click now to set the hook!');
  } else if (name === 'shop') {
    S.mode = 'shop'; say('Bait and gear change what bites, and what it sells for.');
  } else if (name === 'end') {
    S.mode = 'dawn'; S.earned = 286; S.caught = 7; S.castsLeft = 0;
  }
  S.t = 3.2;
}
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!shot) update(dt); else S.t += dt * 0.25;
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
