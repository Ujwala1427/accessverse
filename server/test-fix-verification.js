import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { db } from './src/db/database.js';

// Boot up server in-process
import './src/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE_URL = 'http://localhost:5000/api';

async function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function verifyFix() {
  await wait(1500);

  console.log('\n================================================================');
  console.log('--- RUNNING BARRIER REPORT SUBMISSION ROOT-CAUSE VERIFICATION ---');
  console.log('================================================================');

  try {
    // -------------------------------------------------------------
    // TEST 1: Submit exact user test data via JSON payload
    // -------------------------------------------------------------
    console.log('\n[TEST 1] Submitting exact test data via JSON:');
    const jsonPayload = {
      latitude: 17.395827,
      longitude: 78.431987,
      category: 'blocked_footpath',
      description: 'Deep pothole',
      severity: 'high',
      status: 'active'
    };
    console.log('Payload sent:', jsonPayload);

    const jsonRes = await axios.post(`${BASE_URL}/barriers`, jsonPayload);
    console.log('✓ TEST 1 Response Status:', jsonRes.status);
    console.log('✓ TEST 1 Created Barrier ID:', jsonRes.data.id);
    console.log('✓ Normalized Category:', jsonRes.data.category);
    console.log('✓ Coordinates Stored:', jsonRes.data.lat, jsonRes.data.lng);

    if (jsonRes.data.lat !== 17.395827 || jsonRes.data.lng !== 78.431987) {
      throw new Error(`Coordinates mismatch: expected (17.395827, 78.431987) but got (${jsonRes.data.lat}, ${jsonRes.data.lng})`);
    }

    if (jsonRes.data.category !== 'Blocked Footpath') {
      throw new Error(`Category normalization failure: expected "Blocked Footpath" but got "${jsonRes.data.category}"`);
    }

    // -------------------------------------------------------------
    // TEST 2: Submit with actual photograph upload via FormData (Multipart)
    // -------------------------------------------------------------
    console.log('\n[TEST 2] Submitting with Photograph Attachment (Multipart FormData):');
    
    // Create a 1x1 test PNG buffer
    const testPngBuffer = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64'
    );
    const tempFilePath = path.join(__dirname, 'test-photo.png');
    fs.writeFileSync(tempFilePath, testPngBuffer);

    // Build native FormData (Node 18+)
    const formData = new FormData();
    formData.append('latitude', '17.395900');
    formData.append('longitude', '78.432050');
    formData.append('category', 'broken_footpath');
    formData.append('description', 'Cracked pavement slab with uploaded evidence photo');
    formData.append('severity', 'critical');
    formData.append('status', 'active');
    
    // Attach test photo as Blob/File
    const blob = new Blob([testPngBuffer], { type: 'image/png' });
    formData.append('photo', blob, 'test-photo.png');

    const photoRes = await axios.post(`${BASE_URL}/barriers`, formData);
    console.log('✓ TEST 2 Response Status:', photoRes.status);
    console.log('✓ TEST 2 Created Barrier ID:', photoRes.data.id);
    console.log('✓ Photo Uploaded Path:', photoRes.data.imageUrl);

    if (!photoRes.data.imageUrl || !photoRes.data.imageUrl.startsWith('/uploads/')) {
      throw new Error(`Photograph was not saved correctly: imageUrl=${photoRes.data.imageUrl}`);
    }

    // Clean up temp file
    if (fs.existsSync(tempFilePath)) fs.unlinkSync(tempFilePath);

    // -------------------------------------------------------------
    // TEST 3: Direct SQLite Database Verification
    // -------------------------------------------------------------
    console.log('\n[TEST 3] Verifying Direct Persistence in SQLite Database (accessverse.db):');
    const dbRow = db.prepare('SELECT * FROM barriers WHERE id = ?').get(jsonRes.data.id);
    if (!dbRow) {
      throw new Error(`Barrier ${jsonRes.data.id} not found in database!`);
    }
    console.log('✓ Database Row Confirmed:');
    console.log(`  - ID: ${dbRow.id}`);
    console.log(`  - Category: ${dbRow.category}`);
    console.log(`  - Description: ${dbRow.description}`);
    console.log(`  - Lat: ${dbRow.lat}, Lng: ${dbRow.lng}`);
    console.log(`  - Severity: ${dbRow.severity}`);
    console.log(`  - Status: ${dbRow.status}`);
    console.log(`  - Verification Count: ${dbRow.verificationCount}`);

    // -------------------------------------------------------------
    // TEST 4: Verification through GET /api/barriers/:id Endpoint
    // -------------------------------------------------------------
    console.log('\n[TEST 4] Retrieving Saved Barrier through Public Backend API:');
    const getRes = await axios.get(`${BASE_URL}/barriers/${jsonRes.data.id}`);
    console.log('✓ API Retrieval Confirmed (Status 200)');
    console.log(`  - Retrieved: ${getRes.data.category} at (${getRes.data.lat}, ${getRes.data.lng})`);

    // -------------------------------------------------------------
    // TEST 5: Verify Persistence across Database Query
    // -------------------------------------------------------------
    console.log('\n[TEST 5] Testing Query Filters for other users:');
    const allBarriers = await axios.get(`${BASE_URL}/barriers?category=Blocked Footpath`);
    const exists = allBarriers.data.some(b => b.id === jsonRes.data.id);
    if (!exists) {
      throw new Error('Barrier was not found in filtered list for other users!');
    }
    console.log(`✓ Confirmed barrier ${jsonRes.data.id} is immediately visible in shared community memory.`);

    console.log('\n================================================================');
    console.log(' ALL BARRIER SUBMISSION & PERSISTENCE TESTS PASSED 100%! ');
    console.log('================================================================');
    process.exit(0);
  } catch (err) {
    console.error('\n❌ VERIFICATION TEST FAILED:', err.response?.data || err.message);
    if (err.response) {
      console.error('Response Status:', err.response.status);
      console.error('Response Headers:', err.response.headers);
    }
    process.exit(1);
  }
}

verifyFix();

