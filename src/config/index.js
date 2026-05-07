export const config = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/bildyapp',
  jwtSecret: process.env.JWT_SECRET || 'fallback_secret_change_in_production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  mail: {
    host: process.env.MAIL_HOST,
    port: parseInt(process.env.MAIL_PORT || '587'),
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
    from: process.env.MAIL_FROM || 'noreply@bildyapp.com',
  },
  slack: {
    webhookUrl: process.env.SLACK_WEBHOOK_URL,
  },
  pdfStoragePath: process.env.PDF_STORAGE_PATH || './uploads/pdfs',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3001',
};
