/* Last Call: on iPhone/iPad in a browser (not the Home Screen app), remind people after they save a shift
   that the Home Screen app keeps its own separate entries. At most every 12 hours, with "Don't show this again". */
(function(){
  'use strict';
  var L=window.__lc; if(!L)return;
  var browser=L.detectBrowser();
  var standalone=navigator.standalone===true||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches);
  if(browser.indexOf('ios-')!==0||standalone)return;
  var NK='iosNote';
  var where=browser==='ios-safari'?'Safari':browser==='ios-chrome'?'Chrome':'this browser';

  var css=document.createElement('style');
  css.textContent='#iosNote .panel{text-align:left}#iosNote h2{margin:0 0 8px}#iosNote p{margin:0 0 12px}'+
    '#iosNote ol{margin:6px 0 0;padding-left:1.2em}#iosNote details{margin:0 0 14px}#iosNote summary{cursor:pointer;font-weight:700;color:var(--accT)}'+
    '#iosNote .toggle{margin:0 0 10px}';
  document.head.appendChild(css);

  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  /* at most once every 12 hours, so logging several shifts in a row doesn't bring it up each time */
  function shownThisVisit(){return Date.now()-Number(L.lsGet('iosNoteAt',0))<12*3600e3}
  function markShown(){L.lsSet('iosNoteAt',Date.now())}

  function show(){
    if(L.lsGet(NK,0)||shownThisVisit())return;
    markShown();
    var h=L.HS.filter(function(x){return x[0]===browser})[0]||L.HS[0];
    var synced=!!(L.Y&&L.Y.on);
    var body=synced
      ?'<p>Your shift was saved here in '+where+' and synced to your Google Drive.</p>'+
       '<p>On iPhone and iPad, Last Call on your <b>Home Screen</b> keeps its own separate copy. Turn on Google Drive sync there too, and both will show the same entries.</p>'
      :'<p>Your shift was saved here in '+where+'.</p>'+
       '<p>On iPhone and iPad, Last Call on your <b>Home Screen</b> keeps its own separate copy, so entries made here won\'t show up there. To keep everything together, use just one of them, or turn on Google Drive sync in both (Tools → Settings).</p>';
    var el=document.createElement('div');
    el.className='sheet';el.id='iosNote';
    el.innerHTML='<div class="panel" role="dialog" aria-modal="true" aria-labelledby="iosNoteT">'+
      '<h2 id="iosNoteT" tabindex="-1" style="outline:none">Heads up: you\'re in '+esc(where)+'</h2>'+body+
      '<details><summary>How to add Last Call to your Home Screen</summary><ol>'+h[2].map(function(x){return '<li>'+x+'</li>'}).join('')+'</ol></details>'+
      '<label class="toggle" for="iosNoteOff"><input type="checkbox" class="chk" id="iosNoteOff"> Don\'t show this again</label>'+
      '<button class="btn" id="iosNoteOk" type="button">Got it</button></div>';
    document.body.appendChild(el);
    var t=document.getElementById('toast');if(t)t.hidden=true;   /* the pop-up already says it was saved */
    function close(){if(document.getElementById('iosNoteOff').checked)L.lsSet(NK,1);el.remove()}
    document.getElementById('iosNoteOk').onclick=close;
    el.addEventListener('click',function(e){if(e.target===el)close()});
    try{document.getElementById('iosNoteT').focus({preventScroll:true})}catch(e){}
  }
  /* wait a moment so the "Shift saved" message shows first */
  window.addEventListener('lc:shiftsaved',function(){setTimeout(show,700)});
})();
