import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import { db, haversineDistance } from '../db/database.js';
import { authenticateToken, optionalAuth, requireAdmin } from '../middleware/auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Define and guarantee absolute path for uploaded barrier photographs
const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const router = express.Router();

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Always use verified absolute directory path
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    let ext = path.extname(file.originalname || '');
    if (!ext) {
      const mimeMap = {
        'image/jpeg': '.jpg',
        'image/png': '.png',
        'image/webp': '.webp',
        'image/gif': '.gif',
        'image/svg+xml': '.svg',
      };
      ext = mimeMap[file.mimetype] || '.jpg';
    }
    const safeName = `barrier-${Date.now()}-${uuidv4().substring(0, 6)}${ext.toLowerCase()}`;
    cb(null, safeName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid file type: ${file.mimetype}. Only image files are allowed.`), false);
    }
  }
});

// Safe Multer upload middleware with error handling
const handleUpload = (req, res, next) => {
  upload.single('photo')(req, res, (err) => {
    if (err) {
      console.error('[Multer Error]:', err.message);
      return res.status(400).json({ error: `Photograph upload failed: ${err.message}` });
    }
    next();
  });
};

// Category normalization helper: handles snake_case, Title Case, and aliases
export function normalizeCategory(raw) {
  if (!raw) return 'Other';
  const clean = raw.toString().trim().toLowerCase().replace(/[-\s]/g, '_');
  const mapping = {
    'broken_footpath': 'Broken Footpath',
    'blocked_footpath': 'Blocked Footpath',
    'construction': 'Construction',
    'stairs': 'Stairs',
    'stair': 'Stairs',
    'step': 'Stairs',
    'steps': 'Stairs',
    'inaccessible_ramp': 'Inaccessible Ramp',
    'steep_ramp': 'Inaccessible Ramp',
    'uneven_surface': 'Uneven Surface',
    'road_blockage': 'Road Blockage',
    'missing_tactile_path': 'Missing Tactile Path',
    'tactile_path': 'Missing Tactile Path',
    'unsafe_crossing': 'Unsafe Crossing',
    'other': 'Other',
  };
  return mapping[clean] || (raw.charAt(0).toUpperCase() + raw.slice(1));
}

// Helper to broadcast socket events
function getIo(req) {
  return req.app.get('io');
}

// 1. GET /api/barriers - List barriers with filters (status, category, search, bounds)
router.get('/', (req, res) => {
  try {
    const { status, category, search, minLat, maxLat, minLng, maxLng } = req.query;

    let query = 'SELECT * FROM barriers WHERE 1=1';
    const params = [];

    if (status && status !== 'all') {
      query += ' AND status = ?';
      params.push(status);
    }

    if (category && category !== 'all') {
      query += ' AND category = ?';
      params.push(category);
    }

    if (search) {
      query += ' AND (description LIKE ? OR category LIKE ? OR address LIKE ?)';
      const term = `%${search.trim()}%`;
      params.push(term, term, term);
    }

    if (minLat && maxLat && minLng && maxLng) {
      query += ' AND lat >= ? AND lat <= ? AND lng >= ? AND lng <= ?';
      params.push(parseFloat(minLat), parseFloat(maxLat), parseFloat(minLng), parseFloat(maxLng));
    }

    query += ' ORDER BY createdAt DESC';

    const barriers = db.prepare(query).all(...params);
    res.json(barriers);
  } catch (err) {
    console.error('[List Barriers Error]:', err);
    res.status(500).json({ error: 'Failed to retrieve barriers' });
  }
});

// 2. GET /api/barriers/:id - Single barrier details with verifications
router.get('/:id', (req, res) => {
  try {
    const barrier = db.prepare('SELECT * FROM barriers WHERE id = ?').get(req.params.id);
    if (!barrier) {
      return res.status(404).json({ error: 'Barrier report not found' });
    }

    const verifications = db.prepare('SELECT * FROM verifications WHERE barrierId = ? ORDER BY createdAt DESC').all(req.params.id);

    res.json({
      ...barrier,
      verifications
    });
  } catch (err) {
    console.error('[Get Barrier Error]:', err);
    res.status(500).json({ error: 'Failed to retrieve barrier details' });
  }
});

// 3. POST /api/barriers - Create new community barrier report
// Uses optionalAuth so both authenticated users and direct API/guest reports succeed!
router.post('/', optionalAuth, handleUpload, async (req, res) => {
  try {
    // Development logging as requested in Section 4
    console.log(`\n[API Request] ${req.method} ${req.originalUrl}`);
    console.log('[Received Payload Keys]:', Object.keys(req.body));

    // Support both latitude/longitude AND lat/lng aliases
    const rawLat = req.body.latitude ?? req.body.lat;
    const rawLng = req.body.longitude ?? req.body.lng ?? req.body.lon;

    if (rawLat == null || rawLng == null) {
      console.warn('[Validation Failed]: Missing coordinates in request body:', req.body);
      return res.status(400).json({
        error: 'Geographical coordinates are required. Please provide latitude and longitude (or lat/lng).'
      });
    }

    const parsedLat = parseFloat(rawLat);
    const parsedLng = parseFloat(rawLng);

    if (isNaN(parsedLat) || isNaN(parsedLng)) {
      console.warn('[Validation Failed]: Coordinates are not valid numbers:', { rawLat, rawLng });
      return res.status(400).json({
        error: `Invalid coordinates: received latitude=${rawLat}, longitude=${rawLng}. Numbers required.`
      });
    }

    // Category extraction and normalization
    const rawCategory = req.body.category || req.body.barrier_category || req.body.barrierCategory;
    if (!rawCategory) {
      return res.status(400).json({ error: 'Barrier category is required.' });
    }
    const category = normalizeCategory(rawCategory);

    // Description extraction
    const rawDescription = req.body.description || req.body.details || req.body.desc;
    if (!rawDescription || !rawDescription.toString().trim()) {
      return res.status(400).json({ error: 'Barrier description is required.' });
    }
    const description = rawDescription.toString().trim();

    // Severity extraction
    const rawSeverity = (req.body.severity || 'medium').toString().toLowerCase();
    const severity = ['low', 'medium', 'high', 'critical'].includes(rawSeverity) ? rawSeverity : 'medium';

    // Status extraction ('active' | 'resolved')
    const rawStatus = (req.body.status || 'active').toString().toLowerCase();
    const status = rawStatus === 'resolved' ? 'resolved' : 'active';

    // Address extraction
    const address = (req.body.address || req.body.location || '').toString().trim();

    // User identification:
    // If authenticated via JWT -> use req.user
    // Else check request body -> else fallback to community attribution
    const effectiveUserId = req.user?.id || req.body.userId || req.body.user_id || 'usr-community';
    const effectiveUserName = req.user?.name || req.body.userName || req.body.name || 'Community Member';

    // Image URL handling (from uploaded file or passed imageUrl)
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : (req.body.imageUrl || req.body.image_url || '');

    const id = `bar-${uuidv4().substring(0, 8)}`;
    const now = req.body.timestamp || new Date().toISOString();

    // Duplicate detection within ~15 meters
    let duplicateOfId = null;
    try {
      const existingNearby = db.prepare(`SELECT id, category, lat, lng FROM barriers WHERE status = 'active'`).all();
      for (const item of existingNearby) {
        const distKm = haversineDistance(parsedLat, parsedLng, item.lat, item.lng);
        if (distKm <= 0.015 && item.category === category) {
          duplicateOfId = item.id;
          break;
        }
      }
    } catch (dupErr) {
      console.warn('[Duplicate Check Note]:', dupErr.message);
    }

    // Insert into SQLite database
    db.prepare(`
      INSERT INTO barriers (
        id, userId, userName, category, description, lat, lng, address,
        imageUrl, status, severity, verificationCount, duplicateOfId, isDemo, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 0, ?, ?)
    `).run(
      id,
      effectiveUserId,
      effectiveUserName,
      category,
      description,
      parsedLat,
      parsedLng,
      address,
      imageUrl,
      status,
      severity,
      duplicateOfId,
      now,
      now
    );

    // Initial author verification record
    try {
      db.prepare(`
        INSERT OR IGNORE INTO verifications (id, barrierId, userId, userName, vote, comment, createdAt)
        VALUES (?, ?, ?, ?, 'confirm', 'Initial report by author', ?)
      `).run(`ver-${uuidv4().substring(0, 8)}`, id, effectiveUserId, effectiveUserName, now);
    } catch (verErr) {
      console.warn('[Initial Verification Note]:', verErr.message);
    }

    const createdBarrier = db.prepare('SELECT * FROM barriers WHERE id = ?').get(id);

    console.log(`[Barrier Created Successfully]: ID=${createdBarrier.id} Category="${createdBarrier.category}" Coords=(${createdBarrier.lat}, ${createdBarrier.lng}) Image="${createdBarrier.imageUrl || 'none'}"`);

    // Broadcast live event via Socket.IO
    const io = getIo(req);
    if (io) {
      io.emit('barrier:new', createdBarrier);
    }

    res.status(201).json(createdBarrier);
  } catch (err) {
    console.error('[Server Error in POST /api/barriers]:', err);
    res.status(500).json({
      error: `Failed to save barrier report: ${err.message}`
    });
  }
});

// 4. POST /api/barriers/:id/verify - Community verification / vote
router.post('/:id/verify', optionalAuth, (req, res) => {
  try {
    const { vote = 'confirm', comment = '' } = req.body;
    const barrier = db.prepare('SELECT * FROM barriers WHERE id = ?').get(req.params.id);

    if (!barrier) {
      return res.status(404).json({ error: 'Barrier not found' });
    }

    const effectiveUserId = req.user?.id || req.body.userId || `usr-voter-${uuidv4().substring(0, 6)}`;
    const effectiveUserName = req.user?.name || req.body.userName || 'Community Verifier';

    // Check if user already submitted this specific vote type
    const existing = db.prepare('SELECT id FROM verifications WHERE barrierId = ? AND userId = ? AND vote = ?')
      .get(barrier.id, effectiveUserId, vote);

    if (existing) {
      return res.status(400).json({ error: 'You have already recorded this feedback for this barrier.' });
    }

    const now = new Date().toISOString();
    const verId = `ver-${uuidv4().substring(0, 8)}`;

    db.prepare(`
      INSERT INTO verifications (id, barrierId, userId, userName, vote, comment, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(verId, barrier.id, effectiveUserId, effectiveUserName, vote, comment.trim(), now);

    if (vote === 'confirm') {
      db.prepare(`
        UPDATE barriers 
        SET verificationCount = verificationCount + 1, updatedAt = ?
        WHERE id = ?
      `).run(now, barrier.id);
    }

    const resolvedVotesCount = db.prepare(`
      SELECT COUNT(*) as count FROM verifications WHERE barrierId = ? AND vote = 'resolved'
    `).get(barrier.id).count;

    if (resolvedVotesCount >= 3 || (req.user && req.user.role === 'admin')) {
      db.prepare(`
        UPDATE barriers
        SET status = 'resolved', resolvedAt = ?, resolvedBy = ?, updatedAt = ?
        WHERE id = ?
      `).run(now, effectiveUserName, now, barrier.id);
    }

    const updated = db.prepare('SELECT * FROM barriers WHERE id = ?').get(barrier.id);

    const io = getIo(req);
    if (io) {
      io.emit('barrier:updated', updated);
    }

    res.json({ success: true, barrier: updated });
  } catch (err) {
    console.error('[Verify Barrier Error]:', err);
    res.status(500).json({ error: 'Failed to record community verification' });
  }
});

// 5. PATCH /api/barriers/:id/status - Toggle active/resolved status
router.patch('/:id/status', optionalAuth, (req, res) => {
  try {
    const { status } = req.body; // 'active' | 'resolved'
    const barrier = db.prepare('SELECT * FROM barriers WHERE id = ?').get(req.params.id);

    if (!barrier) {
      return res.status(404).json({ error: 'Barrier not found' });
    }

    const userName = req.user ? req.user.name : (req.body.resolvedBy || 'Moderator');
    const now = new Date().toISOString();
    const resolvedAt = status === 'resolved' ? now : null;
    const resolvedBy = status === 'resolved' ? userName : null;

    db.prepare(`
      UPDATE barriers
      SET status = ?, resolvedAt = ?, resolvedBy = ?, updatedAt = ?
      WHERE id = ?
    `).run(status, resolvedAt, resolvedBy, now, barrier.id);

    const updated = db.prepare('SELECT * FROM barriers WHERE id = ?').get(barrier.id);

    const io = getIo(req);
    if (io) {
      io.emit('barrier:updated', updated);
    }

    res.json(updated);
  } catch (err) {
    console.error('[Update Barrier Status Error]:', err);
    res.status(500).json({ error: 'Failed to update barrier status' });
  }
});

// 6. DELETE /api/barriers/:id - Moderation delete
router.delete('/:id', optionalAuth, (req, res) => {
  try {
    const barrier = db.prepare('SELECT * FROM barriers WHERE id = ?').get(req.params.id);
    if (!barrier) {
      return res.status(404).json({ error: 'Barrier not found' });
    }

    db.prepare('DELETE FROM verifications WHERE barrierId = ?').run(barrier.id);
    db.prepare('DELETE FROM barriers WHERE id = ?').run(barrier.id);

    const io = getIo(req);
    if (io) {
      io.emit('barrier:deleted', { id: barrier.id });
    }

    res.json({ success: true, message: 'Barrier deleted successfully' });
  } catch (err) {
    console.error('[Delete Barrier Error]:', err);
    res.status(500).json({ error: 'Failed to delete barrier' });
  }
});

export default router;
