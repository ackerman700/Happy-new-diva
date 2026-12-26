const $ = id => document.getElementById(id), rand = (a, b) => a + Math.random() * (b - a);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fx = $('fx').getContext('2d'), top2 = $('top').getContext('2d');
const COLORS = ['#FFD700', '#4F9DFF', '#C084FC', '#FFFFFF', '#FF5C7A', '#7DD3FC'];
const pick = () => COLORS[Math.random() * COLORS.length | 0];
let W, H, rockets = [], sparks = [], smoke = [], confetti = [], trail = [];

function resize() { W = innerWidth; H = innerHeight; for (const c of [fx, top2]) { c.canvas.width = W; c.canvas.height = H; } }
addEventListener('resize', resize); resize();

/* Scene: stars, city lights, tree lights */
const make = (parent, tag, attrs) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  $(parent).append(el); return el;
};
for (let i = 0; i < 130; i++)
  make('land', 'rect', { x: rand(0, 1200), y: rand(235, 295), width: 3, height: 4, fill: i % 4 ? '#FFD700' : '#7DD3FC', class: 'city' }).style.animationDelay = rand(0, 3) + 's';
for (let row = 0; row < 7; row++)
  for (let i = 0, n = row + 2; i < n; i++) {
    const half = 20 + row * 15, x = 150 - half + i * half * 2 / (n - 1);
    make('tree', 'circle', { cx: x, cy: 85 + row * 36 + Math.sin(i / (n - 1) * Math.PI) * 14, r: 4.5, fill: pick() }).style.animationDelay = rand(0, 2) + 's';
  }
const stars = Array.from({ length: 150 }, () => [Math.random(), Math.random() * .7, rand(.4, 1.5), rand(0, 6)]);

/* Snow: depth z controls size, speed and opacity */
const flake = () => { const z = Math.random() ** 2; return { x: rand(0, W), y: rand(0, H), z, r: 1 + z * 6, a: rand(0, 6), spin: rand(-.03, .03), o: rand(.3, .5) + z * .4 }; };
const snow = Array.from({ length: calm ? 150 : 550 }, flake);

/* Sound (browsers allow it only after a click or key press) */
let audio;
addEventListener('pointerdown', () => { audio ||= new AudioContext(); audio.resume(); });
function bell() {
  if (!audio) return;
  [523, 1046, 1568].forEach((f, i) => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.frequency.value = f; g.gain.setValueAtTime(.2 / (i + 1), t);
    g.gain.exponentialRampToValueAtTime(.001, t + 2.5);
    o.connect(g).connect(audio.destination); o.start(); o.stop(t + 2.5);
  });
}

/* Fireworks */
const launch = () => rockets.push({ x: rand(.08, .92) * W, y: H, to: rand(.1, .5) * H, color: pick() });
const volley = n => { for (let i = 0; i < n; i++) setTimeout(launch, i * 220); };
function explode(r) {
  const power = rand(3, 7.5);
  for (let i = 0; i < power * 18; i++) {
    const a = rand(0, 6.283), v = Math.sqrt(Math.random()) * power;
    sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, color: r.color });
  }
  for (let i = 0; i < 5; i++) smoke.push({ x: r.x + rand(-30, 30), y: r.y + rand(-30, 30), r: 12, life: 1 });
}
function dot(c, x, y, r, color, alpha) { c.globalAlpha = alpha; c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); }
function shower() { for (let i = 0; i < 250; i++) confetti.push({ x: rand(0, W), y: rand(-H, 0), v: rand(2, 5), a: rand(0, 6), color: pick() }); }

/* Cursor, parallax, magnetic buttons */
const cur = document.querySelector('.cur');
let mouse = { x: -99, y: -99 }, pos = { x: -99, y: -99 };
if (matchMedia('(pointer: fine)').matches) document.documentElement.classList.add('custom');
addEventListener('pointermove', e => {
  mouse = { x: e.clientX, y: e.clientY };
  if (calm) return;
  document.documentElement.style.setProperty('--mx', (e.clientX / W - .5) * 2);
  document.documentElement.style.setProperty('--my', (e.clientY / H - .5) * 2);
  if (e.pointerType === 'mouse') trail.push({ x: e.clientX + rand(-8, 8), y: e.clientY + rand(-8, 8), life: 1 });
});
document.querySelectorAll('button').forEach(b => {
  b.onpointerenter = () => cur.classList.add('big');
  b.onpointermove = e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.x - r.width / 2) * .25}px,${(e.clientY - r.y - r.height / 2) * .35}px)`; };
  b.onpointerleave = () => { cur.classList.remove('big'); b.style.transform = ''; };
});

/* Main loop */
let last = 0;
function frame(t) {
  requestAnimationFrame(frame);
  const k = Math.min((t - last) / 16.7, 3); last = t;

  fx.globalCompositeOperation = 'destination-out';
  fx.globalAlpha = .22; fx.fillRect(0, 0, W, H);
  fx.globalCompositeOperation = 'source-over';
  for (const [x, y, r, p] of stars) dot(fx, x * W, y * H, r, '#fff', .2 + .2 * Math.sin(t / 600 + p));
  smoke = smoke.filter(s => { s.r += .6 * k; s.y -= .3 * k; s.life -= .012 * k; if (s.life > 0) dot(fx, s.x, s.y, s.r, '#94a3b8', s.life * .025); return s.life > 0; });
  fx.globalCompositeOperation = 'lighter';
  rockets = rockets.filter(r => { r.y -= 10 * k; dot(fx, r.x + rand(-1, 1), r.y, 2.5, r.color, 1); if (r.y > r.to) return true; explode(r); return false; });
  sparks = sparks.filter(p => {
    p.x += p.vx * k; p.y += p.vy * k; p.vx *= .975 ** k; p.vy = p.vy * .975 ** k + .05 * k; p.life -= .012 * k;
    if (p.life <= 0) return false;
    dot(fx, p.x, p.y, 6, p.color, p.life * .12); dot(fx, p.x, p.y, 1.8, p.color, p.life);
    return true;
  });

  top2.clearRect(0, 0, W, H);
  const wind = Math.sin(t / 3500) * .8;
  for (const f of snow) {
    f.y += (.4 + f.z * 2.2) * k; f.x = (f.x + wind * (.3 + f.z) * k + W) % W; f.a += f.spin * k;
    if (f.y > H) { f.y = -8; f.x = rand(0, W); }
    if (f.z < .6) dot(top2, f.x, f.y, f.r * .55, '#fff', f.o);
    else {
      top2.globalAlpha = f.o; top2.strokeStyle = '#e0f2fe'; top2.beginPath();
      for (let i = 0; i < 3; i++) { const a = f.a + i * 1.047, x = Math.cos(a) * f.r, y = Math.sin(a) * f.r; top2.moveTo(f.x - x, f.y - y); top2.lineTo(f.x + x, f.y + y); }
      top2.stroke();
    }
  }
  confetti = confetti.filter(c => { c.y += c.v * k; c.a += .12 * k; c.x += Math.sin(c.a) * k; top2.globalAlpha = 1; top2.fillStyle = c.color; top2.fillRect(c.x, c.y, 9 * Math.abs(Math.cos(c.a)) + 1, 12); return c.y < H; });
  trail = trail.filter(s => { s.life -= .04 * k; s.y += k; if (s.life > 0) dot(top2, s.x, s.y, s.life * 3, '#FFD700', s.life); return s.life > 0; });

  const dx = mouse.x - pos.x, dy = mouse.y - pos.y;
  pos.x += dx * .25; pos.y += dy * .25;
  const stretch = Math.min(Math.hypot(dx, dy) / 150, .6);
  cur.style.transform = `translate(${pos.x}px,${pos.y}px) rotate(${Math.atan2(dy, dx)}rad) scale(${1 + stretch},${1 - stretch / 2})`;
}
requestAnimationFrame(frame);

/* Clock and countdown */
const TARGET = new Date(2027, 0, 1).getTime();
let celebrated = false, show;
function finale() {
  document.body.classList.add('party');
  $('count').hidden = true; $('wish').hidden = false; $('heading').textContent = 'Welcome, 2027';
  $('flash').classList.remove('go'); void $('flash').offsetWidth; if (!calm) $('flash').classList.add('go');
  while (!calm && snow.length < 900) snow.push(flake());
  bell(); shower(); volley(14);
  clearInterval(show); if (!calm) show = setInterval(launch, 400);
  $('countbox').scrollIntoView({ block: 'center' });
}
function tick() {
  const now = new Date();
  $('time').textContent = now.toLocaleTimeString('en-GB');
  $('date').textContent = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  $('day').textContent = now.toLocaleDateString('en-GB', { weekday: 'long' });
  $('zone').textContent = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const s = Math.max(0, Math.ceil((TARGET - now) / 1000));
  [s / 86400, s / 3600 % 24, s / 60 % 60, s % 60].forEach((v, i) => {
    const el = $('count').children[i].firstElementChild, text = String(Math.floor(v)).padStart(2, '0');
    if (el.textContent !== text) { el.textContent = text; el.classList.remove('flip'); void el.offsetWidth; el.classList.add('flip'); }
  });
  if (!s && !celebrated) { celebrated = true; $('preview').hidden = true; finale(); }
}
tick(); setInterval(tick, 250);

$('preview').onclick = () => {
  if (!document.body.classList.contains('party')) { finale(); $('preview').textContent = 'Back to countdown'; return; }
  clearInterval(show); document.body.classList.remove('party'); snow.length = Math.min(snow.length, 550);
  $('count').hidden = false; $('wish').hidden = true; $('heading').textContent = 'Countdown to 2027'; $('preview').textContent = 'Preview midnight';
};
$('celebrate').onclick = () => { bell(); shower(); volley(5); };
$('watch').onclick = () => volley(18);
if (!calm) setInterval(() => !document.hidden && launch(), 2500);

new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('show')))
  .observe($('countbox'));
const seen = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('show')));
document.querySelectorAll('.panel').forEach(p => seen.observe(p));

/* Preloader: always finishes in about 2.5 s */
let pct = 0;
const loading = setInterval(() => {
  $('pct').textContent = ++pct + '%';
  trail.push({ x: W / 2 + rand(-160, 160), y: H / 2 + rand(-160, 120), life: 1 });
  if (pct === 100) { clearInterval(loading); $('loader').classList.add('done'); }
}, 25);