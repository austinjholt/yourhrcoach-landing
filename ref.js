// Partner referral links: yourhrcoach.ai/emerson, /go/<code>, or /?ref=<code>.
// Remembers the partner code (first touch wins) and adds ?ref=<code> to every link into
// app.yourhrcoach.ai, where the app saves it on the new account and on the Stripe subscription.
//
// CO-BRANDED PARTNER PAGES
// To add a partner: add an entry below, drop their logo in /images/partners/<code>.png
// (transparent PNG or SVG, any width, ~200px tall is plenty), and optionally add a vanity
// path (e.g. /emerson) to netlify.toml. /go/<code> works for every partner with no extra setup.
// Partner pages are noindex (meta tag here + X-Robots-Tag header in netlify.toml) so they are
// reachable by direct link only. The app shows the same logo on its sign-in screen.
var YHC_PARTNERS = {
  // offer: optional discount line shown on the partner page; the app applies the matching Stripe
  // coupon at checkout (yourhrcoach repo, netlify/functions/lib/partner-offers.js). Keep the two in sync.
  // pct: optional percent off; pricing sections (homepage #pricing, /pricing) then show the partner price on every plan.
  emerson:       { name: 'Emerson & Company', logo: '/images/partners/emerson.png', offer: 'Emerson clients save 10% for life.', short: 'Emerson', pct: 10 },
  readyaimclimb: { name: 'Ready Aim Climb',   logo: '/images/partners/readyaimclimb.png' }
};
// Vanity paths that serve the homepage co-branded (keep in sync with netlify.toml)
var YHC_PARTNER_PATHS = { '/emerson': 'emerson', '/emerson-live': 'emerson-live', '/emerson-live.html': 'emerson-live', '/readyaimclimb': 'readyaimclimb' };

(function () {
  var ok = function (v) { v = String(v || '').trim().toLowerCase(); return /^[a-z0-9_-]{2,40}$/.test(v) ? v : null; };
  var path = location.pathname.replace(/\/+$/, '').toLowerCase();
  var goMatch = path.match(/^\/go\/([^\/]+)$/);
  var fromPath = YHC_PARTNER_PATHS[path] || (goMatch ? ok(decodeURIComponent(goMatch[1])) : null);
  var fromUrl = ok(new URLSearchParams(location.search).get('ref')) || fromPath;
  var ref = null;
  try {
    if (fromUrl && !localStorage.getItem('yhc_ref')) {
      localStorage.setItem('yhc_ref', fromUrl);
      localStorage.setItem('yhc_ref_at', new Date().toISOString());
    }
    ref = ok(localStorage.getItem('yhc_ref')) || fromUrl;
  } catch (e) { ref = fromUrl; }

  // Co-brand only when the visitor arrived on a partner link (not on later plain visits).
  var partnerCode = fromUrl ? fromUrl.split('-')[0] : null;
  var partner = partnerCode && YHC_PARTNERS[partnerCode];
  if (fromUrl) hideFromSearch();

  if (ref) {
    var tag = function (a) {
      try {
        var u = new URL(a.href, location.href);
        if (u.hostname !== 'app.yourhrcoach.ai' || u.searchParams.get('ref')) return;
        u.searchParams.set('ref', ref); a.href = u.toString();
      } catch (e) {}
    };
    var tagAll = function () { document.querySelectorAll('a[href*="app.yourhrcoach.ai"]').forEach(tag); };
    onReady(tagAll);
    // catch links added later / changed by other scripts
    document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href]'); if (a) tag(a); }, true);
  }
  if (partner) onReady(function () { coBrand(partner); });

  // Partner pricing: partner URLs only, like all partner branding. The plain domain must never show a
  // partner, even to someone who used a partner link before (their remembered ref still gets the
  // checkout coupon). Links to /pricing carry the code so the partner price follows them there.
  if (partner && partner.pct) onReady(function () {
    partnerPricing(partner);
    document.querySelectorAll('a[href="/pricing"]').forEach(function (a) { a.setAttribute('href', '/pricing?ref=' + encodeURIComponent(fromUrl)); });
  });

  function onReady(fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); }

  // Partner/referral URLs must never show up in Google: noindex and drop the canonical.
  function hideFromSearch() {
    var m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex, nofollow';
    document.head.appendChild(m);
    var c = document.querySelector('link[rel="canonical"]'); if (c) c.parentNode.removeChild(c);
  }

  function partnerMark(p, cls) {
    var wrap = document.createElement('span'); wrap.className = cls;
    var img = new Image(); img.src = p.logo; img.alt = p.name;
    img.onerror = function () { wrap.textContent = p.name; wrap.classList.add('yhc-pm-text'); };
    wrap.appendChild(img);
    return wrap;
  }

  function money(n) { return '$' + (Math.round(n * 100) / 100).toFixed(2).replace(/\.00$/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  function partnerPricing(p) {
    var cards = document.querySelector('.pricing-cards');
    if (!cards || cards.getAttribute('data-partner-priced')) return;
    cards.setAttribute('data-partner-priced', '1');
    var short = p.short || p.name;
    var css = document.createElement('style');
    css.textContent =
      '.yhc-offer-banner{position:relative;display:flex;align-items:center;gap:22px;max-width:760px;margin:34px auto 6px;padding:20px 26px;background:linear-gradient(135deg,#f3faf5 0%,#ffffff 60%,#fffaf0 100%);border:1.5px solid rgba(74,158,107,0.35);border-radius:18px;box-shadow:0 14px 40px rgba(53,122,82,0.12);text-align:left;overflow:hidden}' +
      '.yhc-offer-banner:before{content:"";position:absolute;left:0;top:0;bottom:0;width:6px;background:linear-gradient(180deg,#4a9e6b,#357a52)}' +
      '.yhc-offer-logo{flex-shrink:0;padding-right:22px;border-right:1px solid #e2e8f0;display:flex;align-items:center}' +
      '.yhc-offer-logo img{max-height:52px;max-width:160px;display:block}' +
      '.yhc-offer-logo.yhc-pm-text{font-size:17px}' +
      '.yhc-offer-pct{flex-shrink:0;font-family:"Cormorant Garamond",serif;font-weight:700;font-size:52px;line-height:.9;color:#357a52;text-align:center}' +
      '.yhc-offer-pct small{display:block;font-family:"DM Sans",sans-serif;font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#c9a84c;margin-top:4px}' +
      '.yhc-offer-copy{flex:1;min-width:0}' +
      '.yhc-offer-title{font-family:"DM Sans",sans-serif;font-size:17px;font-weight:700;color:#2d3748;margin:0 0 4px;line-height:1.35}' +
      '.yhc-offer-sub{font-size:13.5px;color:#4a5568;margin:0;line-height:1.5}' +
      '.yhc-offer-sub strong{color:#357a52}' +
      '.yhc-was{display:block;font-family:"DM Sans",sans-serif;font-size:14px;font-weight:500;color:#a0aec0;text-decoration:line-through;line-height:1.2;margin-bottom:2px}' +
      '.yhc-was-note{display:inline-block;margin:0 0 6px;padding:3px 10px;border-radius:20px;background:rgba(74,158,107,0.12);color:#357a52;font-size:11.5px;font-weight:700;letter-spacing:.3px}' +
      '@media (max-width:640px){.yhc-offer-banner{flex-direction:column;align-items:flex-start;gap:12px;padding:18px 20px 18px 24px}.yhc-offer-logo{border-right:0;padding-right:0}.yhc-offer-pct{text-align:left;font-size:44px}}';
    document.head.appendChild(css);

    var b = document.createElement('div'); b.className = 'yhc-offer-banner'; b.setAttribute('role', 'note');
    b.appendChild(partnerMark(p, 'yhc-offer-logo'));
    var pct = document.createElement('div'); pct.className = 'yhc-offer-pct';
    pct.innerHTML = p.pct + '%<small>off for life</small>';
    b.appendChild(pct);
    var copy = document.createElement('div'); copy.className = 'yhc-offer-copy';
    var t1 = document.createElement('p'); t1.className = 'yhc-offer-title';
    t1.textContent = short + ' clients save ' + p.pct + '% on every plan, for life.';
    var t2 = document.createElement('p'); t2.className = 'yhc-offer-sub';
    t2.innerHTML = 'Your discount is <strong>applied automatically at checkout</strong>. No code needed. Start with the same 7-day free trial.';
    copy.appendChild(t1); copy.appendChild(t2); b.appendChild(copy);
    cards.parentNode.insertBefore(b, cards);

    // Each plan: strike the list price, show the partner price.
    cards.querySelectorAll('.pricing-price').forEach(function (el) {
      var first = el.firstChild;
      if (!first || first.nodeType !== 3) return;
      var list = parseFloat(first.nodeValue.replace(/[^0-9.]/g, ''));
      if (!list) return;
      var unit = el.querySelector('span'); unit = unit ? unit.textContent : '';
      var was = document.createElement('span'); was.className = 'yhc-was';
      was.textContent = money(list) + unit;
      el.parentNode.insertBefore(was, el);
      first.nodeValue = money(list * (100 - p.pct) / 100);
      var note = document.createElement('div'); note.className = 'yhc-was-note';
      note.textContent = short + ' price · ' + p.pct + '% off for life';
      el.parentNode.insertBefore(note, el.nextSibling);
    });

    // The coupon is applied for them, and Stripe then hides the promo-code box: swap that line.
    document.querySelectorAll('.pricing-note').forEach(function (n) {
      var f = n.firstChild;
      if (f && f.nodeType === 3 && /coupon/i.test(f.nodeValue)) f.nodeValue = f.nodeValue.replace(/Have a coupon\? Enter it at checkout\./, 'Your ' + short + ' ' + p.pct + '% discount is applied automatically at checkout.');
    });
  }

  function coBrand(p) {
    var css = document.createElement('style');
    css.textContent =
      '.yhc-nav-x{color:#a0aec0;font-size:18px;font-weight:300;margin:0 2px}' +
      '.yhc-nav-partner{display:inline-flex;align-items:center;height:36px}' +
      '.yhc-nav-partner img{max-height:34px;max-width:150px;display:block}' +
      '.yhc-pm-text{font-family:"DM Sans",sans-serif;font-weight:600;font-size:15px;color:#495459;white-space:nowrap}' +
      '.yhc-partner-strip{display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:12px 18px;margin-bottom:22px;box-shadow:0 6px 24px rgba(0,0,0,0.05);max-width:520px}' +
      '.yhc-partner-strip .yhc-strip-logo img{max-height:46px;max-width:170px;display:block}' +
      '.yhc-partner-strip .yhc-strip-logo.yhc-pm-text{font-size:17px}' +
      '.yhc-strip-text{font-size:13.5px;color:#4a5568;line-height:1.4;border-left:1px solid #e2e8f0;padding-left:14px}' +
      '.yhc-strip-text strong{color:#357a52}' +
      '.yhc-strip-offer{display:inline-block;margin-top:4px;font-weight:700;color:#357a52}' +
      '@media (max-width:768px){.yhc-nav-x,.yhc-nav-partner{display:none}.yhc-partner-strip{flex-direction:column;align-items:flex-start;gap:8px}.yhc-strip-text{border-left:0;padding-left:0}}';
    document.head.appendChild(css);

    var logo = document.querySelector('.nav-logo');
    if (logo) {
      // keep YHC logo + partner logo together on the left side of the nav
      var group = document.createElement('div'); group.style.cssText = 'display:flex;align-items:center;gap:12px';
      logo.parentNode.insertBefore(group, logo);
      var x = document.createElement('span'); x.className = 'yhc-nav-x'; x.textContent = '×';
      group.appendChild(logo); group.appendChild(x); group.appendChild(partnerMark(p, 'yhc-nav-partner'));
    }

    var hero = document.querySelector('.hero-content');
    if (hero) {
      var strip = document.createElement('div'); strip.className = 'yhc-partner-strip';
      strip.appendChild(partnerMark(p, 'yhc-strip-logo'));
      var t = document.createElement('div'); t.className = 'yhc-strip-text';
      t.innerHTML = 'Brought to you by <strong></strong>, in partnership with Your HR Coach.';
      t.querySelector('strong').textContent = p.name;
      if (p.offer) { var o = document.createElement('span'); o.className = 'yhc-strip-offer'; o.textContent = p.offer; t.appendChild(document.createElement('br')); t.appendChild(o); }
      strip.appendChild(t);
      hero.insertBefore(strip, hero.firstChild);
    }
  }
})();
