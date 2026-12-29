document.querySelectorAll('.tile').forEach(t=>{
  const id=t.dataset.id;
  const img=new Image(); img.alt=''; img.loading='lazy';
  img.src=t.dataset.img||'https://i.ytimg.com/vi/'+id+'/maxresdefault.jpg';
  img.onload=()=>{ if(img.naturalWidth<200) img.src='https://i.ytimg.com/vi/'+id+'/hqdefault.jpg'; };
  img.onerror=()=>{ img.src='https://i.ytimg.com/vi/'+id+'/hqdefault.jpg'; };
  t.prepend(img);
  const pl=document.createElement('span'); pl.className='play'; pl.textContent='▶ Play'; t.appendChild(pl);
  if(t.href) return; // opens its own page
  t.addEventListener('click',()=>{t.innerHTML='<iframe src="https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>'},{once:true});
});
function setLang(l){
  document.documentElement.lang=l;
  document.querySelectorAll('.lang button').forEach(b=>b.classList.toggle('on',b.dataset.l===l));
  const d=document.documentElement.dataset;
  document.title=(l==='en'?d.titleEn:d.titleSl)||(l==='en'?'Igor Matijević · Video, editing, film':'Igor Matijević · Video, montaža, film');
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
