import { Bot, InlineKeyboard } from "grammy";

const START_TEXT =
  'BÍLÍ VLCI — батальон территориальной обороны FIA, Arma Reforger, остров Эверон, 1989.\n\n' +
  'Открывай приложение батальона: состав, взводы, хроника и как вступить в строй.';

// One Bot per isolate: grammY caches getMe() on the instance, so a fresh
// instance per request would add an extra Telegram API call to every update.
let bot;

function getBot(env) {
  if (bot) return bot;
  const url = env.MINIAPP_URL;
  const keyboard = () => new InlineKeyboard().webApp("🐺 BÍLÍ VLCI — приложение", url);

  bot = new Bot(env.BOT_TOKEN);

  bot.command("start", async (ctx) => {
    await ctx.reply(START_TEXT, { reply_markup: keyboard() });
    try {
      await ctx.api.setChatMenuButton(ctx.chat.id, {
        type: "web_app",
        text: "BÍLÍ VLCI",
        web_app: { url },
      });
    } catch (e) {
      console.error("menu button:", e.message);
    }
  });

  bot.command("app", (ctx) => ctx.reply("Приложение батальона:", { reply_markup: keyboard() }));

  // A thrown handler would make the Worker answer 5xx and Telegram would retry
  // the same update forever; log instead.
  bot.catch((err) => console.error("bot error:", err.error?.message ?? err.message));

  return bot;
}

export default {
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname;

    if (path === "/healthz") return new Response("ok");

    if (path !== "/webhook") {
      return new Response("BÍLÍ VLCI bot\n", {
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    }

    if (request.headers.get("x-telegram-bot-api-secret-token") !== env.WEBHOOK_SECRET) {
      return new Response("bad secret", { status: 403 });
    }

    let update;
    try {
      update = await request.json();
    } catch {
      return new Response("bad json", { status: 400 });
    }

    try {
      await getBot(env).handleUpdate(update, ctx.waitUntil.bind(ctx));
    } catch (e) {
      console.error("handleUpdate failed:", e?.message);
    }
    return new Response("ok");
  },
};
