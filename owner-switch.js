/* Site owner's "don't count me" switch. Tapping the page's title five times quickly sets (or clears) the mark that
   Rampify's tracker reads to leave the owner's own visits out: localStorage "rampify_owner". It's needed because apps on
   an iPhone Home Screen each keep their own storage and have no address bar for ?rampify_owner=true.
   Use: <script defer src="/owner-switch.js" data-title="CSS selector of the title"></script> */
(function(){
  'use strict';
  var me=document.currentScript,el=document.querySelector(me&&me.getAttribute('data-title')||'h1');
  if(!el)return;
  var K='rampify_owner',taps=[],note,timer;
  el.style.pointerEvents='auto';   /* Beeka's NYE lets taps pass through its title */
  el.style.touchAction='manipulation';   /* quick taps shouldn't zoom the page */
  function say(t){
    if(!note){
      note=document.createElement('div');note.setAttribute('role','status');
      note.style.cssText='position:fixed;left:16px;right:16px;bottom:calc(96px + env(safe-area-inset-bottom,0px));margin:0 auto;max-width:360px;box-sizing:border-box;padding:14px 18px;border-radius:14px;background:#1d1d1f;color:#fff;font:600 15px/1.4 system-ui,sans-serif;text-align:center;z-index:99999;box-shadow:0 6px 24px rgba(0,0,0,.3)';
      document.body.appendChild(note);
    }
    note.textContent=t;note.hidden=false;clearTimeout(timer);timer=setTimeout(function(){note.hidden=true},6000);
  }
  el.addEventListener('click',function(){
    var now=Date.now();
    taps=taps.filter(function(t){return now-t<3000});taps.push(now);
    if(taps.length<5)return;
    taps=[];
    try{
      var on=localStorage.getItem(K)==='true';
      if(on)localStorage.removeItem(K);else localStorage.setItem(K,'true');
      if((localStorage.getItem(K)==='true')===on)throw 0;
      say(on?'Your visits here are counted again.':'Done. From the next time you open this, your visits won’t be counted.');
    }catch(e){say('This browser wouldn’t save the setting.')}
  });
})();
