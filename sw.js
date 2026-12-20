/* Работа — офлайн-кэш. Имя кэша меняем при каждой правке файлов. */
var CACHE='work-v3';
var ASSETS=['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png','./icon-maskable-512.png'];

self.addEventListener('install',function(e){
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(ASSETS);}).catch(function(){}));
});

self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});

function timeoutFetch(req,ms){
  return new Promise(function(resolve,reject){
    var t=setTimeout(function(){reject(new Error('timeout'));},ms);
    fetch(req).then(function(r){clearTimeout(t);resolve(r);},function(e){clearTimeout(t);reject(e);});
  });
}

self.addEventListener('fetch',function(e){
  var req=e.request;
  if(req.method!=='GET')return;
  var url;
  try{url=new URL(req.url);}catch(err){return;}
  if(url.origin!==location.origin)return;
  if(req.mode==='navigate'){
    e.respondWith(
      timeoutFetch(req,3000).then(function(r){
        var copy=r.clone();
        caches.open(CACHE).then(function(c){c.put('./index.html',copy);}).catch(function(){});
        return r;
      }).catch(function(){
        return caches.match('./index.html').then(function(r){return r||caches.match('./');});
      })
    );
    return;
  }
  if(/\/data\.json$/.test(url.pathname)){
    e.respondWith(
      timeoutFetch(req,3000).then(function(r){
        var copy=r.clone();
        caches.open(CACHE).then(function(c){c.put('./data.json',copy);}).catch(function(){});
        return r;
      }).catch(function(){
        return caches.match('./data.json').then(function(r){return r||new Response('{"bez_gonki":[],"vse":[],"techka":[],"pravila":[],"zarplata":[],"pisma":[],"lyudi":[],"marks":{},"razbor":[],"fresh":[],"novators":[],"nov_companies":[],"smysl":[]}',{headers:{'Content-Type':'application/json; charset=utf-8'}});});
      })
    );
    return;
  }
  e.respondWith(
    caches.match(req).then(function(hit){
      return hit||fetch(req).then(function(r){
        var copy=r.clone();
        caches.open(CACHE).then(function(c){c.put(req,copy);}).catch(function(){});
        return r;
      }).catch(function(){return hit;});
    })
  );
});
