import express from 'express';
import { getLiveWeather, getRouteWeather } from '../services/weatherService.js';

const router = express.Router();

/**
 * GET /api/weather/current
 * Fetch live weather from Open-Meteo for given coordinates
 */
router.get('/current', async (req, res) => {
  try {
    const lat = parseFloat(req.query.lat);
    const lng = parseFloat(req.query.lng);

    if (isNaN(lat) || isNaN(lng)) {
      return res.status(400).json({ error: 'Valid lat and lng query parameters required' });
    }

    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return res.status(400).json({ error: 'Coordinates out of valid geographical bounds' });
    }

    const weather = await getLiveWeather(lat, lng);
    res.json(weather);
  } catch (err) {
    console.error('[Weather Route Error] /current:', err.message);
    res.status(502).json({
      error: 'Failed to retrieve live weather data from Open-Meteo API',
      details: err.message
    });
  }
});

/**
 * POST /api/weather/route
 * Fetch weather along a journey corridor
 */
router.post('/route', async (req, res) => {
  try {
    const { origin, destination } = req.body;

    if (!origin || !destination || isNaN(origin.lat) || isNaN(origin.lng) || isNaN(destination.lat) || isNaN(destination.lng)) {
      return res.status(400).json({ error: 'Origin and destination with valid lat/lng are required' });
    }

    const routeWeather = await getRouteWeather(origin, destination);
    res.json(routeWeather);
  } catch (err) {
    console.error('[Weather Route Error] /route:', err.message);
    res.status(502).json({
      error: 'Failed to retrieve corridor weather data',
      details: err.message
    });
  }
});

export default router;

