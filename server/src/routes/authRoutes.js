import express from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/database.js';
import { authenticateToken, generateToken } from '../middleware/auth.js';

const router = express.Router();

// Register new user
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, mobilityProfile = 'all', bio = '' } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase().trim());
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const id = `usr-${uuidv4().substring(0, 8)}`;
    const salt = bcrypt.genSaltSync(10);
    const hashedPassword = bcrypt.hashSync(password, salt);
    const createdAt = new Date().toISOString();

    db.prepare(`
      INSERT INTO users (id, name, email, password, role, mobilityProfile, bio, createdAt)
      VALUES (?, ?, ?, ?, 'user', ?, ?, ?)
    `).run(id, name.trim(), email.toLowerCase().trim(), hashedPassword, mobilityProfile, bio.trim(), createdAt);

    const user = {
      id,
      name: name.trim(),
      email: email.toLowerCase().trim(),
      role: 'user',
      mobilityProfile,
      bio: bio.trim(),
      createdAt
    };

    const token = generateToken(user);
    res.status(201).json({ user, token });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Failed to complete registration' });
  }
});

// Login user
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase().trim());
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isMatch = bcrypt.compareSync(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const sanitizedUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      mobilityProfile: user.mobilityProfile,
      bio: user.bio,
      avatarUrl: user.avatarUrl,
      createdAt: user.createdAt
    };

    const token = generateToken(sanitizedUser);
    res.json({ user: sanitizedUser, token });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Failed to process login' });
  }
});

// Get current user profile and stats
router.get('/me', authenticateToken, (req, res) => {
  try {
    const reportsCount = db.prepare('SELECT COUNT(*) as count FROM barriers WHERE userId = ?').get(req.user.id).count;
    const journeysCount = db.prepare('SELECT COUNT(*) as count FROM journeys WHERE userId = ?').get(req.user.id).count;
    const verificationsCount = db.prepare('SELECT COUNT(*) as count FROM verifications WHERE userId = ?').get(req.user.id).count;

    res.json({
      user: req.user,
      stats: {
        barriersReported: reportsCount,
        journeysPlanned: journeysCount,
        verificationsGiven: verificationsCount
      }
    });
  } catch (err) {
    console.error('Fetch me error:', err);
    res.status(500).json({ error: 'Failed to fetch user profile' });
  }
});

// Update user profile & mobility requirements
router.put('/profile', authenticateToken, (req, res) => {
  try {
    const { name, mobilityProfile, bio, avatarUrl } = req.body;

    db.prepare(`
      UPDATE users 
      SET name = COALESCE(?, name),
          mobilityProfile = COALESCE(?, mobilityProfile),
          bio = COALESCE(?, bio),
          avatarUrl = COALESCE(?, avatarUrl)
      WHERE id = ?
    `).run(name, mobilityProfile, bio, avatarUrl, req.user.id);

    const updatedUser = db.prepare('SELECT id, name, email, role, mobilityProfile, bio, avatarUrl, createdAt FROM users WHERE id = ?').get(req.user.id);
    res.json({ user: updatedUser });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ error: 'Failed to update user profile' });
  }
});

export default router;

