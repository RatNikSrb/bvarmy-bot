# bvarmy-bot — Telegram-бот BÍLÍ VLCI на Cloudflare Workers

 grammY-бот (webhook). Работает 24/7 на бесплатном тарифе Workers, без твоего компьютера,
без VPN и без карты. Мини-апп живёт отдельно на GitHub Pages.

- Бот: https://t.me/BVarmy_app
- Webhook: https://bvarmy-bot.bilibvlci.workers.dev/webhook
- Мини-апп: https://ratniksrb.github.io/bvarmy-app/

## Как это устроено
- `worker.js` — обработчик `fetch`: `POST /webhook` (проверка заголовка
  `x-telegram-bot-api-secret-token`), `GET /healthz`, остальное — заглушка.
  Ошибки логируются и не превращаются в 5xx, иначе Telegram бесконечно повторяет update.
- `wrangler.toml` — имя воркера и `MINIAPP_URL`.
- `bot.js` — старая локальная версия (polling + раздача `public/`), для разработки:
  `npm install && node bot.js`. На проде не используется.
- Секреты (`BOT_TOKEN`, `WEBHOOK_SECRET`) лежат в Cloudflare как Worker secrets,
  а их источники — в GitHub Actions secrets этого репозитория.

## Деплой
Всё делает GitHub Actions, локально ничего ставить не нужно:

    git push origin main        # workflow deploy-worker.yml запускается сам

или вручную: `gh workflow run deploy-worker.yml -R RatNikSrb/bvarmy-bot`

Workflow: деплой воркера → загрузка секретов → повторный деплой (чтобы секреты
вступили в силу) → `setWebhook` → проверка `getWebhookInfo` и ответов эндпоинтов.

Нужные секреты репозитория: `BOT_TOKEN`, `WEBHOOK_SECRET`,
`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.

## Почему не Render
`POST /v1/services` с корректным телом вернул `402 Payment information is required` —
бесплатный тариф Render на этом аккаунте недоступен без привязанной карты.
Workers же не «засыпают», поэтому бот отвечает мгновенно всегда.

## Раз в 6 часов
`keep-webhook.yml` повторно ставит webhook и проверяет `getWebhookInfo` — если вебхук
пропадёт или накопит ошибки, шаг выдаст предупреждение (Actions → Checks).
