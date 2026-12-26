/* Home page, only inside the installed Beekadrill app on iPhone/iPad: a small card slides in at the top, like a game
   achievement, reminding people to open Last Call from its own icon (each Home Screen app keeps its own entries).
   It makes room for itself instead of covering the page. At most once a day; the X turns it off for good. */
(function(){
  'use strict';
  var ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
  if(!ios||navigator.standalone!==true)return;
  var K='beekadrill.lcNote',STAY=9000,seen=null;
  try{seen=localStorage.getItem(K)}catch(e){}
  if(seen==='off'||Date.now()-Number(seen||0)<24*3600e3)return;

  var css=document.createElement('style');
  css.textContent='#lcNote{display:grid;grid-template-rows:0fr;transition:grid-template-rows .45s ease}#lcNote.on{grid-template-rows:1fr}'+
    '#lcNote>div{overflow:hidden;min-height:0}'+
    '#lcNote .card{max-width:520px;margin:12px auto 4px;width:calc(100% - 32px);display:flex;gap:12px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:12px 6px 12px 14px;transform:translateY(-24px);opacity:0;transition:transform .45s ease,opacity .35s ease}'+
    '#lcNote.on .card{transform:none;opacity:1}'+
    '#lcNote img{width:44px;height:44px;border-radius:11px;flex:none}#lcNote p{margin:0;font-size:15px;line-height:1.4;flex:1}'+
    '#lcNote button{flex:none;width:44px;height:44px;border:0;background:none;color:var(--mut);font-size:22px;line-height:1;border-radius:10px}'+
    '@media (prefers-reduced-motion:reduce){#lcNote,#lcNote .card{transition:none}}';
  document.head.appendChild(css);

  var el=document.createElement('div');el.id='lcNote';
  el.innerHTML='<div><div class="card"><img src="/lastcall/icon-120.webp" alt="" width="44" height="44">'+
    '<p role="status"></p><button type="button" aria-label="Don\'t show this again">&times;</button></div></div>';
  document.body.insertBefore(el,document.body.firstChild);
  var timer,gone=false;
  function hide(){
    if(gone)return;gone=true;clearTimeout(timer);
    var h=el.offsetHeight;
    if(window.scrollY>=h){var y=window.scrollY;el.remove();window.scrollTo(0,y-h);return} /* already scrolled past: keep the page still */
    el.classList.remove('on');setTimeout(function(){el.remove()},500);
  }
  el.querySelector('button').onclick=function(){try{localStorage.setItem(K,'off')}catch(e){}hide()};
  setTimeout(function(){
    if(window.scrollY>10){el.remove();return}   /* they've started reading; try again next time */
    try{localStorage.setItem(K,Date.now())}catch(e){}
    el.querySelector('p').textContent='Already have Last Call on your Home Screen? Open it from its own icon so your entries stay in one place.';
    el.classList.add('on');
    timer=setTimeout(hide,STAY);
  },900);
})();
