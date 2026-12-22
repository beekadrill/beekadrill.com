/* Beekadrill: one small Google AdSense ad on a page. Used by the home page and articles.
   To put an ad on a page, add these two lines where it should go:
     <aside class="site-ad" aria-label="Advertisement"></aside>
     <script src="/site-ads.js" defer></script>
   Keep it away from buttons and links. It takes up no space until Google actually fills it.
   To give a page its own ad unit, add data-slot="1234567890" to the <aside>.
   SLOT is the AdSense ad unit named "Website". To turn these ads off everywhere, empty it. */
(function(){
  'use strict';
  var CLIENT='ca-pub-2496586681205247', SLOT='5117706987';
  var box=document.querySelector('.site-ad');
  if(box&&SLOT&&/^\d{6,12}$/.test(box.getAttribute('data-slot')||''))SLOT=box.getAttribute('data-slot');
  if(!box||!SLOT||location.protocol!=='https:'||location.hostname.replace(/^www\./,'')!=='beekadrill.com')return;
  if(navigator.standalone===true||matchMedia('(display-mode: standalone)').matches)return;

  var css=document.createElement('style');
  css.textContent='.site-ad{height:0;overflow:hidden;text-align:center}'+
    '.site-ad.on{height:auto;margin:56px 0 64px}'+
    '.site-ad p{margin:0 0 6px;font-size:13px;line-height:1.5;color:var(--mut)}';
  document.head.appendChild(css);

  var room=box.clientWidth, size=room>=728?[728,90]:room>=300?[300,250]:[250,250];
  box.innerHTML='<p>Advertisement</p><ins class="adsbygoogle" style="display:inline-block;width:'+size[0]+'px;height:'+size[1]+'px" data-ad-client="'+CLIENT+'" data-ad-slot="'+SLOT+'"></ins>';
  var ins=box.querySelector('ins');
  new MutationObserver(function(){box.classList.toggle('on',ins.getAttribute('data-ad-status')==='filled')})
    .observe(ins,{attributes:true,attributeFilter:['data-ad-status']});

  var s=document.createElement('script'); s.async=true; s.crossOrigin='anonymous';
  s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+CLIENT;
  document.head.appendChild(s);
  (window.adsbygoogle=window.adsbygoogle||[]).push({});
})();
