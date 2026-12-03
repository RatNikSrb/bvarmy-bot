const fs = require('fs');
const path = require('path');
const http = require('http');
const { Bot, InlineKeyboard } = require('grammy');

// minimal .env loader (no dependency)
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
  }
}

const PORT = Number(process.env.PORT || 8080);
const MINIAPP_URL = process.env.MINIAPP_URL || `http://localhost:${PORT}`;
const TOKEN = process.env.BOT_TOKEN;
if (!TOKEN) {
  console.error('BOT_TOKEN is missing. Copy .env.example to .env and put your BotFather token there.');
  process.exit(1);
}
// shared secret so only Telegram can call our webhook
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || 'BVlci-wb-7f3a9c21e5';

const bot = new Bot(TOKEN);
const appKeyboard = () => new InlineKeyboard().webApp('🐺 BÍLÍ VLCI — приложение', MINIAPP_URL);

bot.command('start', async (ctx) => {
  await ctx.reply(
    'BÍLÍ VLCI — батальон территориальной обороны FIA, Arma Reforger, остров Эверон, 1989.\n\n' +
    'Открывай приложение батальона: состав, взводы, хроника и как вступить в строй.',
    { reply_markup: appKeyboard() }
  );
  try {
    await ctx.api.setChatMenuButton(ctx.chat.id, {
      type: 'web_app',
      text: 'BÍLÍ VLCI',
      web_app: { url: MINIAPP_URL },
    });
  } catch (e) {
    console.error('menu button:', e.message);
  }
});

bot.command('app', (ctx) => ctx.reply('Приложение батальона:', { reply_markup: appKeyboard() }));
bot.catch((err) => console.error('bot error:', err.message));

// static server for the mini app + webhook endpoint
const PUBLIC = path.join(__dirname, 'public');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};
const webhookHandler = bot.webhookCallback(WEBHOOK_SECRET);
http
  .createServer((req, res) => {
    if (req.method === 'POST' && req.url === '/webhook') {
      if (req.headers['x-telegram-bot-api-secret-token'] !== WEBHOOK_SECRET) {
        res.writeHead(403);
        res.end('bad secret');
        return;
      }
      webhookHandler(req, res);
      return;
    }
    if (req.url === '/healthz') {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      res.end('ok');
      return;
    }
    let p = decodeURIComponent((req.url || '/').split('?')[0]);
    if (p === '/') p = '/index.html';
    const file = path.normalize(path.join(PUBLIC, p));
    if (!file.startsWith(PUBLIC)) { res.writeHead(403); res.end(); return; }
    fs.readFile(file, (err, data) => {
      if (err) {
        fs.readFile(path.join(PUBLIC, 'index.html'), (e2, html) => {
          if (e2) { res.writeHead(404); res.end('not found'); return; }
          res.writeHead(200, { 'Content-Type': MIME['.html'] });
          res.end(html);
        });
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    });
  })
  .listen(PORT, async () => {
    console.log(`http server on :${PORT}`);
    const external = process.env.RENDER_EXTERNAL_URL; // Render sets it automatically
    if (external) {
      try {
        await bot.telegram.setWebhook(`${external}/webhook`, { secret_token: WEBHOOK_SECRET });
        console.log(`webhook set: ${external}/webhook; mini app url: ${MINIAPP_URL}`);
      } catch (e) {
        console.error('setWebhook failed:', e.message);
      }
    } else {
      bot.start({
        onStart: (info) => console.log(`bot @${info.username} polling; mini app url: ${MINIAPP_URL}`),
      });
    }
  });
