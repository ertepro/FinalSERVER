import nodemailer from 'nodemailer';
import { config } from '../config/index.js';

class MailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: config.mail.host,
      port: config.mail.port,
      auth: {
        user: config.mail.user,
        pass: config.mail.pass,
      },
    });
  }

  async sendValidationCode(email, code) {
    const mailOptions = {
      from: config.mail.from,
      to: email,
      subject: 'BildyApp — Email Verification',
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Verify your BildyApp account</h2>
          <p>Your verification code is:</p>
          <div style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #1e40af; margin: 24px 0;">
            ${code}
          </div>
          <p>This code expires in 15 minutes.</p>
          <p style="color: #6b7280; font-size: 14px;">If you didn't request this, you can ignore this email.</p>
        </div>
      `,
    };

    try {
      await this.transporter.sendMail(mailOptions);
    } catch (err) {
      console.error('Mail send error:', err.message);
    }
  }
}

export const mailService = new MailService();
