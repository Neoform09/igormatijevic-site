// Design projects: image grid or slideshow (data-view), both open full screen on click.
(() => {
  const SECONDS = 2; // time per picture in the slideshow
  const FADE = 0.8;  // of that, seconds spent fading into the next picture
  const button = (cls, text, label) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = cls; b.textContent = text;
    b.setAttribute('aria-label', label);
    return b;
  };

  // full-screen viewer
  const box = document.createElement('dialog');
  box.className = 'lightbox';
  const close = button('arrow close', '×', 'Zapri / Close');
  const big = new Image();
  const bar = document.createElement('div'); bar.className = 'lightbox-bar';
  const text = document.createElement('p');
  const count = document.createElement('span'); count.className = 'count';
  const back = button('arrow', '←', 'Prejšnja / Previous');
  const fwd = button('arrow', '→', 'Naslednja / Next');
  bar.append(text, count, back, fwd);
  box.append(close, big, bar);
  document.body.append(box);
  let figs = [], at = 0;
  const show = i => {
    at = (i + figs.length) % figs.length;
    const img = figs[at].querySelector('img');
    big.src = img.src; big.alt = img.alt;
    text.innerHTML = figs[at].querySelector('figcaption').innerHTML;
    count.textContent = (at + 1) + ' / ' + figs.length;
  };
  close.onclick = () => box.close();
  back.onclick = () => show(at - 1);
  fwd.onclick = () => show(at + 1);
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
  box.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') show(at - 1);
    if (e.key === 'ArrowRight') show(at + 1);
  });
  let x0 = null;
  box.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  box.addEventListener('touchend', e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) show(at + (dx < 0 ? 1 : -1));
  });

  document.querySelectorAll('.project').forEach(p => {
    const track = p.querySelector('.shots');
    if (!track) return; // the home page shows a project without a slideshow
    const list = [...track.querySelectorAll('figure')];
    list.forEach((f, i) => f.querySelector('.shot').onclick = () => { stop(); figs = list; show(i); box.showModal(); });

    // slideshow controls (hidden by CSS in the image view)
    const nav = document.createElement('div'); nav.className = 'slide-nav';
    const prev = button('arrow', '←', 'Prejšnja / Previous');
    const next = button('arrow', '→', 'Naslednja / Next');
    const num = document.createElement('span'); num.className = 'count';
    const thumbs = document.createElement('div'); thumbs.className = 'thumbs';
    const seconds = +p.dataset.seconds || SECONDS;
    // group photos (data-face="x y", in %): start close on that face, then open to the whole picture
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const open = async i => {
      const img = list[i].querySelector('img');
      if (!img.dataset.face || calm || p.dataset.view !== 'slides') return;
      try { await img.decode(); } catch { return; }
      if (i !== cur) return;
      const [fx, fy] = img.dataset.face.split(' ').map(v => v / 100);
      const W = img.clientWidth, H = img.clientHeight, k = Math.min(W / img.naturalWidth, H / img.naturalHeight);
      const s = Math.max(1.5, W / (img.naturalWidth * k) * 1.02); // tall pictures: start by filling the width
      const at = (box, size, f, to) => { // keep the frame filled
        const o = (box - size) / 2;
        return Math.min(-s * o, Math.max(box - s * (o + size), box * to - s * (o + size * f))) / box * 100;
      };
      const x = at(W, img.naturalWidth * k, fx, .5), y = at(H, img.naturalHeight * k, fy, .42);
      img.getAnimations().forEach(a => a.cancel());
      img.style.transformOrigin = '0 0';
      img.animate([{ transform: `translate(${x}%,${y}%) scale(${s})` }, { transform: 'translate(0%,0%) scale(1)' }],
        { delay: 1100, duration: 2800, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'backwards' });
    };
    let cur = 0;
    const mark = i => {
      cur = i;
      num.textContent = (i + 1) + ' / ' + list.length;
      [...thumbs.children].forEach((t, k) => t.classList.toggle('on', k === i));
    };
    const stage = document.createElement('div'); stage.className = 'stage';
    track.replaceWith(stage); stage.append(track);
    let ghost;
    const go = i => {
      i = (i + list.length) % list.length;
      if (i === cur) return;
      // a copy of the current picture lies on top and fades out over the next one
      if (ghost) ghost.remove();
      const g = ghost = list[cur].cloneNode(true);
      g.classList.add('ghost'); g.inert = true;
      const was = list[cur].querySelector('img');
      if (was.dataset.face) { g.querySelector('img').style.transform = getComputedStyle(was).transform; g.querySelector('img').style.transformOrigin = '0 0'; }
      stage.append(g);
      mark(i);
      track.scrollTo({ left: i * track.clientWidth, behavior: 'instant' });
      open(i);
      g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE * 1000, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => g.remove();
    };

    // plays by itself while on screen; stops when the visitor takes over
    const play = button('arrow play', '', '');
    let playing = true, visible = false, touching = false, tick;
    const run = () => {
      clearInterval(tick);
      play.textContent = playing ? '❚❚' : '▶';
      play.setAttribute('aria-label', playing ? 'Ustavi / Pause' : 'Predvajaj / Play');
      if (!playing || !visible) return;
      tick = setInterval(() => {
        if (p.dataset.view !== 'slides' || touching || document.hidden || document.querySelector('dialog[open]')) return;
        const n = (cur + 1) % list.length;
        if (list[n].querySelector('img').complete) go(n);
      }, seconds * 1000);
    };
    const stop = () => { playing = false; run(); };
    play.onclick = () => { playing = !playing; run(); };
    track.addEventListener('touchstart', () => { touching = true; }, { passive: true });
    ['touchend', 'touchcancel'].forEach(e => track.addEventListener(e, () => { touching = false; }));
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !visible && playing) open(cur);
      visible = e.isIntersecting;
      if (visible) list.forEach(f => { f.querySelector('img').loading = 'eager'; });
      run();
    }, { threshold: .3 }).observe(track);
    list.forEach((f, i) => {
      const t = button('', '', 'Slika / Image ' + (i + 1));
      const im = new Image(); im.alt = ''; im.loading = 'lazy'; im.src = f.querySelector('img').src;
      t.append(im); t.onclick = () => { stop(); go(i); }; thumbs.append(t);
    });
    prev.onclick = () => { stop(); go(cur - 1); };
    next.onclick = () => { stop(); go(cur + 1); };
    let timer;
    track.addEventListener('scroll', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (p.dataset.view !== 'slides') return;
        const i = Math.round(track.scrollLeft / track.clientWidth);
        if (i !== cur) { stop(); mark(i); open(i); } // swiped by hand
      }, 120);
    }, { passive: true });
    nav.append(prev, play, num, thumbs, next);
    stage.after(nav);
    mark(0);
    run();
  });

  // before / after: drag anywhere on the picture, or use the arrow keys
  document.querySelectorAll('.compare').forEach(c => {
    const range = c.querySelector('input');
    let used = false;
    const set = v => { v = Math.max(0, Math.min(100, v)); c.style.setProperty('--x', v + '%'); range.value = v; c.classList.toggle('open', v > 50); };
    const move = e => { const r = c.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); };
    c.addEventListener('pointerdown', e => { used = true; c.setPointerCapture(e.pointerId); move(e); });
    c.addEventListener('pointermove', e => { if (c.hasPointerCapture(e.pointerId)) move(e); });
    range.addEventListener('input', () => { used = true; set(+range.value); });
    // when it first comes into view: show the old design, then slide to the new one and stay there
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return set(100);
      const t0 = performance.now();
      const step = t => {
        const k = (t - t0 - 900) / 2000; // wait 0.9 s, slide for 2 s
        if (used) return;
        if (k >= 1) return set(100);
        set(10 + 90 * (1 - Math.cos(Math.max(0, k) * Math.PI)) / 2);
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, { threshold: .6 });
    seen.observe(c);
  });

  // Binova website: a film plays once (picture, slow zoom out to the laptop, zoom back in),
  // then the header pictures simply go on dissolving. It plays again only after the visitor has been away from it.
  document.querySelectorAll('.dissolve').forEach(box => {
    const STEP = 2000; // ms from one picture to the next, the same as in the film
    const can = box.querySelector('canvas'), c = can.getContext('2d'), film = box.querySelector('video');
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let pics = null, raf = 0, t = 0, last = 0, seen = false, started = false;
    const draw = () => { // two or three pictures are always mixed, so no single one is ever shown on its own
      const n = pics.length, p = t / STEP, i = Math.floor(p), f = p - i;
      let sum = 0;
      [(1 - f) ** 2 / 2, .5 + f - f * f, f * f / 2].forEach((v, q) => {
        sum += v;
        // the same crop as the first and last picture of the film
        if (v) { c.globalAlpha = v / sum; c.drawImage(pics[(i + q) % n], 0, 125, 885, 455, -128.2, -10.1, 1856.4, 955.5); }
      });
    };
    const loop = now => {
      const playing = film.classList.contains('on');
      if (playing) t = film.currentTime * 1000; else t += Math.min(now - (last || now), 100);
      last = now;
      if (!playing || film.duration - film.currentTime < .3) draw();
      raf = requestAnimationFrame(loop);
    };
    const load = async () => {
      const list = [...box.querySelectorAll('.dissolve-src img')].map(s => { const i = new Image(); i.src = s.dataset.src; return i; });
      pics = (await Promise.all(list.map(i => i.decode().then(() => i, () => null)))).filter(Boolean);
      if (pics.length) draw();
    };
    film.addEventListener('playing', () => { film.classList.remove('off'); film.classList.add('on'); });
    film.addEventListener('ended', () => { t = film.duration * 1000; film.classList.remove('on'); film.classList.add('off'); });
    const ready = load();
    new IntersectionObserver(async ([e]) => {
      seen = e.intersectionRatio >= .55;
      if (!e.isIntersecting) { // out of view: rest, and be ready to play again
        cancelAnimationFrame(raf); raf = 0; film.pause(); started = false; return;
      }
      await ready;
      if (!pics.length || calm) return;
      if (!raf) { last = 0; raf = requestAnimationFrame(loop); }
      if (seen && !started) { started = true; film.currentTime = 0; film.play().catch(() => {}); }
    }, { threshold: [0, .55] }).observe(box.querySelector('.cam'));
  });
})();
