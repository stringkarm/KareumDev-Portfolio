/* KAREUMDEV — Monochrome Studio interactions */
(function () {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const mouse = { x: innerWidth / 2, y: innerHeight / 3, on: false };

  /* ── Cursor, spotlight, click ripple ── */
  const cursor = $('#cursor'), spot = $('#spot');
  const cpos = { x: mouse.x, y: mouse.y };
  addEventListener('mousemove', (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true;
    spot.style.setProperty('--cx', e.clientX + 'px'); spot.style.setProperty('--cy', e.clientY + 'px');
    if (fine) cursor.style.opacity = 1;
  }, { passive: true });
  document.addEventListener('mouseleave', () => { mouse.on = false; cursor.style.opacity = 0; });
  if (fine) {
    (function loop() {
      cpos.x += (mouse.x - cpos.x) * 0.2; cpos.y += (mouse.y - cpos.y) * 0.2;
      cursor.style.transform = `translate(${cpos.x}px,${cpos.y}px)`;
      requestAnimationFrame(loop);
    })();
    document.addEventListener('mouseover', (e) => cursor.classList.toggle('big', !!e.target.closest('a, button, .design-img, .twin-slide, input, textarea')));
    addEventListener('mousedown', () => cursor.classList.add('press'));
    addEventListener('mouseup', () => cursor.classList.remove('press'));
  }
  if (!reduce) {
    addEventListener('click', (e) => {
      const r = document.createElement('div');
      r.className = 'ripple';
      r.style.cssText = `left:${e.clientX - 8}px;top:${e.clientY - 8}px;width:16px;height:16px`;
      document.body.appendChild(r);
      r.animate([{ transform: 'scale(1)', opacity: .9 }, { transform: 'scale(6)', opacity: 0 }], { duration: 700, easing: 'ease-out' }).onfinish = () => r.remove();
    });
  }

  /* ── Interactive dot grid (dots swell near cursor, ripple on click) ── */
  const cv = $('#dots');
  if (cv && !reduce) {
    const ctx = cv.getContext('2d');
    const GAP = 30;
    let W, H, waves = [];
    const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
    size(); addEventListener('resize', size);
    addEventListener('click', (e) => waves.push({ x: e.clientX, y: e.clientY, r: 0 }));
    (function draw() {
      ctx.clearRect(0, 0, W, H);
      waves.forEach((w) => (w.r += 7));
      waves = waves.filter((w) => w.r < 700);
      for (let x = GAP / 2; x < W; x += GAP) {
        for (let y = GAP / 2; y < H; y += GAP) {
          let a = 0.1, s = 1;
          if (mouse.on) {
            const d = Math.hypot(x - mouse.x, y - mouse.y);
            if (d < 170) { const k = 1 - d / 170; a += k * 0.55; s += k * 1.6; }
          }
          for (const w of waves) {
            const d = Math.abs(Math.hypot(x - w.x, y - w.y) - w.r);
            if (d < 40) { const k = 1 - d / 40; a += k * 0.5 * (1 - w.r / 700); s += k * 1.8; }
          }
          ctx.fillStyle = `rgba(255,255,255,${Math.min(1, a)})`;
          ctx.beginPath(); ctx.arc(x, y, s, 0, 6.283); ctx.fill();
        }
      }
      requestAnimationFrame(draw);
    })();
  }

  /* ── Typed intro line ── */
  const typed = $('#typed');
  if (typed) {
    const lines = ['Graphic Designer', 'Software Developer', 'UI / UX Designer', '3D Web Builder'];
    let li = 0, ci = 0, del = false;
    (function tick() {
      const w = lines[li];
      ci += del ? -1 : 1;
      typed.textContent = w.slice(0, ci);
      let d = del ? 40 : 80;
      if (!del && ci === w.length) { del = true; d = 1600; }
      else if (del && ci === 0) { del = false; li = (li + 1) % lines.length; d = 300; }
      setTimeout(tick, reduce ? 99999 : d);
    })();
    if (reduce) typed.textContent = lines[0];
  }

  /* ── Clock ── */
  const clock = $('#clock');
  const tickClock = () => { clock.textContent = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Manila', hour12: false }); };
  tickClock(); setInterval(tickClock, 1000);

  /* ── Scroll: progress, spy ── */
  const progress = $('#progress');
  const links = $$('#sideNav a');
  const sections = links.map((a) => $(a.getAttribute('href')));
  function onScroll() {
    progress.style.width = Math.min(100, (scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)) * 100) + '%';
    let cur = 0;
    sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * 0.4) cur = i; });
    links.forEach((a, i) => a.classList.toggle('active', i === cur));
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ── Reveal + count ── */
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      setTimeout(() => el.classList.add('show'), Number(el.dataset.d) || 0);
      $$('[data-count]', el.matches('[data-count]') ? el.parentNode : el).forEach(count);
      if (el.matches('.cell-stat')) { const s = $('[data-count]', el); if (s) count(s); }
      io.unobserve(el);
    });
  }, { threshold: 0.12 });
  $$('.reveal').forEach((el, i) => { el.dataset.d = (i % 3) * 80; io.observe(el); });
  function count(el) {
    if (el.dataset.done) return; el.dataset.done = 1;
    const to = +el.dataset.count, t0 = performance.now();
    (function step(n) { const k = Math.min(1, (n - t0) / 1200); el.textContent = Math.round((1 - Math.pow(1 - k, 3)) * to); if (k < 1) requestAnimationFrame(step); })(t0);
  }

  /* ── Spotlight + tilt on cards ── */
  $$('.spot-card').forEach((c) => {
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', e.clientX - r.left + 'px'); c.style.setProperty('--my', e.clientY - r.top + 'px');
      if (fine && !reduce && (c.matches('.card, .skill, .design'))) {
        const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        c.style.transform = `perspective(900px) rotateX(${-py * 5}deg) rotateY(${px * 6}deg) translateY(-3px)`;
      }
    });
    c.addEventListener('pointerleave', () => { c.style.transform = ''; });
  });

  /* ID card tilt */
  const id = $('#idCard');
  if (id && fine && !reduce) {
    id.addEventListener('pointermove', (e) => {
      const r = id.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      id.style.transform = `perspective(800px) rotateX(${-py * 10}deg) rotateY(${px * 12}deg)`;
    });
    id.addEventListener('pointerleave', () => { id.style.transform = ''; });
  }

  /* ── Magnetic ── */
  if (fine && !reduce) $$('.magnetic').forEach((b) => {
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); b.style.transition = 'transform .1s'; b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px,${(e.clientY - r.top - r.height / 2) * 0.3}px)`; });
    b.addEventListener('pointerleave', () => { b.style.transition = 'transform .5s cubic-bezier(.22,1.5,.36,1)'; b.style.transform = ''; });
  });

  /* ── Project filters ── */
  const cards = $$('#cards .card'), twin = $('.twin');
  $$('#filters .chip').forEach((chip) => chip.addEventListener('click', () => {
    $$('#filters .chip').forEach((c) => c.classList.toggle('on', c === chip));
    const f = chip.dataset.f;
    [...cards, twin].forEach((el) => {
      const cats = (el.dataset.cat || el.dataset.catTwin || '').split(' ');
      const show = f === 'all' || cats.includes(f);
      el.classList.toggle('hide', !show);
      el.classList.remove('pop'); if (show) { void el.offsetWidth; el.classList.add('pop'); }
    });
  }));

  /* ── Twin slideshow ── */
  const slider = $('#twinSlider');
  if (slider) {
    const slides = $$('.twin-slide', slider), counter = $('#twinCounter'), bar = $('#twinProgress'), pp = $('#twinPlayPause');
    let cur = 0, playing = !reduce, hover = false, el = 0, last = Date.now();
    const total = slides.length;
    const show = (i) => { cur = (i + total) % total; slides.forEach((s, k) => s.classList.toggle('active', k === cur)); counter.textContent = `0${cur + 1} / 0${total}`; el = 0; bar.style.width = '0%'; };
    $('#twinNext').addEventListener('click', () => show(cur + 1));
    $('#twinPrev').addEventListener('click', () => show(cur - 1));
    pp.addEventListener('click', () => { playing = !playing; last = Date.now(); pp.innerHTML = playing ? '<i class="fas fa-pause"></i>' : '<i class="fas fa-play"></i>'; });
    slider.addEventListener('mouseenter', () => (hover = true));
    slider.addEventListener('mouseleave', () => { hover = false; last = Date.now(); });
    slider.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1); });
    setInterval(() => { const n = Date.now(), d = n - last; last = n; if (!playing || hover || document.hidden) return; el += d; bar.style.width = Math.min(100, el / 55) + '%'; if (el >= 5500) show(cur + 1); }, 100);
  }

  /* ── Lightbox ── */
  const lb = $('#lightbox'), lbImg = $('#lightboxImg'), lbCap = $('#lightboxCaption');
  const openLb = (src, t) => { lbImg.src = src; lbImg.alt = t || ''; lbCap.innerHTML = t || ''; lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false'); document.body.classList.add('modal-open'); };
  const closeLb = () => { lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); document.body.classList.remove('modal-open'); };
  $$('[data-lightbox-src]').forEach((t) => t.addEventListener('click', () => openLb(t.dataset.lightboxSrc, t.dataset.lightboxTitle)));
  $('#lightboxClose').addEventListener('click', closeLb);
  lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });

  /* ── Command palette (Ctrl/Cmd + K) ── */
  const pal = $('#palette'), palIn = $('#paletteInput'), palList = $('#paletteList');
  const items = [
    { t: 'About', i: 'fa-user', h: '#about', k: 'Section' }, { t: 'Projects', i: 'fa-code', h: '#projects', k: 'Section' },
    { t: 'Designs', i: 'fa-palette', h: '#designs', k: 'Section' }, { t: 'Skills', i: 'fa-layer-group', h: '#skills', k: 'Section' },
    { t: 'Contact', i: 'fa-paper-plane', h: '#contact', k: 'Section' },
    { t: 'Luhmea', i: 'fa-arrow-up-right-from-square', u: 'https://luhmea.vercel.app', k: 'Live site' },
    { t: 'Heartspace', i: 'fa-arrow-up-right-from-square', u: 'https://heartspace-nu.vercel.app', k: 'Live site' },
    { t: 'StockWise', i: 'fa-arrow-up-right-from-square', u: 'https://stockwise-gilt-tau.vercel.app', k: 'Live site' },
    { t: 'CINEMATIC', i: 'fa-arrow-up-right-from-square', u: 'https://cinematic-bice-five.vercel.app', k: 'Live site' },
    { t: 'GitHub', i: 'fa-brands fa-github', u: 'https://github.com/stringkarm', k: 'Link' },
    { t: 'Send an email', i: 'fa-envelope', u: 'mailto:devskareumsupport@gmail.com', k: 'Link' },
  ];
  let shown = items, sel = 0;
  function render() {
    palList.innerHTML = shown.map((it, i) => `<li class="${i === sel ? 'sel' : ''}" data-i="${i}"><i class="fas ${it.i}"></i>${it.t}<small>${it.k}</small></li>`).join('') || '<li>No results</li>';
  }
  function openPal() { pal.classList.add('open'); pal.setAttribute('aria-hidden', 'false'); palIn.value = ''; shown = items; sel = 0; render(); setTimeout(() => palIn.focus(), 30); }
  function closePal() { pal.classList.remove('open'); pal.setAttribute('aria-hidden', 'true'); }
  function run(it) {
    closePal(); if (!it) return;
    if (it.h) $(it.h).scrollIntoView({ behavior: 'smooth' }); else window.open(it.u, it.u.startsWith('mailto') ? '_self' : '_blank', 'noopener');
  }
  $('#openPalette').addEventListener('click', openPal);
  $('#openPalette2').addEventListener('click', openPal);
  pal.addEventListener('click', (e) => { if (e.target === pal) closePal(); });
  palList.addEventListener('click', (e) => { const li = e.target.closest('li[data-i]'); if (li) run(shown[+li.dataset.i]); });
  palList.addEventListener('mousemove', (e) => { const li = e.target.closest('li[data-i]'); if (li && +li.dataset.i !== sel) { sel = +li.dataset.i; render(); } });
  palIn.addEventListener('input', () => { const q = palIn.value.toLowerCase(); shown = items.filter((i) => i.t.toLowerCase().includes(q) || i.k.toLowerCase().includes(q)); sel = 0; render(); });
  palIn.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(1, shown.length); render(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + shown.length) % Math.max(1, shown.length); render(); }
    if (e.key === 'Enter') run(shown[sel]);
  });
  addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.classList.contains('open') ? closePal() : openPal(); }
    if (e.key === 'Escape') { closePal(); closeLb(); }
  });

  /* ── Contact form ── */
  const form = $('#contactForm');
  if (form) {
    const fb = $('#formFeedback'), btn = $('#formSubmitBtn');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('#senderName').value.trim(), email = $('#senderEmail').value.trim(), msg = $('#senderMessage').value.trim();
      fb.classList.remove('success');
      if (!name || !email || !msg) { fb.textContent = 'Please fill in your name, email, and message.'; return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { fb.textContent = 'Please enter a valid email address.'; return; }
      fb.classList.add('success'); fb.textContent = `Thanks, ${name}! Opening your mail app now.`;
      const html = btn.innerHTML; btn.innerHTML = '<i class="fas fa-check"></i> Ready to send'; btn.disabled = true;
      setTimeout(() => { location.href = `mailto:devskareumsupport@gmail.com?subject=${encodeURIComponent('Portfolio Inquiry from ' + name)}&body=${encodeURIComponent(msg + '\n\nFrom: ' + name + ' (' + email + ')')}`; }, 450);
      setTimeout(() => { form.reset(); btn.innerHTML = html; btn.disabled = false; }, 2800);
    });
  }
})();
