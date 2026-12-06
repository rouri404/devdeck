import { dioramaSvg } from '@/lib/card/diorama';
import catalog from '@/lib/rules/codex-catalog.json';

export function initHome({ navigate }) {
  const ac = new AbortController();
  const { signal } = ac;
  const cleanups = [];
  // Os listeners da montagem recebem o mesmo signal e saem juntos no cleanup.
  const original = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (type, fn, opts) {
    const o = typeof opts === 'object' && opts !== null ? { ...opts, signal } : { capture: !!opts, signal };
    return original.call(this, type, fn, o);
  };
  try {

  document.documentElement.classList.add('js');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const normLog = (x, ref) => Math.min(99, Math.round(99 * Math.log(1 + x) / Math.log(1 + ref)));
  const normLin = (x, ref) => Math.min(99, Math.round(99 * x / ref));
  const MOVES = [
    ['estrela cadente', 'Cada estrela no repositório vira dano'],
    ['ofensiva diária', 'Não deixa passar um dia sem contribuir'],
    ['commit relâmpago', 'Empurra o código antes do café esfriar'],
    ['review em equipe', 'Chama o time inteiro para o pull request'],
    ['troca de stack', 'Muda de linguagem no meio do turno'],
    ['legião de seguidores', 'Todo mundo que deu follow entra na luta'],
  ];
  const stats = d => [normLog(d.S, 10000), normLin(d.AD, 250), normLog(d.C, 2000), normLog(d.PR + d.REV + 0.5 * d.ISS, 500), normLin(d.species.length, 12), normLog(d.F, 10000)];
  const ovr = s => Math.round(.25 * s[0] + .2 * s[1] + .2 * s[2] + .15 * s[3] + .1 * s[4] + .1 * s[5]);
  function rarity(d) {
    const score = 0.6 * normLog(d.S, 5000) + 0.4 * normLog(d.A90, 400);
    let tier = score >= 85 ? 'lendaria' : score >= 60 ? 'rara' : 'comum';
    if (d.S >= 1000 && tier === 'comum') tier = 'rara';
    if (tier === 'lendaria' && !(d.S >= 1000 && d.A90 >= 30)) tier = 'rara';
    if (d.A90 === 0 && tier === 'lendaria') tier = 'rara';
    return tier;
  }
  const STAGES = [['bit', 0], ['byte', 500], ['kilobyte', 2500], ['megabyte', 10000], ['gigabyte', 30000], ['terabyte', 75000]];
  const stageOf = xp => { let i = 0; while (i + 1 < STAGES.length && xp >= STAGES[i + 1][1]) i++; return i; };
  const DECK = [
    { login: 'bruno-oss', name: 'Bruno Takeda', type: 'metal', S: 3200, AD: 260, C: 1500, PR: 120, REV: 340, ISS: 40, F: 2100, A90: 420, XP: 41800,
      flavor: 'Mantém três bibliotecas e responde issue de madrugada', species: [['rust', 5], ['go', 4], ['shell', 3], ['c', 3], ['python', 2], ['typescript', 2], ['lua', 1], ['nix', 1], ['zig', 1]], years: [[2026, 260], [2025, 281], [2024, 244]] },
  ];
  function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  DECK.forEach(d => { d.stats = stats(d); d.ovr = ovr(d.stats); d.rar = rarity(d); d.si = stageOf(d.XP); d.serial = hash(d.login).toString(16).slice(-4).padStart(4, '0'); });
  const byLogin = Object.fromEntries(DECK.map(d => [d.login, d]));
  const topMoves = (d, n) => d.stats.map((v, i) => [i, v]).sort((a, b) => b[1] - a[1]).slice(0, n);
  const LANG = {
    python: ['py', 'Python', 'dados', 3], sql: ['sql', 'SQL', 'dados', 11], jupyter: ['nb', 'Jupyter', 'dados', 23], r: ['r', 'R', 'dados', 17],
    javascript: ['js', 'JavaScript', 'web', 1], typescript: ['ts', 'TypeScript', 'web', 2], css: ['css', 'CSS', 'web', 7], html: ['htm', 'HTML', 'web', 6],
    shell: ['sh', 'Shell', 'script', 9], lua: ['lua', 'Lua', 'script', 31], nix: ['nix', 'Nix', 'script', 64], dockerfile: ['dk', 'Dockerfile', 'script', 14],
    rust: ['rs', 'Rust', 'metal', 12], go: ['go', 'Go', 'metal', 10], c: ['c', 'C', 'metal', 8], zig: ['zig', 'Zig', 'metal', 52],
    elixir: ['ex', 'Elixir', 'lambda', 33], erlang: ['erl', 'Erlang', 'lambda', 47], haskell: ['hs', 'Haskell', 'lambda', 29], kotlin: ['kt', 'Kotlin', 'mobile', 15],
  };
  function langColor(k) {
    const nm = (LANG[k]?.[1] || k).toLowerCase();
    const e = catalog.find(c => c.linguistName.toLowerCase() === nm) || catalog.find(c => c.linguistName.toLowerCase().startsWith(nm));
    return e?.color ?? null;
  }
  const dioramaOf = (d, o = {}) => {
    const si = o.si ?? d.si;
    return dioramaSvg({ seed: d.login, type: si === 0 ? 'neutro' : d.type, stage: si, langs: d.species.map(([k, level]) => ({ color: langColor(k), level })), activity: d.stats[1], tier: o.rar || d.rar });
  };

  (function glyphArt() {
    const fig = document.getElementById('art'), canvas = document.getElementById('glyphs');
    const pins = document.getElementById('pins'), lines = document.getElementById('pin-lines');
    const CHARS = '.:/=<>{}#';
    const bruno = byLogin['bruno-oss'];
    let stop = () => {}, art = null;
    cleanups.push(() => stop());
    fig.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') art?.aim(e); });
    fig.addEventListener('pointerleave', () => art?.aim(null));
    fig.addEventListener('click', () => art?.flip());
    fig.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); art?.flip(); } });
    const dioImg = new Image();
    dioImg.onload = () => build();
    dioImg.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(dioramaOf(bruno))}`;

    const rr = (g, x, y, w, h, c) => { g.beginPath(); g.roundRect(x, y, w, h, c); };
    function frame(g) {
      g.fillStyle = '#c99a35'; rr(g, 0, 0, 300, 420, 18); g.fill();
      g.fillStyle = '#f6d77c'; for (let x = 24; x < 280; x += 10) { g.fillRect(x, 5, 3, 3); g.fillRect(x, 412, 3, 3); } for (let y = 24; y < 400; y += 10) { g.fillRect(5, y, 3, 3); g.fillRect(292, y, 3, 3); }
      g.fillStyle = '#f3ede2'; rr(g, 14, 14, 272, 392, 12); g.fill();
    }
    function drawFront(g) {
      const F = '"Pilcrow Rounded", sans-serif', ink = '#2a1d05';
      frame(g);
      g.fillStyle = '#9a4a20'; rr(g, 28, 24, 64, 16, 5); g.fill();
      g.fillStyle = '#fbf3e4'; g.font = `500 10px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('gigabyte', 60, 32.5);
      g.fillStyle = '#7a5a20'; g.textAlign = 'left'; g.fillText('evolui de megabyte', 100, 32.5);
      g.textAlign = 'right'; g.fillText('lendária', 272, 32.5);
      const lw = g.measureText('lendária').width;
      g.fillStyle = '#3a2a10'; [0, 1, 2].forEach(k => { rr(g, 272 - lw - 32 + k * 9, 27, 6, 11, 2); g.fill(); });
      const band = g.createLinearGradient(14, 0, 286, 0); band.addColorStop(0, '#b8862b'); band.addColorStop(.5, '#f6d77c'); band.addColorStop(1, '#c99a35');
      g.fillStyle = band; g.fillRect(14, 46, 272, 32);
      g.fillStyle = ink; g.textAlign = 'left'; g.font = `500 17px ${F}`; g.fillText(bruno.name, 26, 62.5);
      g.textAlign = 'right'; g.font = `500 26px ${F}`; g.fillText(String(bruno.ovr), 274, 63);
      g.font = `500 9px ${F}`; g.fillText('ovr', 240, 66);
      const sun = g.createRadialGradient(150, 160, 4, 150, 160, 150); sun.addColorStop(0, '#fff3c4'); sun.addColorStop(.5, '#e9a85a'); sun.addColorStop(1, '#a8703a');
      g.fillStyle = sun; g.fillRect(14, 80, 272, 172);
      g.fillStyle = '#7a3c1c'; rr(g, 254, 88, 24, 24, 12); g.fill();
      g.strokeStyle = '#fbf3e4'; g.lineWidth = 1.6; g.beginPath(); g.arc(266, 100, 5, 0, 7); g.stroke();
      if (dioImg.naturalWidth) g.drawImage(dioImg, 45, 84, 210, 168);
      g.fillStyle = '#e6dccb'; rr(g, 24, 258, 252, 36, 8); g.fill();
      g.fillStyle = '#5a4220'; g.textAlign = 'left'; g.font = `500 10px ${F}`;
      const words = bruno.flavor.split(' '), flavor = [''];
      for (const w of words) { const l = flavor.length - 1, next = flavor[l] ? `${flavor[l]} ${w}` : w; if (g.measureText(next).width > 176) flavor.push(w); else flavor[l] = next; }
      flavor.slice(0, 2).forEach((l, i) => g.fillText(l, 34, 270 + i * 13));
      g.textAlign = 'right'; g.fillStyle = '#8a7250'; g.fillText(`nº ${bruno.serial}`, 266, 270);
      topMoves(bruno, 2).forEach(([i, v], n) => {
        const y = 318 + n * 27, c = 1 + Math.min(2, Math.floor(v / 35));
        g.fillStyle = '#c8662e'; for (let k = 0; k < c; k++) { rr(g, 28 + k * 11, y - 5, 9, 9, 2); g.fill(); }
        g.fillStyle = ink; g.textAlign = 'left'; g.font = `500 14px ${F}`; g.fillText(MOVES[i][0], 66, y);
        g.textAlign = 'right'; g.font = `500 20px ${F}`; g.fillText(String(v), 272, y);
      });
      g.strokeStyle = '#d8ccb4'; g.lineWidth = 1; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(28, 331.5); g.lineTo(272, 331.5); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#e6dccb'; rr(g, 24, 362, 252, 26, 8); g.fill();
      g.fillStyle = '#9a4a20'; g.beginPath(); g.arc(40, 375, 6, 0, 7); g.fill();
      g.fillStyle = ink; g.textAlign = 'left'; g.font = `500 11px ${F}`; g.fillText('metal', 52, 375.5);
      g.fillStyle = '#3f7a2a'; g.textAlign = 'right'; g.fillText('vence corporativo', 266, 375.5);
    }
    function drawBack(g) {
      frame(g);
      g.fillStyle = '#2a1d05'; rr(g, 14, 14, 272, 56, 12); g.fill(); g.fillRect(14, 44, 272, 26);
      g.fillStyle = '#f3ede2'; g.font = '500 26px "Pilcrow Rounded", sans-serif'; g.textAlign = 'left'; g.fillText('devdeck', 30, 52);
      const r = rng(hash('bruno-oss:verso')), p = bruno.AD / 371;
      for (let j = 0; j < 11; j++) for (let i = 0; i < 8; i++) {
        g.fillStyle = r() < p ? '#2a1d05' : '#cbbd9f'; rr(g, 36 + i * 30, 88 + j * 24, 18, 12, 4); g.fill();
      }
      g.fillStyle = '#3a2410'; g.font = '500 20px "Pilcrow Rounded", sans-serif'; g.fillText('@bruno-oss', 30, 384);
      g.textAlign = 'right'; g.fillText('2026', 270, 384);
    }
    function sample(draw, cols, rows) {
      const big = document.createElement('canvas'); big.width = 600; big.height = 840;
      const bg = big.getContext('2d'); bg.scale(2, 2); draw(bg);
      const mid = document.createElement('canvas'); mid.width = cols * 4; mid.height = rows * 4;
      mid.getContext('2d').drawImage(big, 0, 0, mid.width, mid.height);
      const sm = document.createElement('canvas'); sm.width = cols; sm.height = rows;
      const sc = sm.getContext('2d', { willReadFrequently: true }); sc.drawImage(mid, 0, 0, cols, rows);
      const px = sc.getImageData(0, 0, cols, rows).data, out = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const i = (y * cols + x) * 4; if (px[i + 3] < 80) continue;
        const R = px[i], G = px[i + 1], B = px[i + 2], light = (0.2126 * R + 0.7152 * G + 0.0722 * B) / 255;
        if (light < .06) continue;
        out.push({ u: (x + .5) / cols * 300 - 150, v: (y + .5) / rows * 420 - 210, light, r: R, g: G, b: B, foil: R - B > 70 && R > 150 });
      }
      return { cells: out, img: big };
    }

    function build() {
      if (signal.aborted) return;
      stop();
      const W = fig.clientWidth, H = fig.clientHeight; if (!W || !H) return;
      const mobile = W < 500, cell = mobile ? 6 : 8, dpr = Math.min(2, devicePixelRatio || 1);
      canvas.width = W * dpr; canvas.height = H * dpr;
      const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `500 ${cell + 1}px "JetBrains Mono", monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const s = mobile ? Math.min(W / 520, H / 600) : Math.min(W / 720, H / 600);
      const cx = W * (mobile ? .5 : .58), cy = H * .5, base = -13 * Math.PI / 180, cb = Math.cos(base), sb = Math.sin(base), D = 1600;
      const cols = Math.round(300 * s / cell), rows = Math.round(420 * s / cell);
      const faces = [sample(drawFront, cols, rows), sample(drawBack, cols, rows)];
      const HOLO = ['#ffd36e', '#ff9ad5', '#9ad8ff', '#8affc1', '#ffe08a', '#c9a2ff', '#ffd36e', '#ff9ad5', '#9ad8ff', '#8affc1', '#ffe08a'];
      const gr = rng(hash('bruno-oss:brilho'));
      const glints = Array.from({ length: 16 }, (_, i) => i < 9
        ? [40 + gr() * 520, 170 + gr() * 320, 7 + gr() * 9, gr() * 6.28]
        : [gr() < .5 ? 14 : 586, 40 + gr() * 760, 6 + gr() * 7, gr() * 6.28]);

      const st = { tx: 0, ty: 0, lift: 0, fl: 0, flFrom: 0, flTo: 0, flAt: -1, aim: null, glare: 0, p: 0, last: 0 };
      let pose;
      const setPose = () => {
        const cf = Math.cos(st.fl), sf = Math.sin(st.fl);
        const cx2 = Math.cos(st.tx), sx2 = Math.sin(st.tx), cy2 = Math.cos(st.ty), sy2 = Math.sin(st.ty);
        const flipK = st.flAt < 0 ? 0 : Math.sin(Math.min(1, (performance.now() - st.flAt) / 760) * Math.PI);
        const k = 1 + .03 * st.lift + .06 * flipK;
        const nx = sf * cb, ny = sf * sb, nz = cf, nz1 = ny * sx2 + nz * cx2;
        pose = { cf, sf, cx2, sx2, cy2, sy2, k, facing: -nx * sy2 + nz1 * cy2 };
      };
      const project = (u, v) => {
        const x = u * s * pose.cf * pose.k, y = v * s * pose.k, z = -u * s * pose.sf * pose.k;
        const x1 = x * cb - y * sb, y1 = x * sb + y * cb;
        const y2 = y1 * pose.cx2 - z * pose.sx2, z2 = y1 * pose.sx2 + z * pose.cx2;
        const x3 = x1 * pose.cy2 + z2 * pose.sy2, z3 = -x1 * pose.sy2 + z2 * pose.cy2;
        const f = D / (D - z3);
        return [cx + x3 * f, cy + y2 * f];
      };

      const FRONT = mobile
        ? [[287, 62, `ovr ${bruno.ovr}`, 20, -64], [208, 32, 'lendária', -100, -60], [20, 318, 'ofensiva diária 99', 40, 120]]
        : [[20, 62, '@bruno-oss', -100, -60], [208, 32, 'lendária', 110, -70], [287, 62, `ovr ${bruno.ovr}`, 100, 10], [150, 186, 'prédios de Rust, Go e Shell', -210, 40], [20, 318, 'ofensiva diária 99', -60, 110], [24, 32, 'gigabyte, 41.800 xp', -40, -110]];
      const BACK = mobile
        ? [[150, 200, `${bruno.AD} dias com contribuição`, 0, 150], [216, 112, '1 furo = 1 dia', -60, -110]]
        : [[150, 200, `${bruno.AD} dias com contribuição`, -230, 30], [216, 112, '1 furo = 1 dia', 150, -70], [20, 384, 'últimos 12 meses', -90, 80]];
      setPose();
      const tags = [...FRONT.map(t => [t, 0]), ...BACK.map(t => [t, 1])].map(([[u, v, text, dx, dy], side]) => {
        const save = st.fl; st.fl = side ? Math.PI : 0; setPose();
        const [ax, ay] = project(side ? 150 - u : u - 150, v - 210);
        st.fl = save; setPose();
        return { u: side ? 150 - u : u - 150, v: v - 210, text, side, x: ax + dx, y: ay + dy, dx, dy };
      });
      pins.innerHTML = tags.map(t => `<span class="tag away" style="left:${t.x}px;top:${t.y}px">${t.text}</span>`).join('');
      lines.setAttribute('viewBox', `0 0 ${W} ${H}`);
      lines.innerHTML = tags.map(() => '<g class="away"><line/><rect width="6" height="6"/></g>').join('');
      const tagEls = [...pins.children], lineEls = [...lines.children];
      let intro = reduced ? 1 : 0;
      setTimeout(() => { intro = 1; }, 500);

      const draw = now => {
        setPose();
        ctx.clearRect(0, 0, W, H);
        const back = pose.facing < 0, face = faces[back ? 1 : 0], shade = .5 + .5 * Math.abs(pose.facing), sg = back ? -1 : 1;
        const t = now / 1000;
        const gx = st.aim ? st.aim.x : cx + Math.cos(t * .5) * 120 * s, gy = st.aim ? st.aim.y : cy + Math.sin(t * .37) * 160 * s;
        const sig2 = 2 * (110 * s) ** 2, phase = (st.ty * 2.2 + st.tx * 1.4 + (back ? 0 : .2)), glare = .25 + .75 * st.glare;
        const band = 30, line = -210 - band + st.p * (420 + 2 * band), done = line - band / 2 >= 210;
        if (line - band / 2 > -210) {
          ctx.save();
          const [ax, ay] = project(sg * -150, -210), [bx, by] = project(sg * 150, -210), [qx, qy] = project(sg * -150, 210);
          if (!done) {
            const k = (line - band / 2 + 210) / 420, ex = (qx - ax) * k, ey = (qy - ay) * k;
            ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(bx + ex, by + ey); ctx.lineTo(ax + ex, ay + ey); ctx.closePath(); ctx.clip();
          }
          ctx.setTransform(dpr * (bx - ax) / 600, dpr * (by - ay) / 600, dpr * (qx - ax) / 840, dpr * (qy - ay) / 840, dpr * ax, dpr * ay);
          ctx.filter = shade < .99 ? `brightness(${shade.toFixed(2)})` : 'none';
          ctx.drawImage(face.img, 0, 0);
          ctx.filter = 'none';
          ctx.beginPath(); ctx.roundRect(0, 0, 600, 840, 36); ctx.clip();
          const sh = (phase - .2) * 520;
          const holo = ctx.createLinearGradient(-700 + sh, -200, 1300 + sh, 1040);
          HOLO.forEach((c, i) => holo.addColorStop(i / (HOLO.length - 1), c));
          if (!back) {
            ctx.save();
            ctx.beginPath(); ctx.rect(28, 160, 544, 344); ctx.clip();
            ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = .55 + .45 * st.glare;
            ctx.fillStyle = holo; ctx.fillRect(0, 0, 600, 840);
            ctx.restore();
          }
          ctx.save();
          ctx.beginPath(); ctx.roundRect(0, 0, 600, 840, 36); ctx.roundRect(28, 28, 544, 784, 24);
          if (!back) ctx.rect(28, 160, 544, 344);
          ctx.clip('evenodd');
          ctx.save();
          ctx.beginPath(); ctx.roundRect(0, 0, 600, 840, 36); ctx.roundRect(28, 28, 544, 784, 24); ctx.clip('evenodd');
          ctx.globalCompositeOperation = 'color-dodge'; ctx.globalAlpha = .18 + .3 * st.glare;
          ctx.fillStyle = holo; ctx.fillRect(0, 0, 600, 840);
          ctx.restore();
          ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1;
          for (const [x, y, z, ph] of glints) {
            const k = Math.max(0, Math.sin(t * 2.2 + ph)) ** 6 * (.45 + .55 * st.glare);
            if (k < .02) continue;
            ctx.fillStyle = `rgb(255 248 220 / ${k.toFixed(2)})`;
            ctx.beginPath(); ctx.moveTo(x, y - z); ctx.lineTo(x + z * .22, y - z * .22); ctx.lineTo(x + z, y); ctx.lineTo(x + z * .22, y + z * .22);
            ctx.lineTo(x, y + z); ctx.lineTo(x - z * .22, y + z * .22); ctx.lineTo(x - z, y); ctx.lineTo(x - z * .22, y - z * .22); ctx.fill();
          }
          ctx.restore();
          ctx.globalCompositeOperation = 'color'; ctx.globalAlpha = .06 + .08 * st.glare; ctx.fillStyle = holo; ctx.fillRect(0, 0, 600, 840); ctx.globalAlpha = 1;
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.globalCompositeOperation = 'overlay';
          const gl = ctx.createRadialGradient(gx, gy, 0, gx, gy, 170 * s);
          gl.addColorStop(0, `rgb(255 250 235 / ${(.1 + .4 * st.glare).toFixed(3)})`); gl.addColorStop(1, 'rgb(255 250 235 / 0)');
          ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
          ctx.restore();
        }
        if (!done) for (const c of face.cells) {
          if (c.v < line - band / 2) continue;
          const [x, y] = project(sg * c.u, c.v);
          if (c.v < line + band / 2) {
            const w = 1 - Math.abs(c.v - line) / (band / 2);
            ctx.fillStyle = `rgb(255 ${(200 + 46 * w) | 0} ${(120 + 90 * w) | 0})`;
            ctx.fillText(CHARS[4 + ((Math.random() * 5) | 0)], x, y);
            continue;
          }
          const d = (c.u + c.v * .6) / 300 - phase;
          const k = Math.min(1, glare * Math.exp(-((x - gx) ** 2 + (y - gy) ** 2) / sig2) + (c.foil ? .55 : .12) * Math.exp(-d * d / .012));
          const light = Math.min(1, c.light * shade + k * .5);
          const r = Math.min(255, c.r * shade * 1.18), g = Math.min(255, c.g * shade * 1.16), b = Math.min(255, c.b * shade * 1.1);
          ctx.fillStyle = `rgb(${(r + (255 - r) * k * .9) | 0} ${(g + (246 - g) * k * .9) | 0} ${(b + (214 - b) * k * .9) | 0})`;
          ctx.fillText(CHARS[Math.min(CHARS.length - 1, Math.floor(Math.pow(light, .8) * CHARS.length))], x, y);
        }
        tags.forEach((tg, i) => {
          const show = intro && (tg.side ? pose.facing < -.3 : pose.facing > .3);
          tagEls[i].classList.toggle('away', !show); lineEls[i].classList.toggle('away', !show);
          if (!show) return;
          const [ax, ay] = project(tg.u, tg.v), [ln, rc] = lineEls[i].children;
          ln.setAttribute('x1', ax.toFixed(1)); ln.setAttribute('y1', ay.toFixed(1));
          ln.setAttribute('x2', (tg.x - tg.dx * .18).toFixed(1)); ln.setAttribute('y2', (tg.y - tg.dy * .18).toFixed(1));
          rc.setAttribute('x', (ax - 3).toFixed(1)); rc.setAttribute('y', (ay - 3).toFixed(1));
        });
      };
      const ease = x => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
      const update = now => {
        const t = now / 1000, a = st.aim;
        const tty = a ? Math.max(-1, Math.min(1, (a.x - cx) / (190 * s))) * .3 : Math.sin(t * .7) * .09;
        const ttx = a ? -Math.max(-1, Math.min(1, (a.y - cy) / (250 * s))) * .22 : Math.cos(t * .5) * .05;
        st.ty += (tty - st.ty) * .1; st.tx += (ttx - st.tx) * .1;
        st.lift += ((a ? 1 : 0) - st.lift) * .12; st.glare += ((a ? 1 : 0) - st.glare) * .08;
        const dt = Math.min(64, now - (st.last || now)); st.last = now;
        st.p = a ? Math.min(1, st.p + dt / 800) : Math.max(0, st.p - dt / 480);
        if (st.flAt >= 0) {
          const p = Math.min(1, (now - st.flAt) / 760);
          st.fl = st.flFrom + (st.flTo - st.flFrom) * ease(p);
          if (p === 1) st.flAt = -1;
        }
      };
      const local = e => { const b = canvas.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
      art = {
        aim(e) {
          const pt = e ? local(e) : null;
          st.aim = pt;
          if (reduced) { st.glare = st.p = e ? 1 : 0; draw(performance.now()); }
        },
        flip() {
          const to = st.flTo ? 0 : Math.PI;
          fig.setAttribute('aria-pressed', String(!!to));
          if (reduced) { st.fl = st.flTo = to; draw(performance.now()); return; }
          st.flFrom = st.fl; st.flTo = to; st.flAt = performance.now();
        },
      };

      if (reduced) { setTimeout(() => draw(performance.now()), 0); stop = () => { art = null; }; return; }
      let raf = 0, visible = true;
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(canvas);
      const loop = now => { raf = requestAnimationFrame(loop); if (!visible || document.hidden) return; update(now); draw(now); };
      raf = requestAnimationFrame(loop);
      stop = () => { cancelAnimationFrame(raf); io.disconnect(); art = null; };
    }
    let t; const rebuild = () => { clearTimeout(t); t = setTimeout(build, 120); };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(build);
    addEventListener('resize', rebuild);
  })();

  const help = document.getElementById('gen-help');
  const genBtn = document.querySelector('#gen button[type="submit"]');
  document.getElementById('gen').addEventListener('submit', e => {
    e.preventDefault();
    const v = document.getElementById('login').value.trim().replace(/^@/, '').toLowerCase();
    help.classList.remove('is-error');
    if (!v) { help.textContent = 'Informe um usuário'; help.classList.add('is-error'); return; }
    if (!/^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/.test(v)) { help.textContent = 'Login inválido'; help.classList.add('is-error'); return; }
    help.textContent = `Buscando @${v} no GitHub`;
    genBtn.setAttribute('aria-busy', 'true'); genBtn.textContent = 'Gerando';
    navigate(v);
  });
  } finally {
    EventTarget.prototype.addEventListener = original;
  }
  return () => {
    ac.abort();
    cleanups.forEach((f) => f());
  };
}
