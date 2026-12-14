/* BLS SERVICE — UI behaviour (no dependencies) */
(function () {
  'use strict';
  var I = window.BLS_I18N || {};
  var CFG = window.BLS_CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var F = function (form, n) { return form.elements.namedItem(n); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function track(event, data) {
    window.dataLayer = window.dataLayer || [];
    var o = { event: event }; for (var k in data) o[k] = data[k];
    window.dataLayer.push(o);
  }

  /* ---------------- Header shadow ---------------- */
  var header = $('.header');
  function onScroll() { if (header) header.classList.toggle('is-scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------------- Phones dropdown ---------------- */
  var phones = $('.phones');
  if (phones) {
    var pbtn = $('.phones__btn', phones);
    var setOpen = function (v) { phones.classList.toggle('is-open', v); pbtn.setAttribute('aria-expanded', v); };
    pbtn.addEventListener('click', function (e) { e.stopPropagation(); setOpen(!phones.classList.contains('is-open')); });
    document.addEventListener('click', function (e) { if (!phones.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
  }

  /* ---------------- Mobile menu ---------------- */
  var mnav = $('#mnav');
  var burger = $('.header .burger');
  function menu(open) {
    if (!mnav) return;
    if (open) { mnav.hidden = false; requestAnimationFrame(function () { mnav.classList.add('is-open'); }); }
    else { mnav.classList.remove('is-open'); setTimeout(function () { if (!mnav.classList.contains('is-open')) mnav.hidden = true; }, 360); }
    document.documentElement.style.overflow = open ? 'hidden' : '';
    if (burger) burger.setAttribute('aria-expanded', open);
    if (open) { var c = $('.mnav__close', mnav); c && c.focus(); } else if (burger) burger.focus({ preventScroll: true });
  }
  if (burger) burger.addEventListener('click', function () { menu(true); });
  if (mnav) {
    $('.mnav__close', mnav).addEventListener('click', function () { menu(false); });
    mnav.addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mnav.classList.contains('is-open')) menu(false); });
  }

  /* ---------------- Booking modal ---------------- */
  var modal = $('#book-modal');
  function openBooking(service, location) {
    if (!modal) return;
    var form = $('form', modal);
    resetForm(form.closest('.book'));
    if (service && F(form,'service')) F(form,'service').value = service;
    if (location && F(form,'location')) F(form,'location').value = location;
    if (typeof modal.showModal === 'function') modal.showModal(); else modal.setAttribute('open', '');
    document.documentElement.style.overflow = 'hidden';
    setTimeout(function () { (F(form,'name') || form.querySelector('input')).focus(); }, 60);
    track('booking_open', { service: service || '' });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-book]');
    if (!b) return;
    e.preventDefault();
    if (mnav && mnav.classList.contains('is-open')) menu(false);
    openBooking(b.getAttribute('data-service'), b.getAttribute('data-location'));
  });
  if (modal) {
    var closeModal = function () { modal.close ? modal.close() : modal.removeAttribute('open'); };
    $('[data-close]', modal).addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    modal.addEventListener('close', function () { document.documentElement.style.overflow = ''; });
  }

  /* ---------------- Phone mask (+380 (XX) XXX-XX-XX) ---------------- */
  function digits(v) {
    v = String(v).trim();
    if (v.indexOf('+380') === 0) v = v.slice(4);       // our own fixed prefix
    var d = v.replace(/\D/g, '');
    if (d.indexOf('380') === 0) d = d.slice(3);          // country code typed or pasted again
    else if (d.length >= 11 && d.indexOf('80') === 0) d = d.slice(2);
    if (d.charAt(0) === '0') d = d.slice(1);             // local format 0XX…
    return d.slice(0, 9);
  }
  function fmt(d) {
    var out = '+380';
    if (d.length) out += ' (' + d.slice(0, 2);
    if (d.length >= 2) out += ')';
    if (d.length > 2) out += ' ' + d.slice(2, 5);
    if (d.length > 5) out += '-' + d.slice(5, 7);
    if (d.length > 7) out += '-' + d.slice(7, 9);
    return out;
  }
  $$('.js-phone').forEach(function (inp) {
    inp.addEventListener('focus', function () { if (!inp.value) inp.value = '+380 '; });
    inp.addEventListener('blur', function () { if (digits(inp.value).length === 0) inp.value = ''; });
    inp.addEventListener('input', function (e) {
      if (e.inputType && e.inputType.indexOf('delete') === 0) {
        // allow natural deletion; reformat only when digits remain
        var d0 = digits(inp.value); inp.value = d0.length ? fmt(d0) : '+380 '; return;
      }
      inp.value = fmt(digits(inp.value));
    });
  });

  /* ---------------- Lead forms ---------------- */
  var utm = (function () {
    var o = {}, q = new URLSearchParams(location.search);
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'].forEach(function (k) {
      var v = q.get(k); if (v) { o[k] = v; try { sessionStorage.setItem(k, v); } catch (e) {} }
      else { try { var s = sessionStorage.getItem(k); if (s) o[k] = s; } catch (e) {} }
    });
    return o;
  })();

  function setInvalid(field, bad) { field.closest('.field').classList.toggle('is-invalid', bad); field.setAttribute('aria-invalid', bad); }

  function validate(form) {
    var ok = true;
    var name = F(form,'name').value.trim();
    setInvalid(F(form,'name'), name.length < 2); if (name.length < 2) ok = false;
    var d = digits(F(form,'phone').value);
    var phoneOk = d.length === 9;
    setInvalid(F(form,'phone'), !phoneOk); if (!phoneOk) ok = false;
    if (!ok) { var first = form.querySelector('[aria-invalid="true"]'); first && first.focus(); }
    return ok;
  }

  function label(sel) { if (!sel || !sel.value) return ''; var o = sel.options[sel.selectedIndex]; return o ? o.text : ''; }

  function resetForm(book) {
    if (!book) return;
    var form = $('form', book), ok = $('.form-success', book);
    form.hidden = false; form.reset(); form.classList.remove('is-loading');
    $$('.field', form).forEach(function (f) { f.classList.remove('is-invalid'); });
    ok.classList.remove('is-shown'); ok.innerHTML = '';
    var or = $('.book__or', book); if (or) or.hidden = false;
  }

  function showResult(book, kind, payload) {
    var form = $('form', book), box = $('.form-success', book), or = $('.book__or', book);
    var icon = kind === 'ok' ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.5 4.5 4.5L19.5 6.5"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5.2 3.5h3.1l1.6 4.1-2.1 1.3a11.5 11.5 0 0 0 5.3 5.3l1.3-2.1 4.1 1.6v3.1a2 2 0 0 1-2.2 2A16.4 16.4 0 0 1 3.2 5.7a2 2 0 0 1 2-2.2Z"/></svg>';
    var title = kind === 'ok' ? I.ok_title : kind === 'fallback' ? I.fb_title : I.err_title;
    var text = kind === 'ok' ? I.ok_text : kind === 'fallback' ? I.fb_text : I.err_text;
    var actions = '';
    if (kind !== 'ok') {
      var body = [I.sms_intro, payload.name, payload.phone, payload.service_label, payload.location_label].filter(Boolean).join('\n');
      var sms = 'sms:' + (CFG.smsPhone || I.phone) + (/iPhone|iPad|iPod|Mac/.test(navigator.userAgent) ? '&' : '?') + 'body=' + encodeURIComponent(body);
      actions = '<div class="actions">' +
        (kind === 'fallback' ? '<a class="btn btn--primary" href="' + sms + '" data-track="sms">' + I.sms + '</a>' : '') +
        '<a class="btn ' + (kind === 'fallback' ? 'btn--outline' : 'btn--primary') + '" href="tel:' + I.phone + '" data-track="phone">' + I.call + ' ' + I.phoneLabel + '</a></div>';
    } else {
      actions = '<div class="actions"><button class="btn btn--outline btn--sm" type="button" data-again>' + I.again + '</button></div>';
    }
    box.innerHTML = '<div class="form-success__icon">' + icon + '</div><h3>' + title + '</h3><p>' + text + '</p>' + actions;
    form.hidden = true; if (or) or.hidden = kind !== 'ok' ? true : false;
    box.classList.add('is-shown');
    box.focus({ preventScroll: true });
    var again = $('[data-again]', box);
    if (again) again.addEventListener('click', function () { resetForm(book); });
  }

  $$('.js-lead').forEach(function (form) {
    var book = form.closest('.book');
    ['name', 'phone'].forEach(function (n) {
      F(form,n).addEventListener('input', function () { if (F(form,n).getAttribute('aria-invalid') === 'true') setInvalid(F(form,n), false); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validate(form)) return;
      var payload = {
        name: F(form,'name').value.trim(),
        phone: '+380' + digits(F(form,'phone').value),
        service: F(form,'service') ? F(form,'service').value : '',
        service_label: label(F(form,'service')),
        location: F(form,'location') ? F(form,'location').value : '',
        location_label: label(F(form,'location')),
        page: location.href.split('#')[0],
        lang: I.lang,
        form: form.getAttribute('data-form'),
        ts: new Date().toISOString(),
      };
      for (var k in utm) payload[k] = utm[k];
      var extra = CFG.extraFields || {}; for (var x in extra) payload[x] = extra[x];

      if (!CFG.formEndpoint) {
        track('generate_lead', { form: payload.form, service: payload.service, method: 'fallback' });
        showResult(book, 'fallback', payload);
        return;
      }
      form.classList.add('is-loading');
      fetch(CFG.formEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        track('generate_lead', { form: payload.form, service: payload.service, method: 'form' });
        showResult(book, 'ok', payload);
      }).catch(function () {
        showResult(book, 'error', payload);
      }).then(function () { form.classList.remove('is-loading'); });
    });
  });

  /* ---------------- Click tracking ---------------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="tel:"]');
    if (a) track('click_phone', { phone: a.getAttribute('href').slice(4) });
    var ig = e.target.closest('a[href*="instagram.com"]');
    if (ig) track('click_instagram', {});
  });

  /* ---------------- Reveal on scroll ---------------- */
  var revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------------- Lightbox ---------------- */
  var lb = $('#lightbox');
  var gallery = $('.js-gallery');
  if (lb && gallery) {
    var links = $$('[data-lightbox]', gallery), idx = 0;
    var im = $('img', lb), count = $('.lightbox__count', lb);
    var show = function (i) {
      idx = (i + links.length) % links.length;
      var a = links[idx], thumb = $('img', a);
      im.src = a.getAttribute('href'); im.alt = thumb ? thumb.alt : '';
      count.textContent = (idx + 1) + ' ' + (I.counter_of || '/') + ' ' + links.length;
    };
    links.forEach(function (a, i) {
      a.addEventListener('click', function (e) { e.preventDefault(); show(i); lb.showModal ? lb.showModal() : lb.setAttribute('open', ''); document.documentElement.style.overflow = 'hidden'; });
    });
    var lbClose = function () { lb.close ? lb.close() : lb.removeAttribute('open'); };
    $('.lightbox__close', lb).addEventListener('click', lbClose);
    $('.lightbox__prev', lb).addEventListener('click', function () { show(idx - 1); });
    $('.lightbox__next', lb).addEventListener('click', function () { show(idx + 1); });
    $('.lightbox__stage', lb).addEventListener('click', function (e) { if (e.target === e.currentTarget) lbClose(); });
    lb.addEventListener('close', function () { document.documentElement.style.overflow = ''; });
    lb.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') show(idx - 1); if (e.key === 'ArrowRight') show(idx + 1); });
    var sx = null;
    lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1)); sx = null; });
  }

  /* ---------------- Locations: map + open status ---------------- */
  var map = $('.js-map');
  var cards = $$('.loc[data-loc]');
  function mapSrc(card) {
    return 'https://maps.google.com/maps?q=' + card.getAttribute('data-lat') + ',' + card.getAttribute('data-lng') + '&z=15&hl=' + (I.lang === 'ru' ? 'ru' : 'uk') + '&output=embed';
  }
  function setMap(card) {
    if (!map) return;
    var f = $('iframe', map);
    if (!f) {
      f = document.createElement('iframe');
      f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
      f.setAttribute('allowfullscreen', '');
      map.appendChild(f);
    }
    f.title = (card.querySelector('.loc__addr') || {}).textContent || 'Map';
    f.src = mapSrc(card);
  }
  if (map && cards.length) {
    var mapLoaded = false;
    var loadMap = function () { if (!mapLoaded) { mapLoaded = true; setMap(cards[0]); } };
    if ('IntersectionObserver' in window) {
      var mo = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { loadMap(); mo.disconnect(); } }, { rootMargin: '300px' });
      mo.observe(map);
    } else loadMap();
    cards.forEach(function (c) {
      var btn = $('.loc__show', c);
      btn.addEventListener('click', function () {
        cards.forEach(function (o) { o.classList.toggle('is-active', o === c); $('.loc__show', o).setAttribute('aria-pressed', o === c); });
        mapLoaded = true; setMap(c);
        if (window.innerWidth < 1080) map.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      });
    });
  }

  // Open / closed status in Kyiv time (Mon–Sat schedule from the original site)
  function kyivNow() {
    try {
      var parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kyiv', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
      var o = {}; parts.forEach(function (p) { o[p.type] = p.value; });
      var dmap = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 0 };
      return { day: dmap[o.weekday], min: (+o.hour % 24) * 60 + (+o.minute) };
    } catch (e) { return null; }
  }
  var now = kyivNow();
  if (now) {
    cards.forEach(function (c) {
      var el = $('.js-open-status', c); if (!el) return;
      var op = c.getAttribute('data-open'), cl = c.getAttribute('data-close');
      var toMin = function (s) { var a = s.split(':'); return +a[0] * 60 + +a[1]; };
      var isWork = now.day >= 1 && now.day <= 6;
      var open = isWork && now.min >= toMin(op) && now.min < toMin(cl);
      var txt;
      if (open) txt = I.open_until + ' ' + cl;
      else if (isWork && now.min < toMin(op)) txt = I.closed + ' ' + I.today + ' ' + op;
      else if (now.day === 6 || now.day === 0) txt = I.closed + ' ' + I.monday + ' ' + op;
      else txt = I.closed + ' ' + I.tomorrow + ' ' + op;
      $('.open-dot', el).classList.toggle('is-open', open);
      $('.txt', el).textContent = txt;
      el.hidden = false;
    });
  }

  /* ---------------- Mobile action bar ---------------- */
  var bar = $('.actionbar');
  if (bar) {
    var hero = $('.hero') || $('.phero') || $('.nf');
    var footer = $('.footer');
    var heroOut = false, footIn = false;
    var upd = function () {
      var vis = heroOut && !footIn;
      bar.classList.toggle('is-visible', vis);
      bar.setAttribute('aria-hidden', !vis);
      $$('a, button', bar).forEach(function (el) { el.tabIndex = vis ? 0 : -1; });
    };
    if ('IntersectionObserver' in window) {
      if (hero) new IntersectionObserver(function (e) { heroOut = !e[0].isIntersecting; upd(); }, { rootMargin: '-120px 0px 0px 0px' }).observe(hero);
      else heroOut = true;
      if (footer) new IntersectionObserver(function (e) { footIn = e[0].isIntersecting; upd(); }).observe(footer);
      upd();
    }
  }

  /* ---------------- Services subnav active state ---------------- */
  var subLinks = $$('.subnav a');
  if (subLinks.length && 'IntersectionObserver' in window) {
    var secs = subLinks.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          subLinks.forEach(function (a) {
            var on = a.getAttribute('href') === '#' + en.target.id;
            a.classList.toggle('is-active', on);
            if (on && a.scrollIntoView && window.innerWidth < 860) a.parentNode.scrollTo({ left: a.offsetLeft - 20, behavior: 'smooth' });
          });
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secs.forEach(function (s) { s && so.observe(s); });
  }
})();
