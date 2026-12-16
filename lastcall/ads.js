/* Last Call: one small Google AdSense banner, at the end of each screen's content.
   It sits below the content with space above the bottom tab bar (not pinned to the tabs),
   so it can't be mistaken for, or tapped by accident instead of, the app's buttons.
   Off unless config.js has a publisher ID and slot, the page is on https on one of the listed
   addresses, and (by default) it's open in a browser tab rather than the installed Home Screen app. */
(function(){
  'use strict';
  var C=window.LASTCALL_ADS||{};
  var client=String(C.client||'').trim(), slot=String(C.slot||'').trim();
  if(!/^ca-pub-\d{10,20}$/.test(client)||!/^\d{6,12}$/.test(slot))return;
  if(location.protocol!=='https:')return;
  if(Array.isArray(C.hosts)&&C.hosts.length&&C.hosts.indexOf(location.hostname.replace(/^www\./,''))<0)return;
  var standalone=navigator.standalone===true||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches);
  if(standalone&&!C.showInInstalledApp)return;

  function start(){
    var app=document.getElementById('app'); if(!app||document.getElementById('adbar'))return;
    var wide=Math.min(innerWidth,screen.width||innerWidth)>=768, w=wide?728:320, h=wide?90:50;
    var css=document.createElement('style');
    css.textContent='#adbar{display:flex;flex-direction:column;align-items:center;margin:28px auto 32px;padding:0 8px;max-width:100%;overflow:hidden}'+
      '#adbar .adlbl{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--mut);margin:0 0 4px}'+
      '#adbar ins{max-width:100%}';
    document.head.appendChild(css);
    var box=document.createElement('aside'); box.id='adbar'; box.setAttribute('aria-label','Advertisement');
    box.innerHTML='<p class="adlbl">Advertisement</p><ins class="adsbygoogle" style="display:inline-block;width:'+w+'px;height:'+h+'px" data-ad-client="'+client+'" data-ad-slot="'+slot+'"></ins>';
    app.parentNode.insertBefore(box,app.nextSibling);   /* outside #app, so screen changes never reload the ad */
    var ins=box.querySelector('ins');
    try{new MutationObserver(function(){if(ins.getAttribute('data-ad-status')==='unfilled')box.hidden=true})
      .observe(ins,{attributes:true,attributeFilter:['data-ad-status']})}catch(e){}
    var s=document.createElement('script'); s.async=true; s.crossOrigin='anonymous';
    s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+encodeURIComponent(client);
    s.onerror=function(){box.hidden=true};               /* offline or blocked: no empty gap */
    document.head.appendChild(s);
    try{(window.adsbygoogle=window.adsbygoogle||[]).push({})}catch(e){box.hidden=true}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
