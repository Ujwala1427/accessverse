import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../data');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'accessverse.db');
const db = new DatabaseSync(DB_PATH);

// Initialize Tables
export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      mobilityProfile TEXT DEFAULT 'all',
      bio TEXT,
      avatarUrl TEXT,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS barriers (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      userName TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      address TEXT,
      imageUrl TEXT,
      status TEXT DEFAULT 'active',
      severity TEXT DEFAULT 'medium',
      verificationCount INTEGER DEFAULT 1,
      resolvedAt TEXT,
      resolvedBy TEXT,
      duplicateOfId TEXT,
      isDemo INTEGER DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS verifications (
      id TEXT PRIMARY KEY,
      barrierId TEXT NOT NULL,
      userId TEXT NOT NULL,
      userName TEXT NOT NULL,
      vote TEXT NOT NULL,
      comment TEXT,
      createdAt TEXT NOT NULL,
      UNIQUE(barrierId, userId, vote)
    );

    CREATE TABLE IF NOT EXISTS journeys (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      title TEXT,
      originName TEXT NOT NULL,
      originLat REAL NOT NULL,
      originLng REAL NOT NULL,
      destName TEXT NOT NULL,
      destLat REAL NOT NULL,
      destLng REAL NOT NULL,
      mobilityProfile TEXT DEFAULT 'all',
      distanceMeters REAL NOT NULL,
      durationSeconds REAL NOT NULL,
      barriersAvoidedCount INTEGER DEFAULT 0,
      originalRouteJson TEXT NOT NULL,
      alternativeRouteJson TEXT,
      createdAt TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_barriers_coords ON barriers(lat, lng);
    CREATE INDEX IF NOT EXISTS idx_barriers_status ON barriers(status);
    CREATE INDEX IF NOT EXISTS idx_journeys_user ON journeys(userId);
  `);

  seedInitialData();
}

// Seed initial admin, demo users, and realistic global/India barriers
function seedInitialData() {
  // 1. Seed Admin User
  const adminCheck = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@accessverse.org');
  if (!adminCheck) {
    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync('AdminAccess2026!', salt);
    db.prepare(`
      INSERT INTO users (id, name, email, password, role, mobilityProfile, bio, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'usr-admin-01',
      'ACCESSVERSE Accessibility Admin',
      'admin@accessverse.org',
      hash,
      'admin',
      'all',
      'Platform Accessibility Coordinator & City Mobility Auditor',
      new Date().toISOString()
    );
  }

  // 2. Seed Demo User
  const demoCheck = db.prepare('SELECT id FROM users WHERE email = ?').get('demo@accessverse.org');
  if (!demoCheck) {
    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync('access1234', salt);
    db.prepare(`
      INSERT INTO users (id, name, email, password, role, mobilityProfile, bio, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'usr-demo-01',
      'Maya Chen (Wheelchair Advocate)',
      'demo@accessverse.org',
      hash,
      'user',
      'manual_wheelchair',
      'Urban explorer and active manual wheelchair user mapping barrier-free pathways.',
      new Date().toISOString()
    );
  }

  // 3. Seed Realistic Demonstration Barriers across regions (including India OpenStreetMap Reference 21.84, 82.79)
  const seedBarriers = [
    // OpenStreetMap Reference Region (Near Central India / Raipur Corridor, approx 21.25°N, 81.63°E to 21.84°N, 82.79°E)
    {
      id: 'bar-in-ref-001',
      userId: 'usr-admin-01',
      userName: 'Central Mobility Monitor',
      category: 'Broken Footpath',
      description: 'Major concrete erosion and open stormwater drainage gap (approx 25cm drop). Completely impassable for manual wheelchairs.',
      lat: 21.8420,
      lng: 82.7925,
      address: 'NH Corridor Walkway, Bilaspur-Raipur Region, India',
      imageUrl: '',
      status: 'active',
      severity: 'critical',
      verificationCount: 9,
      isDemo: 1,
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      updatedAt: new Date(Date.now() - 86400000 * 2).toISOString()
    },
    {
      id: 'bar-in-ref-002',
      userId: 'usr-demo-01',
      userName: 'Aarav Sharma',
      category: 'Inaccessible Ramp',
      description: 'Gradient exceeds 16% with no handrails or anti-slip tactile surface leading to pedestrian overpass.',
      lat: 21.8385,
      lng: 82.7880,
      address: 'Transit Interchange Link, Central Region, India',
      imageUrl: '',
      status: 'active',
      severity: 'high',
      verificationCount: 6,
      isDemo: 1,
      createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      updatedAt: new Date(Date.now() - 86400000 * 3).toISOString()
    },
    {
      id: 'bar-in-ref-003',
      userId: 'usr-admin-01',
      userName: 'City Accessibility Monitor',
      category: 'Stairs',
      description: 'Pedestrian plaza entrance has 5 steep steps with no adjoining level ramp.',
      lat: 21.8450,
      lng: 82.7950,
      address: 'Civic Center Walkway, Central Region, India',
      imageUrl: '',
      status: 'resolved',
      severity: 'medium',
      verificationCount: 11,
      resolvedAt: new Date(Date.now() - 86400000 * 1).toISOString(),
      resolvedBy: 'usr-admin-01',
      isDemo: 1,
      createdAt: new Date(Date.now() - 86400000 * 7).toISOString(),
      updatedAt: new Date(Date.now() - 86400000 * 1).toISOString()
    },

    // Bengaluru Metro Corridor (MG Road & Brigade Road)
    {
      id: 'bar-blr-001',
      userId: 'usr-demo-01',
      userName: 'Priya Narayanan',
      category: 'Broken Footpath',
      description: 'Sunken pavers and tree-root heave creating 15cm threshold along pedestrian walkway. Wheelchairs risk tipping over.',
      lat: 12.9745,
      lng: 77.6080,
      address: 'MG Road Metro Boulevard, Bengaluru, India',
      imageUrl: '',
      status: 'active',
      severity: 'high',
      verificationCount: 15,
      isDemo: 1,
      createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
      updatedAt: new Date(Date.now() - 86400000 * 1).toISOString()
    },
    {
      id: 'bar-blr-002',
      userId: 'usr-admin-01',
      userName: 'City Accessibility Monitor',
      category: 'Missing Tactile Path',
      description: 'Crosswalk lacks truncated dome tactile pavers and auditory crossing chirps for visually impaired pedestrians.',
      lat: 12.9716,
      lng: 77.6050,
      address: 'Brigade Road Junction, Bengaluru, India',
      imageUrl: '',
      status: 'active',
      severity: 'medium',
      verificationCount: 7,
      isDemo: 1,
      createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
      updatedAt: new Date(Date.now() - 86400000 * 4).toISOString()
    },

    // New Delhi Connaught Place Corridor
    {
      id: 'bar-del-001',
      userId: 'usr-demo-01',
      userName: 'Rohan Mehra',
      category: 'Blocked Footpath',
      description: 'Sidewalk corridor blocked by parked delivery bikes and transformer barricade, forcing wheelchair users into roadway.',
      lat: 28.6315,
      lng: 77.2167,
      address: 'Connaught Place Radial Road, New Delhi, India',
      imageUrl: '',
      status: 'active',
      severity: 'high',
      verificationCount: 18,
      isDemo: 1,
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      updatedAt: new Date(Date.now() - 86400000 * 2).toISOString()
    },

    // San Francisco Downtown Corridor (Market St & Union Square)
    {
      id: 'bar-sf-001',
      userId: 'usr-demo-01',
      userName: 'Maya Chen',
      category: 'Broken Footpath',
      description: 'Deep pavement crack (approx 12cm deep) and sunken curb completely impassable for manual wheelchairs. Risk of tipping.',
      lat: 37.7858,
      lng: -122.4065,
      address: '768 Market St, San Francisco, CA',
      imageUrl: '',
      status: 'active',
      severity: 'high',
      verificationCount: 8,
      isDemo: 1,
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      updatedAt: new Date(Date.now() - 86400000 * 2).toISOString()
    },
    {
      id: 'bar-sf-002',
      userId: 'usr-admin-01',
      userName: 'City Accessibility Monitor',
      category: 'Stairs',
      description: 'Four consecutive 18cm steps without an adjoining ramp or lift access. Only stairs available to reach pedestrian plaza.',
      lat: 37.7872,
      lng: -122.4080,
      address: 'Powell & Geary St, Union Square, CA',
      imageUrl: '',
      status: 'active',
      severity: 'critical',
      verificationCount: 14,
      isDemo: 1,
      createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
      updatedAt: new Date(Date.now() - 86400000 * 5).toISOString()
    },
    {
      id: 'bar-sf-004',
      userId: 'usr-admin-01',
      userName: 'David K.',
      category: 'Inaccessible Ramp',
      description: 'Previously broken transition ramp at transit entrance has been completely repaved with tactile rubber pavers.',
      lat: 37.7891,
      lng: -122.4018,
      address: 'Montgomery St Plaza, CA',
      imageUrl: '',
      status: 'resolved',
      severity: 'medium',
      verificationCount: 12,
      resolvedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      resolvedBy: 'usr-admin-01',
      isDemo: 1,
      createdAt: new Date(Date.now() - 86400000 * 10).toISOString(),
      updatedAt: new Date(Date.now() - 86400000 * 3).toISOString()
    }
  ];

  const insertStmt = db.prepare(`
    INSERT OR IGNORE INTO barriers (
      id, userId, userName, category, description, lat, lng, address, imageUrl,
      status, severity, verificationCount, resolvedAt, resolvedBy, isDemo, createdAt, updatedAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const b of seedBarriers) {
    insertStmt.run(
      b.id, b.userId, b.userName, b.category, b.description, b.lat, b.lng, b.address,
      b.imageUrl, b.status, b.severity, b.verificationCount, b.resolvedAt || null,
      b.resolvedBy || null, b.isDemo, b.createdAt, b.updatedAt
    );
  }
}

// Distance calculation using Haversine Formula (returns kilometers)
export function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
    Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export { db };
