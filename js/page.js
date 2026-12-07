// The page around the 3D stairs: scroll progress in slides (0 = start, 1 BUILD, 2 CARE, 3 GROW, 4 top) shared with
// stairs.js through window.SITE, the copy card of the active slide, and the step dots.
// ?embed=1 — inside the Sixshop hero iframe: no own scrolling; the parent posts {type:'mf-progress', p: 0..1}.
(() => {
  const SLIDES = 5;
  const q = new URLSearchParams(location.search);
  const EMBED = q.has('embed') || location.hash === '#embed';   // #embed too: some hosts drop the query string
  const root = document.documentElement;
  if (EMBED) root.classList.add('embed');
  if (q.get('copy') === '0') root.classList.add('nocopy');

  const cards = [...document.querySelectorAll('.card')];
  const dots = [...document.querySelectorAll('.dots button')];
  const cue = document.getElementById('cue');
  const SITE = (window.SITE = { progress: 0, slides: SLIDES, active: -1, embed: EMBED });

  function show() {
    const i = Math.round(SITE.progress);
    if (i === SITE.active) return;
    SITE.active = i;
    cards.forEach((c) => c.classList.toggle('open', Number(c.dataset.i) === i));
    dots.forEach((d) => d.classList.toggle('on', Number(d.dataset.go) === i));
    // the scroll cue stays on every scene (사용자 요청)
  }

  const scroller = document.getElementById('scroller');
  const maxScroll = () => Math.max(1, scroller.offsetHeight - innerHeight);   // the stairs end where the next section begins
  function onScroll() {
    if (EMBED) return;
    const max = maxScroll();
    SITE.progress = Math.min(SLIDES - 1, (scrollY / max) * (SLIDES - 1));
    show();
  }
  const goTo = (i) => {
    if (EMBED) return;
    scrollTo({ top: (i / (SLIDES - 1)) * maxScroll(), behavior: 'smooth' });
  };
  dots.forEach((d) => d.addEventListener('click', () => goTo(Number(d.dataset.go))));
  addEventListener('keydown', (e) => {
    if (EMBED) return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); goTo(Math.min(SLIDES - 1, SITE.active + 1)); }
    if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); goTo(Math.max(0, SITE.active - 1)); }
  });

  // the hero block drives the scene from outside
  addEventListener('message', (e) => {
    const d = e.data;
    if (d && d.type === 'mf-cutT') { SITE.cutT = Math.max(0, Math.min(1, Number(d.t) || 0)); return; }   // the parent took the image
    if (!d || d.type !== 'mf-progress') return;
    const p = Math.max(0, Math.min(1, Number(d.p) || 0));
    SITE.progress = p * (SLIDES - 1);
    show();
  });

  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  const start = q.get('slide');
  if (start !== null) {
    const s = Math.max(0, Math.min(SLIDES - 1, Number(start) || 0));
    if (EMBED) SITE.progress = s; else scrollTo(0, (s / (SLIDES - 1)) * maxScroll());
  }
  onScroll();
  show();

  // ---- the cut-out: the image on the top billboard comes off and flies into the next section's slot -----------------------
  // Each frame the 3D reports the board image's 4 screen corners (SITE.cut.quad). Past the last scene the same image, in HTML,
  // is laid exactly over them (a perspective matrix3d), then its corners travel to the slot as the page scrolls on.
  const cut = document.getElementById('cut'), slot = document.getElementById('slot');
  const CW = 960, CH = 480;
  const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  function solve(A, b) {   // 8×8 Gaussian elimination
    const n = b.length;
    for (let i = 0; i < n; i++) {
      let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
      [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
      for (let r = i + 1; r < n; r++) { const f = A[r][i] / A[i][i]; for (let c = i; c < n; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; }
    }
    const x = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) { let v = b[i]; for (let c = i + 1; c < n; c++) v -= A[i][c] * x[c]; x[i] = v / A[i][i]; }
    return x;
  }
  function quadToCss(q) {   // the 960×600 box → the 4 corners q (TL, TR, BR, BL)
    const src = [[0, 0], [CW, 0], [CW, CH], [0, CH]], A = [], b = [];
    src.forEach(([x, y], k) => { const [u, v] = q[k];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v); });
    const [a, bb, c, d, e, f, g, h] = solve(A, b);
    return `matrix3d(${a},${d},0,${g},${bb},${e},0,${h},0,0,1,0,${c},${f},0,1)`;
  }
  function cutFrame() {
    requestAnimationFrame(cutFrame);
    if (EMBED || !slot || !SITE.cut) return;
    const max = maxScroll();
    // where the pill sits centred on screen, at its landing (narrow) size — from its top, which its own width doesn't move
    const base = parseFloat(getComputedStyle(slot).getPropertyValue('--base')) || 0.5;
    const baseH = slot.parentElement.clientWidth * base / 2;
    const slotTop = slot.getBoundingClientRect().top + scrollY;
    const endY = slotTop - (innerHeight - baseH) / 2;
    // after landing, the pill widens to the content width and its corners settle to 15px (Scroll & Roll)
    const wv = Math.max(0, Math.min(1, (scrollY - endY) / (innerHeight * 0.55))), we = ease(wv);
    slot.style.setProperty('--w', we.toFixed(4));
    const r = slot.getBoundingClientRect();
    slot.style.setProperty('--r', (r.height / 2 + (15 - r.height / 2) * we).toFixed(1) + 'px');
    const t = Math.max(0, Math.min(1, (scrollY - max) / Math.max(1, endY - max)));
    SITE.cutT = t;
    const flying = t > 0 && t < 1;
    slot.classList.toggle('landed', t >= 1);
    cut.style.visibility = flying ? 'visible' : 'hidden';
    if (!flying) return;
    const k = ease(t), lift = Math.sin(Math.PI * Math.min(1, t * 1.6)) * 0.06;   // a small lift as it comes off the board
    const B = [[r.left, r.top], [r.right, r.top], [r.right, r.bottom], [r.left, r.bottom]];
    const A = SITE.cut.quad, cx = (A[0][0] + A[2][0]) / 2, cy = (A[0][1] + A[2][1]) / 2;
    const q = A.map(([x, y], i) => {
      const lx = cx + (x - cx) * (1 + lift), ly = cy + (y - cy) * (1 + lift);
      return [lx + (B[i][0] - lx) * k, ly + (B[i][1] - ly) * k];
    });
    cut.style.transform = quadToCss(q);
    const r0 = 0.2 / 4.6 * CW;   // the board image's rounded corner (CUT.r / CUT.w), in the 960px box
    cut.style.borderRadius = (r0 + (CH / 2 - r0) * k).toFixed(1) + 'px';   // rounded on the board → a pill as it lands
  }
  requestAnimationFrame(cutFrame);

  SITE.ready = () => {
    document.getElementById('loading')?.classList.add('done');
    if (EMBED && window.parent !== window) window.parent.postMessage({ type: 'mf-ready' }, '*');
  };
})();
