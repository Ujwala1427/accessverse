import express from 'express';
import { db } from '../db/database.js';

const router = express.Router();

// GET /api/analytics/deep-memory - Comprehensive Accessibility Intelligence
router.get('/deep-memory', (req, res) => {
  try {
    const totalBarriers = db.prepare('SELECT COUNT(*) as count FROM barriers').get().count;
    const activeBarriers = db.prepare("SELECT COUNT(*) as count FROM barriers WHERE status = 'active'").get().count;
    const resolvedBarriers = db.prepare("SELECT COUNT(*) as count FROM barriers WHERE status = 'resolved'").get().count;
    const totalVerifications = db.prepare('SELECT COUNT(*) as count FROM verifications').get().count;
    const totalUsers = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
    const totalJourneys = db.prepare('SELECT COUNT(*) as count FROM journeys').get().count;

    // Category breakdown
    const categoryStats = db.prepare(`
      SELECT category, COUNT(*) as count, 
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as activeCount,
        SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) as resolvedCount
      FROM barriers
      GROUP BY category
      ORDER BY count DESC
    `).all();

    // Severity breakdown
    const severityStats = db.prepare(`
      SELECT severity, COUNT(*) as count
      FROM barriers
      WHERE status = 'active'
      GROUP BY severity
    `).all();

    // Recent community activity (last 10 events)
    const recentBarriers = db.prepare(`
      SELECT id, category, description, lat, lng, address, status, severity, userName, createdAt
      FROM barriers
      ORDER BY createdAt DESC
      LIMIT 6
    `).all();

    const recentVerifications = db.prepare(`
      SELECT v.id, v.barrierId, v.userName, v.vote, v.comment, v.createdAt, b.category
      FROM verifications v
      JOIN barriers b ON v.barrierId = b.id
      ORDER BY v.createdAt DESC
      LIMIT 6
    `).all();

    // Top community contributors
    const topContributors = db.prepare(`
      SELECT u.id, u.name, u.mobilityProfile,
        (SELECT COUNT(*) FROM barriers b WHERE b.userId = u.id) as reportsCount,
        (SELECT COUNT(*) FROM verifications v WHERE v.userId = u.id) as verificationsCount
      FROM users u
      ORDER BY (reportsCount + verificationsCount) DESC
      LIMIT 5
    `).all();

    res.json({
      summary: {
        totalBarriers,
        activeBarriers,
        resolvedBarriers,
        resolutionRatePercent: totalBarriers > 0 ? Math.round((resolvedBarriers / totalBarriers) * 100) : 0,
        totalVerifications,
        totalUsers,
        totalJourneys
      },
      categoryStats,
      severityStats,
      recentBarriers,
      recentVerifications,
      topContributors
    });
  } catch (err) {
    console.error('Analytics error:', err);
    res.status(500).json({ error: 'Failed to retrieve analytics data' });
  }
});

export default router;

