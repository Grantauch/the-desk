'use strict';
/* Real photographs only. Never swap a failed archival image for synthetic artwork. */
(() => {
  const $ = (s, root=document) => root.querySelector(s);
  const all = (s, root=document) => Array.from(root.querySelectorAll(s));
  function photowrapper(img) { return img.closest('.archive-tile,.roster-photo-strip figure,.hero-photo,.wide-photo,.spain-photo,.dossier-photo-frame'); }
  function failed(img) {
    img.classList.add('image-unavailable');
    photowrapper(img)?.classList.add('photo-fallback');
    if (img.closest('.archive-tile')) img.closest('.archive-tile').querySelector('.archive-open')?.setAttribute('aria-label','Open the original archival photograph on Wikimedia Commons');
  }
  function loadFailed(ev) {
    const img=ev.target;
    if (!(img instanceof HTMLImageElement) || !img.dataset.source) return;
    if (img.dataset.secondary && img.dataset.retry!=='1') {
      img.dataset.retry='1';
      img.src=img.dataset.secondary;
      return;
    }
    failed(img);
  }
  document.addEventListener('error',loadFailed,true);
  document.addEventListener('load',ev => {
    const img=ev.target;
    if (img instanceof HTMLImageElement && img.dataset.source && img.naturalWidth>0) {
      img.classList.remove('image-unavailable');
      photowrapper(img)?.classList.remove('photo-fallback');
    }
  },true);
  // On locally opened files and intermittently blocked remote hosts, display an honest
  // source link. Replacing a photo with a constructed scene would mislead students.
  all('img[data-source]').forEach(img=>{
    if (img.complete && img.naturalWidth===0) loadFailed({target:img});
  });
  const overlay=document.createElement('div');
  overlay.className='photo-lightbox';
  overlay.hidden=true;
  overlay.setAttribute('role','dialog');
  overlay.setAttribute('aria-modal','true');
  overlay.setAttribute('aria-label','Historical photograph viewer');
  overlay.innerHTML=`<div class="photo-lightbox__panel"><button class="photo-lightbox__close" type="button" aria-label="Close photograph viewer">CLOSE ✕</button><img alt=""/><div class="photo-lightbox__caption"><span></span><a target="_blank" rel="noopener noreferrer">VIEW ORIGINAL &amp; CREDIT ↗</a></div></div>`;
  document.body.append(overlay);
  const panelImg=$('img',overlay), caption=$('.photo-lightbox__caption span',overlay), srcLink=$('.photo-lightbox__caption a',overlay), close=$('.photo-lightbox__close',overlay);
  let focusBefore=null;
  function hide(){overlay.hidden=true;document.body.style.removeProperty('overflow');focusBefore?.focus?.();}
  function show(img, name){
    focusBefore=document.activeElement;
    panelImg.src=img.currentSrc||img.src;
    panelImg.alt=img.alt;
    caption.textContent=name;
    srcLink.href=img.dataset.source;
    overlay.hidden=false;
    document.body.style.overflow='hidden';
    close.focus();
  }
  all('.archive-tile .archive-open').forEach(button=>button.addEventListener('click',()=>{
    const tile=button.closest('.archive-tile'), img=$('img',tile), title=$('figcaption strong',tile)?.textContent||'Archival photograph';
    if(!img?.naturalWidth) { if(img?.dataset.source) window.open(img.dataset.source,'_blank','noopener,noreferrer');return; }
    show(img,title);
  }));
  close.addEventListener('click',hide);
  overlay.addEventListener('click',ev=>{if(ev.target===overlay)hide();});
  document.addEventListener('keydown',ev=>{
    if (overlay.hidden)return;
    if(ev.key==='Escape') {ev.preventDefault();hide();}
    if(ev.key==='Tab') {const ordered=[close,srcLink];const pos=ordered.indexOf(document.activeElement);if(ev.shiftKey&&pos<=0){ev.preventDefault();srcLink.focus();}else if(!ev.shiftKey&&pos===ordered.length-1){ev.preventDefault();close.focus();}}
  });
  all('.archive-gallery').forEach(gallery=>gallery.addEventListener('keydown',e=>{
    if (e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;
    gallery.scrollBy({left:(e.key==='ArrowRight'?1:-1)*Math.min(400,gallery.clientWidth*.85),behavior:'smooth'});
    e.preventDefault();
  }));
})();
