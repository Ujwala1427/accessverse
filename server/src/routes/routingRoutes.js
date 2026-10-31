import express from 'express';
import axios from 'axios';
import { planAccessibleRoute, checkBarriersAlongRoute } from '../services/routingService.js';
import { explainRouteComparison } from '../services/geminiService.js';

const router = express.Router();

// Geocoding Search using OpenStreetMap Nominatim
router.get('/geocode', async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.trim().length < 2) {
      return res.json([]);
    }

    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q.trim())}&limit=5&addressdetails=1`;
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'ACCESSVERSE-Accessibility-Platform/1.0'
      },
      timeout: 5000
    });

    const results = response.data.map(item => ({
      placeId: item.place_id,
      displayName: item.display_name,
      lat: parseFloat(item.lat),
      lng: parseFloat(item.lon),
      type: item.type
    }));

    res.json(results);
  } catch (err) {
    console.warn('Geocoding service error:', err.message);
    res.json([]);
  }
});

// Reverse Geocoding
router.get('/reverse-geocode', async (req, res) => {
  try {
    const { lat, lng } = req.query;
    if (!lat || !lng) {
      return res.status(400).json({ error: 'Lat and Lng are required' });
    }

    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`;
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'ACCESSVERSE-Accessibility-Platform/1.0'
      },
      timeout: 5000
    });

    res.json({
      displayName: response.data.display_name || `${parseFloat(lat).toFixed(4)}, ${parseFloat(lng).toFixed(4)}`,
      address: response.data.address || {}
    });
  } catch (err) {
    console.warn('Reverse geocode error:', err.message);
    res.json({
      displayName: `${parseFloat(req.query.lat).toFixed(4)}, ${parseFloat(req.query.lng).toFixed(4)}`
    });
  }
});

// Plan Accessible Route
router.post('/plan', async (req, res) => {
  try {
    const { origin, destination, mobilityProfile = 'all', includeAiExplanation = false } = req.body;

    if (!origin || !origin.lat || !origin.lng || !destination || !destination.lat || !destination.lng) {
      return res.status(400).json({ error: 'Valid origin and destination coordinates are required' });
    }

    const routeResult = await planAccessibleRoute({ origin, destination, mobilityProfile });

    // Optional AI route explanation
    let aiExplanation = null;
    if (includeAiExplanation && routeResult.isBlocked) {
      aiExplanation = await explainRouteComparison({
        originalRoute: routeResult.originalRoute,
        alternativeRoute: routeResult.alternativeRoute,
        blockingBarriers: routeResult.blockingBarriers,
        mobilityProfile
      });
    }

    res.json({
      ...routeResult,
      aiExplanation
    });
  } catch (err) {
    console.error('Plan route error:', err);
    res.status(500).json({ error: err.message || 'Failed to calculate accessible route' });
  }
});

// Check if an existing route is affected by barriers
router.post('/check', (req, res) => {
  try {
    const { geometry, mobilityProfile = 'all' } = req.body;
    if (!geometry) {
      return res.status(400).json({ error: 'Route geometry is required' });
    }

    const blockingBarriers = checkBarriersAlongRoute(geometry, mobilityProfile);
    res.json({
      isAffected: blockingBarriers.length > 0,
      blockingBarriers
    });
  } catch (err) {
    console.error('Check route error:', err);
    res.status(500).json({ error: 'Failed to evaluate route safety' });
  }
});

export default router;

