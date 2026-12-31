document.querySelectorAll('.tile').forEach(t=>{
  const id=t.dataset.id;
  const img=new Image(); img.alt=''; img.loading='lazy';
  img.src=t.dataset.img||'https://i.ytimg.com/vi/'+id+'/maxresdefault.jpg';
  img.onload=()=>{ if(img.naturalWidth<200) img.src='https://i.ytimg.com/vi/'+id+'/hqdefault.jpg'; };
  img.onerror=()=>{ img.src='https://i.ytimg.com/vi/'+id+'/hqdefault.jpg'; };
  if(t.dataset.pos) img.style.objectPosition=t.dataset.pos;
  t.prepend(img);
  const pl=document.createElement('span'); pl.className='play'; pl.textContent='▶ Play'; t.appendChild(pl);
  if(t.href) return; // opens its own page
  t.addEventListener('click',()=>{t.innerHTML='<iframe src="https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>'},{once:true});
});
function setLang(l){
  document.documentElement.lang=l;
  document.querySelectorAll('.lang button').forEach(b=>b.classList.toggle('on',b.dataset.l===l));
  const d=document.documentElement.dataset;
  document.title=(l==='en'?d.titleEn:d.titleSl)||(l==='en'?'Igor Matijević · Film, architecture, design':'Igor Matijević · Film, arhitektura, design');
  try{localStorage.setItem('lang',l)}catch(e){}
}
document.querySelectorAll('.lang button').forEach(b=>b.onclick=()=>setLang(b.dataset.l));
let l='sl';try{l=localStorage.getItem('lang')||((navigator.language||'').startsWith('sl')?'sl':'en')}catch(e){}
setLang(l);

// links to a video on YouTube or Vimeo play here, in a player over the page (data-out: the owner allows it only there)
(() => {
  const src = href => {
    const y = href.match(/youtube\.com\/watch\?v=([\w-]{11})/), v = href.match(/vimeo\.com\/(\d+)$/);
    if (y) return 'https://www.youtube-nocookie.com/embed/' + y[1] + '?autoplay=1&rel=0&playsinline=1';
    if (v) return 'https://player.vimeo.com/video/' + v[1] + '?autoplay=1&dnt=1';
  };
  let box, stage, name;
  const make = () => {
    box = document.createElement('dialog'); box.className = 'lightbox filmbox';
    const close = document.createElement('button');
    close.type = 'button'; close.className = 'arrow close'; close.textContent = '×'; close.setAttribute('aria-label', 'Zapri / Close');
    stage = document.createElement('div'); stage.className = 'filmbox-stage';
    name = document.createElement('p');
    box.append(close, stage, name); document.body.append(box);
    close.onclick = () => box.close();
    box.addEventListener('click', e => { if (e.target === box || e.target === stage) box.close(); });
    box.addEventListener('close', () => { if (!box.open) stage.replaceChildren(); }); // stops the sound
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || a.dataset.out !== undefined || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const url = src(a.href);
    if (!url || !window.HTMLDialogElement) return;
    e.preventDefault();
    if (!box) make();
    const c = a.closest('figcaption, .lightbox-bar p');
    if (c) { name.innerHTML = c.innerHTML; name.querySelectorAll('a').forEach(x => x.remove()); }
    else {
      const h = a.closest('.project')?.querySelector('h1, h2, h3'), i = a.querySelector('img');
      if (h) name.innerHTML = h.innerHTML; else if (i) name.textContent = i.alt; else name.innerHTML = a.innerHTML;
    }
    const f = document.createElement('iframe');
    f.src = url; f.title = name.innerText.trim(); f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    stage.replaceChildren(f);
    box.showModal();
  });
})();

// home: still pictures change by themselves; the small lines jump to one, the button stops and starts them
(() => {
  const nav = document.querySelector('.hero-nav'); if (!nav) return;
  const SECONDS = 5, slides = [...document.querySelectorAll('.hero-slide')];
  let at = 0, timer = 0, held = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const go = n => {
    const old = slides[at]; at = (n + slides.length) % slides.length;
    slides.forEach((s, i) => { s.classList.toggle('on', i === at); s.classList.toggle('was', s === old && i !== at); s.tabIndex = i === at ? 0 : -1; });
    lines.forEach((l, i) => l.setAttribute('aria-current', i === at));
    slides[(at + 1) % slides.length].querySelector('img').loading = 'eager';
    wait();
  };
  const wait = () => { clearTimeout(timer); if (!held && !document.hidden) timer = setTimeout(() => go(at + 1), SECONDS * 1000); };
  const lines = slides.map((s, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.append(document.createElement('i'));
    b.setAttribute('aria-label', (i + 1) + ' / ' + slides.length); b.onclick = () => go(i); nav.append(b); return b;
  });
  const hold = document.createElement('button'); hold.type = 'button'; hold.className = 'hold';
  const mark = () => { hold.textContent = held ? '▶' : '❚❚'; hold.setAttribute('aria-label', held ? 'Predvajaj / Play' : 'Ustavi / Pause'); };
  hold.onclick = () => { held = !held; mark(); held ? clearTimeout(timer) : go(at + 1); };
  nav.append(hold); mark();
  // swipe on a phone
  const box = document.querySelector('.hero-slides'); let x = null;
  box.addEventListener('touchstart', e => x = e.touches[0].clientX, { passive: true });
  box.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x; if (Math.abs(d) > 45) go(at + (d < 0 ? 1 : -1)); }, { passive: true });
  document.addEventListener('visibilitychange', wait);
  go(0);
})();
