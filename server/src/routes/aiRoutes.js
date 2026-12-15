import express from 'express';
import {
  getGemmaStatus,
  testGemmaConnection,
  invokeGemma,
  analyzeNaturalLanguage,
  interpretVoiceTranscription,
  extractJourneyCoordinates,
  identifyMobilityRequirements,
  categorizeBarrierDescription,
  summarizeBarrierDescription,
  chatWithAccessibilityAssistant,
  explainRouteComparison,
  summarizeCommunityBarriers
} from '../services/gemmaService.js';

const router = express.Router();

// Helper for standardized error responses
function handleAiError(res, err, context) {
  console.error(`[Gemma API Error] ${context}:`, err.message);

  const status = err.code === 'GEMMA_UNCONFIGURED' ? 503 : 502;
  return res.status(status).json({
    error: err.message,
    code: err.code || 'AI_ERROR',
    provider: err.provider || 'Google Gemma API',
    model: err.model || process.env.GEMMA_MODEL || 'gemma-4-26b-a4b-it',
    status: err.code === 'GEMMA_UNCONFIGURED' ? 'unconfigured' : 'error',
    details: err.originalError || null
  });
}

// =========================================================================
// Real-time Status and Diagnostic Probes
// =========================================================================

// 1. GET /api/ai/status — Read actual credential & provider connection state
router.get('/status', async (req, res) => {
  try {
    const refresh = req.query.refresh === 'true' || req.query.refresh === '1';
    const status = await getGemmaStatus({ refresh });
    res.json(status);
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve AI model status', details: err.message });
  }
});

// 2. POST /api/ai/test — Run real execution ping
router.post('/test', async (req, res) => {
  try {
    const result = await testGemmaConnection();
    if (!result.success) {
      const status = result.code === 'GEMMA_UNCONFIGURED' ? 503 : 502;
      return res.status(status).json(result);
    }
    res.json(result);
  } catch (err) {
    handleAiError(res, err, 'Connection Test');
  }
});

// =========================================================================
// Core Gemma 4 Capabilities
// =========================================================================

// 3. Natural Language Understanding & Intent Analysis
router.post('/analyze', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ error: 'Text required' });
    const result = await analyzeNaturalLanguage(text);
    res.json(result);
  } catch (err) {
    handleAiError(res, err, 'Natural Language Analysis');
  }
});

// 4. Voice Transcription Interpretation
router.post('/voice-assist', async (req, res) => {
  try {
    const { transcript } = req.body;
    if (!transcript) return res.status(400).json({ error: 'Transcript required' });
    const result = await interpretVoiceTranscription(transcript);
    res.json(result);
  } catch (err) {
    handleAiError(res, err, 'Voice Transcription Assist');
  }
});

// 5. Pickup and Destination Extraction
router.post('/extract-journey', async (req, res) => {
  try {
    const { query } = req.body;
    if (!query) return res.status(400).json({ error: 'Query required' });
    const result = await extractJourneyCoordinates(query);
    res.json(result);
  } catch (err) {
    handleAiError(res, err, 'Journey Coordinates Extraction');
  }
});

// 6. Mobility Requirement Identification
router.post('/mobility-identify', async (req, res) => {
  try {
    const { description } = req.body;
    if (!description) return res.status(400).json({ error: 'Description required' });
    const result = await identifyMobilityRequirements(description);
    res.json(result);
  } catch (err) {
    handleAiError(res, err, 'Mobility Requirement Identification');
  }
});

// 7. Barrier Category Classification
router.post('/categorize', async (req, res) => {
  try {
    const { text } = req.body;
    const result = await categorizeBarrierDescription(text);
    res.json(result);
  } catch (err) {
    handleAiError(res, err, 'Barrier Classification');
  }
});

// 8. Barrier Description Summarisation
router.post('/summarize-barrier', async (req, res) => {
  try {
    const { description } = req.body;
    if (!description) return res.status(400).json({ error: 'Description required' });
    const result = await summarizeBarrierDescription(description);
    res.json(result);
  } catch (err) {
    handleAiError(res, err, 'Barrier Summarisation');
  }
});

// 9. Conversational Accessibility Assistant (Grounded in shared database)
router.post('/assistant', async (req, res) => {
  try {
    const { message, conversationHistory = [], userLocation = null } = req.body;
    if (!message || message.trim().length === 0) {
      return res.status(400).json({ error: 'Message cannot be empty' });
    }
    const response = await chatWithAccessibilityAssistant(message, conversationHistory, userLocation);
    res.json(response);
  } catch (err) {
    handleAiError(res, err, 'Accessibility Assistant');
  }
});

// 10. Alternative Route Explanations
router.post('/explain-route', async (req, res) => {
  try {
    const { originalRoute, alternativeRoute, blockingBarriers, mobilityProfile } = req.body;
    if (!originalRoute || !blockingBarriers) {
      return res.status(400).json({ error: 'Route and barrier context required' });
    }
    const explanation = await explainRouteComparison({
      originalRoute,
      alternativeRoute,
      blockingBarriers,
      mobilityProfile
    });
    res.json(explanation);
  } catch (err) {
    handleAiError(res, err, 'Route Explanation');
  }
});

// 11. Community Barrier Summaries
router.post('/community-summary', async (req, res) => {
  try {
    const { corridorName, barriersList = [] } = req.body;
    const summary = await summarizeCommunityBarriers(corridorName, barriersList);
    res.json(summary);
  } catch (err) {
    handleAiError(res, err, 'Community Summary');
  }
});

export default router;
