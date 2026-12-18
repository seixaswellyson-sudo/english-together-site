/* English Together, opt-in landing analytics v2. No persistent analytics identifiers. */
(function () {
  'use strict';
  var PATH = '/english-together-site/';
  var EP = 'https://script.google.com/macros/s/AKfycbwLXFknrANUBdoehWr6ph-PdunZfbEA6SYC5g45QGMG-I70Ed3VJgKpq9ZTjsGRn92XXg/exec';
  if (!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(EP)) return;
  var CONSENT = 'englishtogether.cookies.v1';
  var SECTIONS = { inicio:'.ln-hero2', pratica:'.ln-practice', mensagem:'.ln-manifesto', metodo:'#metodo', desafios:'.ln-scatter', depoimentos:'#depoimentos', professor:'#sobre', investimento:'#investimento', perguntas:'#perguntas', rodape:'.ln-footer' };
  var NAMES = Object.keys(SECTIONS);
  if (location.hostname !== 'seixaswellyson-sudo.github.io' || location.pathname !== PATH ||
      !window.crypto || !crypto.getRandomValues || navigator.globalPrivacyControl ||
      navigator.doNotTrack === '1' || window.doNotTrack === '1') return;
  function permitted() {
    try {
      var choice = localStorage.getItem(CONSENT);
      return choice === 'accepted' || /^essential(?:\+analytics)(?:\+marketing)?$/.test(choice || '');
    } catch (ignore) { return false; }
  }
  function landing() { return location.pathname === PATH && !/^#\//.test(location.hash); }
  function token() {
    return Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(16)), function (v) {
      return v.toString(16).padStart(2, '0');
    }).join('');
  }
  var page = null, seq, depth, travel, spans, active, stamp, stopped, seen, frame;
  function send(kind, metrics) {
    if (!page || !permitted() || !landing()) return;
    var msg = JSON.stringify(Object.assign({schema:'et-engagement-v2', page:PATH, view:page, seq:++seq, kind:kind}, metrics));
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(EP, new Blob([msg], {type:'text/plain'}))) return;
    } catch (ignore) {}
    try {
      fetch(EP, {method:'POST', mode:'no-cors', credentials:'omit', keepalive:true, headers:{'Content-Type':'text/plain'}, body:msg}).catch(function () {});
    } catch (ignore) {}
  }
  function measure(now) {
    if (stamp && active) spans[active] += Math.min(1000, Math.max(0, now - stamp));
    var h = window.innerHeight, doc = document.documentElement.scrollHeight, y = Math.max(0, window.scrollY);
    if (doc > 0 && h > 0) {
      depth = Math.max(depth, Math.min(100, Math.round((y + h) * 100 / doc)));
      travel = Math.max(travel, doc <= h ? 0 : Math.min(100, Math.round(100 * y / (doc - h))));
    }
    var candidate = '', largest = 0;
    NAMES.forEach(function (key) {
      var el = document.querySelector(SECTIONS[key]); if (!el) return;
      var r = el.getBoundingClientRect(), height = Math.min(r.bottom, h) - Math.max(0, r.top);
      if (height < Math.min(48, r.height * 0.5) || height <= 0 || document.defaultView.getComputedStyle(el).visibility === 'hidden') return;
      seen[key] = true;
      if (height > largest) { largest = height; candidate = key; }
    });
    active = candidate; stamp = now;
  }
  function tick() {
    if (!permitted() || !landing()) { page = null; return; }
    if (document.visibilityState !== 'visible' || !document.querySelector(SECTIONS.inicio)) return;
    if (!page) {
      page = token(); seq = 0; depth = 0; travel = 0; spans = {}; seen = {};
      NAMES.forEach(function (name) { spans[name] = 0; });
      active = ''; stamp = 0; stopped = false;
      send('view', {});
    } else if (stopped) {
      stamp = 0; stopped = false;
    }
    measure(performance.now());
  }
  function snapshot() {
    if (!page || stopped || !permitted() || !landing()) return;
    measure(performance.now()); stopped = true; stamp = 0;
    var seconds = {};
    NAMES.forEach(function (name) { if (seen[name]) seconds[name] = Math.min(86400, Math.round(spans[name] / 100) / 10); });
    send('snapshot', {depth:depth, travel:travel, last:active || 'indefinida', dwell:seconds});
  }
  function oncePerFrame() {
    if (frame || !permitted()) return;
    frame = requestAnimationFrame(function () { frame = 0; tick(); });
  }
  function anchorGroup(el) {
    for (var i = 0; i < NAMES.length; i++) if (el.closest(SECTIONS[NAMES[i]])) return NAMES[i];
    return el.closest('header,nav') ? 'menu' : 'outro';
  }
  function control(el) {
    if (el.closest('.etc-fab')) return 'chat:botao';
    var href = el.getAttribute('href');
    if (href && href[0] === '#') {
      var nav = {metodo:'metodo',sobre:'professor',depoimentos:'depoimentos',investimento:'investimento',perguntas:'perguntas'};
      if (Object.prototype.hasOwnProperty.call(nav, href.slice(1))) return 'menu:' + nav[href.slice(1)];
    }
    if (href) {
      try {
        var u = new URL(href, location.href);
        if (u.protocol !== 'https:') return '';
        var where = anchorGroup(el);
        if (u.hostname === 'pay.kiwify.com.br') return 'checkout:' + where;
        if (u.hostname === 'wa.me' || u.hostname === 'api.whatsapp.com') return 'whatsapp:' + (el.closest('.etc-panel,[class^="etc-"],[class*=" etc-"]') ? 'chat' : where);
      } catch (ignore) {}
    }
    if (el.closest('.ln-faq') && el.hasAttribute('aria-expanded')) return 'perguntas:abrir';
    return '';
  }
  document.addEventListener('click', function (ev) {
    var el = ev.target && ev.target.closest && ev.target.closest('a,button,.etc-fab');
    if (!el || !ev.isTrusted) return;
    if (el.closest('.cookie')) { setTimeout(tick, 0); return; }
    if (!permitted() || !landing()) return;
    var key = control(el);
    if (key && (key !== 'perguntas:abrir' || el.getAttribute('aria-expanded') === 'false')) {
      tick(); send('click', {control:key});
    }
  }, true);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') snapshot(); else tick();
  });
  window.addEventListener('pagehide', snapshot);
  window.addEventListener('pageshow', tick);
  window.addEventListener('storage', function (e) { if (e.key === CONSENT || e.key === null) tick(); });
  window.addEventListener('hashchange', tick);
  window.addEventListener('scroll', oncePerFrame, {passive:true});
  window.addEventListener('resize', oncePerFrame, {passive:true});
  setInterval(tick, 500);
  tick();
})();
