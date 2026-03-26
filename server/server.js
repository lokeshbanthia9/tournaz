import express from 'express';
import dotenv from 'dotenv';
dotenv.config();
import connectDB from './src/config/database.js';
import helmet from 'helmet';
import cors from 'cors';
import logger from './src/utils/logger.js';
import { requestLogger } from './src/middlewares/requestLogger.js';
import authRoutes from './src/routes/authRoutes.js';
import tournamentRoutes from './src/routes/tournamentRoutes.js';
import teamRoutes from './src/routes/teamRoutes.js';
import tournamentRegistrationRoutes from './src/routes/tournamentRegistrationRoutes.js';
import adminRoutes from './src/routes/adminRoutes.js';
import facultyRoutes from './src/routes/facultyRoutes.js';
import userApplicationRoutes from './src/routes/userApplicationRoutes.js';
import testRoutes from './src/routes/test.js';

const PORT = process.env.PORT || 3000;
const app = express();

// Cors Configuration
const corsOptions = {
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Origin',
    'X-Requested-With',
    'Content-Type',
    'Accept',
    'Authorization',
  ],
};

// Connect to database
connectDB();

// Middleware
app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json());
app.use(requestLogger);

// Routes
app.use('/api/test', testRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', userApplicationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/faculty', facultyRoutes);
app.use('/api/tournaments', tournamentRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/tournaments', tournamentRegistrationRoutes);

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'Tournament Platform API is running',
    timestamp: new Date().toISOString(),
  });
});

// Global unhandled error safety nets
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Promise Rejection', { reason });
});
process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception — shutting down', { error: err.message, stack: err.stack });
  process.exit(1);
});

app.listen(PORT, () => {
  logger.info(`Server started`, { port: PORT, env: process.env.NODE_ENV || 'development' });
});
