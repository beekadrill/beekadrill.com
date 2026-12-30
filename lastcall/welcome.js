/* Last Call: first-run setup. Shown once to new people, after their saved data has loaded.
   Web only: Home Screen and Google Drive steps. Then they pick what to set up, and only those screens follow.
   Every choice is saved to the app's own settings, the same as setting it in Tools → Settings. Skippable at every step. */
(function(){'use strict';
const WK='welcome',SITE='https://beekadrill.com/';
const PICKS=[['color','Color scheme','Pick your colors, plus light, dark or automatic.'],['jobs','Jobs','Name your job, or add more than one with its own wage.'],
  ['pay','Paycheck tracker','Your hourly wage, so each paycheck shows gross pay and how much was withheld.'],['tax','Tax set-aside','Choose a percent of your tips to put aside each month.'],['tip','Tip-out calculator','Set who you tip out, like a busser or bartender, and how much. Last Call works out what you owe each shift.'],
  ['bills','Bill reminders','Get a heads-up before bills are due.']];
function start(force){const L=window.__lc;if(!L||document.getElementById('welcome'))return;
  const st=L.lsGet(WK,null);
  const standalone=navigator.standalone===true||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches);
  const browser=L.detectBrowser(),isIOS=browser.indexOf('ios-')===0,isPC=browser.indexOf('pc-')===0,WEB=L.APP;
  let begin='hello';
  if(!force){if(st&&st.done)return;if(st&&st.step)begin=st.step;else if(L.hasData(L.S)||L.Y.on||L.S.sample){L.lsSet(WK,{done:true});return}}
  let pick=(st&&Array.isArray(st.pick))?st.pick:[];
  const base=()=>{const a=['hello'];if(WEB&&!standalone)a.push('home');if(L.DRIVE)a.push('sync');a.push('pick');return a};
  let STEPS=[];const build=()=>{STEPS=[...base(),...PICKS.map(p=>p[0]).filter(k=>pick.includes(k)),'done']};build();
  let i=Math.max(0,STEPS.indexOf(begin)),note=(st&&st.fromSync)?(L.Y.on?'ok':'fail'):'';
  const root=document.createElement('div');root.id='welcome';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-labelledby','wTitle');
  document.body.appendChild(root);document.body.classList.add('wOpen');const prevOv=document.documentElement.style.overflow;document.documentElement.style.overflow='hidden';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const logo='<img class="logo" src="icon-192.png" alt="">';
  function finish(){L.lsSet(WK,{done:true});root.remove();document.body.classList.remove('wOpen');document.documentElement.style.overflow=prevOv;L.render()}
  function go(n){i=Math.max(0,Math.min(STEPS.length-1,n));draw()}const next=()=>go(i+1);
  function frame(body,acts){const shown=STEPS.filter(s=>s!=='hello'&&s!=='done'),k=shown.indexOf(STEPS[i]);
    const dots=k<0?'<span></span>':`<div class="dots" aria-label="Step ${k+1} of ${shown.length}">${shown.map((_,j)=>`<i class="${j===k?'on':''}"></i>`).join('')}</div>`;
    root.innerHTML=`<div class="wi"><div class="wt">${dots}${STEPS[i]==='done'?'':'<button class="skip" id="wSkip">Skip setup</button>'}</div><div class="wb">${body}</div><div class="wf">${acts}</div></div>`;
    const s=root.querySelector('#wSkip');if(s)s.onclick=finish;const b=root.querySelector('#wBack');if(b)b.onclick=()=>go(i-1);
    const h=root.querySelector('#wTitle');if(h){h.tabIndex=-1;try{h.focus({preventScroll:true})}catch(e){}}root.scrollTop=0}
  const back='<button class="btn ghost" id="wBack">Back</button>';
  const money=(id,label,val,ph='0.00')=>`<label class="fl" for="${id}" style="font-size:15px">${label}<div class="money"><span aria-hidden="true">$</span><input id="${id}" type="number" inputmode="decimal" step="any" min="0" placeholder="${ph}" value="${esc(val)}"></div></label>`;
  const okNum=v=>{v=String(v||'').trim();return v===''||Number(v)>=0?v:null};
  const V={
    hello(){const items=[];if(WEB&&!standalone)items.push('Add it to your Home Screen');if(L.DRIVE)items.push('Choose whether to sync with Google Drive');items.push('Pick what you want to set up, like jobs, paychecks or bill reminders');
      frame(`${logo}<h1 id="wTitle">Welcome to Last Call</h1><p class="lead">Log your shifts and tips, see what you really take home, and keep your bills on track.</p>
        <ul class="feat">${items.map((t,n)=>`<li><b class="n">${n+1}</b>${t}</li>`).join('')}</ul><p class="muted">Takes about a minute. You can change everything later in Tools → Settings.</p>`,
        `<button class="btn" id="wGo">Get started</button><p class="muted" style="text-align:center;font-size:13px;margin:12px 0 0">By using Last Call, you agree to the <a href="${SITE}terms/" target="_blank" rel="noopener" style="color:inherit">Terms of Use</a> and <a href="${SITE}privacy/" target="_blank" rel="noopener" style="color:inherit">Privacy Policy</a>.</p>`);
      root.querySelector('#wGo').onclick=next},
    home(){const h=L.HS.filter(x=>x[0]===browser)[0]||L.HS[L.HS.length-1],evt=window.__installEvt,steps='<ol>'+h[2].map(x=>'<li>'+x+'</li>').join('')+'</ol>';let body='<h1 id="wTitle">Put Last Call on your Home Screen</h1>';
      if(evt){body+=`<p class="lead">Install it so it opens like an app, full screen, right from your ${isPC?'desktop or Start menu':'Home Screen'}.</p>`;
        frame(body,'<button class="btn" id="wInstall">Install Last Call</button><button class="btn ghost" id="wLater">Not now</button>');
        root.querySelector('#wInstall').onclick=()=>{evt.prompt();(evt.userChoice||Promise.resolve()).then(()=>{window.__installEvt=null;next()},next)};root.querySelector('#wLater').onclick=next;return}
      if(isIOS){body+=`<p class="lead">It opens full screen like an app, and iOS keeps your entries safe long-term only for apps on the Home Screen.</p><div class="card" style="margin:0 0 14px"><b>${esc(h[1])}</b>${steps}</div>
          <p class="muted">On iPhone and iPad, the Home Screen app keeps its own copy, separate from ${browser==='ios-safari'?'Safari':'this browser'}. So finish setup from the new icon.</p>`;
        frame(body,`<button class="btn" id="wDone">I've added it</button><button class="btn ghost" id="wLater">Continue here instead</button>`);
        root.querySelector('#wDone').onclick=()=>{frame(`${logo}<h1 id="wTitle">Now open it from your Home Screen</h1><p class="lead">Tap the new <b>Last Call</b> icon. Setup continues there.</p><p class="muted">You can close this tab.</p>`,'<button class="btn ghost" id="wLater2">Continue here instead</button>');root.querySelector('#wLater2').onclick=next};
        root.querySelector('#wLater').onclick=next;return}
      body+=`<p class="lead">${isPC?'Most browsers can install it as an app with its own window.':'It opens full screen like an app, right from your Home Screen.'}</p><div class="card" style="margin:0"><b>${esc(h[1])}</b>${steps}</div>`;
      frame(body,'<button class="btn" id="wDone">Next</button>');root.querySelector('#wDone').onclick=next},
    sync(){let err='';if(note==='fail'){err=`<div class="bad"><b>Sync didn't turn on.</b> ${L.Y.err==='cancelled'?'Google sign-in was cancelled.':"Google sign-in didn't finish."} You can try again or skip it for now.</div>`;note=''}
      frame(`${err}<h1 id="wTitle">Sync with Google Drive?</h1><p class="lead">Keep your entries in your own Google Drive so they're backed up and the same on your phone, tablet and computer.</p>
        <ul class="feat"><li><b class="n">✓</b>Already use Last Call on another device? Your entries come over.</li><li><b class="n">✓</b>Last Call only sees the one file it makes in your Drive.</li><li><b class="n">✓</b>Nothing is stored on our servers.</li></ul>`,
        '<button class="btn" id="wSync">Turn on Google Drive sync</button><button class="btn ghost" id="wNo">Not now</button>');
      root.querySelector('#wNo').onclick=next;
      root.querySelector('#wSync').onclick=function(){const nx=STEPS[i+1];L.lsSet(WK,{step:nx,fromSync:true,pick});this.disabled=true;this.textContent='Opening Google…';
        Promise.resolve(L.syncOn()).then(()=>{note=L.Y.on?'ok':'fail';if(L.Y.on){L.lsSet(WK,{step:nx,pick});next()}else{L.lsSet(WK,null);draw()}})}},
    pick(){const top=note==='ok'?'<div class="ok">✓ Google Drive sync is on</div>':note==='fail'?`<div class="bad"><b>Sync didn't turn on.</b> You can turn it on later in Tools → Settings.</div>`:'';note='';
      frame(`${top}<h1 id="wTitle">What would you like to set up?</h1><p class="lead">Pick as many as you like. You can set up the rest any time in Tools → Settings.</p>
        <div class="wpick" role="group" aria-label="Things to set up">${PICKS.map(([k,t,d])=>`<label class="wopt" for="wp-${k}"><input type="checkbox" class="chk" id="wp-${k}" data-wp="${k}"${pick.includes(k)?' checked':''}><span><b>${t}</b><span class="muted">${d}</span></span></label>`).join('')}</div>`,
        `<button class="btn" id="wNext">${pick.length?'Continue':'Skip these'}</button>${STEPS[i-1]&&STEPS[i-1]!=='sync'&&STEPS[i-1]!=='hello'?back:''}`);
      root.querySelectorAll('[data-wp]').forEach(c=>c.onchange=()=>{pick=PICKS.map(p=>p[0]).filter(k=>root.querySelector('#wp-'+k).checked);root.querySelector('#wNext').textContent=pick.length?'Continue':'Skip these';L.lsSet(WK,{step:'pick',pick})});
      root.querySelector('#wNext').onclick=()=>{build();i=STEPS.indexOf('pick');next()}},
    color(){const S=L.S,sc=S.settings.scheme||'ember',md=S.settings.mode||'auto';
      frame(`<h1 id="wTitle">Pick your colors</h1><p class="lead">You can change this any time.</p>
        <div class="sw" role="group" aria-label="Color scheme">${L.SCHEMES.map(([k,l,a,d,bg])=>`<button data-sc="${k}" aria-pressed="${sc===k}"><i aria-hidden="true"><b style="background:${a}"></b><b style="background:${bg};box-shadow:inset 0 0 0 5px ${bg},inset 0 0 0 9px ${d}"></b></i>${l}</button>`).join('')}</div>
        <b style="display:block;margin-top:18px">Light or dark</b><div class="seg" role="group" aria-label="Light or dark">${[['auto','Automatic'],['light','Light'],['dark','Dark']].map(([k,l])=>`<button data-md="${k}" aria-pressed="${md===k}">${l}</button>`).join('')}</div>
        <p class="muted" style="margin:0">Automatic follows your device's setting.</p>`,'<button class="btn" id="wNext">Next</button>'+back);
      root.querySelectorAll('[data-sc]').forEach(b=>b.onclick=()=>{L.S.settings.scheme=b.dataset.sc;L.save();L.render();draw()});
      root.querySelectorAll('[data-md]').forEach(b=>b.onclick=()=>{L.S.settings.mode=b.dataset.md;L.save();L.render();draw()});root.querySelector('#wNext').onclick=next},
    jobs(){const S=L.S;let rows=(Array.isArray(S.settings.jobs)?S.settings.jobs:[]).filter(j=>j&&!j.gone).map(j=>({...j}));
      const paint=()=>{const box=root.querySelector('#wJobs');box.innerHTML=rows.map((j,n)=>`<div class="wjob"><input class="in" data-wn="${n}" value="${esc(j.name)}" placeholder="Job name" aria-label="Job ${n+2} name"><div class="money sm"><span aria-hidden="true">$</span><input class="in" data-ww="${n}" type="number" inputmode="decimal" step="any" min="0" value="${esc(j.wage)}" placeholder="/hr" aria-label="Job ${n+2} hourly wage"></div><button class="ib" data-wx="${n}" aria-label="Remove this job">×</button></div>`).join('');
        box.querySelectorAll('[data-wn]').forEach(e=>e.oninput=()=>{rows[+e.dataset.wn].name=e.value});box.querySelectorAll('[data-ww]').forEach(e=>e.oninput=()=>{rows[+e.dataset.ww].wage=e.value});
        box.querySelectorAll('[data-wx]').forEach(b=>b.onclick=()=>{rows.splice(+b.dataset.wx,1);paint()})};
      frame(`<h1 id="wTitle">Where do you work?</h1><p class="lead">Name your job and its hourly wage, before tips. Work more than one place? Add each one, and you'll pick the job when you log a shift.</p>
        <div class="wjob first"><input class="in" id="wMain" value="${esc(S.settings.mainJob||'')}" placeholder="Job name" aria-label="Your job's name"><div class="money sm"><span aria-hidden="true">$</span><input class="in" id="wMainW" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.settings.wage||'')}" placeholder="/hr" aria-label="Hourly wage"></div><span></span></div>
        <div id="wJobs"></div><button class="btn ghost small" id="wAdd" style="width:auto;margin-top:4px">+ Add another job</button>`,'<button class="btn" id="wNext">Next</button>'+back);
      paint();root.querySelector('#wAdd').onclick=()=>{rows.push({id:L.uid(),name:'',wage:''});paint();const n=root.querySelectorAll('[data-wn]');n.length&&n[n.length-1].focus()};
      root.querySelector('#wNext').onclick=()=>{const w=okNum(root.querySelector('#wMainW').value);S.settings.mainJob=root.querySelector('#wMain').value.trim();if(w!==null)S.settings.wage=w;
        /* a job taken off here that already has shifts is only hidden, never deleted */
        const old=(Array.isArray(S.settings.jobs)?S.settings.jobs:[]).filter(j=>j&&j.id),used=id=>Object.values(S.shifts).some(a=>a.some(x=>x.job===id))||S.checks.some(c=>c.job===id),tidy=r=>({name:String(r.name||'').trim(),wage:okNum(r.wage)??''});
        S.settings.jobs=[...old.map(j=>{if(j.gone)return j;const r=rows.find(x=>x.id===j.id);if(r)return{...j,...tidy(r)};return used(j.id)?{...j,gone:true}:null}).filter(Boolean),
          ...rows.filter(r=>!old.some(j=>j.id===r.id)&&(String(r.name||'').trim()||String(r.wage||'').trim())).map(r=>({id:r.id,...tidy(r)}))];
        L.save();next()}},
    pay(){const S=L.S,hasJobs=pick.includes('jobs');
      frame(`<h1 id="wTitle">Track your paychecks</h1><p class="lead">When you get paid, add it in the <b>Money</b> tab: the pay date, hours and the amount deposited. Last Call works out your gross pay and how much was taken out.</p>
        ${hasJobs?`<div class="card" style="margin:0"><b>Wages</b><p class="muted" style="margin:4px 0 0">${String(S.settings.wage||'').trim()?'Using the wages you just entered'+(Array.isArray(S.settings.jobs)&&S.settings.jobs.some(j=>!j.gone)?' for each job':'')+'.':"You didn't enter a wage on the last screen. Add one here, or later in Tools → Settings."}</p></div>${String(S.settings.wage||'').trim()?'':money('wWage','Hourly wage',S.settings.wage)}`
          :money('wWage','Your hourly wage, before tips',S.settings.wage)+'<p class="muted" style="margin:10px 0 0">Not sure yet? Leave it blank and add it later in Tools → Settings.</p>'}`,
        '<button class="btn" id="wNext">Next</button>'+back);
      const inp=root.querySelector('#wWage');const keep=()=>{if(!inp)return;const v=okNum(inp.value);if(v!==null){S.settings.wage=v;L.save()}};if(inp)inp.onkeydown=e=>{if(e.key==='Enter'){keep();next()}};
      root.querySelector('#wNext').onclick=()=>{keep();next()}},
    tax(){const S=L.S;const cur=String(S.settings.setAside||'').trim();
      frame(`<h1 id="wTitle">Set money aside for taxes?</h1><p class="lead">Pick a percent of your take-home tips to put away each month. The Money tab takes it out of what's left over, so you don't spend it by accident.</p>
        <div class="seg wpct" role="group" aria-label="Common choices">${['10','15','20','25'].map(p=>`<button data-pc="${p}" aria-pressed="${cur===p}">${p}%</button>`).join('')}</div>
        <label class="fl" for="wPct" style="font-size:15px;margin-top:10px">Or type your own<div class="money pct"><input id="wPct" type="number" inputmode="decimal" step="any" min="0" max="100" placeholder="0" value="${esc(cur)}"><span aria-hidden="true">%</span></div></label>
        <p class="muted" style="margin:10px 0 0">This is your own pick, not a tax calculation. A tax professional can tell you what's right for you.</p>`,'<button class="btn" id="wNext">Next</button>'+back);
      const inp=root.querySelector('#wPct'),mark=()=>root.querySelectorAll('[data-pc]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pc===String(inp.value).trim()));
      root.querySelectorAll('[data-pc]').forEach(b=>b.onclick=()=>{inp.value=b.dataset.pc;mark()});inp.oninput=mark;
      root.querySelector('#wNext').onclick=()=>{const v=String(inp.value||'').trim();if(v===''||(Number(v)>=0&&Number(v)<=100)){S.settings.setAside=v;L.save()}next()}},
    tip(){const S=L.S;let rows=L.rules().map(x=>({...x}));const B=L.BASES;
      const paint=()=>{const box=root.querySelector('#wTip');box.innerHTML=rows.map((x,n)=>`<div class="wtip"><input class="in" data-tn="${n}" value="${esc(x.name)}" placeholder="Who (e.g. Busser)" aria-label="Who you tip out">
          <div class="wtr"><select class="in" data-tb="${n}" aria-label="How it's figured">${B.map(([k,l])=>`<option value="${k}"${x.base===k?' selected':''}>${l}</option>`).join('')}</select><input class="in" data-tv="${n}" type="number" inputmode="decimal" step="any" min="0" value="${esc(x.val)}" placeholder="${x.base==='flat'?'$ amount':'%'}" aria-label="${x.base==='flat'?'Dollar amount':'Percent'}"><button class="ib" data-tx="${n}" aria-label="Remove">×</button></div></div>`).join('')||'<p class="muted" style="margin:0 0 8px">Nobody yet.</p>';
        box.querySelectorAll('[data-tn]').forEach(e=>e.oninput=()=>{rows[+e.dataset.tn].name=e.value});box.querySelectorAll('[data-tv]').forEach(e=>e.oninput=()=>{rows[+e.dataset.tv].val=e.value});
        box.querySelectorAll('[data-tb]').forEach(e=>e.onchange=()=>{rows[+e.dataset.tb].base=e.value;paint()});box.querySelectorAll('[data-tx]').forEach(b=>b.onclick=()=>{rows.splice(+b.dataset.tx,1);paint()})};
      frame(`<h1 id="wTitle">Who do you tip out?</h1><p class="lead">Add each person and how it's figured: a percent of sales, food, bar or tips, or a flat amount. Leave anyone blank if it changes.</p>
        <div id="wTip"></div><button class="btn ghost small" id="wTAdd" style="width:auto;margin-top:4px">+ Add someone</button>
        <label class="toggle" for="wRound"><input type="checkbox" class="chk" id="wRound"${S.settings.tipRound?' checked':''}> Round each tip-out to the nearest dollar</label>
        <p class="muted" style="margin:8px 0 0">Use it in <b>Tools → Tip-out</b>, or tap "Figure it from my tip-out rules" when you log a shift.</p>`,'<button class="btn" id="wNext">Next</button>'+back);
      paint();root.querySelector('#wTAdd').onclick=()=>{rows.push({id:L.uid(),name:'',base:'sales',val:'',on:true});paint();const n=root.querySelectorAll('[data-tn]');n.length&&n[n.length-1].focus()};
      root.querySelector('#wNext').onclick=()=>{S.settings.tipouts=rows.filter(x=>String(x.name||'').trim()||String(x.val||'').trim()).map(x=>({...x,name:String(x.name||'').trim()}));S.settings.tipRound=root.querySelector('#wRound').checked;L.save();next()}},
    bills(){const S=L.S,d=S.settings.dueDays===undefined||S.settings.dueDays===''?'3':String(S.settings.dueDays),canN=L.RON&&L.rCan();
      frame(`<h1 id="wTitle">Bill reminders</h1><p class="lead">Add your bills in the <b>Bills</b> tab. Last Call shows the ones coming up at the top of the Calendar and Bills screens, with a Paid button.</p>
        <b style="display:block">Warn me about bills due within</b><div class="seg" role="group" aria-label="Warn me about bills due within" style="grid-template-columns:repeat(4,minmax(0,1fr))">${[['1','1 day'],['3','3 days'],['5','5 days'],['7','7 days']].map(([k,l])=>`<button data-dd="${k}" aria-pressed="${d===k}">${l}</button>`).join('')}</div>
        <label class="toggle" for="wAuto"><input type="checkbox" class="chk" id="wAuto"${S.settings.dueAuto!==false?' checked':''}> Include autopay bills, so I know money is coming out</label>
        <label class="toggle" for="wCal"><input type="checkbox" class="chk" id="wCal"${S.settings.calBills?' checked':''}> Show bill due dates on the Calendar</label>
        ${canN?`<div class="card" style="margin:14px 0 0"><b>Notifications</b><p class="muted" style="margin:4px 0 10px">${L.R.on?'✓ Bill reminders are on.':'Get a notification before a bill is due, even when Last Call is closed. Before anything turns on, you\'ll see exactly what information is used.'}</p>${L.R.on?'':'<button class="btn ghost" id="wNotif">Set up notifications</button>'}</div>`
          :`<p class="muted" style="margin:14px 0 0">Notifications before bills are due are available in Last Call at beekadrill.com/lastcall.</p>`}`,
        '<button class="btn" id="wNext">Next</button>'+back);
      root.querySelectorAll('[data-dd]').forEach(b=>b.onclick=()=>{S.settings.dueDays=b.dataset.dd;L.save();root.querySelectorAll('[data-dd]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
      root.querySelector('#wAuto').onchange=e=>{S.settings.dueAuto=e.target.checked;L.save()};root.querySelector('#wCal').onchange=e=>{S.settings.calBills=e.target.checked;L.save()};
      const n=root.querySelector('#wNotif');if(n)n.onclick=()=>{L.remindAsk();const w=setInterval(()=>{if(document.getElementById('sheet').hidden){clearInterval(w);draw()}},400)};
      root.querySelector('#wNext').onclick=next},
    done(){const S=L.S,w=String(S.settings.wage||'').trim(),items=[];
      if(L.DRIVE)items.push(L.Y.on?'Syncing with your Google Drive':'Saved on this device. Turn on Drive sync any time in Tools → Settings.');
      if(pick.includes('jobs')){const J=(S.settings.jobs||[]).filter(j=>!j.gone);items.push(J.length?`Jobs: ${esc([String(S.settings.mainJob||'').trim()||'Main job',...J.map(j=>String(j.name||'').trim()||'Unnamed job')].join(', '))}`:String(S.settings.mainJob||'').trim()?'Job: '+esc(S.settings.mainJob):'No job name yet')}
      if(pick.includes('pay')||pick.includes('jobs'))items.push(w?'Hourly wage: $'+esc(w):'No hourly wage yet. Add it in Tools → Settings.');
      if(pick.includes('tax'))items.push(String(S.settings.setAside||'').trim()?`Setting aside ${esc(S.settings.setAside)}% of take-home tips`:'No tax set-aside');
      if(pick.includes('tip')){const T=(S.settings.tipouts||[]).filter(x=>x.on!==false&&String(x.name||'').trim());items.push(T.length?'Tipping out: '+esc(T.map(x=>x.name).join(', ')):'No tip-outs set yet')}
      if(pick.includes('bills'))items.push((L.R&&L.R.on?'Bill reminders are on. ':'')+'Add your bills in the Bills tab');
      items.push('Tap a day on the calendar to log your first shift.');
      frame(`${logo}<h1 id="wTitle">You're all set</h1><ul class="feat">${items.map(t=>`<li><b class="n">✓</b>${t}</li>`).join('')}</ul>
        <p class="muted">${pick.includes('tip')?'The tip-out calculator':'Tip-out calculator'}, cash drawer counter and achievements are in <b>Tools</b>. Need a hand? <a href="help/" style="color:var(--accT)">See how to use Last Call</a>.</p>`,
        '<button class="btn" id="wEnd">Start using Last Call</button>');root.querySelector('#wEnd').onclick=finish}};
  function draw(){const s=STEPS[i];L.lsSet(WK,s==='done'?{done:true}:{step:s,pick});V[s]();const b=root.querySelector('.wb');if(b){b.classList.remove('wIn');void b.offsetWidth;b.classList.add('wIn')}}
  draw()}
window.__lcWelcome=start;
/* wait until saved data has loaded, so returning people never see setup */
const t0=Date.now();(function wait(){const L=window.__lc;if(L&&L.isReady()){if(/[?&]welcome(=|&|$)/.test(location.search))start(true);else start(false);return}if(Date.now()-t0<15000)setTimeout(wait,250)})();
})();
