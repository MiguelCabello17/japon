/* ===== App instalable: modo sin conexión, aviso de instalación y actualizaciones ===== */
(function(){
  'use strict';
  if (!('serviceWorker' in navigator)) return;
  var ls = { get:function(k){ try{return localStorage.getItem(k);}catch(e){return null;} }, set:function(k,v){ try{localStorage.setItem(k,v);}catch(e){} } };
  var css = document.createElement('style');
  css.textContent =
    '.pwa-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(84px + env(safe-area-inset-bottom));z-index:9999;'+
    'max-width:min(92vw,420px);background:var(--ink,#18202C);color:var(--paper,#F2F4F6);border-radius:14px;padding:12px 14px;'+
    'font:500 14px/1.4 var(--f-body,system-ui);box-shadow:0 8px 24px rgba(0,0,0,.25);display:flex;gap:10px;align-items:center}'+
    '.pwa-toast button{flex:none;border:0;border-radius:10px;padding:8px 12px;font:700 14px var(--f-body,system-ui);background:var(--shu,#C4432A);color:#fff}'+
    '.pwa-toast .x{background:transparent;color:inherit;opacity:.7;padding:8px}';
  document.head.appendChild(css);

  var current = null;
  function toast(html, btnText, onBtn, keep){
    if (current) current.remove();
    var t = document.createElement('div'); t.className = 'pwa-toast'; t.setAttribute('role','status');
    t.innerHTML = '<span style="flex:1">'+html+'</span>';
    if (btnText){ var b=document.createElement('button'); b.textContent=btnText; b.onclick=function(){ onBtn(); t.remove(); }; t.appendChild(b); }
    var x=document.createElement('button'); x.className='x'; x.setAttribute('aria-label','Cerrar'); x.textContent='✕'; x.onclick=function(){ t.remove(); if(keep) ls.set(keep,'1'); }; t.appendChild(x);
    document.body.appendChild(t); current = t;
    return t;
  }

  var hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(function(){});
  navigator.serviceWorker.addEventListener('controllerchange', function(){
    if (hadController) toast('Hay una versión nueva de la guía.', 'Actualizar', function(){ location.reload(); });
    hadController = true;
  });
  navigator.serviceWorker.ready.then(function(){
    if (!ls.get('jp-offline-ok')) { ls.set('jp-offline-ok','1'); setTimeout(function(){ toast('✓ Guía y mapas guardados: ya funciona sin conexión.'); }, 1200); }
  });

  var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  if (standalone || ls.get('jp-install-dismissed')) return;
  var ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function offerAndroid(){
    if (!window.__bip) return;
    toast('Instala la guía como app en este móvil.', 'Instalar', function(){
      var e = window.__bip; window.__bip = null; e.prompt();
    }, 'jp-install-dismissed');
  }
  window.addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); window.__bip = e; offerAndroid(); });
  if (window.__bip) setTimeout(offerAndroid, 1500);
  else if (ios) setTimeout(function(){
    toast('Para tenerla como app: toca <b>Compartir</b> ↑ y luego <b>Añadir a pantalla de inicio</b>.', null, null, 'jp-install-dismissed');
  }, 2500);
})();
