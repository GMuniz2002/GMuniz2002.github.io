// Cache offline do Prontuário Eletrônico.
// Abre sempre a versão guardada no aparelho e, quando há internet, atualiza o cache em segundo plano.
var VERSION = "prontuario-v1";
var ARQUIVOS = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", function(e){
  e.waitUntil(caches.open(VERSION).then(function(c){ return c.addAll(ARQUIVOS); }).then(function(){ return self.skipWaiting(); }));
});

self.addEventListener("activate", function(e){
  e.waitUntil(
    caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ return k !== VERSION; }).map(function(k){ return caches.delete(k); })); })
      .then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function(e){
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;          // sites externos (ProtectedText etc.) não passam por aqui
  e.respondWith((async function(){
    var cache = await caches.open(VERSION);
    var hit = await cache.match(req, { ignoreSearch: true });
    var refresh = fetch(req).then(function(res){ if (res && res.ok) cache.put(req, res.clone()); return res; });
    if (hit) { refresh.catch(function(){}); return hit; }
    try { return await refresh; }
    catch (err) { return (await cache.match("./index.html")) || Response.error(); }
  })());
});
