/* Shows articles on the home page and in each app, straight from the Articles page (/articles/), so there is one list to keep.
   On the Articles page, each <li class="post"> has data-apps="last-call beekashift" (the apps it's about, or empty for none).
   Tags: last-call, beekashift, beekadrive, beekabuild, beekarise, countdown.
   Add data-home="no" to keep an article off the home page.

   To show a list somewhere:
     <section data-articles="last-call" hidden><h2>Articles</h2><ul></ul></section>     the newest 3 about that app
     <section data-articles="all" data-max="4">...</section>                            the newest 4 about anything
   Add data-blank to open them in a new window, as the installed apps do.
   Inside an app, use one small link in the row at the bottom (with About and Privacy) instead of a list:
     <a data-articles-link="beekadrive" href="help/#articles" target="_blank" rel="noopener" hidden>Articles</a>
   Never put it on a working screen. It stays hidden until there's an article about that app, or when offline.
   A hidden section appears once there is something to show. If the page can't be read, whatever was there stays. */
(function(){
  'use strict';
  var got=null;
  function load(){
    return got||(got=fetch('/articles/',{credentials:'same-origin'}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){
      var d=new DOMParser().parseFromString(t,'text/html'),out=[];
      d.querySelectorAll('.posts .post').forEach(function(li){
        var a=li.querySelector('a[href]'),h=li.querySelector('h2');if(!a||!h)return;
        var u=new URL(a.getAttribute('href'),location.origin+'/articles/');if(u.origin!==location.origin)return;
        out.push({url:u.pathname,title:h.textContent.trim(),apps:(li.dataset.apps||'').split(/\s+/),home:li.dataset.home!=='no'});
      });
      return out}).catch(function(e){got=null;throw e}))
  }
  function fill(box){
    var tag=box.dataset.articles,ul=box.querySelector('ul');if(!ul)return;
    load().then(function(all){
      var hit=all.filter(function(p){return tag==='all'?p.home:p.apps.indexOf(tag)>=0}).slice(0,+box.dataset.max||3);
      if(!hit.length)return;
      var more=ul.querySelector('[data-more]');
      ul.textContent='';
      hit.forEach(function(p){var li=document.createElement('li'),a=document.createElement('a');a.href=p.url;a.textContent=p.title;if('blank' in box.dataset){a.target='_blank';a.rel='noopener'}li.appendChild(a);ul.appendChild(li)});
      if(more)ul.appendChild(more);
      box.hidden=false;
      if(box.id&&location.hash==='#'+box.id)box.scrollIntoView();
    }).catch(function(){});
  }
  function link(a){
    if(navigator.onLine===false)return;
    load().then(function(all){a.hidden=!all.some(function(p){return p.apps.indexOf(a.dataset.articlesLink)>=0})}).catch(function(){});
  }
  function run(root){var r=root||document;r.querySelectorAll('[data-articles]').forEach(fill);r.querySelectorAll('[data-articles-link]').forEach(link)}
  window.beekaArticles=run;   /* for apps that draw their screens later */
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){run()});else run();
})();
