# bvarmy-bot — Telegram-бот BÍLÍ VLCI на Render

 grammY-бот + webhook + раздача мини-аппа. Работает 24/7 на бесплатном тарифе Render,
без твоего компьютера и без VPN.

## Деплой (один клик)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/RatNikSrb/bvarmy-bot)

1. Нажми кнопку → войди через GitHub (тот же аккаунт RatNikSrb)
2. В поле **BOT_TOKEN** вставь токен от @BotFather
3. Create — сборка ~2 минуты, план Free

После деплоя Render выдаст адрес вида `https://bvarmy-bot-xxxx.onrender.com`.
Бот сам поставит себе webhook на `${адрес}/webhook` при старте (переменная RENDER_EXTERNAL_URL) — ничего вручную в BotFather настраивать не надо.

## Как это работает
- `bot.js`: если есть `RENDER_EXTERNAL_URL` → webhook-режим (Telegram сам стучится на /webhook,
  запросы проверяются по секретному заголовку `WEBHOOK_SECRET`); иначе — polling (локальная разработка).
- Тот же сервер раздаёт `public/` (мини-апп как запасной адрес) и `/healthz` для health-check Render.
- `MINIAPP_URL` уже прописан в `render.yaml` на https://ratniksrb.github.io/bvarmy-app/

## Обновления
Правь код, пуш в main — Render передеплоит автоматически.
Бесплатный тариф «засыпает» без трафика, но webhook-запросы Telegram мгновенно его будят;
webhook-режим для бесплатного тарифа — правильный (polling на free-тарифе убивает сон-пробуждение).

## Локальный запуск
    copy .env.example .env  (BOT_TOKEN=...)
    npm install
    node bot.js
