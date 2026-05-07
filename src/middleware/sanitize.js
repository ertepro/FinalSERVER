import mongoSanitize from 'express-mongo-sanitize';

export const sanitize = mongoSanitize({
  replaceWith: '_',
  onSanitize: ({ req, key }) => {
    console.warn(`Sanitized key "${key}" in request from ${req.ip}`);
  },
});
