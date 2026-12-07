/* Website chat widget (shared by oncallhrgroup.com and yourhrcoach.ai; keep both copies identical).
   Talks to the app endpoint POST https://app.yourhrcoach.ai/api/site-chat (repo austinjholt/yourhrcoach, lib/site-chat.js).
   Configure with data-* attributes on the <script> tag:
     data-site="hrs|yhc"  data-title  data-subtitle  data-greeting  data-chips="a|b|c"  data-teaser
     data-accent  data-accent-dark  data-avatar (image url)  data-phone  data-mobile-bottom (px, clears sticky bars)
   QA against an app deploy preview: open the page with ?chat_api=https://deploy-preview-N--<app>.netlify.app */
(function () {
  if (window.__siteChat) return; window.__siteChat = 1;
  var tag = document.currentScript || document.querySelector('script[data-site][src*="chat-widget"]');
  if (!tag) return;
  var d = tag.dataset, SITE = d.site || 'yhc';
  var API = 'https://app.yourhrcoach.ai/api/site-chat';
  try {
    var q = new URLSearchParams(location.search).get('chat_api');
    if (q && /^https:\/\/[a-z0-9-]+\.netlify\.app$/.test(q)) sessionStorage.setItem('sc_api', q);
    var saved = sessionStorage.getItem('sc_api'); if (saved) API = saved + '/api/site-chat';
  } catch (e) {}
  var ACC = d.accent || '#357a52', ACC2 = d.accentDark || '#24573a', PHONE = d.phone || '816.600.4215';
  var TITLE = d.title || 'Chat with us', SUB = d.subtitle || 'Usually answers right away';
  var GREET = d.greeting || 'Hi! What can I help you with today?';
  var CHIPS = (d.chips || '').split('|').filter(Boolean);
  var KEY = 'sc_' + SITE;
  var st = { open: false, msgs: [], notified: false, busy: false, teaserOff: false, sumN: 0 };
  try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.t > Date.now() - 864e5) { st.msgs = s.msgs || []; st.notified = !!s.notified; st.teaserOff = !!s.teaserOff; st.sumN = s.sumN || 0; } } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), msgs: st.msgs.slice(-30), notified: st.notified, teaserOff: st.teaserOff, sumN: st.sumN })); } catch (e) {} }
  function track(name, p) { try { if (window.gtag) gtag('event', name, Object.assign({ chat_site: SITE }, p || {})); } catch (e) {} }

  var css = '#sc-root{--sc:' + ACC + ';--sc2:' + ACC2 + ';font:15px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#1d2420}' +
  '#sc-root *{box-sizing:border-box}' +
  '#sc-btn{position:fixed;right:20px;bottom:20px;z-index:2147483000;width:60px;height:60px;border-radius:50%;border:0;background:var(--sc);color:#fff;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.22);display:flex;align-items:center;justify-content:center;transition:transform .15s}' +
  '#sc-btn:hover{transform:scale(1.06)}#sc-btn svg{width:28px;height:28px}' +
  '#sc-dot{position:absolute;top:3px;right:3px;width:13px;height:13px;border-radius:50%;background:#e8483b;border:2px solid #fff}' +
  '#sc-teaser{position:fixed;right:92px;bottom:30px;z-index:2147483000;background:#fff;border-radius:14px;padding:11px 34px 11px 14px;box-shadow:0 8px 28px rgba(0,0,0,.16);max-width:250px;font-size:14px;cursor:pointer;animation:sc-in .3s ease}' +
  '#sc-teaser b{display:block;font-size:14px;margin-bottom:2px}#sc-tx{position:absolute;top:4px;right:6px;border:0;background:none;font-size:18px;color:#888;cursor:pointer;padding:2px 6px}' +
  '#sc-panel{position:fixed;right:20px;bottom:92px;z-index:2147483001;width:380px;max-width:calc(100vw - 24px);height:min(600px,calc(100vh - 120px));background:#fff;border-radius:18px;box-shadow:0 18px 50px rgba(0,0,0,.25);display:none;flex-direction:column;overflow:hidden;animation:sc-in .2s ease}' +
  '#sc-panel.open{display:flex}@keyframes sc-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}' +
  '#sc-head{background:linear-gradient(135deg,var(--sc),var(--sc2));color:#fff;padding:14px 14px 14px 16px;display:flex;align-items:center;gap:11px}' +
  '#sc-av{width:40px;height:40px;border-radius:50%;background:#fff center/74% no-repeat;flex:none;position:relative}' +
  '#sc-av:after{content:"";position:absolute;right:0;bottom:0;width:11px;height:11px;border-radius:50%;background:#3ddc84;border:2px solid var(--sc)}' +
  '#sc-ht{flex:1;min-width:0}#sc-ht b{display:block;font-size:16px}#sc-ht span{font-size:12.5px;opacity:.9}' +
  '#sc-x{border:0;background:rgba(255,255,255,.15);color:#fff;width:32px;height:32px;border-radius:50%;font-size:20px;line-height:1;cursor:pointer}' +
  '#sc-log{flex:1;overflow-y:auto;padding:16px 14px;background:#f6f7f5;display:flex;flex-direction:column;gap:10px}' +
  '.sc-m{max-width:85%;padding:10px 13px;border-radius:16px;white-space:pre-wrap;word-wrap:break-word;font-size:14.5px}' +
  '.sc-a{background:#fff;border:1px solid #e6e9e4;border-bottom-left-radius:5px;align-self:flex-start}' +
  '.sc-u{background:var(--sc);color:#fff;border-bottom-right-radius:5px;align-self:flex-end}' +
  '.sc-a a{color:var(--sc2);font-weight:600;word-break:break-word}' +
  '.sc-chips{display:flex;flex-wrap:wrap;gap:7px;margin-top:2px}.sc-chip{border:1px solid var(--sc);color:var(--sc2);background:#fff;border-radius:18px;padding:7px 12px;font-size:13.5px;cursor:pointer}.sc-chip:hover{background:var(--sc);color:#fff}' +
  '.sc-typing{display:flex;gap:4px;padding:13px 14px}.sc-typing i{width:7px;height:7px;border-radius:50%;background:#9aa39c;animation:sc-b 1.2s infinite}.sc-typing i:nth-child(2){animation-delay:.15s}.sc-typing i:nth-child(3){animation-delay:.3s}@keyframes sc-b{0%,60%,100%{opacity:.3;transform:none}30%{opacity:1;transform:translateY(-3px)}}' +
  '#sc-person{display:block;text-align:center;font-size:13px;color:var(--sc2);background:#fff;border:0;border-top:1px solid #eceee9;padding:8px;cursor:pointer;width:100%;font-weight:600}' +
  '#sc-form{display:flex;gap:8px;padding:10px 10px 6px;border-top:1px solid #eceee9;background:#fff}' +
  '#sc-in{flex:1;border:1px solid #d5d9d3;border-radius:22px;padding:10px 14px;font:inherit;font-size:15px;resize:none;max-height:110px;outline:none}#sc-in:focus{border-color:var(--sc)}' +
  '#sc-send{width:42px;height:42px;border-radius:50%;border:0;background:var(--sc);color:#fff;cursor:pointer;flex:none}#sc-send:disabled{opacity:.45;cursor:default}' +
  '#sc-foot{font-size:11px;color:#8a918b;text-align:center;padding:0 10px 8px;background:#fff}' +
  '.sc-lead{background:#fff;border:1px solid #e6e9e4;border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px;align-self:stretch}' +
  '.sc-lead b{font-size:14.5px}.sc-lead input,.sc-lead textarea{border:1px solid #d5d9d3;border-radius:9px;padding:9px 11px;font:inherit;font-size:14.5px;width:100%}.sc-lead textarea{resize:vertical;min-height:60px}' +
  '.sc-lead button{background:var(--sc);color:#fff;border:0;border-radius:10px;padding:10px;font-weight:700;cursor:pointer;font-size:14.5px}.sc-lead .sc-err{color:#c0392b;font-size:13px}.sc-hp{position:absolute;left:-9999px}' +
  '@media(max-width:560px){#sc-panel{right:0;bottom:0;width:100vw;max-width:100vw;height:100%;max-height:100%;border-radius:0}#sc-btn{bottom:' + (d.mobileBottom || 16) + 'px;right:14px;width:56px;height:56px}#sc-teaser{display:none!important}#sc-in{font-size:16px}}';

  var root = document.createElement('div'); root.id = 'sc-root';
  var style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
  var chatSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>';
  root.innerHTML =
    '<div id="sc-teaser" role="button" tabindex="0" hidden><button id="sc-tx" aria-label="Dismiss">×</button><b>' + esc(d.teaserTitle || 'Questions?') + '</b>' + esc(d.teaser || 'Chat with us, we answer right away.') + '</div>' +
    '<button id="sc-btn" aria-label="Open chat" aria-expanded="false">' + chatSvg + '<span id="sc-dot" hidden></span></button>' +
    '<div id="sc-panel" role="dialog" aria-label="' + esc(TITLE) + '">' +
      '<div id="sc-head"><div id="sc-av"' + (d.avatar ? ' style="background-image:url(&quot;' + esc(d.avatar.replace(/["'()\\]/g, '')) + '&quot;)"' : '') + '></div><div id="sc-ht"><b>' + esc(TITLE) + '</b><span>' + esc(SUB) + '</span></div><button id="sc-x" aria-label="Close chat">×</button></div>' +
      '<div id="sc-log" aria-live="polite"></div>' +
      '<button id="sc-person" type="button">Prefer a real person? Leave your info →</button>' +
      '<form id="sc-form"><textarea id="sc-in" rows="1" placeholder="Type your question…" aria-label="Your message" maxlength="1500"></textarea><button id="sc-send" type="submit" aria-label="Send"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M3 20.5l18-8.5L3 3.5v6.6l12 1.9-12 1.9z"/></svg></button></form>' +
      '<div id="sc-foot">AI assistant for our team · not legal advice · <a href="tel:' + PHONE.replace(/\D/g, '') + '" style="color:inherit">' + esc(PHONE) + '</a></div>' +
    '</div>';
  document.body.appendChild(root);
  var $ = function (id) { return document.getElementById(id); };
  var log = $('sc-log'), input = $('sc-in'), panel = $('sc-panel');

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // Escape, then turn [label](https://..), bare URLs, emails and **bold** into markup.
  function fmt(t) {
    var h = esc(t);
    h = h.replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, function (_, l, u) { return '<a href="' + u + '" target="_blank" rel="noopener">' + l + '</a>'; });
    h = h.replace(/(^|[\s(])(https:\/\/[^\s<)]+[^\s<).,!?;:])/g, function (_, p, u) { return p + '<a href="' + u + '" target="_blank" rel="noopener">' + u.replace(/^https:\/\/(www\.)?/, '') + '</a>'; });
    h = h.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    return h;
  }
  function bubble(role, text) {
    var el = document.createElement('div'); el.className = 'sc-m ' + (role === 'user' ? 'sc-u' : 'sc-a');
    if (role === 'user') el.textContent = text; else el.innerHTML = fmt(text);
    log.appendChild(el); log.scrollTop = log.scrollHeight; return el;
  }
  function render() {
    log.innerHTML = '';
    bubble('assistant', GREET);
    st.msgs.forEach(function (m) { bubble(m.role, m.content); });
    if (!st.msgs.length && CHIPS.length) {
      var c = document.createElement('div'); c.className = 'sc-chips';
      CHIPS.forEach(function (t) { var b = document.createElement('button'); b.type = 'button'; b.className = 'sc-chip'; b.textContent = t; b.onclick = function () { send(t); }; c.appendChild(b); });
      log.appendChild(c);
    }
  }
  function setOpen(o) {
    st.open = o; panel.classList.toggle('open', o); $('sc-btn').setAttribute('aria-expanded', o);
    $('sc-teaser').hidden = true; $('sc-dot').hidden = true;
    if (o) { st.teaserOff = true; save(); render(); track('chat_open'); if (window.matchMedia('(min-width:561px)').matches) setTimeout(function () { input.focus(); }, 50); }
    $('sc-btn').style.display = o && window.matchMedia('(max-width:560px)').matches ? 'none' : '';
  }
  function send(text) {
    text = String(text || '').trim(); if (!text || st.busy) return;
    var chips = log.querySelector('.sc-chips'); if (chips) chips.remove();
    st.msgs.push({ role: 'user', content: text.slice(0, 1500) }); bubble('user', text); save();
    input.value = ''; input.style.height = '';
    if (st.msgs.filter(function (m) { return m.role === 'user'; }).length === 1) track('chat_message');
    st.busy = true; $('sc-send').disabled = true;
    var typing = document.createElement('div'); typing.className = 'sc-m sc-a sc-typing'; typing.innerHTML = '<i></i><i></i><i></i>'; log.appendChild(typing); log.scrollTop = log.scrollHeight;
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ site: SITE, messages: st.msgs.slice(-30), page: location.href, notified: st.notified }) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var reply = j.reply || ('Sorry, something went wrong. Please call ' + PHONE + '.');
        st.msgs.push({ role: 'assistant', content: reply });
        if (j.lead_sent) { st.notified = true; leadTracked(); }
        save(); typing.remove(); bubble('assistant', reply);
      })
      .catch(function () { typing.remove(); bubble('assistant', 'Sorry, I lost the connection. Please try again, or call ' + PHONE + '.'); })
      .then(function () { st.busy = false; $('sc-send').disabled = false; idle(); });
  }
  // Conversation summary email to the team: sent when the visitor leaves/hides the page or goes idle 5 min,
  // and again (marked continued) only if new messages arrived since. text/plain avoids a CORS preflight so keepalive works on unload.
  var idleT;
  function summarize() {
    clearTimeout(idleT);
    var n = st.msgs.length;
    if (st.busy || n <= st.sumN || !st.msgs.some(function (m) { return m.role === 'user'; })) return;
    var update = st.sumN > 0; st.sumN = n; save();
    try { fetch(API, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ site: SITE, summary: true, update: update, page: location.href, messages: st.msgs.slice(-30) }) }).catch(function () {}); } catch (e) {}
  }
  function idle() { clearTimeout(idleT); idleT = setTimeout(summarize, 5 * 60000); }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') summarize(); });
  window.addEventListener('pagehide', summarize);
  function leadTracked() { track('generate_lead', { method: 'chat' }); try { if (window.fbq) fbq('track', 'Lead', { content_name: 'website chat' }); } catch (e) {} }
  function leadForm() {
    if (log.querySelector('.sc-lead')) { log.querySelector('.sc-lead input').focus(); return; }
    var f = document.createElement('form'); f.className = 'sc-lead';
    f.innerHTML = '<b>Leave your info and someone from our team will reach out.</b>' +
      '<input name="name" placeholder="Your name" autocomplete="name" required maxlength="80">' +
      '<input name="email" type="email" placeholder="Email" autocomplete="email" maxlength="254">' +
      '<input name="phone" type="tel" placeholder="Phone (optional if you gave an email)" autocomplete="tel" maxlength="30">' +
      '<textarea name="note" placeholder="What can we help with?" maxlength="1500"></textarea>' +
      '<input name="website" class="sc-hp" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<div class="sc-err" hidden></div><button type="submit">Send to the team</button>';
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var v = function (n) { return f.elements[n].value.trim(); }, err = f.querySelector('.sc-err');
      if (!v('email') && v('phone').replace(/\D/g, '').length < 10) { err.textContent = 'Please add an email or phone number.'; err.hidden = false; return; }
      var btn = f.querySelector('button'); btn.disabled = true; btn.textContent = 'Sending…';
      fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ site: SITE, page: location.href, messages: st.msgs.slice(-30), website: v('website'), lead: { name: v('name'), email: v('email'), phone: v('phone'), note: v('note') } }) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (x) {
          if (!x.ok || !x.j.ok) throw new Error(x.j.error || 'failed');
          f.remove(); st.notified = true; leadTracked();
          var msg = 'Thanks, ' + (v('name').split(' ')[0] || 'got it') + '! Someone from our team will reach out soon. If it is urgent, call ' + PHONE + '.';
          st.msgs.push({ role: 'assistant', content: msg }); save(); bubble('assistant', msg); idle();
        })
        .catch(function (e) { err.textContent = e.message && e.message !== 'failed' ? e.message : 'Sorry, that did not go through. Please call ' + PHONE + '.'; err.hidden = false; btn.disabled = false; btn.textContent = 'Send to the team'; });
    };
    log.appendChild(f); log.scrollTop = log.scrollHeight; f.elements.name.focus();
    track('chat_handoff_open');
  }

  $('sc-btn').onclick = function () { setOpen(!st.open); };
  $('sc-x').onclick = function () { setOpen(false); };
  $('sc-person').onclick = leadForm;
  $('sc-teaser').onclick = function (e) { if (e.target.id === 'sc-tx') { e.stopPropagation(); $('sc-teaser').hidden = true; st.teaserOff = true; save(); return; } setOpen(true); };
  $('sc-form').onsubmit = function (e) { e.preventDefault(); send(input.value); };
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input.value); } });
  input.addEventListener('input', function () { input.style.height = ''; input.style.height = Math.min(input.scrollHeight, 110) + 'px'; });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && st.open) setOpen(false); });
  if (!st.teaserOff) setTimeout(function () { if (!st.open) { $('sc-teaser').hidden = false; $('sc-dot').hidden = false; } }, 6000);
})();
