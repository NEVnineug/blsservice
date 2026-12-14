// Static site generator for BLS SERVICE.
// Usage: node src/build.mjs   → writes HTML pages, sitemap.xml, robots.txt to the repo root.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE, PHONES, INSTAGRAM, LOCATIONS, SERVICES, PRINCIPLES, REVIEWS, GALLERY } from './data.mjs';
import { ICONS } from './icons.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IMAGES = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/images.json'), 'utf8'));
const LOGO_H = fs.readFileSync(path.join(ROOT, 'assets/img/logo-horizontal.svg'), 'utf8');
const LOGO_S = fs.readFileSync(path.join(ROOT, 'assets/img/logo.svg'), 'utf8');
const CSS_V = hash(fs.readFileSync(path.join(ROOT, 'assets/css/main.css')));
const JS_V = hash(fs.readFileSync(path.join(ROOT, 'assets/js/main.js')));

function hash(buf) { let h = 0; for (const b of buf) h = (h * 31 + b) >>> 0; return h.toString(36); }

const ROUTES = { home: '', services: 'posluhy/', about: 'pro-nas/', contacts: 'kontakty/' };

// ------------------------------------------------------------------ helpers
let L = 'uk';     // current language
let P = '';       // relative prefix to site root for current page
const T = (uk, ru) => (L === 'ru' ? ru : uk);
const t = (o) => (o && typeof o === 'object' && 'uk' in o ? o[L] : o);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const href = (route, hash = '') => {
  const p = (L === 'ru' ? 'ru/' : '') + ROUTES[route];
  return (P + p || './') + hash;
};
const abs = (route, lang = L) => `${SITE}/${lang === 'ru' ? 'ru/' : ''}${ROUTES[route]}`;
const ic = (name, cls = 'icon') => `<svg class="${cls}${name === 'arrow' ? ' i-arrow' : ''}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const tel0 = PHONES[0];

function img(name, alt, { sizes = '100vw', cls = '', eager = false, max } = {}) {
  const im = IMAGES[name];
  if (!im) throw new Error('No image ' + name);
  const list = im.sizes.filter((w) => !max || w <= max);
  const largest = list[list.length - 1];
  const srcset = list.map((w) => `${P}assets/img/${name}-${w}.webp ${w}w`).join(', ');
  const h = Math.round((im.h * largest) / im.w);
  const fallback = list.find((w) => w >= 800) || largest;
  return `<img src="${P}assets/img/${name}-${fallback}.webp" srcset="${srcset}" sizes="${sizes}" width="${largest}" height="${h}" alt="${esc(alt)}"${cls ? ` class="${cls}"` : ''}${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
}

const reveal = (d = 0) => `data-reveal${d ? ` style="--d:${d}s"` : ''}`;

// Analytics: preserve the original GTM / GA4 IDs, only on the production domain.
const ANALYTICS = `<script>
(function(){if(!/(^|\\.)blsservice\\.com\\.ua$/.test(location.hostname))return;window.dataLayer=window.dataLayer||[];
function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('js',new Date());gtag('config','G-6MKYJGLKY1');
function load(){var s=document.createElement('script');s.async=1;s.src='https://www.googletagmanager.com/gtag/js?id=G-6MKYJGLKY1';document.head.appendChild(s);
dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});var g=document.createElement('script');g.async=1;g.src='https://www.googletagmanager.com/gtm.js?id=GTM-KC2B9KF';document.head.appendChild(g);}
if(document.readyState==='complete')setTimeout(load,1);else addEventListener('load',function(){setTimeout(load,1)});})();
</script>`;

// ------------------------------------------------------------------ service options for forms
function serviceOptions() {
  const opts = [`<option value="">${T('Оберіть послугу', 'Выберите услугу')}</option>`];
  for (const g of SERVICES) {
    opts.push(`<optgroup label="${esc(t(g.title))}">`);
    for (const s of g.items) opts.push(`<option value="${s.id}">${esc(t(s.name))}</option>`);
    opts.push('</optgroup>');
  }
  opts.push(`<option value="inshe">${T('Інше / потрібна консультація', 'Другое / нужна консультация')}</option>`);
  return opts.join('');
}
function locationOptions() {
  return [`<option value="">${T('Будь-яке — підкажіть зручніше', 'Любое — подскажите удобнее')}</option>`]
    .concat(LOCATIONS.map((l) => `<option value="${l.id}">${esc(t(l.short))} · ${esc(t(l.side))}</option>`))
    .join('');
}

let formCount = 0;
function bookingForm({ id, title, sub, compact = false, heading = 'h2', or = true } = {}) {
  const n = ++formCount;
  const f = (k) => `${id || 'f' + n}-${k}`;
  return `<div class="book">
  <${heading} class="book__title">${title || T('Запис на сервіс', 'Запись на сервис')}</${heading}>
  <p class="book__sub">${sub || T('Залиште номер — ми передзвонимо та підберемо зручний час.', 'Оставьте номер — мы перезвоним и подберём удобное время.')}</p>
  <form class="form js-lead" novalidate data-form="${id || 'form-' + n}">
    <div class="form__row">
      <div class="field"><label for="${f('name')}">${T('Ваше ім’я', 'Ваше имя')}</label>
        <input class="input" id="${f('name')}" name="name" type="text" autocomplete="name" placeholder="${T('Олександр', 'Александр')}" required minlength="2" maxlength="60">
        <span class="field__err">${T('Вкажіть, як до вас звертатися', 'Укажите, как к вам обращаться')}</span></div>
      <div class="field"><label for="${f('phone')}">${T('Телефон', 'Телефон')}</label>
        <input class="input js-phone" id="${f('phone')}" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+380 (__) ___-__-__" required>
        <span class="field__err">${T('Перевірте номер телефону', 'Проверьте номер телефона')}</span></div>
    </div>
    <div class="field"><label for="${f('service')}">${T('Послуга', 'Услуга')}</label>
      <select class="input" id="${f('service')}" name="service">${serviceOptions()}</select></div>
    ${compact ? '' : `<div class="field"><label for="${f('location')}">${T('СТО', 'СТО')}</label>
      <select class="input" id="${f('location')}" name="location">${locationOptions()}</select></div>`}
    <button class="btn btn--primary btn--lg btn--block" type="submit">${T('Записатися', 'Записаться')} ${ic('arrow')}</button>
    <p class="form__note">${T('Натискаючи кнопку, ви погоджуєтеся на обробку контактних даних для зв’язку щодо запису.', 'Нажимая кнопку, вы соглашаетесь на обработку контактных данных для связи по поводу записи.')}</p>
  </form>
  <div class="form-success" role="status" aria-live="polite" tabindex="-1"></div>
  ${or ? `<p class="book__or">${T('Або зателефонуйте:', 'Или позвоните:')} <a href="tel:${tel0.tel}" data-track="phone">${tel0.label}</a></p>` : ''}
</div>`;
}

// ------------------------------------------------------------------ layout
function head({ title, desc, route, image = 'og-image.jpg', noindex = false, schema = '' }) {
  const url = route ? abs(route) : SITE + '/404.html';
  return `<!doctype html>
<html lang="${L === 'ru' ? 'ru' : 'uk'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}
${route !== undefined && !noindex ? `<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="uk" href="${abs(route, 'uk')}">
<link rel="alternate" hreflang="ru" href="${abs(route, 'ru')}">
<link rel="alternate" hreflang="x-default" href="${abs(route, 'uk')}">` : ''}
<meta property="og:type" content="website">
<meta property="og:locale" content="${L === 'ru' ? 'ru_UA' : 'uk_UA'}">
<meta property="og:site_name" content="BLS SERVICE">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/assets/img/${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0b0d12">
<meta name="google-site-verification" content="brcoJ01TQvqlA87Dul7q886w4iYi_PGiuit33Em5N6g">
<meta name="facebook-domain-verification" content="0l1wt5btdgz3zfyfwkulox7dgxyj7d">
<link rel="icon" href="${P}favicon.svg" type="image/svg+xml">
<link rel="icon" href="${P}favicon-32x32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="${P}apple-touch-icon.png">
<link rel="manifest" href="${P}site.webmanifest">
<link rel="preload" href="${P}assets/fonts/onest-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${P}assets/css/main.css?v=${CSS_V}">
<script>document.documentElement.classList.add('js')</script>
${schema}
${ANALYTICS}
</head>`;
}

function sprite() {
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${Object.entries(ICONS)
    .map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${v}</symbol>`)
    .join('')}</svg>`;
}

function header(active) {
  const nav = [
    ['services', T('Послуги', 'Услуги')],
    ['about', T('Про сервіс', 'О сервисе')],
    ['home', T('Відгуки', 'Отзывы'), '#vidguky'],
    ['contacts', T('Контакти', 'Контакты')],
  ];
  const navHtml = nav
    .map(([r, label, h]) => `<a href="${href(r, h || '')}"${active === r && !h ? ' aria-current="page"' : ''}>${label}</a>`)
    .join('');
  const other = L === 'uk' ? 'ru' : 'uk';
  const langLinks = `<a href="${langHref(active, 'uk')}" hreflang="uk" lang="uk"${L === 'uk' ? ' aria-current="true"' : ''}>UA</a><a href="${langHref(active, 'ru')}" hreflang="ru" lang="ru"${L === 'ru' ? ' aria-current="true"' : ''}>RU</a>`;
  void other;
  return `<a class="skip-link" href="#main">${T('Перейти до змісту', 'Перейти к содержанию')}</a>
<div class="topline" aria-hidden="true"></div>
<header class="header" id="top">
  <div class="container header__inner">
    <a class="header__logo" href="${href('home')}" aria-label="BLS Service — ${T('на головну', 'на главную')}">${LOGO_H}</a>
    <nav class="nav" aria-label="${T('Головне меню', 'Главное меню')}">${navHtml}</nav>
    <div class="header__right">
      <div class="lang" aria-label="${T('Мова', 'Язык')}">${langLinks}</div>
      <div class="phones">
        <button class="phones__btn" type="button" aria-expanded="false" aria-controls="phones-menu">
          <span class="icon-wrap">${ic('phone')}</span>
          <span class="phones__num"><b>${tel0.label}</b><small>${T('Пн–Сб · 2 СТО у Києві', 'Пн–Сб · 2 СТО в Киеве')}</small></span>
          ${ic('chevron', 'chev')}
        </button>
        <div class="phones__menu" id="phones-menu">
          ${PHONES.map((p) => `<a class="tel" href="tel:${p.tel}" data-track="phone">${p.label}<span>${T('Подзвонити', 'Позвонить')}</span></a>`).join('')}
          <div class="phones__hours">
            ${LOCATIONS.map((l) => `<div><b>${t(l.short)}</b> · ${T('Пн–Сб', 'Пн–Сб')} ${l.open}–${l.close}</div>`).join('')}
          </div>
        </div>
      </div>
      <button class="btn btn--primary btn--sm header__cta" type="button" data-book>${T('Записатися', 'Записаться')}</button>
      <a class="header__call" href="tel:${tel0.tel}" data-track="phone" aria-label="${T('Подзвонити', 'Позвонить')} ${tel0.label}">${ic('phone')}</a>
      <button class="burger" type="button" aria-label="${T('Відкрити меню', 'Открыть меню')}" aria-expanded="false" aria-controls="mnav">${ic('menu')}</button>
    </div>
  </div>
</header>
<div class="mnav" id="mnav" role="dialog" aria-modal="true" aria-label="${T('Меню', 'Меню')}" hidden>
  <div class="mnav__top">
    <a href="${href('home')}" aria-label="BLS Service">${LOGO_H.replace('<svg ', '<svg class="logo" ')}</a>
    <button class="burger mnav__close" type="button" aria-label="${T('Закрити меню', 'Закрыть меню')}" style="display:grid">${ic('close')}</button>
  </div>
  <nav class="mnav__links" aria-label="${T('Мобільне меню', 'Мобильное меню')}">
    <a href="${href('home')}">${T('Головна', 'Главная')} ${ic('arrow')}</a>
    ${nav.map(([r, label, h]) => `<a href="${href(r, h || '')}">${label} ${ic('arrow')}</a>`).join('')}
  </nav>
  <div class="mnav__phones">
    ${PHONES.map((p) => `<a href="tel:${p.tel}" data-track="phone">${ic('phone')} ${p.label}</a>`).join('')}
  </div>
  <div class="mnav__bottom">
    <button class="btn btn--primary btn--lg btn--block" type="button" data-book>${T('Записатися на сервіс', 'Записаться на сервис')} ${ic('arrow')}</button>
    <div class="mnav__meta"><span>${T('Пн–Сб', 'Пн–Сб')} · ${LOCATIONS.map((l) => `${l.open}–${l.close}`).join(' / ')}</span><span class="lang">${langLinks}</span></div>
  </div>
</div>`;
}

function langHref(route, lang) {
  const saved = L; L = lang;
  const r = href(route || 'home');
  L = saved;
  return r;
}

function footer() {
  const year = new Date().getFullYear();
  return `<footer class="footer">
  <div class="container">
    <div class="footer__grid">
      <div class="footer__brand">
        <a href="${href('home')}" aria-label="BLS Service">${LOGO_S.replace('<svg ', '<svg aria-hidden="true" ')}</a>
        <p>${T('Спеціалізований автосервіс BMW, MINI та ROLLS-ROYCE у Києві. Ремонтуємо BMW з 2012 року.', 'Специализированный автосервис BMW, MINI и ROLLS-ROYCE в Киеве. Ремонтируем BMW с 2012 года.')}</p>
        <a class="footer__social" href="${INSTAGRAM.url}" target="_blank" rel="noopener">${ic('instagram')} ${INSTAGRAM.handle}</a>
      </div>
      <div>
        <h3>${T('Навігація', 'Навигация')}</h3>
        <ul>
          <li><a href="${href('home')}">${T('Головна', 'Главная')}</a></li>
          <li><a href="${href('services')}">${T('Послуги', 'Услуги')}</a></li>
          <li><a href="${href('about')}">${T('Про сервіс', 'О сервисе')}</a></li>
          <li><a href="${href('home', '#vidguky')}">${T('Відгуки', 'Отзывы')}</a></li>
          <li><a href="${href('contacts')}">${T('Контакти', 'Контакты')}</a></li>
        </ul>
      </div>
      <div>
        <h3>${T('Телефони', 'Телефоны')}</h3>
        <ul>${PHONES.map((p) => `<li><a class="tel" href="tel:${p.tel}" data-track="phone">${p.label}</a></li>`).join('')}</ul>
      </div>
      <div>
        <h3>${T('Адреси', 'Адреса')}</h3>
        <address>
          ${LOCATIONS.map((l) => `<div><b>${T('Київ', 'Киев')}, ${t(l.street)}</b>${T('Пн–Сб', 'Пн–Сб')}: ${l.open}–${l.close}</div>`).join('')}
        </address>
      </div>
    </div>
    <div class="footer__bottom">
      <span>© 2012–${year} BLS SERVICE</span>
      <span>${T('Автосервіс BMW, MINI, ROLLS-ROYCE у Києві', 'Автосервис BMW, MINI, ROLLS-ROYCE в Киеве')}</span>
    </div>
  </div>
</footer>`;
}

function shell(meta, active, body) {
  formCount = 0;
  return `${head({ ...meta, route: meta.route })}
<body class="has-actionbar">
${sprite()}
${header(active)}
<main id="main">
${body}
</main>
${footer()}
<div class="actionbar" aria-hidden="true">
  <div class="actionbar__inner">
    <a class="btn btn--ghost-light" href="tel:${tel0.tel}" data-track="phone" tabindex="-1">${ic('phone')} ${T('Дзвінок', 'Звонок')}</a>
    <button class="btn btn--primary" type="button" data-book tabindex="-1">${T('Записатися', 'Записаться')} ${ic('arrow')}</button>
  </div>
</div>
<dialog class="modal" id="book-modal" aria-labelledby="book-modal-title">
  <button class="modal__close" type="button" data-close aria-label="${T('Закрити', 'Закрыть')}">${ic('close')}</button>
  ${bookingForm({ id: 'modal', heading: 'h2' }).replace('class="book__title"', 'class="book__title" id="book-modal-title"')}
</dialog>
<dialog class="lightbox" id="lightbox" aria-label="${T('Перегляд фото', 'Просмотр фото')}">
  <div class="lightbox__stage"><img alt=""></div>
  <button class="lightbox__close" type="button" data-close aria-label="${T('Закрити', 'Закрыть')}">${ic('close')}</button>
  <button class="lightbox__prev" type="button" aria-label="${T('Попереднє фото', 'Предыдущее фото')}">${ic('arrow-left')}</button>
  <button class="lightbox__next" type="button" aria-label="${T('Наступне фото', 'Следующее фото')}">${ic('arrow')}</button>
  <div class="lightbox__count"></div>
</dialog>
<script>window.BLS_I18N=${JSON.stringify(i18n())};</script>
<script src="${P}assets/js/config.js?v=${JS_V}"></script>
<script src="${P}assets/js/main.js?v=${JS_V}" defer></script>
</body>
</html>`;
}

function i18n() {
  return {
    lang: L,
    phone: tel0.tel,
    phoneLabel: tel0.label,
    ok_title: T('Дякуємо! Заявку отримано', 'Спасибо! Заявка получена'),
    ok_text: T('Ми передзвонимо найближчим часом у робочі години (Пн–Сб), щоб узгодити час і СТО.', 'Мы перезвоним в ближайшее время в рабочие часы (Пн–Сб), чтобы согласовать время и СТО.'),
    fb_title: T('Залишився один крок', 'Остался один шаг'),
    fb_text: T('Онлайн-заявки зараз не приймаються автоматично. Надішліть заявку SMS одним натисканням або зателефонуйте — ми одразу підберемо час.', 'Онлайн-заявки сейчас не принимаются автоматически. Отправьте заявку SMS одним нажатием или позвоните — мы сразу подберём время.'),
    err_title: T('Не вдалося надіслати', 'Не удалось отправить'),
    err_text: T('Перевірте з’єднання або зателефонуйте нам — запишемо за хвилину.', 'Проверьте соединение или позвоните нам — запишем за минуту.'),
    sms: T('Надіслати SMS', 'Отправить SMS'),
    call: T('Подзвонити', 'Позвонить'),
    again: T('Нова заявка', 'Новая заявка'),
    sms_intro: T('Заявка на сервіс BLS', 'Заявка на сервис BLS'),
    open_until: T('Відчинено до', 'Открыто до'),
    closed: T('Зачинено · відкриємо', 'Закрыто · откроемся'),
    today: T('сьогодні о', 'сегодня в'),
    tomorrow: T('завтра о', 'завтра в'),
    monday: T('у понеділок о', 'в понедельник в'),
    counter_of: T('з', 'из'),
  };
}

// ------------------------------------------------------------------ sections
function sectionHero() {
  return `<section class="hero" aria-labelledby="hero-title">
  <div class="hero__media">${img('engine', '', { eager: true, sizes: '100vw' })}</div>
  <div class="container hero__inner">
    <div class="hero__content">
      <p class="eyebrow on-dark" ${reveal()}>${T('Автосервіс у Києві · з 2012 року', 'Автосервис в Киеве · с 2012 года')}</p>
      <h1 class="display hero__title" id="hero-title" ${reveal(0.05)}><span class="hero__l1">${T('Ремонт і обслуговування', 'Ремонт и обслуживание')}</span> <span class="brands"><span class="nw">BMW, MINI</span> ${T('та', 'и')} <span class="nw">ROLLS-ROYCE</span></span></h1>
      <p class="lead on-dark hero__lead" ${reveal(0.12)}>${T('Повний спектр робіт — від комп’ютерної діагностики до капітального ремонту двигуна. Лише оригінальні запчастини, спецінструмент і гарантія на всі роботи.', 'Полный спектр работ — от компьютерной диагностики до капитального ремонта двигателя. Только оригинальные запчасти, специнструмент и гарантия на все работы.')}</p>
      <div class="hero__ctas" ${reveal(0.18)}>
        <button class="btn btn--primary btn--lg" type="button" data-book>${T('Записатися на сервіс', 'Записаться на сервис')}</button>
        <a class="btn btn--ghost-light btn--lg" href="tel:${tel0.tel}" data-track="phone">${ic('phone')} ${tel0.label}</a>
      </div>
    </div>
    <ul class="hero__facts" ${reveal(0.22)}>
      <li class="hero__fact"><b>2012</b><span>${T('рік, з якого ремонтуємо BMW', 'год, с которого ремонтируем BMW')}</span></li>
      <li class="hero__fact"><b>2 ${T('СТО', 'СТО')}</b><span>${T('на лівому та правому березі Києва', 'на левом и правом берегу Киева')}</span></li>
      <li class="hero__fact"><b>${T('Оригінал', 'Оригинал')}</b><span>${T('лише оригінальні запчастини', 'только оригинальные запчасти')}</span></li>
      <li class="hero__fact"><b>${T('Гарантія', 'Гарантия')}</b><span>${T('на всі виконані роботи', 'на все выполненные работы')}</span></li>
    </ul>
  </div>
</section>
${quickBar()}`;
}

// BMW-style horizontal booking bar right under the hero
function quickBar() {
  const f = (k) => `bar-${k}`;
  return `<section class="qbar" aria-labelledby="qbar-title">
  <div class="container">
    <div class="book book--bar">
      <div class="qbar__head">
        <span class="stripe" aria-hidden="true"><i></i><i></i><i></i></span>
        <div><h2 class="qbar__title" id="qbar-title">${T('Запис на сервіс', 'Запись на сервис')}</h2>
        <p class="qbar__sub">${T('Передзвонимо та підберемо зручний час і СТО', 'Перезвоним и подберём удобное время и СТО')}</p></div>
      </div>
      <form class="form form--bar js-lead" novalidate data-form="bar">
        <div class="field"><label for="${f('name')}">${T('Ваше ім’я', 'Ваше имя')}</label>
          <input class="input" id="${f('name')}" name="name" type="text" autocomplete="name" placeholder="${T('Олександр', 'Александр')}" required minlength="2" maxlength="60">
          <span class="field__err">${T('Вкажіть ім’я', 'Укажите имя')}</span></div>
        <div class="field"><label for="${f('phone')}">${T('Телефон', 'Телефон')}</label>
          <input class="input js-phone" id="${f('phone')}" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+380 (__) ___-__-__" required>
          <span class="field__err">${T('Перевірте номер', 'Проверьте номер')}</span></div>
        <div class="field"><label for="${f('service')}">${T('Послуга', 'Услуга')}</label>
          <select class="input" id="${f('service')}" name="service">${serviceOptions()}</select></div>
        <button class="btn btn--primary btn--lg" type="submit">${T('Записатися', 'Записаться')}</button>
        <p class="form__note">${T('Натискаючи кнопку, ви погоджуєтеся на обробку контактних даних для зв’язку щодо запису.', 'Нажимая кнопку, вы соглашаетесь на обработку контактных данных для связи по поводу записи.')}</p>
      </form>
      <div class="form-success" role="status" aria-live="polite" tabindex="-1"></div>
    </div>
  </div>
</section>`;
}

function sectionMarques() {
  const stripe = '<li class="sep" aria-hidden="true"><span class="stripe"><i></i><i></i><i></i></span></li>';
  return `<section class="marques" aria-label="${T('Марки, які ми обслуговуємо', 'Марки, которые мы обслуживаем')}">
  <div class="container marques__inner">
    <p class="marques__note"><b>${T('Спеціалізований сервіс для трьох марок.', 'Специализированный сервис для трёх марок.')}</b> ${T('Обслуговування проводимо згідно з вимогами заводу-виробника.', 'Обслуживание проводим согласно требованиям завода-изготовителя.')}</p>
    <ul class="marques__list"><li>BMW</li>${stripe}<li>MINI</li>${stripe}<li>ROLLS-ROYCE</li></ul>
  </div>
</section>`;
}

function svcGroup(g, i) {
  return `<div class="svc__group" ${reveal()}>
    <div class="svc__group-head"><h3>${t(g.title)}</h3><span class="num">0${i + 1}</span></div>
    <ul class="svc__list">
      ${g.items.map((s) => `<li class="svc__item">
        <div class="svc__name">${t(s.name)}<span class="svc__note">${t(s.note)}</span></div>
        <button class="svc__cta" type="button" data-book data-service="${s.id}" aria-label="${T('Записатися', 'Записаться')}: ${esc(t(s.name))}"><span class="svc__cta-t">${T('Записатися', 'Записаться')}</span> ${ic('arrow')}</button>
      </li>`).join('')}
    </ul>
  </div>`;
}

function sectionServices() {
  const [base, ...rest] = SERVICES;
  return `<section class="section" id="posluhy" aria-labelledby="svc-title">
  <div class="container">
    <div class="section__head section__head--split">
      <div style="display:grid;gap:20px">
        <p class="eyebrow" ${reveal()}>${T('Послуги', 'Услуги')}</p>
        <h2 class="h2" id="svc-title" ${reveal(0.05)}>${T('Повний спектр робіт для вашого авто — в одному сервісі', 'Полный спектр работ для вашего авто — в одном сервисе')}</h2>
      </div>
      <div style="display:grid;gap:18px;justify-items:start" ${reveal(0.1)}>
        <p class="lead">${T('Автосервіс оснащений сучасним оригінальним обладнанням для діагностики та ремонту BMW, MINI та ROLLS-ROYCE.', 'Автосервис оснащён современным оригинальным оборудованием для диагностики и ремонта BMW, MINI и ROLLS-ROYCE.')}</p>
        <a class="link-arrow" href="${href('services')}">${T('Усі послуги детально', 'Все услуги подробно')} ${ic('arrow')}</a>
      </div>
    </div>
    <div class="tiles">
      ${SERVICES.map((g, i) => `<a class="tile" href="${href('services', '#' + g.id)}" ${reveal(i * 0.06)}>${img(g.img, '', { sizes: '(max-width: 640px) 100vw, (max-width: 1080px) 50vw, 25vw', max: 800 })}<span class="tile__body"><span class="tile__n">0${i + 1}</span><span class="tile__t">${t(g.title)}</span><span class="tile__more">${T('Детальніше', 'Подробнее')} ${ic('arrow')}</span></span></a>`).join('')}
    </div>
    <h3 class="svc__title" ${reveal()}>${T('Оберіть послугу — і запишіться в один клік', 'Выберите услугу — и запишитесь в один клик')}</h3>
    <div class="svc">
      <div>${svcGroup(base, 0)}</div>
      <div>${rest.map((g, i) => svcGroup(g, i + 1)).join('')}</div>
    </div>
    ${featureChains()}
  </div>
</section>`;
}

function featureChains() {
  return `<article class="feature" ${reveal()}>
      <div class="feature__media">${img('timing-chain', T('Заміна ланцюга ГРМ на двигуні BMW зі спецінструментом', 'Замена цепи ГРМ на двигателе BMW со специнструментом'), { sizes: '(max-width: 860px) 100vw, 50vw' })}</div>
      <div class="feature__body on-dark">
        <p class="eyebrow">${T('Окремий напрям', 'Отдельное направление')}</p>
        <h3 class="h2" style="font-size:clamp(1.6rem,2.6vw,2.3rem)">${T('Заміна ланцюгів на моторах N47, N20, N26 та інших', 'Замена цепей на моторах N47, N20, N26 и других')}</h3>
        <p class="lead">${T('Виконуємо зі спецінструментом та оригінальними запчастинами. Розкажемо про роботи й вартість для вашого авто.', 'Выполняем со специнструментом и оригинальными запчастями. Расскажем о работах и стоимости для вашего авто.')}</p>
        <div class="feature__tags"><span class="tag">N47</span><span class="tag">N20</span><span class="tag">N26</span><span class="tag tag--muted">${T('та інші', 'и другие')}</span></div>
        <div class="feature__actions">
          <button class="btn btn--primary" type="button" data-book data-service="lantsiuhy">${T('Дізнатись про заміну ланцюга', 'Узнать про замену цепи')} ${ic('arrow')}</button>
          <a class="btn btn--ghost-light" href="tel:${tel0.tel}" data-track="phone">${ic('phone')} ${tel0.label}</a>
        </div>
      </div>
    </article>`;
}

function sectionWhy({ lead } = {}) {
  return `<section class="section section--dark on-dark" id="chomu-my" aria-labelledby="why-title">
  <div class="container why">
    <div class="why__intro">
      <p class="eyebrow" ${reveal()}>${T('Чому BLS', 'Почему BLS')}</p>
      <div class="why__year" aria-hidden="true" ${reveal(0.05)}><span>${T('Ремонтуємо BMW з', 'Ремонтируем BMW с')}</span>2012</div>
      <h2 class="h2" id="why-title" ${reveal(0.1)}>${T('Гарантовано якісна робота та впевненість у вашому авто', 'Гарантированно качественная работа и уверенность в вашем авто')}</h2>
      <p class="lead" ${reveal(0.15)}>${lead || T('Автосервіс BLS успішно ремонтує BMW із 2012 року. У комплексних роботах беруть участь кілька фахівців, кожен із яких відповідає за свою частину процесу.', 'Автосервис BLS успешно ремонтирует BMW с 2012 года. В комплексных работах участвуют несколько специалистов, каждый из которых отвечает за свою часть процесса.')}</p>
      <div ${reveal(0.2)}><button class="btn btn--primary btn--lg" type="button" data-book data-service="to">${T('Записатися на ТО', 'Записаться на ТО')} ${ic('arrow')}</button></div>
    </div>
    <div>
      <ul class="why__list">
        ${PRINCIPLES.map((p, i) => `<li class="why__item${p.wide ? ' why__item--wide' : ''}" ${reveal((i % 2) * 0.06)}><h3>${t(p.t)}</h3><p>${t(p.d)}</p></li>`).join('')}
      </ul>
      <div class="callout" ${reveal()}>
        <span class="stripe" aria-hidden="true"><i></i><i></i><i></i></span>
        <div><b>${T('Важливо', 'Важно')}</b><p>${T('Обслуговування автомобілів BMW, MINI та ROLLS-ROYCE ми проводимо згідно з вимогами заводу-виробника.', 'Обслуживание автомобилей BMW, MINI и ROLLS-ROYCE мы проводим согласно требованиям завода-изготовителя.')}</p></div>
      </div>
    </div>
  </div>
</section>`;
}

function sectionProcess() {
  const steps = [
    [T('Заявка', 'Заявка'), T('Телефонуєте або залишаєте заявку на сайті. Передзвонюємо та узгоджуємо зручний час і СТО.', 'Звоните или оставляете заявку на сайте. Перезваниваем и согласовываем удобное время и СТО.')],
    [T('Діагностика', 'Диагностика'), T('Визначаємо причину несправності на сучасному оригінальному обладнанні.', 'Определяем причину неисправности на современном оригинальном оборудовании.')],
    [T('Ремонт', 'Ремонт'), T('Роботи виконують профільні фахівці — кожен відповідає за свою частину процесу.', 'Работы выполняют профильные специалисты — каждый отвечает за свою часть процесса.')],
    [T('Гарантія', 'Гарантия'), T('Повертаємо авто з гарантією на всі виконані роботи.', 'Возвращаем авто с гарантией на все выполненные работы.')],
  ];
  return `<section class="section section--paper" id="yak-pratsiuiemo" aria-labelledby="proc-title">
  <div class="container">
    <div class="section__head">
      <p class="eyebrow" ${reveal()}>${T('Як ми працюємо', 'Как мы работаем')}</p>
      <h2 class="h2" id="proc-title" ${reveal(0.05)}>${T('Як проходить ремонт і ТО у BLS Service', 'Как проходит ремонт и ТО в BLS Service')}</h2>
    </div>
    <ol class="steps">
      ${steps.map(([h, p], i) => `<li class="step" ${reveal(i * 0.08)}><div class="step__num" aria-hidden="true"></div><h3>${h}</h3><p>${p}</p></li>`).join('')}
    </ol>
    <div class="process__cta" ${reveal()}>
      <p>${T('Готові записатися? Передзвонимо й підберемо зручний час.', 'Готовы записаться? Перезвоним и подберём удобное время.')}</p>
      <button class="btn btn--primary" type="button" data-book>${T('Записатися на сервіс', 'Записаться на сервис')} ${ic('arrow')}</button>
      <a class="btn btn--outline" href="tel:${tel0.tel}" data-track="phone">${ic('phone')} ${tel0.label}</a>
    </div>
  </div>
</section>`;
}

function sectionGallery() {
  return `<section class="section" id="galereia" aria-labelledby="gal-title">
  <div class="container">
    <div class="section__head section__head--split">
      <div style="display:grid;gap:20px">
        <p class="eyebrow" ${reveal()}>${T('Наш сервіс', 'Наш сервис')}</p>
        <h2 class="h2" id="gal-title" ${reveal(0.05)}>${T('Сервіс зсередини', 'Сервис изнутри')}</h2>
      </div>
      <p class="lead" ${reveal(0.1)}>${T('Робоча зона, обладнання та автомобілі наших клієнтів. Більше фото — в нашому Instagram.', 'Рабочая зона, оборудование и автомобили наших клиентов. Больше фото — в нашем Instagram.')}</p>
    </div>
    <div class="gallery js-gallery">
      ${GALLERY.map((g, i) => `<a class="${g.cls}" href="${P}assets/img/${g.img}-${IMAGES[g.img].sizes.at(-1)}.webp" data-lightbox ${reveal((i % 3) * 0.05)}>${img(g.img, t(g.alt), { sizes: '(max-width: 860px) 50vw, 33vw', max: 800 })}<span class="zoom" aria-hidden="true">${ic('zoom')}</span></a>`).join('')}
    </div>
    <div class="gallery__foot">
      <p>${T('Слідкуйте за роботою сервісу', 'Следите за работой сервиса')}</p>
      <a class="btn btn--dark" href="${INSTAGRAM.url}" target="_blank" rel="noopener">${ic('instagram')} Instagram ${INSTAGRAM.handle}</a>
    </div>
  </div>
</section>`;
}

function sectionComfort() {
  const am = [
    ['cup', T('Чай та кава', 'Чай и кофе'), T('Чай, кава та печиво для клієнтів — безкоштовно', 'Чай, кофе и печенье для клиентов — бесплатно')],
    ['wifi', 'Wi‑Fi', T('Можете займатися своїми справами, поки очікуєте', 'Можете заниматься своими делами, пока ожидаете')],
    ['tv', T('Телебачення', 'Телевидение'), T('У залі очікування є телевізор', 'В зале ожидания есть телевизор')],
  ];
  return `<section class="section section--paper" id="komfort" aria-labelledby="comfort-title">
  <div class="container comfort">
    <div class="comfort__media" ${reveal()}>${img('lounge', T('Зал очікування автосервісу BLS Service зі шкіряними кріслами', 'Зал ожидания автосервиса BLS Service с кожаными креслами'), { sizes: '(max-width: 860px) 100vw, 50vw' })}
      <span class="comfort__badge">${ic('cup')} ${T('Зал очікування для клієнтів', 'Зал ожидания для клиентов')}</span></div>
    <div>
      <p class="eyebrow" ${reveal()}>${T('Комфортне очікування', 'Комфортное ожидание')}</p>
      <h2 class="h2" id="comfort-title" style="margin-top:20px" ${reveal(0.05)}>${T('Поки ми працюємо — відпочиньте в залі очікування', 'Пока мы работаем — отдохните в зале ожидания')}</h2>
      <p class="lead" style="margin-top:18px" ${reveal(0.1)}>${T('Зал очікування автосервісу завжди до послуг наших клієнтів.', 'Зал ожидания автосервиса всегда к услугам наших клиентов.')}</p>
      <ul class="amenities">
        ${am.map(([i, h, p], k) => `<li class="amenity" ${reveal(k * 0.06)}><span class="amenity__icon">${ic(i)}</span><div><h3>${h}</h3><p>${p}</p></div></li>`).join('')}
      </ul>
    </div>
  </div>
</section>`;
}

function sectionReviews() {
  const [first, ...rest] = REVIEWS;
  const card = (r, hero = false) => `<figure class="review${hero ? ' review--hero' : ''}" ${reveal()}>
    ${hero ? `<svg class="review__quote" viewBox="0 0 40 40" aria-hidden="true"><path fill="currentColor" d="M6 30V20.6C6 13 10 8.5 17 7l1.2 3.2c-3.9 1.2-5.9 3.6-6.1 7.3H17V30H6Zm17 0V20.6C23 13 27 8.5 34 7l1.2 3.2c-3.9 1.2-5.9 3.6-6.1 7.3H34V30H23Z"/></svg>` : ''}
    <blockquote>${esc(t(r.text))}</blockquote>
    <figcaption><span class="review__avatar" aria-hidden="true">${t(r.name)[0]}</span><span class="review__who"><b>${t(r.name)}</b><span>${T('Клієнт BLS Service', 'Клиент BLS Service')}</span></span></figcaption>
  </figure>`;
  return `<section class="section" id="vidguky" aria-labelledby="rev-title">
  <div class="container">
    <div class="section__head section__head--split">
      <div style="display:grid;gap:20px">
        <p class="eyebrow" ${reveal()}>${T('Відгуки', 'Отзывы')}</p>
        <h2 class="h2" id="rev-title" ${reveal(0.05)}>${T('Що кажуть наші клієнти', 'Что говорят наши клиенты')}</h2>
      </div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:flex-start" ${reveal(0.1)}>
        <button class="btn btn--primary" type="button" data-book>${T('Записатися на сервіс', 'Записаться на сервис')} ${ic('arrow')}</button>
      </div>
    </div>
    <div class="reviews">
      ${card(first, true)}
      <div class="reviews__col">${rest.map((r) => card(r)).join('')}</div>
    </div>
  </div>
</section>`;
}

function faqItems() {
  const locs = LOCATIONS.map((l) => `${T('Київ', 'Киев')}, ${t(l.street)} — ${T('Пн–Сб', 'Пн–Сб')} ${l.open}–${l.close}`).join('; ');
  return [
    [T('Які автомобілі ви обслуговуєте?', 'Какие автомобили вы обслуживаете?'), T('Ми спеціалізуємося на BMW, MINI та ROLLS-ROYCE. Обслуговування проводимо згідно з вимогами заводу-виробника.', 'Мы специализируемся на BMW, MINI и ROLLS-ROYCE. Обслуживание проводим согласно требованиям завода-изготовителя.')],
    [T('Які запчастини ви використовуєте?', 'Какие запчасти вы используете?'), T('Лише оригінальні запчастини. Також маємо власний склад ходових запчастин.', 'Только оригинальные запчасти. Также у нас есть собственный склад ходовых запчастей.')],
    [T('Чи надаєте ви гарантію?', 'Даёте ли вы гарантию?'), T('Так, ми надаємо гарантію на всі виконані роботи.', 'Да, мы даём гарантию на все выполненные работы.')],
    [T('Які роботи ви виконуєте?', 'Какие работы вы выполняете?'), T(`Діагностику (комп’ютерну, ходової, передпродажну), планове ТО, ремонт ходової та двигунів, заміну ланцюгів, заправлення кондиціонера, розвал-сходження, шиномонтаж і зберігання шин, встановлення обвісів, роботи з електронікою та заміну салону. <a href="${href('services')}">Усі послуги</a>`, `Диагностику (компьютерную, ходовой, предпродажную), плановое ТО, ремонт ходовой и двигателей, замену цепей, заправку кондиционера, развал-схождение, шиномонтаж и хранение шин, установку обвесов, работы с электроникой и замену салона. <a href="${href('services')}">Все услуги</a>`)],
    [T('Де ви знаходитеся та який графік роботи?', 'Где вы находитесь и какой график работы?'), `${locs}. <a href="${href('contacts')}">${T('Контакти та мапа', 'Контакты и карта')}</a>`],
    [T('Скільки коштує ремонт або ТО?', 'Сколько стоит ремонт или ТО?'), T(`Вартість залежить від моделі, стану авто та обсягу робіт. Зателефонуйте <a href="tel:${tel0.tel}">${tel0.label}</a> або залиште заявку — проконсультуємо.`, `Стоимость зависит от модели, состояния авто и объёма работ. Позвоните <a href="tel:${tel0.tel}">${tel0.label}</a> или оставьте заявку — проконсультируем.`)],
    [T('Як записатися на сервіс?', 'Как записаться на сервис?'), T(`Зателефонуйте за номерами ${PHONES.map((p) => p.label).join(', ')} або залиште заявку на сайті — ми передзвонимо та узгодимо зручний час і СТО.`, `Позвоните по номерам ${PHONES.map((p) => p.label).join(', ')} или оставьте заявку на сайте — мы перезвоним и согласуем удобное время и СТО.`)],
    [T('Чи є де зачекати, поки ремонтують авто?', 'Есть ли где подождать, пока ремонтируют авто?'), T('Так, у нас є зал очікування з безкоштовними чаєм, кавою та печивом, Wi‑Fi і телевізором.', 'Да, у нас есть зал ожидания с бесплатными чаем, кофе и печеньем, Wi‑Fi и телевизором.')],
  ];
}

function sectionFaq() {
  const items = faqItems();
  return `<section class="section" id="faq" aria-labelledby="faq-title">
  <div class="container faq-wrap">
    <div class="section__head">
      <p class="eyebrow" ${reveal()}>${T('Питання та відповіді', 'Вопросы и ответы')}</p>
      <h2 class="h2" id="faq-title" ${reveal(0.05)}>${T('Часті запитання', 'Частые вопросы')}</h2>
      <p class="lead" ${reveal(0.1)}>${T('Не знайшли відповідь? Зателефонуйте — проконсультуємо.', 'Не нашли ответ? Позвоните — проконсультируем.')}</p>
      <div ${reveal(0.15)}><a class="btn btn--dark" href="tel:${tel0.tel}" data-track="phone">${ic('phone')} ${tel0.label}</a></div>
    </div>
    <div class="faq" ${reveal()}>
      ${items.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${q}<span class="pm" aria-hidden="true"></span></summary><div class="faq__a">${a}</div></details>`).join('')}
    </div>
  </div>
</section>`;
}

function faqSchema() {
  const strip = (s) => s.replace(/<[^>]+>/g, '').trim();
  return {
    '@type': 'FAQPage',
    mainEntity: faqItems().map(([q, a]) => ({ '@type': 'Question', name: strip(q), acceptedAnswer: { '@type': 'Answer', text: strip(a) } })),
  };
}

function sectionLocations({ headingLevel = 'h2', title } = {}) {
  const first = LOCATIONS[0];
  return `<section class="section section--paper" id="kontakty" aria-labelledby="loc-title">
  <div class="container">
    <div class="section__head section__head--split">
      <div style="display:grid;gap:20px">
        <p class="eyebrow" ${reveal()}>${T('Як нас знайти', 'Как нас найти')}</p>
        <${headingLevel} class="h2" id="loc-title" ${reveal(0.05)}>${title || T('Два СТО у Києві', 'Два СТО в Киеве')}</${headingLevel}>
      </div>
      <p class="lead" ${reveal(0.1)}>${T('Обирайте зручну локацію — на лівому або правому березі. Працюємо з понеділка по суботу.', 'Выбирайте удобную локацию — на левом или правом берегу. Работаем с понедельника по субботу.')}</p>
    </div>
    <div class="locs">
      <div class="locs__cards">
        ${LOCATIONS.map((l, i) => `<article class="loc${i === 0 ? ' is-active' : ''}" data-loc="${l.id}" data-lat="${l.lat}" data-lng="${l.lng}" data-open="${l.open}" data-close="${l.close}" ${reveal(i * 0.06)}>
          <div class="loc__top">
            <div><span class="loc__label">${t(l.side)}</span><h3 class="loc__addr">${T('Київ', 'Киев')}, ${t(l.street)}</h3></div>
            <button class="loc__show" type="button" aria-pressed="${i === 0}">${ic('pin', 'icon')} ${T('На мапі', 'На карте')}</button>
          </div>
          <div class="loc__meta">
            <div>${ic('clock')} <span><b>${T('Пн–Сб', 'Пн–Сб')}: ${l.open}–${l.close}</b></span></div>
            <div class="js-open-status" hidden><span class="open-dot"></span> <span class="txt"></span></div>
          </div>
          <div class="loc__actions">
            <a class="btn btn--dark btn--sm" href="https://www.google.com/maps/dir/?api=1&amp;destination=${l.lat},${l.lng}" target="_blank" rel="noopener">${ic('route')} ${T('Прокласти маршрут', 'Проложить маршрут')}</a>
            <button class="btn btn--outline btn--sm" type="button" data-book data-location="${l.id}">${T('Записатися сюди', 'Записаться сюда')}</button>
          </div>
        </article>`).join('')}
        <div class="locs__phones" ${reveal()}>
          <h3>${T('Телефони для запису', 'Телефоны для записи')}</h3>
          <ul>${PHONES.map((p) => `<li><a class="tel" href="tel:${p.tel}" data-track="phone">${ic('phone')} ${p.label}</a></li>`).join('')}</ul>
          <a class="insta" href="${INSTAGRAM.url}" target="_blank" rel="noopener">${ic('instagram')} Instagram ${INSTAGRAM.handle}</a>
        </div>
      </div>
      <div class="map js-map" data-lang="${L}" ${reveal()}>
        <div class="map__ph">${T('Завантажуємо мапу…', 'Загружаем карту…')}</div>
        <noscript><iframe title="${T('Мапа', 'Карта')}" src="https://maps.google.com/maps?q=${first.lat},${first.lng}&amp;z=15&amp;output=embed"></iframe></noscript>
      </div>
    </div>
  </div>
</section>`;
}

function sectionFinalCta({ title, lead } = {}) {
  return `<section class="section cta-final on-dark" id="zapys" aria-labelledby="cta-title">
  <div class="cta-final__bg">${img('wheel', '', { sizes: '100vw' })}</div>
  <div class="container cta-final__grid">
    <div>
      <p class="eyebrow" ${reveal()}>${T('Запис на сервіс', 'Запись на сервис')}</p>
      <h2 class="h2" id="cta-title" style="margin-top:20px" ${reveal(0.05)}>${title || T('Запишіться на діагностику або ТО', 'Запишитесь на диагностику или ТО')}</h2>
      <p class="lead" style="margin-top:18px;max-width:560px" ${reveal(0.1)}>${lead || T('Залиште номер — ми передзвонимо, відповімо на запитання та підберемо зручний час і СТО.', 'Оставьте номер — мы перезвоним, ответим на вопросы и подберём удобное время и СТО.')}</p>
      <ul class="cta-final__list" ${reveal(0.15)}>
        <li>${ic('check')} ${T('Лише оригінальні запчастини', 'Только оригинальные запчасти')}</li>
        <li>${ic('check')} ${T('Гарантія на всі роботи', 'Гарантия на все работы')}</li>
        <li>${ic('check')} ${T('Обслуговування згідно з вимогами заводу-виробника', 'Обслуживание согласно требованиям завода-изготовителя')}</li>
      </ul>
    </div>
    <div ${reveal(0.1)}>${bookingForm({ id: 'cta', title: T('Залишити заявку', 'Оставить заявку'), heading: 'h3' })}</div>
  </div>
</section>`;
}

function pageHero({ crumb, eyebrow, title, lead, image, ctas = true, extra = '' }) {
  return `<section class="phero on-dark">
  ${image ? `<div class="phero__media">${img(image, '', { eager: true, sizes: '100vw' })}</div>` : ''}
  <div class="container">
    <div class="phero__inner">
      <ol class="crumbs" aria-label="${T('Навігаційний ланцюжок', 'Хлебные крошки')}"><li><a href="${href('home')}">${T('Головна', 'Главная')}</a></li><li aria-current="page">${crumb}</li></ol>
      <p class="eyebrow">${eyebrow}</p>
      <h1 class="h1" style="font-size:clamp(2.2rem,4.6vw,4rem)">${title}</h1>
      <p class="lead" style="max-width:680px">${lead}</p>
      ${ctas ? `<div class="phero__ctas">
        <button class="btn btn--primary btn--lg" type="button" data-book>${T('Записатися на сервіс', 'Записаться на сервис')} ${ic('arrow')}</button>
        <a class="btn btn--ghost-light btn--lg" href="tel:${tel0.tel}" data-track="phone">${ic('phone')} ${tel0.label}</a>
      </div>` : ''}
      ${extra}
    </div>
  </div>
</section>`;
}

// ------------------------------------------------------------------ schema.org
function orgSchema(extra = []) {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const graph = [
    {
      '@type': 'AutoRepair',
      '@id': `${SITE}/#organization`,
      name: 'BLS SERVICE',
      alternateName: 'СТО BMW BLS Service',
      url: `${SITE}/`,
      logo: `${SITE}/assets/img/logo.svg`,
      image: `${SITE}/assets/img/og-image.jpg`,
      description: T('Спеціалізований автосервіс: діагностика, ремонт та обслуговування BMW, MINI, ROLLS-ROYCE у Києві з 2012 року.', 'Специализированный автосервис: диагностика, ремонт и обслуживание BMW, MINI, ROLLS-ROYCE в Киеве с 2012 года.'),
      foundingDate: '2012',
      telephone: PHONES.map((p) => p.tel),
      sameAs: [INSTAGRAM.url],
      brand: ['BMW', 'MINI', 'Rolls-Royce'].map((n) => ({ '@type': 'Brand', name: n })),
      department: LOCATIONS.map((l) => ({
        '@type': 'AutoRepair',
        '@id': `${SITE}/#${l.id}`,
        name: `BLS SERVICE — ${t(l.short)}`,
        telephone: PHONES[0].tel,
        address: { '@type': 'PostalAddress', streetAddress: t(l.streetAddress), addressLocality: T('Київ', 'Киев'), addressCountry: 'UA' },
        geo: { '@type': 'GeoCoordinates', latitude: l.lat, longitude: l.lng },
        openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: days, opens: l.open, closes: l.close }],
        hasMap: `https://www.google.com/maps?q=${l.lat},${l.lng}`,
      })),
    },
    ...extra,
  ];
  return `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>`;
}
const crumbSchema = (name, route) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: T('Головна', 'Главная'), item: abs('home') },
    { '@type': 'ListItem', position: 2, name, item: abs(route) },
  ],
});

// ------------------------------------------------------------------ pages
function pageHome() {
  const meta = {
    route: 'home',
    title: T('BLS SERVICE — ремонт і обслуговування BMW, MINI, ROLLS-ROYCE у Києві', 'BLS SERVICE — ремонт и обслуживание BMW, MINI, ROLLS-ROYCE в Киеве'),
    desc: T('Спеціалізований автосервіс BMW, MINI та ROLLS-ROYCE у Києві з 2012 року: діагностика, ТО, ремонт ходової та двигунів, заміна ланцюгів. Пров. Фінський, 5 та вул. Зодчих, 5б. ☎ (098) 009-30-93', 'Специализированный автосервис BMW, MINI и ROLLS-ROYCE в Киеве с 2012 года: диагностика, ТО, ремонт ходовой и двигателей, замена цепей. Пер. Финский, 5 и ул. Зодчих, 5б. ☎ (098) 009-30-93'),
  };
  meta.schema = orgSchema([faqSchema()]);
  return shell(meta, 'home', [
    sectionHero(), sectionMarques(), sectionServices(), sectionWhy(), sectionProcess(),
    sectionGallery(), sectionComfort(), sectionReviews(), sectionFaq(), sectionLocations(), sectionFinalCta(),
  ].join('\n'));
}

function pageServices() {
  const meta = {
    route: 'services',
    title: T('Послуги автосервісу BMW, MINI, ROLLS-ROYCE у Києві — BLS SERVICE', 'Услуги автосервиса BMW, MINI, ROLLS-ROYCE в Киеве — BLS SERVICE'),
    desc: T('Діагностика, планове ТО, ремонт ходової та двигунів, заміна ланцюгів N47, N20, N26, розвал-сходження на оригінальному стенді, шиномонтаж і зберігання шин. Запис: (098) 009-30-93', 'Диагностика, плановое ТО, ремонт ходовой и двигателей, замена цепей N47, N20, N26, развал-схождение на оригинальном стенде, шиномонтаж и хранение шин. Запись: (098) 009-30-93'),
  };
  const crumb = T('Послуги', 'Услуги');
  meta.schema = orgSchema([crumbSchema(crumb, 'services'), {
    '@type': 'OfferCatalog', name: crumb,
    itemListElement: SERVICES.map((g) => ({ '@type': 'OfferCatalog', name: t(g.title), itemListElement: g.items.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: t(s.name), description: t(s.long), provider: { '@id': `${SITE}/#organization` } } })) })),
  }]);
  const body = `${pageHero({
    crumb, eyebrow: T('Послуги', 'Услуги'),
    title: T('Ремонт і обслуговування BMW, MINI та ROLLS-ROYCE', 'Ремонт и обслуживание BMW, MINI и ROLLS-ROYCE'),
    lead: T('Діагностика та технічне обслуговування, ремонт ходової і двигунів, заміна ланцюгів, розвал-сходження, шиномонтаж та інші роботи — в одному сервісі.', 'Диагностика и техническое обслуживание, ремонт ходовой и двигателей, замена цепей, развал-схождение, шиномонтаж и другие работы — в одном сервисе.'),
    image: 'workshop-lifts',
  })}
<nav class="subnav" aria-label="${T('Категорії послуг', 'Категории услуг')}"><div class="container subnav__inner">${SERVICES.map((g) => `<a href="#${g.id}">${t(g.title)}</a>`).join('')}</div></nav>
<section class="section" style="padding-top:clamp(24px,3vw,40px)" aria-label="${T('Каталог послуг', 'Каталог услуг')}">
  <div class="container">
    ${SERVICES.map((g, gi) => `<div class="sgroup" id="${g.id}">
      <div class="sgroup__head">
        <span class="sgroup__num" ${reveal()}>0${gi + 1} / 0${SERVICES.length}</span>
        <h2 class="h2" ${reveal(0.05)}>${t(g.title)}</h2>
        <p class="lead" ${reveal(0.1)}>${t(g.intro)}</p>
        <div class="sgroup__img" ${reveal(0.15)}>${img(g.img, '', { sizes: '(max-width: 1080px) 0px, 33vw', max: 800 })}</div>
      </div>
      <div class="slist">
        ${g.items.map((s) => `<article class="srow" id="${s.id}" ${reveal()}>
          <div><h3>${t(s.name)}</h3><p>${t(s.long)}</p>${s.tags ? `<div class="srow__tags">${t(s.tags).map((x) => `<span>${x}</span>`).join('')}</div>` : ''}</div>
          <button class="btn btn--outline btn--sm" type="button" data-book data-service="${s.id}">${t(s.cta)} ${ic('arrow')}</button>
        </article>`).join('')}
      </div>
    </div>`).join('')}
    <div class="equip" ${reveal()}>
      <span class="stripe" aria-hidden="true"><i></i><i></i><i></i></span>
      <p>${T('Автосервіс BLS Service оснащений найсучаснішим оригінальним обладнанням для діагностики та ремонту автомобілів BMW, MINI та ROLLS-ROYCE.', 'Автосервис BLS Service оснащён самым современным оригинальным оборудованием для диагностики и ремонта автомобилей BMW, MINI и ROLLS-ROYCE.')}</p>
      <button class="btn btn--primary" type="button" data-book>${T('Дізнатися вартість', 'Узнать стоимость')} ${ic('arrow')}</button>
    </div>
    <p class="muted" style="margin-top:20px;font-size:.92rem">${T('Вартість робіт залежить від моделі, стану авто та обсягу робіт — уточнюйте по телефону або залиште заявку, ми передзвонимо.', 'Стоимость работ зависит от модели, состояния авто и объёма работ — уточняйте по телефону или оставьте заявку, мы перезвоним.')}</p>
  </div>
</section>
${sectionProcess()}
${sectionFinalCta({ title: T('Не знаєте, яка послуга потрібна?', 'Не знаете, какая услуга нужна?'), lead: T('Опишіть ситуацію по телефону або залиште заявку — проконсультуємо та запропонуємо діагностику.', 'Опишите ситуацию по телефону или оставьте заявку — проконсультируем и предложим диагностику.') })}`;
  return shell(meta, 'services', body);
}

function pageAbout() {
  const crumb = T('Про сервіс', 'О сервисе');
  const meta = {
    route: 'about',
    title: T('Про автосервіс BLS SERVICE — ремонтуємо BMW у Києві з 2012 року', 'Об автосервисе BLS SERVICE — ремонтируем BMW в Киеве с 2012 года'),
    desc: T('BLS SERVICE — спеціалізований автосервіс BMW, MINI та ROLLS-ROYCE. З 2012 року: оригінальні запчастини, спецінструмент, власний склад ходових запчастин, гарантія на всі роботи.', 'BLS SERVICE — специализированный автосервис BMW, MINI и ROLLS-ROYCE. С 2012 года: оригинальные запчасти, специнструмент, собственный склад ходовых запчастей, гарантия на все работы.'),
  };
  meta.schema = orgSchema([crumbSchema(crumb, 'about')]);
  const body = `${pageHero({
    crumb, eyebrow: T('Про сервіс', 'О сервисе'),
    title: T('BLS Service — спеціалізований автосервіс BMW, MINI та ROLLS-ROYCE', 'BLS Service — специализированный автосервис BMW, MINI и ROLLS-ROYCE'),
    lead: T('Успішно ремонтуємо BMW з 2012 року. Два СТО у Києві — на лівому та правому березі.', 'Успешно ремонтируем BMW с 2012 года. Два СТО в Киеве — на левом и правом берегу.'),
    image: 'workshop',
  })}
<section class="section" aria-labelledby="story-title">
  <div class="container story">
    <div class="story__media" ${reveal()}>${img('building', T('Автосервіс BLS Service у Києві: будівля з вивіскою та BMW X5', 'Автосервис BLS Service в Киеве: здание с вывеской и BMW X5'), { sizes: '(max-width: 860px) 100vw, 50vw' })}</div>
    <div class="story__text">
      <p class="eyebrow" ${reveal()}>${T('Наша історія', 'Наша история')}</p>
      <h2 class="h2" id="story-title" ${reveal(0.05)}>${T('Повний спектр робіт — від діагностики до капітального ремонту двигуна', 'Полный спектр работ — от диагностики до капитального ремонта двигателя')}</h2>
      <p ${reveal(0.1)}>${T('Автосервіс BLS успішно ремонтує BMW із 2012 року. Ми виконуємо повний спектр ремонтних робіт — від діагностики автомобіля до капітального ремонту двигуна.', 'Автосервис BLS успешно ремонтирует BMW с 2012 года. Мы выполняем полный спектр ремонтных работ — от диагностики автомобиля до капитального ремонта двигателя.')}</p>
      <p ${reveal(0.12)}>${T('Ви завжди отримуєте гарантовано якісну роботу від наших професіоналів і завжди можете бути впевненими у надійній роботі свого BMW. У комплексних роботах беруть участь кілька фахівців, кожен із яких відповідає за свою частину процесу.', 'Вы всегда получаете гарантированно качественную работу от наших профессионалов и всегда можете быть уверенными в надёжной работе своего BMW. В комплексных работах участвуют несколько специалистов, каждый из которых отвечает за свою часть процесса.')}</p>
      <div class="kv" ${reveal(0.15)}>
        <div><b>2012</b><span>${T('рік, з якого ремонтуємо BMW', 'год, с которого ремонтируем BMW')}</span></div>
        <div><b>2</b><span>${T('СТО у Києві', 'СТО в Киеве')}</span></div>
        <div><b>3</b><span>${T('марки: BMW, MINI, ROLLS-ROYCE', 'марки: BMW, MINI, ROLLS-ROYCE')}</span></div>
      </div>
    </div>
  </div>
</section>
${sectionWhy({ lead: T('Принципи, яких ми дотримуємося в кожній роботі — від планового ТО до капітального ремонту.', 'Принципы, которых мы придерживаемся в каждой работе — от планового ТО до капитального ремонта.') })}
${sectionProcess()}
${sectionComfort()}
${sectionGallery()}
${sectionReviews()}
${sectionFinalCta()}`;
  return shell(meta, 'about', body);
}

function pageContacts() {
  const crumb = T('Контакти', 'Контакты');
  const meta = {
    route: 'contacts',
    title: T('Контакти BLS SERVICE — СТО BMW у Києві: пров. Фінський, 5 та вул. Зодчих, 5б', 'Контакты BLS SERVICE — СТО BMW в Киеве: пер. Финский, 5 и ул. Зодчих, 5б'),
    desc: T('Автосервіс BMW, MINI, ROLLS-ROYCE у Києві: пров. Фінський, 5 (Пн–Сб 10:00–20:00) та вул. Зодчих, 5б (Пн–Сб 09:00–19:00). Телефони: (098) 009-30-93, (099) 009-30-93, (063) 112-88-36.', 'Автосервис BMW, MINI, ROLLS-ROYCE в Киеве: пер. Финский, 5 (Пн–Сб 10:00–20:00) и ул. Зодчих, 5б (Пн–Сб 09:00–19:00). Телефоны: (098) 009-30-93, (099) 009-30-93, (063) 112-88-36.'),
  };
  meta.schema = orgSchema([crumbSchema(crumb, 'contacts')]);
  const body = `${pageHero({
    crumb, eyebrow: T('Контакти', 'Контакты'),
    title: T('Контакти автосервісу BLS Service', 'Контакты автосервиса BLS Service'),
    lead: T('Два СТО у Києві, працюємо з понеділка по суботу. Телефонуйте або залиште заявку — ми передзвонимо.', 'Два СТО в Киеве, работаем с понедельника по субботу. Звоните или оставьте заявку — мы перезвоним.'),
    image: 'x5-yard',
  })}
${sectionLocations({ title: T('Оберіть зручне СТО', 'Выберите удобное СТО') })}
${sectionFinalCta({ title: T('Записатися на сервіс', 'Записаться на сервис') })}
${sectionFaq()}`;
  return shell(meta, 'contacts', body);
}

function page404() {
  const meta = { route: undefined, noindex: true, title: T('Сторінку не знайдено — BLS SERVICE', 'Страница не найдена — BLS SERVICE'), desc: T('Сторінку не знайдено.', 'Страница не найдена.') };
  const body = `<section class="nf on-dark"><div class="container" style="display:grid;gap:22px;justify-items:center">
    <div class="nf__code" aria-hidden="true">404</div>
    <h1 class="h2">${T('Такої сторінки немає', 'Такой страницы нет')}</h1>
    <p class="lead">${T('Можливо, її перенесли. Перейдіть на головну або запишіться на сервіс.', 'Возможно, её перенесли. Перейдите на главную или запишитесь на сервис.')}</p>
    <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center">
      <a class="btn btn--ghost-light" href="${href('home')}">${T('На головну', 'На главную')}</a>
      <button class="btn btn--primary" type="button" data-book>${T('Записатися на сервіс', 'Записаться на сервис')} ${ic('arrow')}</button>
    </div>
  </div></section>`;
  return shell(meta, null, body);
}

// ------------------------------------------------------------------ write
function write(rel, html) {
  const file = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html.replace(/\n\s*\n/g, '\n'));
  console.log('✓', rel, (html.length / 1024).toFixed(1) + ' KB');
}

const pages = { home: pageHome, services: pageServices, about: pageAbout, contacts: pageContacts };
for (const lang of ['uk', 'ru']) {
  L = lang;
  for (const [route, fn] of Object.entries(pages)) {
    const rel = (lang === 'ru' ? 'ru/' : '') + ROUTES[route] + 'index.html';
    P = '../'.repeat(rel.split('/').length - 1);
    write(rel, fn());
  }
}
// 404 uses absolute asset paths so it works from any URL depth
// On a GitHub Pages project site (user.github.io/<repo>/) the root is /<repo>/,
// so the 404 page resolves its root at runtime: R = '/' in production.
L = 'uk'; P = '/';
{
  const RS = `<script>window.R=/\\.github\\.io$/.test(location.hostname)?'/'+location.pathname.split('/')[1]+'/':'/';</script>`;
  // '<link href="/assets/x">' → document.write('<link href="' + R + 'assets/x">')
  const dw = (tag) => {
    const [pre, rest] = tag.split('"/assets/');
    return `<script>document.write('${pre.replace(/'/g, "\\'")}"'+R+'assets/${rest.replace(/'/g, "\\'").replace(/<\//g, '<\\/')}')</script>`;
  };
  let html = page404();
  html = html.replace(/<link rel="stylesheet" href="\/(assets[^"]+)">/, (m) => RS + dw(m));
  html = html.replace(/<script src="\/(assets[^"]+)"( defer)?><\/script>/g, (m) => dw(m.replace(' defer', '')));
  html = html.replace('<script>window.BLS_I18N', `<script>(function(){if(R==='/')return;document.querySelectorAll('[href^="/"],[src^="/"]').forEach(function(e){['href','src'].forEach(function(a){var v=e.getAttribute(a);if(v&&v.charAt(0)==='/'&&v.charAt(1)!=='/'&&v.indexOf(R)!==0)e.setAttribute(a,R+v.slice(1));});});})();</script>\n<script>window.BLS_I18N`);
  write('404.html', html);
}

// sitemap + robots
const today = new Date().toISOString().slice(0, 10);
const urls = [];
for (const lang of ['uk', 'ru']) for (const r of Object.keys(ROUTES)) {
  urls.push(`<url><loc>${abs(r, lang)}</loc><lastmod>${today}</lastmod>` +
    `<xhtml:link rel="alternate" hreflang="uk" href="${abs(r, 'uk')}"/><xhtml:link rel="alternate" hreflang="ru" href="${abs(r, 'ru')}"/>` +
    `<priority>${r === 'home' ? '1.0' : '0.8'}</priority></url>`);
}
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log('✓ sitemap.xml, robots.txt');
