import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

import { config } from './src/config.js';
import { router as authRouter } from './src/routes/auth.js';
import { router as roomsRouter } from './src/routes/rooms.js';
import { router as reservationsRouter } from './src/routes/reservations.js';
import { errorHandler, notFound } from './src/middleware/errors.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      "default-src": ["'self'"],
      "script-src": ["'self'", "'unsafe-inline'"],
      "style-src": ["'self'", "'unsafe-inline'"],
      "img-src": ["'self'", "data:"],
      "connect-src": ["'self'"]
    }
  }
}));
app.use(express.json());
app.use(cookieParser());

if (config.corsOrigin) {
  app.use(cors({
    origin: config.corsOrigin,
    credentials: true
  }));
}

// Static frontend
app.use(express.static(path.join(__dirname, 'public')));

// Frontend pretty routes (only when Accept asks for HTML)
function wantsHtml(req) { return (req.headers.accept || '').includes('text/html'); }
app.get('/register', (req, res, next) => wantsHtml(req) ? res.sendFile(path.join(__dirname, 'public/register.html')) : next());
app.get('/login', (req, res, next) => wantsHtml(req) ? res.sendFile(path.join(__dirname, 'public/login.html')) : next());
app.get('/rooms', (req, res, next) => wantsHtml(req) ? res.sendFile(path.join(__dirname, 'public/rooms.html')) : next());
app.get('/rooms/:id', (req, res, next) => wantsHtml(req) ? res.sendFile(path.join(__dirname, 'public/room_detail.html')) : next());
app.get('/my-reservations', (req, res, next) => wantsHtml(req) ? res.sendFile(path.join(__dirname, 'public/my-reservations.html')) : next());
app.get('/admin/rooms', (req, res, next) => wantsHtml(req) ? res.sendFile(path.join(__dirname, 'public/admin-rooms.html')) : next());

// API routes
app.use('/auth', authRouter);
app.use('/rooms', roomsRouter);
app.use('/', reservationsRouter); // /reservations, /my/reservations

// Health
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// 404 + error
app.use(notFound);
app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`Server running on http://localhost:${config.port}`);
  console.log('Frontend:');
  console.log(`  - / (home)`);
  console.log(`  - /register, /login`);
  console.log(`  - /rooms (lista)`);
  console.log(`  - /rooms/:id (detalle)`);
  console.log(`  - /my-reservations`);
  console.log(`  - /admin/rooms`);
});
