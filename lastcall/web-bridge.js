/* Last Call on the web (iPhone, iPad, any browser).
   Provides the Google Drive sync bridge (its name, window.Android, is left over from the old Android app).
   Your entries stay on this device and in your own Google Drive. Requests go straight from this
   device to Google; the site that hosts these files never sees your data or your Google sign-in
   (Google returns it after the "#" in the address, which browsers never send to the server). */
(function(){
  'use strict';
  var KEY='tipsBills.v1', TK=KEY+'.gtok', ST=KEY+'.gstate', SILENT=KEY+'.gsilent';
  var CID=String(window.LASTCALL_GOOGLE_CLIENT_ID||'').trim();
  var SCOPE='https://www.googleapis.com/auth/drive.file';
  var REDIRECT=location.origin+location.pathname.replace(/index\.html$/,'');
  var ua=navigator.userAgent;
  var isIOS=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
  var standalone=navigator.standalone===true||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches);
  window.__webInstallHelp=!standalone;   /* show "Add to Home Screen" steps until it's installed */

  var ls={get:function(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},
          set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},
          del:function(k){try{localStorage.removeItem(k)}catch(e){}}};
  var lastErr=null;

  /* ---- Back from Google's sign-in page? ---- */
  var h=new URLSearchParams(location.hash.slice(1));
  if(h.has('state')&&(h.has('access_token')||h.has('error'))){
    var st=ls.get(ST)||{}; ls.del(ST);
    try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}
    if(st.state&&st.state===h.get('state')){
      if(h.get('access_token')){
        var granted=(h.get('scope')||'').split(' ');
        if(granted.indexOf(SCOPE)<0){
          if(st.enable)ls.set(KEY+'.sync',{on:false,err:'auth',detail:'Google Drive access was not allowed. Turn sync on again and tick the Drive box.'});
        }else{
          ls.set(TK,{t:h.get('access_token'),exp:Date.now()+(Number(h.get('expires_in'))||3600)*1000});
          if(st.enable){ls.set(KEY+'.sync',{on:true,last:0,err:''});ls.set(KEY+'.bases',[])}
        }
      }else{
        var e=h.get('error');
        if(st.enable)ls.set(KEY+'.sync',{on:false,err:e==='access_denied'?'cancelled':'other',detail:e});
        else if(!st.silent||e!=='interaction_required'&&e!=='login_required'&&e!=='consent_required')lastErr={error:'auth',detail:e};
        else lastErr={error:'auth'};
      }
    }
  }

  var loadedAt=Date.now(), touched=false;
  ['pointerdown','keydown'].forEach(function(t){addEventListener(t,function(){touched=true},true)});

  function rand(){var a=new Uint8Array(16);crypto.getRandomValues(a);return Array.prototype.map.call(a,function(b){return('0'+b.toString(16)).slice(-2)}).join('')}
  function goToGoogle(enable,silent){
    var state=rand(); ls.set(ST,{state:state,enable:enable,silent:silent});
    var q=new URLSearchParams({client_id:CID,redirect_uri:REDIRECT,response_type:'token',scope:SCOPE,state:state,include_granted_scopes:'true'});
    if(silent)q.set('prompt','none');
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?'+q.toString());
  }
  function cachedToken(bad){
    var t=ls.get(TK); if(!t||!t.t)return null;
    if(bad&&bad===t.t){ls.del(TK);return null}
    return t.exp-Date.now()>60000?t.t:null;
  }

  function driveToken(id,ask,bad){
    function reply(r){setTimeout(function(){window.__token&&window.__token(id,r)},0)}
    if(!/\.apps\.googleusercontent\.com$/.test(CID))return reply({error:'setup',detail:'No Google client ID in config.js yet.'});
    if(location.protocol!=='https:'&&!/^(localhost|127\.0\.0\.1)$/.test(location.hostname))return reply({error:'setup',detail:'Open Last Call from an https:// address.'});
    var t=cachedToken(bad); if(t)return reply({token:t});
    var syncOn=!!(ls.get(KEY+'.sync')||{}).on;
    if(ask){goToGoogle(!syncOn,false);return}          /* you tapped: go sign in (page comes back by itself) */
    if(lastErr){var e=lastErr;lastErr=null;return reply(e)}
    /* Just opened and not touched yet: renew quietly with a quick trip to Google (at most every 2 minutes). */
    var last=ls.get(SILENT)||0;
    if(syncOn&&!touched&&Date.now()-loadedAt<4000&&Date.now()-last>120000){ls.set(SILENT,Date.now());goToGoogle(false,true);return}
    reply({error:'auth'});                             /* the app shows "sign in again" with a Sync now button */
  }

  function saveFile(name,data){
    var type=/\.csv$/i.test(name)?'text/csv':'application/json';
    function done(ok){window.__saved&&window.__saved(ok)}
    var file=null; try{file=new File([data],name,{type:type})}catch(e){}
    if(isIOS&&file&&navigator.canShare&&navigator.canShare({files:[file]})){
      /* iPhone/iPad: share sheet, where "Save to Files" keeps it */
      navigator.share({files:[file]}).then(function(){done(true)},function(e){done(false)});
      return;
    }
    try{var u=URL.createObjectURL(new Blob([data],{type:type})),a=document.createElement('a');
      a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();
      setTimeout(function(){URL.revokeObjectURL(u)},5000);done(true)}catch(e){done(false)}
  }

  function setBars(hex){var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',hex)}

  window.Android={driveToken:driveToken,saveFile:saveFile,setBars:setBars};

  /* keep the browser's "install app" offer so the welcome screen can show an Install button */
  addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__installEvt=e});
  addEventListener('appinstalled',function(){window.__installEvt=null});

  if('serviceWorker' in navigator&&location.protocol==='https:')
    addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})});
})();
