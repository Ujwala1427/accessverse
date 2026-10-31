import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// 1. POST /api/journeys - Save a journey
router.post('/', authenticateToken, (req, res) => {
  try {
    const {
      title,
      originName,
      originLat,
      originLng,
      destName,
      destLat,
      destLng,
      mobilityProfile = 'all',
      distanceMeters,
      durationSeconds,
      barriersAvoidedCount = 0,
      originalRoute,
      alternativeRoute
    } = req.body;

    if (!originName || !destName || originLat == null || destLat == null) {
      return res.status(400).json({ error: 'Origin and destination details are required' });
    }

    const id = `jrn-${uuidv4().substring(0, 8)}`;
    const createdAt = new Date().toISOString();

    db.prepare(`
      INSERT INTO journeys (
        id, userId, title, originName, originLat, originLng,
        destName, destLat, destLng, mobilityProfile, distanceMeters,
        durationSeconds, barriersAvoidedCount, originalRouteJson, alternativeRouteJson, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      req.user.id,
      title || `${originName.split(',')[0]} to ${destName.split(',')[0]}`,
      originName,
      parseFloat(originLat),
      parseFloat(originLng),
      destName,
      parseFloat(destLat),
      parseFloat(destLng),
      mobilityProfile,
      parseFloat(distanceMeters || 0),
      parseFloat(durationSeconds || 0),
      parseInt(barriersAvoidedCount || 0),
      JSON.stringify(originalRoute || {}),
      JSON.stringify(alternativeRoute || null),
      createdAt
    );

    const saved = db.prepare('SELECT * FROM journeys WHERE id = ?').get(id);
    res.status(201).json({
      ...saved,
      originalRoute: JSON.parse(saved.originalRouteJson),
      alternativeRoute: saved.alternativeRouteJson ? JSON.parse(saved.alternativeRouteJson) : null
    });
  } catch (err) {
    console.error('Save journey error:', err);
    res.status(500).json({ error: 'Failed to record journey' });
  }
});

// 2. GET /api/journeys - List user journey history
router.get('/', authenticateToken, (req, res) => {
  try {
    const journeys = db.prepare(`
      SELECT * FROM journeys WHERE userId = ? ORDER BY createdAt DESC
    `).all(req.user.id);

    const formatted = journeys.map(j => ({
      ...j,
      originalRoute: JSON.parse(j.originalRouteJson),
      alternativeRoute: j.alternativeRouteJson ? JSON.parse(j.alternativeRouteJson) : null
    }));

    res.json(formatted);
  } catch (err) {
    console.error('Get journeys error:', err);
    res.status(500).json({ error: 'Failed to retrieve journeys' });
  }
});

// 3. GET /api/journeys/:id - Get specific journey
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const journey = db.prepare('SELECT * FROM journeys WHERE id = ?').get(req.params.id);
    if (!journey) {
      return res.status(404).json({ error: 'Journey not found' });
    }

    res.json({
      ...journey,
      originalRoute: JSON.parse(journey.originalRouteJson),
      alternativeRoute: journey.alternativeRouteJson ? JSON.parse(journey.alternativeRouteJson) : null
    });
  } catch (err) {
    console.error('Get single journey error:', err);
    res.status(500).json({ error: 'Failed to retrieve journey' });
  }
});

export default router;

