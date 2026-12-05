import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { sanitizeMongo } from './middleware/sanitize.js';
import { connectDB } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import movieRoutes from './routes/movieRoutes.js';
import showRoutes from './routes/showRoutes.js';
import seatRoutes from './routes/seatRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';



dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// ---- core middleware -------------------------------------------------
app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true, // required for HTTP-only cookie auth
  })
);
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(sanitizeMongo);


if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// ---- health check ----------------------------------------------------
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', phase: 1 });
});

// ---- routes (added phase by phase) -----------------------------------
app.use('/api/auth', authRoutes);
app.use('/api/movies', movieRoutes);
app.use('/api/shows/:showId/seats', seatRoutes); 
app.use('/api/shows', showRoutes); 
app.use('/api/bookings', bookingRoutes);
// app.use('/api/notifications', notificationRoutes);

// ---- 404 + central error handler -------------------------------------
app.use((_req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error',
  });
});

// ---- start -----------------------------------------------------------
const start = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`API listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
};

start();