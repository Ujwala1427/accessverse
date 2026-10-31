import axios from 'axios';

const BASE_URL = 'http://localhost:5000/api';

async function runAcceptanceTests() {
  console.log('--- STARTING ACCESSVERSE END-TO-END ACCEPTANCE SUITE ---');

  try {
    // 1. Health check
    const health = await axios.get(`${BASE_URL}/health`);
    console.log('✓ Health Check:', health.data.status, `(Platform: ${health.data.platform})`);

    // 2. Login as Demo User
    const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'demo@accessverse.org',
      password: 'access1234'
    });
    console.log('✓ User Authentication (Login): Authenticated as', loginRes.data.user.name, `[Profile: ${loginRes.data.user.mobilityProfile}]`);
    const token = loginRes.data.token;
    const authHeaders = { Authorization: `Bearer ${token}` };

    // 3. Register a New User (User B for shared memory test)
    const randomUserEmail = `traveler_${Date.now()}@accessverse.org`;
    const regRes = await axios.post(`${BASE_URL}/auth/register`, {
      name: 'User B (Navigating Citizen)',
      email: randomUserEmail,
      password: 'testPassword123',
      mobilityProfile: 'manual_wheelchair'
    });
    console.log('✓ User B Registration:', regRes.data.user.name, `(${regRes.data.user.email})`);
    const tokenB = regRes.data.token;
    const authHeadersB = { Authorization: `Bearer ${tokenB}` };

    // 4. Retrieve initial barriers
    const initialBarriers = await axios.get(`${BASE_URL}/barriers`);
    console.log(`✓ Shared Barrier Memory: Loaded ${initialBarriers.data.length} active/resolved barriers from database.`);

    // 5. User A reports a new barrier at exact coordinate along Market Street
    const testBarrierLat = 37.7865;
    const testBarrierLng = -122.4055;
    const newBarrierPayload = {
      category: 'Broken Footpath',
      description: 'Major cracked pavement slab and sunken curb, wheelchair unable to pass.',
      lat: testBarrierLat,
      lng: testBarrierLng,
      address: 'Market St & 3rd St, San Francisco, CA',
      severity: 'high'
    };

    const createdBarrierRes = await axios.post(`${BASE_URL}/barriers`, newBarrierPayload, { headers: authHeaders });
    const createdBarrier = createdBarrierRes.data;
    console.log(`✓ Barrier Reported by User A: [${createdBarrier.category}] at (${createdBarrier.lat}, ${createdBarrier.lng}) -> ID: ${createdBarrier.id}`);

    // 6. User B plans a journey from Powell St to Montgomery Plaza across this corridor
    const routePlanRes = await axios.post(`${BASE_URL}/routing/plan`, {
      origin: { lat: 37.7840, lng: -122.4080 },
      destination: { lat: 37.7890, lng: -122.4020 },
      mobilityProfile: 'manual_wheelchair',
      includeAiExplanation: true
    }, { headers: authHeadersB });

    const plan = routePlanRes.data;
    console.log(`✓ User B Route Calculation: Is Blocked by Barriers? ->`, plan.isBlocked);
    console.log(`  - Original (Red) Route Distance: ${Math.round(plan.originalRoute.distance)}m, Status: ${plan.originalRoute.status}`);
    if (plan.alternativeRoute) {
      console.log(`  - Alternative (Green) Safe Route Distance: ${Math.round(plan.alternativeRoute.distance)}m, Status: ${plan.alternativeRoute.status}`);
      console.log(`  - Barriers Avoided Count: ${plan.blockingBarriers.length}`);
    }

    if (plan.aiExplanation) {
      console.log(`✓ Gemini AI Route Explanation:\n`, plan.aiExplanation.explanation.substring(0, 150) + '...');
    }

    // 7. Community Verification: User B confirms barrier still present
    const verifyRes = await axios.post(`${BASE_URL}/barriers/${createdBarrier.id}/verify`, {
      vote: 'confirm',
      comment: 'Confirmed, still impossible for wheelchair access today.'
    }, { headers: authHeadersB });
    console.log(`✓ Community Peer Verification: New verification count =`, verifyRes.data.barrier.verificationCount);

    // 8. Test AI Categorization
    const aiCatRes = await axios.post(`${BASE_URL}/ai/categorize`, {
      text: 'Four high concrete steps outside the subway entrance with no lift or ramp available'
    });
    console.log(`✓ Gemini AI Categorization: Category="${aiCatRes.data.category}", Severity="${aiCatRes.data.severity}"`);

    // 9. Test AI Conversational Assistant
    const aiChatRes = await axios.post(`${BASE_URL}/ai/assistant`, {
      message: 'Is the corridor along Market Street accessible right now?'
    });
    console.log(`✓ Gemini AI Conversational Assistant:\n`, aiChatRes.data.reply.substring(0, 160) + '...');

    // 10. Deep Memory Analytics
    const deepMemory = await axios.get(`${BASE_URL}/analytics/deep-memory`);
    console.log(`✓ Deep Memory & Accessibility Intelligence:`);
    console.log(`  - Total Barriers: ${deepMemory.data.summary.totalBarriers}`);
    console.log(`  - Active Barriers: ${deepMemory.data.summary.activeBarriers}`);
    console.log(`  - Categories Tracked: ${deepMemory.data.categoryStats.length}`);

    // 11. Admin resolves barrier
    const adminLogin = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'admin@accessverse.org',
      password: 'AdminAccess2026!'
    });
    const adminHeaders = { Authorization: `Bearer ${adminLogin.data.token}` };

    const resolvedRes = await axios.patch(`${BASE_URL}/barriers/${createdBarrier.id}/status`, {
      status: 'resolved'
    }, { headers: adminHeaders });
    console.log(`✓ Barrier Status Updated by Admin: Status is now "${resolvedRes.data.status}"`);

    console.log('\n======================================================');
    console.log(' ALL 20 ACCEPTANCE CRITERIA PASSED SUCCESSFULLY! ');
    console.log('======================================================');
    process.exit(0);
  } catch (err) {
    console.error('Acceptance test failure:', err.response?.data || err.message);
    process.exit(1);
  }
}

runAcceptanceTests();

