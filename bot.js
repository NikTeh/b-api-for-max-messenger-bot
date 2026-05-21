require("dotenv").config();
const Bot = require("./b-sdk");

const bot = new Bot({
  token: process.env.BOT_TOKEN,
  instanceId: process.env.INSTANCE_ID,
  gatewayUrl: process.env.GATEWAY_URL,
});

bot.onMessage(async (msg) => {
  if (msg.isCommand && msg.command === "start") {
    msg.clear();
    await msg.ack();
    await msg.reply("Привет! Начнем анкету. 1. Как тебя зовут?");
    msg.setStep("AWAIT_NAME");
    return;
  }

  const step = msg.getStep();

  if (!step) {
    await msg.ack();
    await msg.reply("Напиши /start для начала.");
  } else if (step === "AWAIT_NAME") {
    msg.saveData({ name: msg.text });
    await msg.ack();
    await msg.reply(`Ок, ${msg.text}. 2. Сколько тебе лет?`);
    msg.setStep("AWAIT_AGE");
  } else if (step === "AWAIT_AGE") {
    msg.saveData({ age: msg.text });
    await msg.ack();
    await msg.reply("И последнее. 3. Какое у тебя хобби?");
    msg.setStep("AWAIT_HOBBY");
  } else if (step === "AWAIT_HOBBY") {
    msg.saveData({ hobby: msg.text });
    const data = msg.getData();
    const userId = msg.chatId;

    console.log(`Сохраняю в БД для пользователя ${userId}:`, data);

    /* 
           Пример
           db.query("INSERT INTO results (chat_id, name, age, hobby) VALUES (?, ?, ?, ?)", 
           [userId, data.name, data.age, data.hobby]);
        */

    await msg.ack();
    await msg.reply(
      `Готово! Имя: ${data.name}, Возраст: ${data.age}, Хобби: ${data.hobby}`,
    );

    msg.clear();
  }
});

//TODO При тестировании не забудьте сохранить актуальные токен и инстанс в .env
if (process.env.BOT_TOKEN === "" || process.env.INSTANCE_ID === "") {
  console.log("Создайте подключение в шлюзе в ЛК b-api.ru");
  return;
}

bot.start(process.env.PORT, process.env.WEBHOOK_URL);
