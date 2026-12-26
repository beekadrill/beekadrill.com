/* Last Call: small "Donate" button pinned to the top-right corner (website version).
   Tapping it explains the app is free and links to Venmo / Cash App. */
(function(){
  'use strict';
  var VENMO='beekadrill', CASHAPP='beekadrill';
  var venmoUrl='https://venmo.com/u/'+encodeURIComponent(VENMO);
  var cashUrl='https://cash.app/$'+encodeURIComponent(CASHAPP);
  var heart='<svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16"><path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.1C.9 8.6 3 5 6.6 5c2.1 0 3.6 1.2 4.4 2.5h2C13.8 6.2 15.3 5 17.4 5 21 5 23.1 8.6 21.6 11.9 19.5 16.4 12 21 12 21z"/></svg>';

  var css=document.createElement('style');
  css.textContent=
  '#donateBtn{position:absolute;z-index:9;top:calc(env(safe-area-inset-top,0px) + 6px);'+
    'right:max(16px,4vw,env(safe-area-inset-right,0px),calc((100vw - 620px)/2 + max(4vw,16px)));'+
    'display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:0 13px;border-radius:16px;'+
    'border:1px solid var(--line);background:var(--bg);color:var(--accT);font:inherit;font-size:14px;font-weight:700;cursor:pointer;'+
    'box-shadow:0 1px 4px rgba(0,0,0,.08)}'+
  '#donateBtn:hover{background:var(--acc2)}'+
  '#donateSheet .panel{text-align:left}'+
  '#donateSheet .dh{display:flex;align-items:center;gap:10px;margin:0 0 6px}'+
  '#donateSheet .dh svg{color:var(--accT);width:26px;height:26px;flex:none}'+
  '#donateSheet p{margin:0 0 14px}'+
  '#donateSheet .pay{display:grid;gap:10px;margin:6px 0 10px}'+
  '#donateSheet a.btn{display:flex;align-items:center;justify-content:space-between;text-decoration:none;box-sizing:border-box;padding:0 18px}'+
  '#donateSheet a.btn span{font-weight:600;opacity:.9}';
  document.head.appendChild(css);

  var btn=document.createElement('button');
  btn.id='donateBtn';btn.type='button';btn.setAttribute('aria-haspopup','dialog');
  btn.innerHTML=heart+'Donate';
  document.body.appendChild(btn);

  var sheet=document.createElement('div');
  sheet.className='sheet';sheet.id='donateSheet';sheet.hidden=true;
  sheet.innerHTML='<div class="panel" role="dialog" aria-modal="true" aria-labelledby="donateTitle">'+
    '<div class="dh">'+heart.replace('width="16" height="16"','')+'<h2 id="donateTitle" tabindex="-1" style="margin:0;outline:none">Support Last Call</h2></div>'+
    '<p>Last Call is free to use. If it makes your nights a little easier, donations are always welcome and help keep it going. Thank you!</p>'+
    '<div class="pay">'+
      '<a class="btn" href="'+venmoUrl+'" target="_blank" rel="noopener">Venmo <span>@'+VENMO+'</span></a>'+
      '<a class="btn" href="'+cashUrl+'" target="_blank" rel="noopener">Cash App <span>$'+CASHAPP+'</span></a>'+
    '</div>'+
    '<p class="muted" style="margin:0 0 12px">Opens Venmo or Cash App. Donations are completely optional and never required to use Last Call.</p>'+
    '<p style="margin:4px 0 8px">Can\'t donate? Telling a coworker helps just as much.</p>'+
    '<button class="btn ghost" id="donateShare" type="button" style="margin-bottom:10px">Share Last Call</button>'+
    '<button class="btn ghost" id="donateClose" type="button">Maybe later</button></div>';
  document.body.appendChild(sheet);

  var lastFocus=null;
  function open(){lastFocus=document.activeElement;sheet.hidden=false;btn.setAttribute('aria-expanded','true');
    var t=document.getElementById('donateTitle');try{t.focus({preventScroll:true})}catch(e){}}
  function close(){sheet.hidden=true;btn.setAttribute('aria-expanded','false');if(lastFocus&&lastFocus.focus)lastFocus.focus()}
  btn.onclick=open;
  document.getElementById('donateClose').onclick=close;
  document.getElementById('donateShare').onclick=function(){close();
    var t="I use Last Call to keep track of my tips, bills and shifts. It's free and private.";
    if(window.lcShare){window.lcShare('help',{text:t});return}
    var full=t+'\n\nTrack your tips free with Last Call: https://beekadrill.com/lastcall/s/help/';
    if(navigator.share){navigator.share({title:'Last Call',text:full}).catch(function(){})}else if(navigator.clipboard){navigator.clipboard.writeText(full)}};
  sheet.addEventListener('click',function(e){if(e.target===sheet)close()});      /* tap outside closes */
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!sheet.hidden)close()});
})();
