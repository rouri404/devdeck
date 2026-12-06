import { cardFxLeave, cardFxMove } from '@/lib/card-fx';
import { dioramaSvg } from '@/lib/card/diorama';
import { radarSvg } from '@/lib/card/radar';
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
  const STATS = ['poder', 'constância', 'velocidade', 'sinergia', 'versatilidade', 'carisma'];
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
  const RAR = { comum: ['comum', 1], rara: ['rara', 2], lendaria: ['lendária', 3] };
  const rarTag = t => `<span class="rar"><span class="pips" aria-hidden="true">${'<i></i>'.repeat(RAR[t][1])}</span>${RAR[t][0]}</span>`;
  const STAGES = [['bit', 0], ['byte', 500], ['kilobyte', 2500], ['megabyte', 10000], ['gigabyte', 30000], ['terabyte', 75000]];
  const stageOf = xp => { let i = 0; while (i + 1 < STAGES.length && xp >= STAGES[i + 1][1]) i++; return i; };
  const CYCLE = ['metal', 'corporativo', 'mobile', 'web', 'script', 'dados', 'lambda'];
  const FLAVOR = { metal: 'performance atropela burocracia', corporativo: 'o contrato de dez anos vence o app da semana', mobile: 'app nativo passa na frente do PWA',
    web: 'o navegador engole o one-liner', script: 'um one-liner resolve o notebook inteiro', dados: 'pragmatismo vence pureza', lambda: 'abstração dobra o aço' };
  const beatsT = t => CYCLE[(CYCLE.indexOf(t) + 1) % 7];
  const losesT = t => CYCLE[(CYCLE.indexOf(t) + 6) % 7];
  const beats = (a, b) => CYCLE.includes(a) && beatsT(a) === b;

  const DECK = [
    { login: 'carla-meetup', name: 'Carla Nunes', type: 'dados', S: 150, AD: 150, C: 520, PR: 60, REV: 90, ISS: 30, F: 480, A90: 160, XP: 9200,
      flavor: 'Vive entre notebooks e meetups', species: [['python', 4], ['sql', 3], ['jupyter', 3], ['r', 2], ['javascript', 2], ['shell', 1]], years: [[2026, 150], [2025, 171], [2024, 132]] },
    { login: 'bruno-oss', name: 'Bruno Takeda', type: 'metal', S: 3200, AD: 260, C: 1500, PR: 120, REV: 340, ISS: 40, F: 2100, A90: 420, XP: 41800,
      flavor: 'Mantém três bibliotecas e responde issue de madrugada', species: [['rust', 5], ['go', 4], ['shell', 3], ['c', 3], ['python', 2], ['typescript', 2], ['lua', 1], ['nix', 1], ['zig', 1]], years: [[2026, 260], [2025, 281], [2024, 244]] },
    { login: 'ana-bytes', name: 'Ana Ribeiro', type: 'web', S: 4, AD: 96, C: 380, PR: 6, REV: 2, ISS: 5, F: 12, A90: 70, XP: 610,
      flavor: 'Primeiro portfólio no ar, segundo a caminho', species: [['javascript', 3], ['typescript', 2], ['css', 2], ['html', 1]], years: [[2026, 96], [2025, 31]] },
    { login: 'davi-lambda', name: 'Davi Prado', type: 'lambda', S: 20, AD: 110, C: 700, PR: 20, REV: 10, ISS: 8, F: 40, A90: 90, XP: 5200,
      flavor: 'Resolve tudo com pattern matching', species: [['elixir', 4], ['erlang', 2], ['haskell', 2], ['javascript', 1], ['css', 1]], years: [[2026, 110], [2025, 124], [2024, 88]] },
    { login: 'exemplo-dev', name: 'Exemplo Dev', type: 'metal', S: 120, AD: 140, C: 620, PR: 45, REV: 30, ISS: 12, F: 85, A90: 180, XP: 4120,
      flavor: 'O perfil de referência da spec', species: [['rust', 4], ['go', 3], ['shell', 2], ['python', 1], ['typescript', 1], ['dockerfile', 1]], years: [[2026, 140], [2025, 118], [2024, 97]] },
  ];
  function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  DECK.forEach(d => { d.stats = stats(d); d.ovr = ovr(d.stats); d.rar = rarity(d); d.si = stageOf(d.XP); d.serial = hash(d.login).toString(16).slice(-4).padStart(4, '0'); });
  const byLogin = Object.fromEntries(DECK.map(d => [d.login, d]));
  const fmt = n => n.toLocaleString('pt-BR');
  const one = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const topMoves = (d, n) => d.stats.map((v, i) => [i, v]).sort((a, b) => b[1] - a[1]).slice(0, n);

  function holes(login, year, active) {
    const r = rng(hash(login + year)); const on = new Set();
    while (on.size < Math.min(active, 371)) on.add(Math.floor(r() * 371));
    let out = ''; for (let i = 0; i < 371; i++) out += on.has(i) ? '<i class="p"></i>' : '<i></i>';
    return out;
  }
  const cost = v => 1 + Math.min(2, Math.floor(v / 35));
  const moveHTML = ([i, v], short) => `<div class="move"><span class="cost" aria-label="custo ${cost(v)}">${'<i></i>'.repeat(cost(v))}</span><strong>${MOVES[i][0]}</strong><b>${v}</b>${short ? '' : `<span class="desc">${MOVES[i][1]}</span>`}</div>`;
  const fx = '<span class="fx-holo" aria-hidden="true"></span><span class="fx-glare" aria-hidden="true"></span>';
  const prism = '<span class="fx-prism" aria-hidden="true"></span>';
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

  function cardHTML(d, { flipped = true } = {}) {
    const st = STAGES[d.si][0]; const prev = d.si > 0 ? `<span class="c-prev">evolui de ${STAGES[d.si - 1][0]}</span>` : '';
    const years = d.years.slice(0, 1).map(([y, a]) => `<div class="year"><p class="year-label"><span>${y}</span><span>${a} dias</span></p><div class="holes" aria-hidden="true">${holes(d.login, y, a)}</div></div>`).join('');
    return `
      <article class="card${flipped ? ' flipped' : ''}" data-type="${d.type}" data-rarity="${d.rar}" data-stage="${st}" aria-label="Carta de @${esc(d.login)}: ${RAR[d.rar][0]}, tipo ${d.type}, OVR ${d.ovr}, estágio ${st}">
        <div class="card-inner">
          <div class="face face-front"><div class="panel">
            <p class="c-stageline"><span class="c-stage"><b>${st}</b>${prev}</span>${rarTag(d.rar)}</p>
            <p class="c-title"><strong>${esc(d.name)}</strong><span class="c-ovr"><small>ovr</small><b>${d.ovr}</b></span></p>
            <div class="c-art">${prism}<span class="c-diorama">${dioramaOf(d)}</span></div>
            <p class="c-dex"><span>${esc(d.flavor)}</span><span class="sn">nº ${d.serial}</span></p>
            <div class="c-moves">${topMoves(d, 2).map(m => moveHTML(m, true)).join('')}</div>
            <p class="c-foot"><span class="type-pip">${d.type}</span><span class="c-beats">vence ${beatsT(d.type)}</span><span class="c-loses">perde para ${losesT(d.type)}</span></p>
          </div>${fx}</div>
          <div class="face face-back" aria-hidden="true"><div class="panel">
            <p class="back-head"><strong>devdeck</strong><span>@${esc(d.login)}</span></p>
            <div class="back-radar">${radarSvg(d.stats)}</div>
            <p class="back-species">${d.species.slice(0, 4).map(([k, lv]) => `<span><i style="background:${langColor(k) || 'var(--t-neutro)'}"></i>${LANG[k]?.[1] || k} <span class="lv">nv ${lv}</span></span>`).join('')}</p>
            ${years}
            <p class="back-foot">Um furo para cada dia com contribuição pública</p>
          </div></div>
        </div>
      </article>`;
  }
  function miniHTML(d, o = {}) {
    const si = o.si ?? d.si; const st = STAGES[si][0]; const rar = o.rar || d.rar; const ov = o.ovr ?? d.ovr;
    return `
      <article class="mini" data-type="${d.type}" data-rarity="${rar}" data-stage="${st}" aria-label="Carta de @${esc(d.login)}, ${RAR[rar][0]}, estágio ${st}">
        <div class="panel">
          <p class="c-stageline"><span class="c-stage"><b>${st}</b></span>${rarTag(rar)}</p>
          <p class="c-title"><strong>@${esc(d.login)}</strong><span class="c-ovr"><small>ovr</small><b>${ov}</b></span></p>
          <div class="c-art">${prism}<span class="c-diorama">${dioramaOf(d, { si, rar })}</span></div>
          <div class="c-moves">${moveHTML(topMoves(d, 1)[0], true)}</div>
          <p class="c-dex"><span>${esc(d.flavor)}</span></p>
          <p class="c-foot"><span class="type-pip">${si === 0 ? 'neutro' : d.type}</span><span class="tnum">${fmt(o.xp ?? d.XP)} xp</span></p>
        </div>${fx}
      </article>`;
  }

  document.addEventListener('pointermove', e => {
    const c = e.target.closest?.('.card, .mini'); if (!c || c.closest('.app')) return;
    cardFxMove(c, e.clientX, e.clientY, c.classList.contains('mini') ? .7 : 1);
  });
  document.addEventListener('pointerout', e => {
    const c = e.target.closest?.('.card, .mini'); if (c && !c.contains(e.relatedTarget)) cardFxLeave(c);
  });

  document.getElementById('stat-obj').innerHTML = miniHTML(byLogin['carla-meetup']);
  (function glyphArt() {
    const fig = document.getElementById('art'), canvas = document.getElementById('glyphs');
    const pins = document.getElementById('pins'), lines = document.getElementById('pin-lines');
    const CHARS = '.:/=<>{}#';
    const bruno = byLogin['bruno-oss'];
    let stop = () => {};
    let art = null;
    cleanups.push(() => stop());
    const reveal = document.getElementById('art-reveal'), cardBox = document.getElementById('art-card');
    fig.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') art?.move(e); });
    fig.addEventListener('pointerleave', () => art?.leave());
    fig.addEventListener('click', e => art?.toggle(e));
    fig.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); art?.toggle(null); } });
    const dioImg = new Image();
    dioImg.onload = () => build();
    dioImg.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(dioramaOf(bruno))}`;
    function build() {
      if (signal.aborted) return;
      stop();
      const W = fig.clientWidth, H = fig.clientHeight; if (!W || !H) return;
      const dpr = Math.min(2, devicePixelRatio || 1), cell = W < 500 ? 6 : 8;
      canvas.width = W * dpr; canvas.height = H * dpr;
      const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const src = document.createElement('canvas'); src.width = W; src.height = H;
      const g = src.getContext('2d');
      const sky = g.createRadialGradient(W * .62, H * .42, 20, W * .62, H * .42, Math.max(W, H) * .62);
      sky.addColorStop(0, 'rgb(150 140 120 / .55)'); sky.addColorStop(.5, 'rgb(90 84 72 / .25)'); sky.addColorStop(1, 'rgb(15 15 17 / 0)');
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      const s = W < 500 ? Math.min(W / 520, H / 600) : Math.min(W / 720, H / 600), cw = 300 * s, ch = 420 * s, cx = W * (W < 500 ? .5 : .58), cy = H * .5, rot = -13 * Math.PI / 180;
      const P = (x, y) => { const dx = x * s - cw / 2, dy = y * s - ch / 2; return [cx + dx * Math.cos(rot) - dy * Math.sin(rot), cy + dx * Math.sin(rot) + dy * Math.cos(rot)]; };
      g.save(); g.translate(cx, cy); g.rotate(rot); g.translate(-cw / 2, -ch / 2); g.scale(s, s);
      const rr = (x, y, w, h, c) => { g.beginPath(); g.roundRect(x, y, w, h, c); };
      g.fillStyle = '#c99a35'; rr(0, 0, 300, 420, 18); g.fill();
      g.fillStyle = '#f6d77c'; for (let x = 24; x < 280; x += 10) { g.fillRect(x, 5, 3, 3); g.fillRect(x, 412, 3, 3); } for (let y = 24; y < 400; y += 10) { g.fillRect(5, y, 3, 3); g.fillRect(292, y, 3, 3); }
      g.fillStyle = '#f3ede2'; rr(14, 14, 272, 392, 12); g.fill();
      g.fillStyle = '#9a4a20'; rr(28, 26, 56, 13, 4); g.fill();
      g.fillStyle = '#3a2a10'; [238, 250, 262].forEach(x => g.fillRect(x, 27, 8, 11));
      const band = g.createLinearGradient(14, 0, 286, 0); band.addColorStop(0, '#b8862b'); band.addColorStop(.5, '#f6d77c'); band.addColorStop(1, '#c99a35');
      g.fillStyle = band; g.fillRect(14, 46, 272, 32);
      g.fillStyle = '#2a1d05'; g.fillRect(28, 56, 124, 12);
      g.font = '500 30px "Pilcrow Rounded", sans-serif'; g.textAlign = 'right'; g.fillText(String(bruno.ovr), 272, 73);
      const sun = g.createRadialGradient(150, 160, 4, 150, 160, 150); sun.addColorStop(0, '#fff3c4'); sun.addColorStop(.5, '#e9a85a'); sun.addColorStop(1, '#a8703a');
      g.fillStyle = sun; g.fillRect(14, 80, 272, 172);
      g.fillStyle = '#7a3c1c'; rr(254, 88, 24, 24, 12); g.fill();
      if (dioImg.naturalWidth) g.drawImage(dioImg, 45, 84, 210, 168);
      g.fillStyle = '#e6dccb'; rr(28, 262, 244, 30, 8); g.fill();
      g.fillStyle = '#c8662e'; [[300, 3], [332, 3]].forEach(([y, n]) => { for (let i = 0; i < n; i++) g.fillRect(28 + i * 12, y, 9, 9); });
      g.fillStyle = '#3a2410'; g.fillRect(72, 300, 112, 9); g.fillRect(72, 332, 96, 9);
      g.font = '500 22px "Pilcrow Rounded", sans-serif'; g.fillText('99', 272, 310); g.fillText('98', 272, 342);
      g.fillStyle = '#e6dccb'; rr(24, 362, 252, 26, 8); g.fill();
      g.fillStyle = '#9a4a20'; g.beginPath(); g.arc(40, 375, 7, 0, 7); g.fill(); g.fillStyle = '#3a2410'; g.fillRect(52, 372, 36, 6); g.fillRect(186, 372, 80, 6);
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = .28;
      [['#fff1bf', 0], ['#7fd7ff', 30], ['#ff8fd0', 60]].forEach(([c, o]) => { g.fillStyle = c; g.beginPath(); g.moveTo(16, 150 + o); g.lineTo(284, 20 + o); g.lineTo(284, 40 + o); g.lineTo(16, 170 + o); g.fill(); });
      g.restore();

      const cols = Math.floor(W / cell), rows = Math.floor(H / cell);
      const sm = document.createElement('canvas'); sm.width = cols; sm.height = rows;
      const sc = sm.getContext('2d', { willReadFrequently: true }); sc.drawImage(src, 0, 0, cols, rows);
      const px = sc.getImageData(0, 0, cols, rows).data;
      ctx.font = `500 ${cell + 1}px "JetBrains Mono", monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const cells = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const i = (y * cols + x) * 4, a = px[i + 3] / 255; if (a < .05) continue;
        const R = px[i] * a, G = px[i + 1] * a, B = px[i + 2] * a, light = (0.2126 * R + 0.7152 * G + 0.0722 * B) / 255;
        if (light < .035) continue;
        const r = Math.min(255, R * 1.15) | 0, gg = Math.min(255, G * 1.15) | 0, b = Math.min(255, B * 1.2) | 0;
        cells.push({ x, y, light, r, g: gg, b, color: `rgb(${r} ${gg} ${b})`, seed: Math.random() * 1000 });
      }
      const glyphOf = (c, jit) => CHARS[Math.max(0, Math.min(CHARS.length - 1, Math.floor(Math.pow(c.light, 1.2) * CHARS.length) + jit))];
      const put = (c, jit) => { ctx.fillStyle = c.color; ctx.fillText(glyphOf(c, jit), c.x * cell + cell / 2, c.y * cell + cell / 2); };
      ctx.clearRect(0, 0, W, H); cells.forEach(c => put(c, 0));

      cardBox.innerHTML = cardHTML(bruno, { flipped: false });
      cardBox.style.cssText = `left:${cx - 170}px;top:${cy - 238}px;transform:rotate(-13deg) scale(${cw / 340})`;
      const lensR = W < 500 ? cell * 13 : cell * 15, ring = cell * 2.5, full = Math.hypot(W, H);
      let ptr = null, lx = cx, ly = cy, lr = 0, open = false, dirty = true;
      const target = () => open ? full : ptr ? lensR : 0;
      const drawAll = () => {
        ctx.clearRect(0, 0, W, H);
        for (const c of cells) {
          if (lr > 1) {
            const x = c.x * cell + cell / 2, y = c.y * cell + cell / 2, d = Math.hypot(x - lx, y - ly);
            if (d < lr) continue;
            if (d < lr + ring) {
              const k = 1 - (d - lr) / ring;
              ctx.fillStyle = `rgb(242 193 78 / ${(.35 + k * .65).toFixed(2)})`;
              ctx.fillText(reduced ? '#' : CHARS[(Math.random() * CHARS.length) | 0], x, y);
              continue;
            }
          }
          put(c, 0);
        }
        reveal.style.setProperty('--lx', `${lx}px`); reveal.style.setProperty('--ly', `${ly}px`); reveal.style.setProperty('--lr', `${lr}px`);
        fig.classList.toggle('probing', lr > 1 && !open);
        tagEls.forEach((el, i) => {
          const [[ax, ay]] = tags[i], on = open || (lr > 1 && Math.hypot(ax - lx, ay - ly) < lr + 24);
          el.classList.toggle('on', on); lineEls[i * 2]?.classList.toggle('off', !on); lineEls[i * 2 + 1]?.classList.toggle('off', !on);
        });
      };
      const step = () => {
        const tg = target();
        lr = reduced || Math.abs(tg - lr) < .5 ? tg : lr + (tg - lr) * (open ? .12 : .25);
        drawAll();
        return lr !== tg;
      };
      const local = e => { const b = canvas.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
      art = {
        move(e) { ptr = local(e); if (!open) { lx = ptr.x; ly = ptr.y; } dirty = true; if (reduced) step(); },
        leave() { ptr = null; dirty = true; if (reduced) step(); },
        toggle(e) {
          open = !open;
          if (e && e.clientX) { const p = local(e); lx = p.x; ly = p.y; } else if (!ptr) { lx = cx; ly = cy; }
          dirty = true; if (reduced) step();
        },
      };

      const tags = W < 500
        ? [[P(262, 62), 'ovr 91', 40, -64], [P(250, 32), 'lendária', -100, -60], [P(110, 305), 'ofensiva diária 99', -20, 120]]
        : [[P(80, 62), '@bruno-oss', -150, -60], [P(250, 32), 'lendária', 70, -70], [P(262, 62), 'ovr 91', 130, 10], [P(150, 186), 'prédios de Rust, Go e Shell', -210, 40], [P(110, 305), 'ofensiva diária 99', -170, 110], [P(56, 32), 'gigabyte, 41.800 xp', -100, -110]];
      pins.innerHTML = tags.map(([[x, y], t, dx, dy]) => `<span class="tag" style="left:${x + dx}px;top:${y + dy}px">${t}</span>`).join('');
      lines.setAttribute('viewBox', `0 0 ${W} ${H}`);
      lines.innerHTML = tags.map(([[x, y], , dx, dy]) => `<line x1="${x}" y1="${y}" x2="${x + dx * .82}" y2="${y + dy * .82}"/><rect x="${x - 3}" y="${y - 3}" width="6" height="6"/>`).join('');
      const tagEls = [...pins.children], lineEls = [...lines.children];
      drawAll();

      if (reduced) { stop = () => { art = null; }; return; }
      let raf = 0, last = 0, tick = 0, visible = true;
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(canvas);
      const loop = now => {
        raf = requestAnimationFrame(loop);
        if (!visible) return;
        if (dirty || lr > 1) { dirty = step(); return; }
        if (now - last < 125) return; last = now; tick++;
        for (let k = 0; k < cells.length * .02; k++) {
          const c = cells[(Math.random() * cells.length) | 0];
          ctx.clearRect(c.x * cell, c.y * cell, cell, cell); put(c, Math.sin(c.seed + tick) > .6 ? 1 : 0);
        }
      };
      raf = requestAnimationFrame(loop);
      stop = () => { cancelAnimationFrame(raf); io.disconnect(); art = null; };
    }
    let t; const rebuild = () => { clearTimeout(t); t = setTimeout(build, 120); };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(build);
    addEventListener('resize', rebuild);
  })();

  const names = document.getElementById('names'), showCard = document.getElementById('show-card');
  const showFact = document.getElementById('show-fact'), flipBtn = document.getElementById('flip');
  let current = 'carla-meetup', swapTimer, openTimer;
  names.innerHTML = DECK.map(d => `<button type="button" role="option" data-type="${d.type}" data-login="${d.login}" aria-selected="false">
      <span class="who">${d.login}</span><span class="typ">${d.type}</span><span class="rr">${RAR[d.rar][0]}</span><span class="ov">${d.ovr}</span></button>`).join('');

  function show(login, { commit = true } = {}) {
    const d = byLogin[login]; if (!d) return;
    clearTimeout(swapTimer); clearTimeout(openTimer);
    const first = !showCard.firstElementChild;
    showCard.classList.add('swap');
    swapTimer = setTimeout(() => {
      showCard.innerHTML = cardHTML(d);
      const c = showCard.querySelector('.card');
      if (!commit || reduced || first) c.classList.remove('flipped'); else openTimer = setTimeout(() => c.classList.remove('flipped'), 240);
      flipBtn.lastChild.textContent = 'Virar a carta';
      fitCard(); requestAnimationFrame(() => showCard.classList.remove('swap'));
    }, first ? 0 : 200);
    document.getElementById('pin-type').textContent = `vence ${beatsT(d.type)}, perde para ${losesT(d.type)}`;
    showFact.textContent = `Carta ${RAR[d.rar][0]} do tipo ${d.type}, com OVR ${d.ovr}. Estágio ${STAGES[d.si][0]}, ${fmt(d.XP)} xp e ${d.species.length} espécies no codex. Vence ${beatsT(d.type)} e perde para ${losesT(d.type)}.`;
    if (commit) {
      current = login;
      names.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.login === login)));
      step = 0; renderBattle(); renderSnippet(); renderCodex();
    }
  }
  names.addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(b.dataset.login); });
  names.addEventListener('keydown', e => {
    if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    const list = [...names.querySelectorAll('button')]; const i = list.indexOf(document.activeElement);
    const n = list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length];
    n.focus(); show(n.dataset.login); e.preventDefault();
  });
  flipBtn.addEventListener('click', () => { const c = showCard.querySelector('.card'); if (!c) return; flipBtn.lastChild.textContent = c.classList.toggle('flipped') ? 'Ver a frente' : 'Virar a carta'; });
  function fitCard() { const st = document.querySelector('.stage'); showCard.style.setProperty('--s', Math.min(1, (st.clientWidth - 16) / 340).toFixed(3)); }
  addEventListener('resize', fitCard);

  const help = document.getElementById('gen-help');
  const genBtn = document.querySelector('#gen button[type="submit"]');
  document.getElementById('gen').addEventListener('submit', e => {
    e.preventDefault();
    const v = document.getElementById('login').value.trim().replace(/^@/, '').toLowerCase();
    help.classList.remove('is-error');
    if (!v) { help.textContent = 'Digite um usuário do GitHub.'; help.classList.add('is-error'); return; }
    if (!/^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/.test(v)) { help.textContent = 'Esse não parece um usuário do GitHub. Use letras, números e hífens, sem hífen no começo ou no fim.'; help.classList.add('is-error'); return; }
    help.textContent = `Buscando @${v} no GitHub`;
    genBtn.setAttribute('aria-busy', 'true'); genBtn.textContent = 'Gerando';
    navigate(v);
  });

  const LEVELS = ['ovo', 'filhote', 'jovem', 'adulto', 'ancião', 'mítico'];
  function renderCodex() {
    const d = byLogin[current]; const slots = 12;
    document.getElementById('codex-owner').textContent = `Codex de @${d.login}`;
    document.getElementById('codex-count').textContent = `${d.species.length} de 80`;
    const found = d.species.slice(0, slots).map(([k, lv]) => { const [sym, nm, type, no] = LANG[k];
      return `<li class="pocket" data-type="${type}"><span class="no">nº ${String(no).padStart(3, '0')}</span><span class="sym" aria-hidden="true">${sym}</span><span class="nm">${nm}</span>
        <span class="lv"><span>${LEVELS[lv - 1]}</span><span aria-label="nível ${lv} de 6">${Array.from({ length: 6 }, (_, i) => `<i${i < lv ? ' class="f"' : ''}></i>`).join('')}</span></span></li>`; });
    const empty = Array.from({ length: slots - found.length }, () => '<li class="pocket empty"><span class="no">nº ???</span><span class="sym" aria-hidden="true">??</span><span class="nm">Ainda não descoberta</span></li>');
    document.getElementById('pockets').innerHTML = found.join('') + empty.join('');
  }

  const rivalList = document.getElementById('rival-list'), dialog = document.getElementById('dialog');
  const nextBtn = document.getElementById('next'), skipBtn = document.getElementById('skip');
  const ORD = ['Primeira', 'Segunda', 'Terceira', 'Quarta', 'Quinta', 'Sexta'];
  let rival = 'davi-lambda', step = 0, res;
  function battle(a, b) {
    const advA = beats(a.type, b.type), advB = beats(b.type, a.type);
    let sa = 0, sb = 0;
    const rounds = STATS.map((name, i) => {
      const ea = a.stats[i] * (advA ? 1.15 : 1), eb = b.stats[i] * (advB ? 1.15 : 1); sa += ea; sb += eb;
      return { i, name, a: a.stats[i], b: b.stats[i], ea, eb, w: Math.abs(ea - eb) < 1 ? null : ea > eb ? 'a' : 'b', margin: Math.abs(ea - eb) };
    });
    const wa = rounds.filter(r => r.w === 'a').length, wb = rounds.filter(r => r.w === 'b').length;
    let winner = wa > wb ? 'a' : wb > wa ? 'b' : null, by = 'rodadas';
    if (!winner) { if (Math.abs(sa - sb) >= 0.005) { winner = sa > sb ? 'a' : 'b'; by = 'soma'; } else if (a.XP !== b.XP) { winner = a.XP > b.XP ? 'a' : 'b'; by = 'xp'; } else by = 'empate-tecnico'; }
    return { a, b, rounds, wa, wb, winner, by, adv: advA ? 'a' : advB ? 'b' : null };
  }
  const pvBar = lost => `<div class="pv"><p class="pv-label"><span>PV</span><span>${6 - lost}/6</span></p><div class="pv-bar" aria-hidden="true">${Array.from({ length: 6 }, (_, k) => `<i${k >= 6 - lost ? ' class="lost"' : ''}></i>`).join('')}</div></div>`;
  function renderBattle() {
    const a = byLogin[current]; if (rival === current) rival = DECK.find(d => d.login !== current).login;
    const b = byLogin[rival]; res = battle(a, b);
    document.getElementById('hero-name').textContent = a.login;
    document.getElementById('col-a').textContent = a.login.split('-')[0]; document.getElementById('col-b').textContent = b.login.split('-')[0];
    rivalList.innerHTML = DECK.filter(d => d.login !== current).map(d => `<button type="button" role="radio" aria-checked="${d.login === rival}" data-login="${d.login}">${d.login}</button>`).join('');
    ['a', 'b'].forEach(k => { const f = document.getElementById(`fighter-${k}`); f.dataset.type = res[k].type; f.innerHTML = miniHTML(res[k]) + '<div class="pv-slot"></div>'; });
    playTo(step, false);
  }
  function playTo(n, animate = true) {
    step = n; const { a, b, rounds } = res; const done = rounds.slice(0, n);
    const lostA = done.filter(r => r.w === 'b').length, lostB = done.filter(r => r.w === 'a').length;
    const fa = document.getElementById('fighter-a'), fb = document.getElementById('fighter-b');
    fa.querySelector('.pv-slot').innerHTML = pvBar(lostA); fb.querySelector('.pv-slot').innerHTML = pvBar(lostB);
    [fa, fb].forEach(f => { f.classList.remove('hit', 'win', 'lose'); f.querySelector('.win-tag')?.remove(); f.querySelector('.sweep')?.remove(); });
    const cell = (r, k) => { if (r.i >= n) return '<td class="num l">–</td>';
      const v = k === 'a' ? r.ea : r.eb; const cls = r.w === k ? 'w' : 'l'; return `<td class="num ${cls}">${one(v)}</td>`; };
    document.getElementById('rounds').innerHTML = rounds.map(r => `<tr${r.i === n - 1 ? ' class="now"' : ''}><td>${r.name}</td>${cell(r, 'a')}${cell(r, 'b')}</tr>`).join('');
    const adv = res.adv && res[res.adv], other = res.adv && res[res.adv === 'a' ? 'b' : 'a'];
    const advTxt = adv ? `Vantagem de tipo para @${adv.login}: ${adv.type} vence ${other.type}, ${FLAVOR[adv.type]}.` : 'Nenhum dos dois tem vantagem de tipo.';
    if (n === 0) dialog.textContent = `@${a.login} desafiou @${b.login}! ${advTxt}`;
    else {
      const r = rounds[n - 1];
      if (!r.w) dialog.textContent = `${ORD[n - 1]} rodada, ${r.name}: empate. Ninguém perde PV.`;
      else {
        const w = r.w === 'a' ? a : b, l = r.w === 'a' ? b : a;
        const kind = r.margin < 5 ? 'Foi por um fio.' : r.margin <= 20 ? 'Acertou em cheio!' : 'Golpe crítico!';
        dialog.textContent = `${ORD[n - 1]} rodada, ${r.name}: @${w.login} usou ${MOVES[r.i][0]}! ${one(r.w === 'a' ? r.ea : r.eb)} contra ${one(r.w === 'a' ? r.eb : r.ea)}. ${kind} @${l.login} perde 1 PV.`;
        if (animate && !reduced) { const f = r.w === 'a' ? fb : fa; void f.offsetWidth; f.classList.add('hit'); }
      }
    }
    const finished = n >= 6;
    document.getElementById('score').textContent = `${lostB} a ${lostA}`;
    if (finished) {
      const by = { rodadas: 'nas rodadas', soma: 'no desempate pela soma dos stats', xp: 'no desempate por xp' }[res.by];
      const w = res.winner && res[res.winner], l = res.winner && res[res.winner === 'a' ? 'b' : 'a'];
      dialog.textContent = w ? `@${w.login} vence ${by}! @${l.login} guarda a carta para a revanche.` : 'Empate técnico! As duas cartas voltam para o deck.';
      if (w) {
        const fw = res.winner === 'a' ? fa : fb, fl = res.winner === 'a' ? fb : fa;
        fw.classList.add('win'); fl.classList.add('lose');
        const score = res.winner === 'a' ? `${res.wa} a ${res.wb}` : `${res.wb} a ${res.wa}`;
        fw.insertAdjacentHTML('afterbegin', `<span class="tag win-tag">vencedora, ${res.by === 'rodadas' ? score : 'no desempate'}</span>`);
        if (animate && !reduced) fw.querySelector('.mini').insertAdjacentHTML('beforeend', '<span class="sweep" aria-hidden="true"></span>');
      }
      document.getElementById('verdict').textContent = `Rodadas vencidas por @${a.login} e @${b.login}. ${advTxt} Inverter os dois devs inverte o resultado.`;
    } else document.getElementById('verdict').textContent = n === 0 ? `Rodadas vencidas por @${a.login} e @${b.login}. ${advTxt}` : `Rodadas vencidas por @${a.login} e @${b.login} até agora`;
    nextBtn.lastChild.textContent = finished ? 'Recomeçar a batalha' : n === 0 ? 'Começar a batalha' : 'Próxima rodada';
    skipBtn.disabled = finished;
  }
  nextBtn.addEventListener('click', () => playTo(step >= 6 ? 0 : step + 1));
  skipBtn.addEventListener('click', () => playTo(6));
  rivalList.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { rival = b.dataset.login; step = 0; renderBattle(); } });

  const bruno = byLogin['bruno-oss'];
  const EVO = { bit: { si: 0, xp: 320, ovr: 18, rar: 'comum' }, kilobyte: { si: 2, xp: 3100, ovr: 41, rar: 'comum' }, megabyte: { si: 3, xp: 12400, ovr: 63, rar: 'rara' }, gigabyte: { si: 4, xp: 41800, ovr: bruno.ovr, rar: bruno.rar } };
  document.querySelectorAll('.evo-card').forEach(el => { el.innerHTML = miniHTML(bruno, EVO[el.dataset.stage]); });

  (function xpChart() {
    const fig = document.getElementById('xp-fig'), svg = document.getElementById('xp');
    const XP = [[2015, 320], [2016, 1500], [2017, 3100], [2018, 5800], [2019, 8900], [2020, 12400], [2021, 16800], [2022, 21900], [2023, 27400], [2024, 32600], [2025, 37300], [2026, 41800]];
    const TH = [['byte', 500], ['kilobyte', 2500], ['megabyte', 10000], ['gigabyte', 30000]];
    const MARKS = [[2017, 'virou kilobyte em 2017'], [2020, 'virou megabyte em 2020'], [2024, 'virou gigabyte em 2024'], [2026, 'hoje, 41.800 xp']];
    const draw = () => {
      const W = fig.clientWidth, H = fig.clientHeight, small = W < 600;
      const L = small ? 72 : 120, R = small ? 16 : 32, T = 24, B = 32;
      const x = yr => L + (yr - 2015) / 11 * (W - L - R);
      const lo = Math.log(100), hi = Math.log(60000), y = v => T + (1 - (Math.log(v) - lo) / (hi - lo)) * (H - T - B);
      const pts = XP.map(([a, v]) => [x(a), y(v)]);
      let d = `M${pts[0][0]},${pts[0][1]}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
        d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
      }
      const grid = TH.map(([n, v]) => `<line class="th" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="thl" x="${L - 12}" y="${y(v) + 4}" text-anchor="end">${small ? n : `${n} ${fmt(v)}`}</text>`).join('');
      const years = XP.filter(([a]) => !small || (a - 2015) % 3 === 0 || a === 2026).map(([a]) => `<text class="yl" x="${x(a)}" y="${H - 8}" text-anchor="middle">${a}</text>`).join('');
      const marks = (small ? MARKS.slice(3) : MARKS);
      const dots = marks.map(([a]) => { const [px, py] = pts[a - 2015]; return `<line class="ml" x1="${px}" y1="${py}" x2="${px - 12}" y2="${py - 24}"/><rect class="md" x="${px - 3}" y="${py - 3}" width="6" height="6"/>`; }).join('');
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = `${grid}<path class="xl" d="${d}"/>${dots}${years}`;
      fig.querySelectorAll('.tag').forEach(t => t.remove());
      fig.insertAdjacentHTML('beforeend', marks.map(([a, t]) => { const [px, py] = pts[a - 2015]; return `<span class="tag" style="left:${px - 12}px;top:${py - 24}px">${t}</span>`; }).join(''));
    };
    const ro = new ResizeObserver(draw); ro.observe(fig); cleanups.push(() => ro.disconnect());
  })();

  const state = { action: true, lang: false, theme: true, compact: false };
  const snippet = document.getElementById('snippet');
  function renderSnippet() {
    const q = []; if (state.theme) q.push('theme=light'); if (state.lang) q.push('lang=en'); if (state.compact) q.push('layout=compact');
    const qs = q.length ? `?${q.join('&')}` : ''; const alt = `Carta devdeck de @${current}`;
    snippet.textContent = state.action
      ? `![${alt}](./.github/devdeck/card.png)\n\n# .github/workflows/devdeck.yml\non:\n  schedule:\n    - cron: "17 6 * * *"\n  workflow_dispatch:\npermissions:\n  contents: write\njobs:\n  update:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - run: |\n          mkdir -p .github/devdeck\n          curl -fsSL --retry 3 -o .github/devdeck/card.png \\\n            "https://devdeck.example/card/${current}.png${qs}"\n      - run: |\n          git add .github/devdeck/card.png\n          git diff --cached --quiet && exit 0\n          git commit -m "chore: atualiza a carta devdeck"\n          git push`
      : `![${alt}](https://devdeck.example/card/${current}.svg${qs})`;
  }
  document.getElementById('bands').addEventListener('click', e => {
    const sw = e.target.closest('.switch'); if (!sw) return;
    const opt = sw.closest('.opt'); const on = sw.getAttribute('aria-checked') !== 'true';
    sw.setAttribute('aria-checked', String(on)); opt.classList.toggle('on', on); state[opt.dataset.key] = on; renderSnippet();
  });
  document.getElementById('copy').addEventListener('click', async e => {
    const btn = e.currentTarget;
    const label = btn.lastChild, use = btn.querySelector('use');
    try { await navigator.clipboard.writeText(snippet.textContent); label.textContent = 'Copiado'; use.setAttribute('href', '#i-check'); } catch { label.textContent = 'Selecione e copie'; }
    setTimeout(() => { label.textContent = 'Copiar'; use.setAttribute('href', '#i-copy'); }, 2000);
  });

  const drawer = document.getElementById('drawer');
  drawer.addEventListener('toggle', e => { if (e.target.open) drawer.querySelectorAll('details[open]').forEach(d => { if (d !== e.target) d.open = false; }); }, true);

  document.querySelector('.nav-menu')?.addEventListener('click', e => { if (e.target.closest('a')) e.currentTarget.removeAttribute('open'); });

  show(current);

    const appWrap = document.querySelector('.app-wrap');
    if (appWrap && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      appWrap.classList.add('will-reveal');
      const io = new IntersectionObserver(([e]) => {
        if (e.isIntersecting) { appWrap.classList.add('is-in'); io.disconnect(); }
      }, { threshold: 0.2 });
      io.observe(appWrap);
      cleanups.push(() => io.disconnect());
    }
  } finally {
    EventTarget.prototype.addEventListener = original;
  }
  return () => {
    ac.abort();
    cleanups.forEach((f) => f());
  };
}
