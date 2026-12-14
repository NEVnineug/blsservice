# BLS SERVICE — новий сайт

Редизайн [blsservice.com.ua](https://blsservice.com.ua/): автосервіс BMW, MINI, ROLLS-ROYCE у Києві.
Статичний сайт без залежностей: працює на будь-якому хостингу (Apache/Nginx, GitHub Pages, Netlify, Cloudflare Pages).

Аудит старого сайту, нова структура та дизайн-система описані в [docs/REDESIGN.md](docs/REDESIGN.md).

## Сторінки

| URL | Призначення |
|---|---|
| `/` | Головна: продаючий лендинг (форма запису на першому екрані) |
| `/posluhy/` | Усі послуги за категоріями, запис на кожну послугу |
| `/pro-nas/` | Про сервіс: історія, принципи, процес, зал очікування, галерея, відгуки |
| `/kontakty/` | Два СТО, мапа, маршрут, телефони, форма |
| `/ru/…` | Російськомовна версія всіх сторінок (як на оригіналі) |
| `/404.html` | Сторінка помилки |

## ⚠️ Підключіть прийом заявок (1 рядок)

Відкрийте `assets/js/config.js` і вкажіть `formEndpoint`: URL, який приймає JSON POST.
Підходить Formspree, Web3Forms, вебхук Make/Zapier/n8n, Google Apps Script або власний бекенд, що пересилає заявку в Telegram чи CRM.

```js
window.BLS_CONFIG = { formEndpoint: 'https://formspree.io/f/XXXXXXX', extraFields: {}, smsPhone: '+380980093093' };
```

Поки endpoint не вказано, заявка не губиться: після відправки клієнт бачить кнопки «Надіслати SMS» (текст заявки вже заповнено) та «Подзвонити».

## Аналітика

GA4 (`G-6MKYJGLKY1`) і GTM (`GTM-KC2B9KF`) з оригінального сайту збережено. Вони завантажуються лише на домені `blsservice.com.ua`, щоб тестові копії не забруднювали статистику.
Події в `dataLayer`: `generate_lead`, `booking_open`, `click_phone`, `click_instagram`.

## Редагування та збірка

HTML генерується скриптом (Node 18+, без npm-залежностей):

```bash
node src/build.mjs
```

- `src/data.mjs`: факти (телефони, адреси, графік, послуги, принципи, відгуки, галерея) у UA і RU.
- `src/build.mjs`: шаблони сторінок і секцій, SEO, schema.org, sitemap.
- `assets/css/main.css`: дизайн-система й компоненти.
- `assets/js/main.js`: меню, модальне вікно, форми й маска телефону, лайтбокс, мапа, статус «відчинено/зачинено».

Після будь-яких змін у `src/` запустіть збірку й закомітьте згенеровані `*.html`.

## Технічне

- Шрифти Onest + Unbounded (кирилиця) підключено локально з `font-display: swap`; Onest завантажується наперед через preload.
- Зображення у WebP з `srcset` у кількох розмірах, усі нижче першого екрана завантажуються ліниво (lazy).
- Семантична розмітка, мікророзмітка `AutoRepair` (2 філії, гео, графік), `FAQPage`, `BreadcrumbList`, `OfferCatalog`, hreflang UA/RU, canonical, Open Graph.
- Доступність: перевірено axe-core (WCAG 2 AA) без порушень; підтримуються клавіатура, `prefers-reduced-motion` і skip-link.
