# BildyApp API

> REST API for delivery notes digitalization between clients and suppliers.

Built with **Node.js + Express + MongoDB + Socket.IO**.

---

## Tech Stack

| Category | Technology |
|---|---|
| Runtime | Node.js (ESM) |
| Framework | Express |
| Database | MongoDB + Mongoose |
| Auth | JWT (jsonwebtoken) |
| Validation | Zod |
| Documentation | Swagger / OpenAPI 3.0 |
| Testing | Jest + Supertest + mongodb-memory-server |
| Real-time | Socket.IO |
| PDF | pdfkit |
| Email | Nodemailer |
| Monitoring | Slack Incoming Webhooks |
| Security | Helmet, rate-limit, mongo-sanitize |

---

## Getting Started

### Prerequisites
- Node.js ≥ 18
- MongoDB running locally or a MongoDB Atlas URI

### Installation

```bash
git clone <repo-url>
cd bildyapp-api
npm install
cp .env.example .env
# Edit .env with your values
```

### Run in development
```bash
npm run dev
```

### Run in production
```bash
npm start
```

---

## Environment Variables

See `.env.example` for all required variables:

| Variable | Description |
|---|---|
| `PORT` | Server port (default: 3000) |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret key for JWT signing |
| `JWT_EXPIRES_IN` | Token expiration (e.g. `7d`) |
| `MAIL_HOST` | SMTP host |
| `MAIL_PORT` | SMTP port |
| `MAIL_USER` | SMTP username |
| `MAIL_PASS` | SMTP password |
| `MAIL_FROM` | From address for emails |
| `SLACK_WEBHOOK_URL` | Slack Incoming Webhook URL |
| `PDF_STORAGE_PATH` | Local path for generated PDFs |
| `CLIENT_URL` | Frontend URL (CORS) |

---

## API Documentation

Once running, visit:

```
http://localhost:3000/api-docs
```

Interactive Swagger UI with all endpoints documented.

---

## Running Tests

```bash
# Run all tests
npm test

# Watch mode
npm run test:watch

# With coverage report (target ≥ 70%)
npm run test:coverage
```

Tests use an **in-memory MongoDB** instance (no external database required).

---

## Project Structure

```
bildyapp-api/
├── src/
│   ├── config/
│   │   ├── index.js            # Centralized config
│   │   ├── database.js         # MongoDB connection
│   │   └── swagger.js          # OpenAPI spec
│   ├── controllers/
│   │   ├── user.controller.js
│   │   ├── client.controller.js
│   │   ├── project.controller.js
│   │   └── deliverynote.controller.js
│   ├── middleware/
│   │   ├── auth.middleware.js   # JWT verification
│   │   ├── error-handler.js    # Global error handler
│   │   ├── rate-limit.js       # Rate limiting
│   │   ├── sanitize.js         # NoSQL injection prevention
│   │   └── validate.js         # Zod validation
│   ├── models/
│   │   ├── User.js
│   │   ├── Company.js
│   │   ├── Client.js
│   │   ├── Project.js
│   │   └── DeliveryNote.js
│   ├── routes/
│   │   ├── index.js
│   │   ├── user.routes.js
│   │   ├── client.routes.js
│   │   ├── project.routes.js
│   │   └── deliverynote.routes.js
│   ├── services/
│   │   ├── logger.service.js   # Slack logging
│   │   ├── mail.service.js     # Email sending
│   │   └── pdf.service.js      # PDF generation
│   ├── utils/
│   │   └── AppError.js
│   ├── validators/
│   │   ├── user.validator.js
│   │   ├── client.validator.js
│   │   ├── project.validator.js
│   │   └── deliverynote.validator.js
│   ├── app.js                  # Express + Socket.IO setup
│   └── index.js                # Entry point
├── tests/
│   ├── setup.js
│   ├── helpers.js
│   ├── auth.test.js
│   ├── client.test.js
│   ├── project.test.js
│   └── deliverynote.test.js
├── user.http                   # HTTP examples (users)
├── api.http                    # HTTP examples (clients, projects, notes)
├── .env.example
├── jest.config.js
└── package.json
```

---

## WebSocket Events

Connect with a JWT token in the handshake:

```js
const socket = io('http://localhost:3000', {
  auth: { token: 'YOUR_JWT_TOKEN' }
});

// Join your company room to receive events
socket.emit('join:company', 'COMPANY_ID');

// Listen for events
socket.on('client:new',          (data) => console.log('New client:', data));
socket.on('project:new',         (data) => console.log('New project:', data));
socket.on('deliverynote:new',    (data) => console.log('New delivery note:', data));
socket.on('deliverynote:signed', (data) => console.log('Note signed:', data));
```

---

## API Endpoints Summary

### User
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/user/register` | ❌ | Register |
| PUT | `/api/user/validation` | ❌ | Validate email |
| POST | `/api/user/login` | ❌ | Login |
| PUT | `/api/user/register` | ✅ | Update profile |
| PATCH | `/api/user/company` | ✅ | Create/update company |
| PATCH | `/api/user/logo` | ✅ | Upload logo |
| GET | `/api/user` | ✅ | Get current user |
| DELETE | `/api/user` | ✅ | Delete user |

### Clients
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/client` | Create |
| GET | `/api/client` | List (paginated) |
| GET | `/api/client/archived` | List archived |
| GET | `/api/client/:id` | Get one |
| PUT | `/api/client/:id` | Update |
| DELETE | `/api/client/:id` | Archive/delete |
| PATCH | `/api/client/:id/restore` | Restore |

### Projects
Same pattern as clients at `/api/project`.

### Delivery Notes
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/deliverynote` | Create |
| GET | `/api/deliverynote` | List (paginated) |
| GET | `/api/deliverynote/:id` | Get one |
| GET | `/api/deliverynote/pdf/:id` | Download PDF |
| PATCH | `/api/deliverynote/:id/sign` | Sign |
| DELETE | `/api/deliverynote/:id` | Delete (unsigned only) |

---

## License

Academic project — BildyApp Final Assignment.
