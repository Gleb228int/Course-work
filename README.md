# Media Backlog & Review Hub

Вебсервіс для обліку домашньої медіатеки: ігри, фільми, серіали та книги в одній бібліотеці.
Статуси, оцінки й прогрес, щоденник нотаток, зв’язки між творами та інтерактивний граф зв’язків.
Інтерфейс українською та англійською, світла й темна теми.

**Стек:** React 19, Vite, Tailwind CSS 4 · Node.js, Express 5 · MongoDB, Mongoose · JWT, bcrypt.

## Вимоги

- **Node.js** 20.19 або новіша (разом з npm);
- **MongoDB Community Server** 5.0 або новіша, служба має бути запущена.

## Встановлення і запуск

```bash
git clone https://github.com/Gleb228int/Course-work.git
cd Course-work
npm run install:all                     # залежності кореня, server і client
cp server/.env.example server/.env      # PowerShell: Copy-Item server/.env.example server/.env
```

У файлі `server/.env` замініть `JWT_SECRET` на довгий випадковий рядок:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Запуск сервера і клієнта:

```bash
npm run dev
```

Застосунок відкривається за адресою http://localhost:5173 (API працює на порту 5000).

### Демонстраційні дані (необов’язково)

```bash
npm run seed
```

Створює користувача `demo@mediahub.local` з паролем `Demo12345` і бібліотекою з 14 записів, зв’язками та нотатками.
Дані інших користувачів не змінюються.

## Промисловий запуск

```bash
npm run build
```

У `server/.env` задайте `SERVE_CLIENT=true`, `NODE_ENV=production` і адресу сайту в `CLIENT_URL`, потім:

```bash
npm start
```

Сайт і API працюють на одній адресі (порт 5000 за замовчуванням). Перед сервером рекомендується вебсервер з HTTPS.
Опис усіх змінних середовища – у файлі `server/.env.example`.

## Тести

```bash
npm test              # тести API (server) і компонентів (client)
npm run test:e2e      # наскрізні тести у браузері
```

Перед першим запуском E2E-тестів встановіть браузер: `npx playwright install chromium` (у теці `client`).
Тести використовують окремі бази `mediahub_test` і `mediahub_e2e`, робоча база не змінюється.

## Структура

```
client/   клієнт (React): src/pages, components, hooks, context, services, i18n
server/   сервер (Express): src/routes, controllers, middleware, models, utils
```
