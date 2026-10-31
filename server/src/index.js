import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import { initDatabase } from './db/database.js';
import authRoutes from './routes/authRoutes.js';
import barrierRoutes from './routes/barrierRoutes.js';
import routingRoutes from './routes/routingRoutes.js';
import journeyRoutes from './routes/journeyRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import weatherRoutes from './routes/weatherRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Explicitly load .env from server directory and root directory
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

// Ensure uploads folder exists
const uploadsDir = path.resolve(__dirname, '../../uploads');
const altUploadsDir = path.resolve(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
if (!fs.existsSync(altUploadsDir)) {
  fs.mkdirSync(altUploadsDir, { recursive: true });
}

// Initialize SQLite database
initDatabase();

const app = express();
const server = http.createServer(app);

// Initialize Socket.IO
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
  }
});

// Attach io to express app so routes can broadcast events
app.set('io', io);

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static file serving for barrier photos
app.use('/uploads', express.static(uploadsDir));
app.use('/uploads', express.static(altUploadsDir));

// Static file serving for built client in production
const clientDistDir = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDistDir)) {
  app.use(express.static(clientDistDir));
}

// Socket.IO Real-time Connection Handlers
io.on('connection', (socket) => {
  console.log(`[Socket.IO] Client connected: ${socket.id}`);

  // Subscribe to real-time alerts for an active route corridor
  socket.on('route:watch', (data) => {
    socket.join('active_navigators');
    console.log(`[Socket.IO] Client ${socket.id} watching route corridor`);
  });

  socket.on('disconnect', () => {
    console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/barriers', barrierRoutes);
app.use('/api/routing', routingRoutes);
app.use('/api/journeys', journeyRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/weather', weatherRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    platform: 'ACCESSVERSE',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// Catch-all route to serve client index.html for SPA client-side routing
if (fs.existsSync(clientDistDir)) {
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientDistDir, 'index.html'));
  });
}

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(` ACCESSVERSE Backend & Real-time Server Running `);
  console.log(` Port: http://localhost:${PORT}`);
  console.log(` Health: http://localhost:${PORT}/api/health`);
  console.log(`=======================================================`);
});
