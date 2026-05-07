import { config } from '../config/index.js';

class LoggerService {
  async sendSlackAlert({ route, method, message, stack }) {
    if (!config.slack.webhookUrl) return;

    const payload = {
      text: '*BildyApp 5XX Error*',
      attachments: [
        {
          color: 'danger',
          fields: [
            { title: 'Timestamp', value: new Date().toISOString(), short: true },
            { title: 'Method', value: method, short: true },
            { title: 'Route', value: route, short: false },
            { title: 'Error', value: message, short: false },
            { title: 'Stack', value: stack ? stack.slice(0, 500) : 'N/A', short: false },
          ],
        },
      ],
    };

    try {
      await fetch(config.slack.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch (err) {
      console.error('Failed to send Slack alert:', err.message);
    }
  }
}

export const loggerService = new LoggerService();
