/* Counts a few button taps in Rampify, so Beekadrill can see which apps get used. It sends a fixed name such as
   "beekadrive_lesson" and nothing about the person, what they typed or which lesson it was. Each one counts once per visit.
   Described on the privacy page under "Visit statistics": update that text if you add one here. */
(function(){
  'use strict';
  var sent={},p=location.pathname;
  var app=p.indexOf('/lastcall/')===0?'lastcall':p.indexOf('/beekadrive/')===0?'beekadrive':p.indexOf('/beekashift/')===0?'beekashift':p.indexOf('/beekabuild/')===0?'beekabuild':'site';
  function count(name){
    var k='tap.'+name;
    try{if(sent[name]||sessionStorage.getItem(k))return}catch(e){}
    var r=window.rampify;
    if(!r||typeof r.trackConversion!=='function')return;   /* counter blocked or not loaded: skip it */
    sent[name]=1;try{sessionStorage.setItem(k,'1')}catch(e){}
    try{r.trackConversion({label:name})}catch(e){}
  }
  document.addEventListener('click',function(e){
    var t=e.target&&e.target.closest?e.target.closest('a,button'):null;
    if(!t)return;
    if(t.id==='donateBtn'||t.id==='dn')return count('donate_tap_'+app);
    if(app==='lastcall'&&t.id==='wEnd')return count('lastcall_setup_done');
    if(app==='beekadrive'&&t.dataset.l)return count('beekadrive_lesson');
    if(t.tagName!=='A')return;
    if(t.host===location.host&&t.pathname==='/beekashift/setup/'&&p!==t.pathname)return count('beekashift_setup_guide');
    if(/^https:\/\/(forms\.gle\/|docs\.google\.com\/forms\/)/.test(t.href)||/^mailto:.*(feedback|setup)/i.test(t.href))count('feedback_tap_'+app);
  },true);
  document.addEventListener('change',function(e){
    if(app==='beekadrive'&&e.target.id==='pick'&&e.target.value)count('beekadrive_lesson');
  },true);
})();
