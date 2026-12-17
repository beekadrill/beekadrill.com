/* Last Call: first-run welcome (website version only).
   Shown once to new users: Home Screen -> Google Drive sync -> color scheme -> hourly wage.
   Every choice is saved to the app's own settings, so it's the same as setting it in Tools -> Settings.
   Skippable at any step. Add ?welcome to the address to see it again. */
(function(){
  'use strict';
  var L=window.__lc; if(!L)return;
  var WK='welcome';
  var force=/[?&]welcome(=|&|$)/.test(location.search);
  var st=L.lsGet(WK,null);
  var standalone=navigator.standalone===true||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches);
  var browser=L.detectBrowser(), isIOS=browser.indexOf('ios-')===0, isPC=browser.indexOf('pc-')===0;

  var start;
  if(force)start='hello';
  else if(st&&st.done)return;
  else if(st&&st.step)start=st.step;                     /* back from Google sign-in */
  else if(L.hasData(L.S)||L.Y.on||L.S.sample){L.lsSet(WK,{done:true});return}   /* not a new user */
  else start='hello';

  var STEPS=['hello'];
  if(!standalone)STEPS.push('home');
  if(L.DRIVE)STEPS.push('sync');
  STEPS.push('color','wage','done');
  var i=Math.max(0,STEPS.indexOf(start));
  var note='';                                             /* one-line status shown on the next screen */
  if(st&&st.fromSync){note=L.Y.on?'ok':'fail'}

  /* ---------- styles (use the app's own colors) ---------- */
  var css=document.createElement('style');
  css.textContent=
  '#welcome{position:fixed;inset:0;z-index:40;background:var(--bg);color:var(--ink);overflow:auto;-webkit-overflow-scrolling:touch}'+
  '#welcome .wi{max-width:460px;margin:0 auto;min-height:100%;display:flex;flex-direction:column;padding:calc(16px + env(safe-area-inset-top,0px)) 22px calc(22px + env(safe-area-inset-bottom,0px))}'+
  '#welcome .wt{display:flex;align-items:center;justify-content:space-between;min-height:44px}'+
  '#welcome .dots{display:flex;gap:6px}#welcome .dots i{width:7px;height:7px;border-radius:4px;background:var(--line)}#welcome .dots i.on{background:var(--accT);width:20px}'+
  '#welcome .skip{background:none;border:0;color:var(--mut);font-weight:600;min-height:44px;padding:0 4px;cursor:pointer}'+
  '#welcome .wb{flex:1;display:flex;flex-direction:column;justify-content:center;padding:18px 0}'+
  '#welcome .logo{width:84px;height:84px;border-radius:20px;display:block;margin:0 0 20px}'+
  '#welcome h1{font-size:clamp(26px,7vw,32px);line-height:1.15;text-align:left;white-space:normal;margin:0 0 10px;outline:none}'+
  '#welcome p.lead{font-size:17px;color:var(--mut);margin:0 0 18px;line-height:1.45}'+
  '#welcome ol{margin:0;padding-left:1.3em;line-height:1.5}#welcome ol li{margin:6px 0}'+
  '#welcome .ok{background:var(--okbg);color:var(--ok);border-radius:12px;padding:10px 14px;font-weight:600;margin:0 0 16px}'+
  '#welcome .bad{background:var(--acc2);border:1px solid var(--accT);border-radius:12px;padding:10px 14px;margin:0 0 16px;font-size:15px}'+
  '#welcome .wf{display:grid;gap:10px;padding-top:8px}'+
  '#welcome .money{position:relative}#welcome .money span{position:absolute;left:14px;top:50%;transform:translateY(-50%);color:var(--mut);font-size:20px}'+
  '#welcome .money input{min-height:56px;font-size:22px;padding-left:32px;border:1px solid var(--line);border-radius:14px;background:var(--card);width:100%}'+
  '#welcome label.fl:focus-within{outline:none}#welcome .money input:focus-visible{outline:3px solid color-mix(in srgb,var(--accT) 60%,transparent);outline-offset:2px}'+
  '#welcome .sw{margin-top:4px}#welcome .seg{margin-top:8px}'+
  '#welcome .feat{list-style:none;padding:0;margin:0 0 8px}#welcome .feat li{display:flex;gap:12px;align-items:flex-start;margin:0 0 12px;font-size:16px}'+
  '#welcome .feat b.n{flex:none;width:28px;height:28px;border-radius:14px;background:var(--acc2);color:var(--accT);display:flex;align-items:center;justify-content:center;font-size:14px}';
  document.head.appendChild(css);

  var root=document.createElement('div');
  root.id='welcome';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-labelledby','wTitle');
  document.body.appendChild(root);
  var prevOverflow=document.documentElement.style.overflow;document.documentElement.style.overflow='hidden';

  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function finish(){L.lsSet(WK,{done:true});root.remove();document.documentElement.style.overflow=prevOverflow;L.render()}
  function go(n){i=Math.max(0,Math.min(STEPS.length-1,n));draw()}
  function next(){go(i+1)}

  function frame(body,acts){
    var shown=STEPS.filter(function(s){return s!=='hello'&&s!=='done'}),k=shown.indexOf(STEPS[i]);
    var dots=k<0?'':'<div class="dots" aria-label="Step '+(k+1)+' of '+shown.length+'">'+shown.map(function(_,j){return '<i class="'+(j===k?'on':'')+'"></i>'}).join('')+'</div>';
    root.innerHTML='<div class="wi"><div class="wt">'+(dots||'<span></span>')+(STEPS[i]==='done'?'':'<button class="skip" id="wSkip">Skip setup</button>')+'</div>'+
      '<div class="wb">'+body+'</div><div class="wf">'+acts+'</div></div>';
    var s=root.querySelector('#wSkip');if(s)s.onclick=finish;
    var b=root.querySelector('#wBack');if(b)b.onclick=function(){go(i-1)};
    var h=root.querySelector('#wTitle');if(h){h.setAttribute('tabindex','-1');try{h.focus({preventScroll:true})}catch(e){}}
    root.scrollTop=0;
  }
  var back='<button class="btn ghost" id="wBack">Back</button>';

  /* ---------- the screens ---------- */
  var VIEW={
    hello:function(){
      frame('<img class="logo" src="icon-192.png" alt="">'+
        '<h1 id="wTitle">Welcome to Last Call</h1>'+
        '<p class="lead">Log your shifts and tips, see what you really take home, and keep your bills on track.</p>'+
        '<ul class="feat"><li><b class="n">1</b>Add it to your Home Screen</li><li><b class="n">2</b>Choose whether to sync with Google Drive</li><li><b class="n">3</b>Pick your colors</li><li><b class="n">4</b>Enter your hourly wage</li></ul>'+
        '<p class="muted">Takes about a minute. You can change everything later in Tools → Settings.</p>',
        '<button class="btn" id="wGo">Get started</button>'+
        '<p class="muted" style="text-align:center;font-size:13px;margin:12px 0 0">By using Last Call, you agree to the <a href="../terms/" target="_blank" rel="noopener" style="color:inherit">Terms of Use</a> and <a href="../privacy/" target="_blank" rel="noopener" style="color:inherit">Privacy Policy</a>.</p>');
      root.querySelector('#wGo').onclick=next;
    },
    home:function(){
      var h=L.HS.filter(function(x){return x[0]===browser})[0]||L.HS[L.HS.length-1];
      var evt=window.__installEvt, steps='<ol>'+h[2].map(function(x){return '<li>'+x+'</li>'}).join('')+'</ol>';
      var body='<h1 id="wTitle">Put Last Call on your Home Screen</h1>';
      if(evt){
        body+='<p class="lead">Install it so it opens like an app, full screen, right from your '+(isPC?'desktop or Start menu':'Home Screen')+'.</p>';
        frame(body,'<button class="btn" id="wInstall">Install Last Call</button><button class="btn ghost" id="wLater">Not now</button>');
        root.querySelector('#wInstall').onclick=function(){evt.prompt();(evt.userChoice||Promise.resolve()).then(function(){window.__installEvt=null;next()},next)};
        root.querySelector('#wLater').onclick=next;return;
      }
      if(isIOS){
        body+='<p class="lead">It opens full screen like an app, and iOS keeps your entries safe long-term only for apps on the Home Screen.</p>'+
          '<div class="card" style="margin:0 0 14px"><b>'+esc(h[1])+'</b>'+steps+'</div>'+
          '<p class="muted">On iPhone and iPad, the Home Screen app keeps its own copy, separate from '+(browser==='ios-safari'?'Safari':'this browser')+'. So finish setup from the new icon.</p>';
        frame(body,'<button class="btn" id="wDone">I\'ve added it</button><button class="btn ghost" id="wLater">Continue here instead</button>');
        root.querySelector('#wDone').onclick=function(){
          frame('<img class="logo" src="icon-192.png" alt=""><h1 id="wTitle">Now open it from your Home Screen</h1>'+
            '<p class="lead">Tap the new <b>Last Call</b> icon. Setup continues there.</p><p class="muted">You can close this tab.</p>',
            '<button class="btn ghost" id="wLater2">Continue here instead</button>');
          root.querySelector('#wLater2').onclick=next};
        root.querySelector('#wLater').onclick=next;return;
      }
      body+='<p class="lead">'+(isPC?'Most browsers can install it as an app with its own window.':'It opens full screen like an app, right from your Home Screen.')+'</p>'+
        '<div class="card" style="margin:0"><b>'+esc(h[1])+'</b>'+steps+'</div>';
      frame(body,'<button class="btn" id="wDone">Next</button>');
      root.querySelector('#wDone').onclick=next;
    },
    sync:function(){
      var err='';
      if(note==='fail'){var e=L.Y.err;err='<div class="bad"><b>Sync didn\'t turn on.</b> '+(e==='cancelled'?'Google sign-in was cancelled.':'Google sign-in didn\'t finish.')+' You can try again or skip it for now.</div>';note=''}
      frame(err+'<h1 id="wTitle">Sync with Google Drive?</h1>'+
        '<p class="lead">Keep your entries in your own Google Drive so they\'re backed up and the same on your phone, tablet and computer.</p>'+
        '<ul class="feat"><li><b class="n">✓</b>Already use Last Call on another device? Your entries come over.</li>'+
        '<li><b class="n">✓</b>Last Call only sees the one file it makes in your Drive.</li>'+
        '<li><b class="n">✓</b>Nothing is stored on our servers.</li></ul>',
        '<button class="btn" id="wSync">Turn on Google Drive sync</button><button class="btn ghost" id="wNo">Not now</button>');
      root.querySelector('#wNo').onclick=next;
      root.querySelector('#wSync').onclick=function(){
        var nx=STEPS[i+1];
        L.lsSet(WK,{step:nx,fromSync:true});              /* if Google opens, we pick up here when you come back */
        this.disabled=true;this.textContent='Opening Google…';
        Promise.resolve(L.syncOn()).then(function(){
          note=L.Y.on?'ok':'fail';
          if(L.Y.on){L.lsSet(WK,{step:nx});next()}else{L.lsSet(WK,null);draw()}
        });
      };
    },
    color:function(){
      var S=L.S, sc=S.settings.scheme||'ember', md=S.settings.mode||'auto';
      var top=note==='ok'?'<div class="ok">✓ Google Drive sync is on</div>':note==='fail'?'<div class="bad"><b>Sync didn\'t turn on.</b> You can turn it on later in Tools → Settings.</div>':'';note='';
      frame(top+'<h1 id="wTitle">Pick your colors</h1><p class="lead">You can change this any time.</p>'+
        '<div class="sw" role="group" aria-label="Color scheme">'+L.SCHEMES.map(function(x){var k=x[0],l=x[1],a=x[2],d=x[3],bg=x[4];
          return '<button data-sc="'+k+'" aria-pressed="'+(sc===k)+'"><i aria-hidden="true"><b style="background:'+a+'"></b><b style="background:'+bg+';box-shadow:inset 0 0 0 5px '+bg+',inset 0 0 0 9px '+d+'"></b></i>'+l+'</button>'}).join('')+'</div>'+
        '<b style="display:block;margin-top:18px">Light or dark</b>'+
        '<div class="seg" role="group" aria-label="Light or dark">'+[['auto','Automatic'],['light','Light'],['dark','Dark']].map(function(x){return '<button data-md="'+x[0]+'" aria-pressed="'+(md===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>'+
        '<p class="muted" style="margin:0">Automatic follows your device\'s setting.</p>',
        '<button class="btn" id="wNext">Next</button>'+(STEPS[i-1]&&STEPS[i-1]!=='sync'?back:''));
      root.querySelectorAll('[data-sc]').forEach(function(b){b.onclick=function(){L.S.settings.scheme=b.dataset.sc;L.save();L.render();draw()}});
      root.querySelectorAll('[data-md]').forEach(function(b){b.onclick=function(){L.S.settings.mode=b.dataset.md;L.save();L.render();draw()}});
      root.querySelector('#wNext').onclick=next;
    },
    wage:function(){
      frame('<h1 id="wTitle">What\'s your hourly wage?</h1>'+
        '<p class="lead">Your base pay per hour, before tips. Last Call uses it to work out what you really earn each shift.</p>'+
        '<label class="fl" for="wWage" style="font-size:15px">Hourly wage<div class="money"><span aria-hidden="true">$</span><input id="wWage" type="number" inputmode="decimal" step="any" min="0" placeholder="0.00" value="'+esc(L.S.settings.wage)+'"></div></label>'+
        '<p class="muted" style="margin:10px 0 0">Not sure yet? Skip it and add it later in Tools → Settings.</p>',
        '<button class="btn" id="wNext">Next</button>'+back);
      var inp=root.querySelector('#wWage');
      function keep(){var v=String(inp.value||'').trim();if(v===''||Number(v)>=0){L.S.settings.wage=v;L.save()}}
      inp.onkeydown=function(e){if(e.key==='Enter'){keep();next()}};
      root.querySelector('#wNext').onclick=function(){keep();next()};
    },
    done:function(){
      var w=String(L.S.settings.wage||'').trim();
      frame('<img class="logo" src="icon-192.png" alt=""><h1 id="wTitle">You\'re all set</h1>'+
        '<ul class="feat">'+
        '<li><b class="n">✓</b>'+(L.Y.on?'Syncing with your Google Drive':'Saved on this device. Turn on Drive sync any time in Tools → Settings.')+'</li>'+
        '<li><b class="n">✓</b>'+(w?'Hourly wage: $'+esc(w):'No hourly wage yet. Add it in Tools → Settings.')+'</li>'+
        '<li><b class="n">✓</b>Tap a day on the calendar to log your first shift.</li></ul>'+
        '<p class="muted">Need a hand? <a href="help/" style="color:var(--accT)">See how to use Last Call</a>.</p>',
        '<button class="btn" id="wEnd">Start using Last Call</button>');
      root.querySelector('#wEnd').onclick=finish;
    }
  };
  function draw(){var s=STEPS[i];L.lsSet(WK,s==='done'?{done:true}:{step:s});VIEW[s]()}
  draw();
})();
