# INRIUM: теми оформлення, головна сторінка та брендинг

Дата: 24 грудня 2026. Репозиторій: `D:\inrium`. Коміт і push не створювалися.

## 1. Початковий стан репозиторію

- `HEAD`: `b5ee098d3d1e6ec56129891fa1d19cf035509d28`
- Гілка: `main`
- Робоче дерево вже містило незакомічені зміни попередніх етапів: портальна головна, конструктор банерів, backend-модуль банера, міграції, e2e.
- Ці зміни не відкочувалися і не перезаписувалися поверх чужої роботи.
- Локальний опублікований банер лишився з авторським заголовком `аивсп`. Прапорці секцій головної не змінювалися.
- На момент перевірки секції: `GAMES`, `FEATURED_GRID`, `LATEST_NEWS`, `GAME_SYSTEMS`, `HELP`, `COMMUNITIES` увімкнені. `KITS` на головній не показується.

## 2. Аналіз поточної дизайн-системи

До змін:

- Не було `ThemeProvider` і перемикача Light / Dark / System.
- `globals.css` містив темні токени; частина сторінок мала жорстко прописані кольори, зокрема фіолетові акценти `#a78bfa`.
- Головна змішувала світлий `--home-bg` із темними картками і мала праву колонку `home-portal__aside`.
- Опублікований банер був полотном 1440×620 з одним коротким текстом, без зображення і кнопок. Через це перший екран виглядав як велика порожня чорна область.
- У `public/` і в репозиторії не знайдено SVG/PNG герба. Figma-файл відкривався, але експортованого оригінального герба отримати не вдалося.

## 3. Реалізація Light / Dark / System

Режими:

- `light`
- `dark`
- `system` — значення за замовчуванням

Поведінка:

- Вибір зберігається лише в `localStorage` з ключем `inrium-theme`. JWT і refresh token туди не записуються.
- До першого малювання виконується блокувальний скрипт у `<head>`. Він виставляє `data-theme`, `data-theme-pref` і `colorScheme`.
- `ThemeProvider` відновлює вибір після гідратації, слухає `prefers-color-scheme` у режимі System і перемикає тему без перезавантаження.
- На `<html>` стоїть `suppressHydrationWarning`.
- Перемикач доступний гостю й авторизованому користувачу: компактне меню в desktop Header і група з трьох режимів у мобільному меню.
- Підписи: «Світла», «Темна», «Системна». Кнопка має `aria-label` поточного режиму, меню закривається Escape і кліком зовні.

## 4. Нові design tokens

Семантичні токени задані для `[data-theme='dark']` і `[data-theme='light']`:

- фон сторінки `--bg`, поверхня `--surface`, піднята поверхня `--bg-elevated` / `--bg-raised`
- картка `--bg-card`, hover `--bg-card-hover`
- текст `--text`, `--text-dim`, `--text-muted`
- межі `--border`, `--border-bright`
- поле вводу `--input-bg`
- акцент `--accent`, `--accent-hover`, `--accent-text`, `--accent-solid`, `--accent-on`
- фокус `--focus-ring`, оверлей `--overlay`, disabled `--disabled-opacity`
- стани `--success`, `--danger`, `--warning`
- шапка `--header-bg`, футер `--footer-bg`, тінь `--shadow`

Світла тема не є інверсією темної: фон світло-сірий, картки білі, текст темний. Жовтий `#ffda55` лишається для суцільних CTA з темним текстом. Для тексту й посилань на світлому тлі використовується `--accent-text: #7a5b00`. Фіолетова палітра не поверталася. `filter: invert()` не використовується.

## 5. Зміни головної сторінки

Порядок контенту:

1. Header
2. Компактний банер
3. Увімкнені секції за `position` з `/home-blocks`
4. Footer

Секції й далі беруть дані з реального API. Вимкнені адміністратором блоки не показуються. Порожні увімкнені секції показують порожній стан, без вигаданих матеріалів.

Якщо `LATEST_NEWS` увімкнений, а `POPULAR_ARTICLES` ні, після новин з’являється окрема секція «Статті». `HELP` і `COMMUNITIES` стоять в основному потоці.

## 6. Видалення sidebar

Праву колонку прибрано з композиції `apps/frontend/src/app/page.tsx`, а не сховано через `display: none`. Основний контент займає ширину контейнера. Спільні API й компоненти карток збережені. Перевірка Playwright підтверджує відсутність `.home-portal__aside`.

## 7. Новий вигляд банера

Неповний слайд визначається як sparse: немає зображення, кнопки й фігури, видимих текстів не більше двох.

Такий слайд показується компактною карткою:

- авторський заголовок і додаткові тексти, якщо вони є;
- кнопки лише якщо вони задані й безпечні;
- зображення лише якщо воно задане;
- без вигаданого опису і без заміни тексту адміністратора.

Локальний заголовок `аивсп` лишився в БД і показується компактно. Виміряна висота компактного банера: близько 113 px на desktop і 99 px на mobile, замість полотна 620/600 px.

Повні авторські слайди з зображенням, кнопкою або фігурою й далі відтворюються через `BannerCanvas` з брейкпоінтами конструктора. Координати авторських елементів не змінюються. Стрілки й точки з’являються лише коли слайдів більше одного.

Якщо опублікованих слайдів немає, показується компактна заглушка `INRIUM`.

## 8. Сумісність із конструктором

Другий редактор не створювався. `BannerBuilder` збережено: текст, зображення, кнопки, фігури, перетягування, шари, desktop/mobile, чернетки, публікація, слайди.

Розділення тем:

- перемикання Light / Dark змінює панелі, поля й кнопки редактора через токени;
- кольори, фон, координати й зображення всередині полотна лишаються авторськими;
- публічне прев’ю використовує той самий `BannerSlider`, що й головна, тому sparse-слайд у прев’ю виглядає так само компактно, як на сайті. Полотно редактора як і раніше показує авторські координати.

`home-admin` e2e не запускався на локальному стеку, щоб не змінювати живий банер.

## 9. Реалізація логотипа

Оригінального герба немає:

- у `apps/frontend/public` немає SVG/PNG;
- у `D:\inrium2` експорту герба теж немає;
- Figma не віддала придатний asset.

Тому `BrandLogo` лишає текстовий знак `INRIUM`. Вигадана емблема не підставлялася. Це обмеження зафіксовано тут і в коментарі компонента.

## 10. Зміни Header / Footer

Header:

- текстовий логотип `INRIUM`;
- основна навігація, пошук, перемикач теми;
- профіль і рольові пункти без зміни permissions;
- «Створити гру» лише для GAME_MASTER та ADMIN;
- burger-меню на ширині до 1023 px;
- на 1024–1199 px ім’я в чипі користувача ховається, щоб шапка вміщалася після додавання перемикача теми.

Footer:

- токени `--footer-bg`, `--text`, `--border`;
- групи «Платформа», «Матеріали», «Про нас»;
- існуючі контакти з конфігурації, без вигаданих соцмереж;
- Kits не поверталися;
- `/terms` і `/privacy` лишаються поточними сторінками без заяви, що це затверджені юридичні документи.

## 11. Мобільна адаптація

Перевірено Playwright на 320, 375, 390, 768, 1024 і 1440 px в обох темах:

- немає горизонтального overflow;
- компактний банер не займає зайву висоту;
- картки перебудовуються;
- меню відкривається, тема доступна всередині меню;
- футер на вузькому екрані складається вертикально / у дві колонки, потім у desktop-сітку.

## 12. Список змінених файлів

Основні файли цього етапу:

- `apps/frontend/src/lib/theme.ts`
- `apps/frontend/src/context/ThemeContext.tsx`
- `apps/frontend/src/components/ThemeSwitcher.tsx`
- `apps/frontend/src/components/BrandLogo.tsx`
- `apps/frontend/src/components/Header.tsx`
- `apps/frontend/src/components/Footer.tsx`
- `apps/frontend/src/components/Icon.tsx`
- `apps/frontend/src/app/layout.tsx`
- `apps/frontend/src/app/globals.css`
- `apps/frontend/src/app/page.tsx`
- `apps/frontend/src/components/banner/BannerSlider.tsx`
- `apps/frontend/src/components/HomeBanner.tsx`
- `apps/frontend/src/lib/banner-document.ts`
- `apps/frontend/src/styles/chrome.css`
- `apps/frontend/src/styles/home.css`
- `apps/frontend/src/components/MarkdownContent.tsx`
- `apps/frontend/src/components/FilterBar.tsx`
- `apps/frontend/src/components/Pagination.tsx`
- сторінки каталогів, авторизації, пошуку, профілю, адмінки — переведення акцентів і статусів на токени
- `apps/frontend/tests/theme.test.ts`
- `apps/frontend/tests/banner-document.test.tsx`
- `apps/frontend/tests/home-page.test.tsx`
- `apps/frontend/e2e/theme.spec.ts`
- `apps/frontend/e2e/home.spec.ts`

У робочому дереві також лишаються раніше незакомічені файли порталу, банера і backend. Backend у цьому етапі тем не змінювався.

## 13. Результати тестів

| Перевірка | Результат |
|---|---|
| Frontend lint | PASS |
| Frontend typecheck | PASS |
| Frontend unit tests, 100 тестів | PASS |
| Backend typecheck (`pnpm --filter @inrium/backend lint`) | PASS |
| Backend tests | NOT RUN — backend у цьому етапі не змінювався |
| Host `next build` | FAIL — Windows EPERM на symlink standalone; компіляція і генерація сторінок пройшли |
| Next.js production build у Docker | PASS |
| Docker frontend rebuild | PASS |
| Docker healthcheck frontend/backend/postgres | PASS |
| API/HTTP smoke `/`, `/news`, `/articles`, `/games`, `/systems`, `/communities`, `/help`, `/search`, `/login`, `/register`, `/api/health` | PASS |
| Playwright `auth.spec.ts`, `home.spec.ts`, `theme.spec.ts` | PASS, 67 тестів у фінальному прогоні home+theme після виправлень; auth пройшов у спільному прогоні |
| Playwright теми Light/Dark на головній для 320–1440 | PASS |
| Контраст тексту головної ≥ 4.5:1 у dark і light | PASS |
| `home-admin.spec.ts` | NOT RUN — тест змінює живий банер |
| `admin.spec.ts` | NOT RUN — немає `E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD` у середовищі цього прогону |
| Браузерна перевірка головної, новин, входу, пошуку у світлій темі | PASS |
| Адмінка і конструктор у браузері під логіном | NOT RUN у цьому фінальному проході |

Перший Playwright-прогін мав 3 падіння: шапка GAME_MASTER/ADMIN на 1024 px виходила за поля, а локатор «Темна» збігався з «Системна». Після звуження шапки на 1024–1199 px і `exact: true` повторний прогін `home` + `theme` дав 53 passed.

## 14. Скриншоти

До змін:

- `docs/screenshots/theme-layout-update/before/home-1440.png`
- `docs/screenshots/theme-layout-update/before/home-390.png`
- `docs/screenshots/theme-layout-update/before/home-320.png`
- `docs/screenshots/theme-layout-update/before/home-768.png`
- `docs/screenshots/theme-layout-update/before/portal-1440-sidebar.png`

Після змін:

- `docs/screenshots/theme-layout-update/home-1440-dark.png`
- `docs/screenshots/theme-layout-update/home-1440-light.png`
- `docs/screenshots/theme-layout-update/home-390-dark.png`
- `docs/screenshots/theme-layout-update/home-390-light.png`
- `docs/screenshots/theme-layout-update/home-320-dark.png`
- `docs/screenshots/theme-layout-update/home-768-light.png`
- `docs/screenshots/theme-layout-update/header-1440-dark.png`
- `docs/screenshots/theme-layout-update/header-1440-light.png`
- `docs/screenshots/theme-layout-update/header-390-dark.png`
- `docs/screenshots/theme-layout-update/header-390-light.png`
- `docs/screenshots/theme-layout-update/footer-1440-dark.png`
- `docs/screenshots/theme-layout-update/footer-1440-light.png`
- `docs/screenshots/theme-layout-update/footer-390-dark.png`
- `docs/screenshots/theme-layout-update/footer-390-light.png`

## 15. Виявлені проблеми й обмеження

- Оригінальний герб Figma відсутній у репозиторії, тому логотип лишається текстовим.
- Локальний банер і далі містить короткий авторський заголовок `аивсп`. Його не видаляли; змінено лише подачу неповного слайда.
- Host production build на Windows падає на symlink `standalone`. Production-збірка підтверджена Docker.
- На профільних і системних сторінках лишилися окремі семантичні кольори ролей і складності (`#f59e0b`, `#22d3ee`, `#10b981`, `#a855f7`). Основні поверхні, текст, форми й навігація вже йдуть через токени, але ці мітки варто пройти вручну у світлій темі.
- Адмінку й конструктор банерів у фінальному браузерному проході під логіном не відкривали. Їхній chrome переведено на токени, а `home-admin` e2e свідомо не запускався.
- Гість на `/api/auth/me` отримує 401 — це очікувана відповідь поточної cookie-auth, її не змінювали.
