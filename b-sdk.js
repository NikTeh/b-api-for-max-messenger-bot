const express = require("express");
const axios = require("axios");

class Bot {
  constructor(config) {
    this.gatewayUrl = config.gatewayUrl;
    this.token = config.token;
    this.instanceId = config.instanceId;
    this.onMessageHandler = null;
    this.sessions = {};

    this.app = express();
    this.app.use(express.json());
  }

  // Метод автоматической регистрации
  async registerWebhook(webhookUrl) {
    try {
      await axios.post(`${this.gatewayUrl}/api/register-webhook`, {
        token: this.token,
        instanceId: this.instanceId,
        webhook_url: webhookUrl,
      });
      console.log(`✅ Webhook успешно зарегистрирован: ${webhookUrl}`);
    } catch (error) {
      console.error(`❌ Ошибка авто-регистрации Webhook: ${error.message}`);
    }
  }

  async sendText(chatId, text) {
    try {
      await axios.post(
        `${this.gatewayUrl}/send?instanceId=${this.instanceId}`,
        {
          token: this.token,
          instanceId: this.instanceId,
          chatId: String(chatId),
          text: text,
        },
      );
    } catch (error) {
      console.error(`❌ Ошибка SDK SendText: ${error.message}`);
    }
  }

  async sendRead(chatId) {
    try {
      await axios.post(
        `${this.gatewayUrl}/read?instanceId=${this.instanceId}`,
        {
          token: this.token,
          instanceId: this.instanceId,
          chatId: String(chatId),
        },
      );
    } catch (error) {
      console.error(`❌ Ошибка SDK sendRead: ${error.message}`);
    }
  }

  onMessage(handler) {
    this.onMessageHandler = handler;
  }

  start(port = 5000, publicUrl = null) {
    // Авто-регистрация
    if (publicUrl && publicUrl.trim() !== "") {
      let cleanUrl = publicUrl.replace(/\/+$/, "");
      const parts = cleanUrl.split(":");
      const hasPort = parts.length > 2;
      if (cleanUrl.startsWith("http://") && !hasPort) {
        cleanUrl = `${cleanUrl}:${port}`;
      }
      this.registerWebhook(`${cleanUrl}/webhook`);
    }

    this.app.post("/webhook", (req, res) => {
      const { chatId, text } = req.body;
      const incomingToken = req.headers["x-bot-token"];

      if (incomingToken !== this.token) {
        return res.status(401).send("Unauthorized");
      }

      if (!text || !chatId) return res.sendStatus(200);

      if (!this.sessions[chatId]) {
        this.sessions[chatId] = { step: null, data: {} };
      }

      const isCommand = text.startsWith("/");
      const command = isCommand
        ? text.toLowerCase().slice(1).split(" ")[0]
        : null;

      if (this.onMessageHandler) {
        this.onMessageHandler({
          chatId,
          text,
          isCommand,
          command,
          reply: (txt) => this.sendText(chatId, txt),
          ack: () => this.sendRead(chatId),
          setStep: (name) => {
            this.sessions[chatId].step = name;
          },
          getStep: () => this.sessions[chatId].step,
          saveData: (obj) => {
            Object.assign(this.sessions[chatId].data, obj);
          },
          getData: () => this.sessions[chatId].data,
          clear: () => {
            this.sessions[chatId] = { step: null, data: {} };
          },
        });
      }
      res.sendStatus(200);
    });

    this.app.listen(port, () => {
      console.log(`Bot SDK OK | Port: ${port}`);
    });
  }
}

module.exports = Bot;
