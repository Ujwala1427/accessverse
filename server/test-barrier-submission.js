import axios from 'axios';
import './src/index.js';

async function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function testSubmission() {
  await wait(1500);

  console.log('Testing Barrier Submission with Exact User Test Data:');
  const payload = {
    latitude: 17.395827,
    longitude: 78.431987,
    category: 'blocked_footpath',
    description: 'Deep pothole',
    severity: 'high',
    status: 'active'
  };

  try {
    const res = await axios.post('http://localhost:5000/api/barriers', payload);
    console.log('Submission Response:', res.status, res.data);
  } catch (err) {
    console.log('Submission FAILED with status:', err.response?.status);
    console.log('Failure details:', err.response?.data);
  }
  process.exit(0);
}

testSubmission();

