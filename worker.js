import { Bot, InlineKeyboard } from "grammy";

const START_TEXT =
  'BÍLÍ VLCI — батальон территориальной обороны FIA, Arma Reforger, остров Эверон, 1989.\n\n' +
  'Открывай приложение батальона: состав, взводы, хроника и как вступить в строй.';

// One Bot per isolate: grammY caches getMe() on the instance, so a fresh
// instance per request would add an extra Telegram API call to every update.
let bot;

// Last error seen in this isolate. Only read through ?debug=1, which requires
// the webhook secret header, so it cannot be abused from outside.
let lastError = null;

async function getBot(env) {
  if (bot) return bot;

  const url = env.MINIAPP_URL;
  const keyboard = new InlineKeyboard().webApp("🐺 BÍLÍ VLCI — приложение", url);

  const instance = new Bot(env.BOT_TOKEN);

  instance.command("start", async (ctx) => {
    await ctx.reply(START_TEXT, { reply_markup: keyboard });
    try {
      await ctx.api.setChatMenuButton(ctx.chat.id, {
        type: "web_app",
        text: "BÍLÍ VLCI",
        web_app: { url },
      });
    } catch (e) {
      lastError = e.message;
      console.error("menu button:", e.message);
    }
  });

  instance.command("app", (ctx) =>
    ctx.reply("Приложение батальона:", { reply_markup: keyboard }));

  instance.catch((err) => {
    lastError = err.error?.message ?? err.message;
    console.error("bot error:", lastError);
  });

  // grammY >= 1.20 refuses to run handleUpdate() until bot info is loaded
  // ("Bot not initialized!"), so this await is what makes the bot answer.
  await instance.init();

  bot = instance;
  return bot;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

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

    // Telegram retries forever on 5xx, so always answer 200 and log instead.
    let thrown = null;
    lastError = null;
    try {
      const b = await getBot(env);
      await b.handleUpdate(update);
    } catch (e) {
      thrown = e?.error?.message ?? e?.message ?? String(e);
      console.error("handleUpdate failed:", thrown);
    }

    if (url.searchParams.get("debug") === "1") {
      return new Response(
        JSON.stringify({ ok: !thrown && !lastError, thrown, handler: lastError }),
        { headers: { "content-type": "application/json" } },
      );
    }
    return new Response("ok");
  },
};
