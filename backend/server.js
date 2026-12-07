require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const connectDB = require('./config/db');
const { successResponse } = require('./utils/apiResponse');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to Database
connectDB();

// Core Middleware
app.use(cors({
  origin: true, // Allow requests from mobile devices across the LAN
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Health Check / Root Endpoints
app.get('/', (req, res) => {
  return successResponse(res, 200, 'Classly REST API is running', {
    app: 'Classly — Smart Student Companion',
    tagline: 'Your academic life, simplified.',
    version: '1.0.0',
    status: 'online',
  });
});

app.get('/api/health', (req, res) => {
  return successResponse(res, 200, 'Server health check passed', {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: `${Math.floor(process.uptime())}s`,
    environment: process.env.NODE_ENV || 'development',
  });
});

// Feature Routes
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const subjectRoutes = require('./routes/subjectRoutes');
const assignmentRoutes = require('./routes/assignmentRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const rewardsRoutes = require('./routes/rewardsRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/rewards', rewardsRoutes);

// Error Handling Middleware
app.use(notFoundHandler);
app.use(errorHandler);

// Start Server only if executed directly
if (require.main === module) {
  const server = app.listen(PORT, () => {
    console.log(`[Classly Server] Running on http://localhost:${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
  });

  // Graceful shutdown
  process.on('SIGTERM', () => {
    console.log('[Classly Server] SIGTERM received. Shutting down gracefully...');
    server.close(() => {
      console.log('[Classly Server] Process terminated.');
    });
  });
}

module.exports = app;

