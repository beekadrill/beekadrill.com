/* Beekadrill site: "Donate" button in the top-right of the page header, like the one in Last Call.
   Tapping it explains how the apps are made and links to Venmo / Cash App.
   Add to any page with: <script src="/donate.js" defer></script> */
(function(){
  'use strict';
  var VENMO='beekadrill', CASHAPP='beekadrill';
  var venmoUrl='https://venmo.com/u/'+encodeURIComponent(VENMO);
  var cashUrl='https://cash.app/$'+encodeURIComponent(CASHAPP);
  var heart='<svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16"><path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.1C.9 8.6 3 5 6.6 5c2.1 0 3.6 1.2 4.4 2.5h2C13.8 6.2 15.3 5 17.4 5 21 5 23.1 8.6 21.6 11.9 19.5 16.4 12 21 12 21z"/></svg>';

  var css=document.createElement('style');
  css.textContent=
  'header.wrap{display:flex;align-items:center;justify-content:space-between;gap:12px}'+
  '.hdr-right{display:flex;align-items:center;gap:14px}'+
  '.nav{display:flex;gap:18px;font-size:15px}.nav a{text-decoration:none;color:var(--mut)}.nav a[aria-current]{color:var(--ink);font-weight:650}.nav a:hover{color:var(--ink)}'+
  '#donateBtn{display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:0 13px;border-radius:16px;flex:none;'+
    'border:1px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-size:14px;font-weight:700;cursor:pointer;'+
    'box-shadow:0 2px 10px rgba(0,0,0,.08)}'+
  '#donateBtn svg{color:var(--acc)}'+
  '#donateBtn:hover{border-color:var(--acc)}'+
  '#donateBtn:focus-visible,#donateSheet a:focus-visible,#donateSheet button:focus-visible{outline:3px solid var(--honey);outline-offset:3px}'+
  '@media (max-width:400px){.brand{gap:8px}.hdr-right{gap:9px}.hdr-right .nav{gap:10px}#donateBtn{padding:0 10px}#donateBtn svg{display:none}}'+
  '@media (max-width:460px){.hdr-right .nav a:first-child{display:none}}'+
  '@media (max-width:360px){.hdr-right .nav{font-size:14px}.brand{font-size:17px;gap:6px}#donateBtn{padding:0 10px}.hdr-right{gap:8px}}'+
  '#donateSheet{position:fixed;inset:0;z-index:50;background:rgba(20,15,8,.45);display:flex;align-items:flex-end;justify-content:center;padding:16px}'+
  '#donateSheet[hidden]{display:none}'+
  '@media (min-width:600px){#donateSheet{align-items:center}}'+
  '#donateSheet .panel{background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:20px;padding:22px;width:100%;max-width:420px;box-shadow:0 10px 40px rgba(0,0,0,.25)}'+
  '#donateSheet .dh{display:flex;align-items:center;gap:10px;margin:0 0 8px}'+
  '#donateSheet .dh svg{color:var(--acc);width:26px;height:26px;flex:none}'+
  '#donateSheet h2{margin:0;font-size:21px;text-transform:none;letter-spacing:-.01em;color:var(--ink);font-weight:700;outline:none}'+
  '#donateSheet p{margin:0 0 14px}'+
  '#donateSheet .note{color:var(--mut);font-size:14px;margin:0 0 12px}'+
  '#donateSheet .pay{display:grid;gap:10px;margin:6px 0 12px}'+
  '#donateSheet .dbtn{display:flex;align-items:center;justify-content:space-between;min-height:48px;padding:0 18px;border-radius:12px;width:100%;box-sizing:border-box;'+
    'font:inherit;font-weight:650;text-decoration:none;background:var(--acc);color:var(--accInk);border:1px solid var(--acc);cursor:pointer}'+
  '#donateSheet .dbtn span{font-weight:600;opacity:.9}'+
  '#donateSheet .dbtn.ghost{justify-content:center;background:transparent;color:var(--ink);border-color:var(--line)}';
  document.head.appendChild(css);

  var header=document.querySelector('header.wrap')||document.querySelector('header');
  if(!header)return;
  var right=document.createElement('div');right.className='hdr-right';
  var nav=header.querySelector('.nav');
  if(nav)right.appendChild(nav);
  var btn=document.createElement('button');
  btn.id='donateBtn';btn.type='button';btn.setAttribute('aria-haspopup','dialog');btn.setAttribute('aria-expanded','false');
  btn.innerHTML=heart+'Donate';
  right.appendChild(btn);
  header.appendChild(right);

  var sheet=document.createElement('div');
  sheet.id='donateSheet';sheet.hidden=true;
  sheet.innerHTML='<div class="panel" role="dialog" aria-modal="true" aria-labelledby="donateTitle">'+
    '<div class="dh">'+heart.replace('width="16" height="16"','')+'<h2 id="donateTitle" tabindex="-1">Support Beekadrill</h2></div>'+
    '<p>I make these apps on my own, with the help of AI and feedback from people like you. If they make your day a little easier, donations are always welcome and help me keep building. Thank you!</p>'+
    '<div class="pay">'+
      '<a class="dbtn" href="'+venmoUrl+'" target="_blank" rel="noopener">Venmo <span>@'+VENMO+'</span></a>'+
      '<a class="dbtn" href="'+cashUrl+'" target="_blank" rel="noopener">Cash App <span>$'+CASHAPP+'</span></a>'+
    '</div>'+
    '<p class="note">Opens Venmo or Cash App. Donations are completely optional and never required to use the apps.</p>'+
    '<button class="dbtn ghost" id="donateClose" type="button">Maybe later</button></div>';
  document.body.appendChild(sheet);

  var lastFocus=null;
  function open(){lastFocus=document.activeElement;sheet.hidden=false;btn.setAttribute('aria-expanded','true');
    var t=document.getElementById('donateTitle');try{t.focus({preventScroll:true})}catch(e){}}
  function close(){sheet.hidden=true;btn.setAttribute('aria-expanded','false');if(lastFocus&&lastFocus.focus)lastFocus.focus()}
  btn.onclick=open;
  document.getElementById('donateClose').onclick=close;
  sheet.addEventListener('click',function(e){if(e.target===sheet)close()});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!sheet.hidden)close()});
})();
