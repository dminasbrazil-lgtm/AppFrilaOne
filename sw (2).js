// FrilaOne — Service Worker
// Este arquivo cuida de detectar quando existe uma versão nova do app.
// De propósito, ele NÃO guarda nada em cache — assim, toda vez que alguém
// abre o app, o conteúdo vem sempre direto do servidor, nunca de uma versão
// antiga guardada no celular. Isso é o que garante que as atualizações
// cheguem sozinhas pra quem já instalou o app, sem precisar desinstalar.

self.addEventListener('install', function(e){
  // Assim que uma versão nova desse arquivo for encontrada, ativa na hora,
  // sem esperar todas as abas antigas fecharem.
  self.skipWaiting();
});

self.addEventListener('activate', function(e){
  // Assume o controle de todas as telas abertas do app imediatamente.
  e.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', function(e){
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).catch(function(){
      return new Response(
        '<h2 style="font-family:sans-serif;text-align:center;margin-top:40px">FrilaOne está offline no momento</h2>',
        { headers: { 'Content-Type': 'text/html' } }
      );
    })
  );
});

// ── AVISOS NO CELULAR (push) ──
// O servidor manda só os dados (título, texto, link). Aqui o aviso é desenhado com a logo da FrilaOne.
self.addEventListener('push', function(e){
  var d = {};
  try{ var j = e.data ? e.data.json() : {}; d = (j && j.data) ? j.data : (j || {}); }catch(err){ d = {}; }
  var urgente = d.urgente === '1';
  var opcoes = {
    body: d.corpo || '',
    icon: 'icons/icon-192-any.png',
    badge: 'icons/icon-192-any.png',
    tag: d.tag || 'frilaone',
    renotify: true,
    data: { url: d.url || 'https://frilaone.com.br/' },
    vibrate: urgente ? [500,200,500,200,500,200,900] : [200,100,200],
    requireInteraction: urgente
  };
  e.waitUntil(
    self.clients.matchAll({ type:'window', includeUncontrolled:true }).then(function(lista){
      // Se o app está aberto e à vista, o próprio app já avisa (som dentro do app) — não duplica.
      var aberto = lista.some(function(c){ return c.visibilityState === 'visible'; });
      if(aberto) return;
      return self.registration.showNotification(d.titulo || 'FrilaOne', opcoes);
    })
  );
});

self.addEventListener('notificationclick', function(e){
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || 'https://frilaone.com.br/';
  e.waitUntil(
    self.clients.matchAll({ type:'window', includeUncontrolled:true }).then(function(lista){
      for(var i = 0; i < lista.length; i++){
        if(lista[i].url.indexOf('frilaone.com.br') >= 0 && 'focus' in lista[i]) return lista[i].focus();
      }
      if(self.clients.openWindow) return self.clients.openWindow(url);
    })
  );
});
