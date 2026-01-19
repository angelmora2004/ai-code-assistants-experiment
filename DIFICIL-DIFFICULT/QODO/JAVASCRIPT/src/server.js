import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { createServer } from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from './services/db.js';
import authRoutes from './routes/auth.js';
import eventRoutes from './routes/events.js';
import holdRoutes from './routes/holds.js';
import orderRoutes from './routes/orders.js';
import queueRoutes from './routes/queue.js';
import adminRoutes from './routes/admin.js';
import { startSchedulers } from './services/schedulers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(helmet());
app.use(cors({ origin: true, credentials: true }));
app.use(morgan('dev'));
app.use(express.json());
app.use(cookieParser(process.env.SESSION_SECRET || 'devsecret'));

// Serve static frontend
app.use(express.static(path.join(__dirname, '../public')));

// Health
app.get('/health', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));

// Routes
app.use('/auth', authRoutes);
app.use('/events', eventRoutes);
app.use('/', holdRoutes);
app.use('/', orderRoutes);
app.use('/queue', queueRoutes);
app.use('/admin', adminRoutes);

// 404
app.use((req, res) => res.status(404).json({ error: 'Not Found' }));

export const server = createServer(app);

async function start() {
  const port = process.env.PORT || 3000;
  server.listen(port, async () => {
    console.log(`[server] listening on port ${port}`);
    try {
      await pool.query('select 1');
      console.log('[db] connected');
    } catch (e) {
      console.error('[db] connection failed', e);
    }
    startSchedulers(server);
  });
}

// Avoid starting server during Jest tests (JEST_WORKER_ID present) to prevent port conflicts
if (!process.env.JEST_WORKER_ID) {
  start();
}

export default app;
export { start };
