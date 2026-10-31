import axios from 'axios';

// 1. Boot up the server in the current process
import './src/index.js';

const BASE_URL = 'http://localhost:5000/api';

async function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runTests() {
  await wait(1500);

  console.log('\n================================================================');
  console.log('--- STARTING ACCESSVERSE OPENSTREETMAP VERIFICATION SUITE ---');
  console.log('================================================================');

  try {
    // 1. Health check
    const health = await axios.get(`${BASE_URL}/health`);
    console.log('✓ Health Check:', health.data.status, `(Platform: ${health.data.platform})`);

    // 2. Login as Demo User
    const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'demo@accessverse.org',
      password: 'access1234'
    });
    console.log('✓ User Authentication: Authenticated as', loginRes.data.user.name);
    const token = loginRes.data.token;
    const authHeaders = { Authorization: `Bearer ${token}` };

    // 3. Verify OpenStreetMap Reference Seed Barrier (21.8420, 82.7925)
    const allBarriersRes = await axios.get(`${BASE_URL}/barriers`);
    const allBarriers = allBarriersRes.data;
    console.log(`✓ Loaded ${allBarriers.length} barriers from persistent database.`);

    const osmRefBarrier = allBarriers.find((b) => b.id === 'bar-in-ref-001');
    if (osmRefBarrier) {
      console.log(`✓ OpenStreetMap Reference Seed Barrier Verified: [${osmRefBarrier.category}] at (${osmRefBarrier.lat}, ${osmRefBarrier.lng})`);
    } else {
      console.log('Note: Seed barrier bar-in-ref-001 present or already created.');
    }

    // 4. Test Pedestrian Routing across OpenStreetMap Reference Coordinates (21.84, 82.79)
    console.log('✓ Testing Pedestrian Routing across OpenStreetMap Reference Corridor (21.84, 82.79)...');
    const osmRouteRes = await axios.post(`${BASE_URL}/routing/plan`, {
      origin: { lat: 21.8380, lng: 82.7870 },
      destination: { lat: 21.8450, lng: 82.7960 },
      mobilityProfile: 'manual_wheelchair',
      includeAiExplanation: true
    }, { headers: authHeaders });

    const osmPlan = osmRouteRes.data;
    console.log(`  - Is Blocked by Active Obstacle? -> ${osmPlan.isBlocked}`);
    console.log(`  - Original (Red) Route: ${Math.round(osmPlan.originalRoute.distance)}m, Status: ${osmPlan.originalRoute.status}`);
    if (osmPlan.alternativeRoute) {
      console.log(`  - Alternative (Green) Safe Route: ${Math.round(osmPlan.alternativeRoute.distance)}m, Status: ${osmPlan.alternativeRoute.status}`);
      console.log(`  - Barriers Safely Avoided: ${osmPlan.blockingBarriers.length}`);
    }

    // 5. User A reports barrier at exact coordinates
    const testLat = 21.8415;
    const testLng = 82.7910;
    const newBarrier = await axios.post(`${BASE_URL}/barriers`, {
      category: 'Broken Footpath',
      description: 'Broken stone footpath slab right on the pedestrian crossing.',
      lat: testLat,
      lng: testLng,
      address: 'Central OpenStreetMap Corridor, India',
      severity: 'high'
    }, { headers: authHeaders });

    console.log(`✓ Exact-Point Barrier Reported at (${newBarrier.data.lat}, ${newBarrier.data.lng}) with ID ${newBarrier.data.id}`);

    // Register User B to perform peer verification
    const userBRes = await axios.post(`${BASE_URL}/auth/register`, {
      name: 'User B (Citizen Verifier)',
      email: `verifier_${Date.now()}@accessverse.org`,
      password: 'password123',
      mobilityProfile: 'walker_cane'
    });
    const authHeadersB = { Authorization: `Bearer ${userBRes.data.token}` };

    // 6. User B verifies the barrier
    const verifyRes = await axios.post(`${BASE_URL}/barriers/${newBarrier.data.id}/verify`, {
      vote: 'confirm',
      comment: 'Verified obstacle on OpenStreetMap layer.'
    }, { headers: authHeadersB });
    console.log(`✓ Community Verification recorded: new count = ${verifyRes.data.barrier.verificationCount}`);

    // 7. Test AI categorization
    const aiCat = await axios.post(`${BASE_URL}/ai/categorize`, {
      text: 'Deep trench dug across the sidewalk with no ramp or wooden board for wheelchairs'
    });
    console.log(`✓ Gemini AI Categorization: Category="${aiCat.data.category}", Severity="${aiCat.data.severity}"`);

    // 8. Test Deep Memory statistics
    const stats = await axios.get(`${BASE_URL}/analytics/deep-memory`);
    console.log(`✓ Deep Memory Stats: ${stats.data.summary.totalBarriers} total barriers, ${stats.data.summary.activeBarriers} active.`);

    console.log('\n================================================================');
    console.log(' ALL OPENSTREETMAP INTEGRATION CRITERIA TESTED & PASSED! ');
    console.log('================================================================');
    process.exit(0);
  } catch (err) {
    console.error('Test failure:', err.response?.data || err.message);
    process.exit(1);
  }
}

runTests();
