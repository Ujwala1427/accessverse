import axios from 'axios';
import { db } from '../db/database.js';

// Configuration variables
const getGemmaConfig = () => {
  const model = process.env.GEMMA_MODEL || 'gemma-4-26b-a4b-it';
  const apiKey = process.env.GEMMA_API_KEY || process.env.GEMINI_API_KEY || '';
  const baseUrl = process.env.GEMMA_BASE_URL || '';
  const timeoutMs = parseInt(process.env.GEMMA_TIMEOUT_MS || '15000', 10);
  const provider = baseUrl ? 'Local Gemma Server (Ollama/vLLM)' : 'Google Gemma API';

  return { model, apiKey, baseUrl, timeoutMs, provider };
};

// State tracker for connection health
const healthState = {
  lastTested: null,
  connected: false,
  status: 'unconfigured', // 'ready' | 'unconfigured' | 'error'
  latencyMs: null,
  lastError: null,
  successfulRequests: 0,
  failedRequests: 0
};

/**
 * Execute raw inference against the configured Gemma 4 provider
 * Never fakes responses. Throws descriptive errors when unconfigured or unreachable.
 */
export async function invokeGemma(prompt, options = {}) {
  const { model, apiKey, baseUrl, timeoutMs, provider } = getGemmaConfig();
  const startTime = Date.now();

  // Strict check: if neither API key nor local URL is provided, report honest unconfigured error
  if (!apiKey && !baseUrl) {
    const errorMsg = 'Gemma 4 model is unconfigured: GEMMA_API_KEY is not set in server/.env (or set GEMMA_BASE_URL for a local inference server).';
    healthState.connected = false;
    healthState.status = 'unconfigured';
    healthState.lastError = errorMsg;
    healthState.lastTested = new Date().toISOString();
    healthState.failedRequests++;

    const err = new Error(errorMsg);
    err.code = 'GEMMA_UNCONFIGURED';
    err.provider = provider;
    err.model = model;
    throw err;
  }

  try {
    let responseText = '';

    if (baseUrl) {
      // Local or OpenAI-compatible Gemma endpoint (Ollama, vLLM, HuggingFace TGI)
      const cleanBase = baseUrl.replace(/\/+$/, '');
      const endpoint = `${cleanBase}/chat/completions`;

      const payload = {
        model,
        messages: [
          ...(options.systemInstruction ? [{ role: 'system', content: options.systemInstruction }] : []),
          { role: 'user', content: prompt }
        ],
        temperature: options.temperature ?? 0.2,
        max_tokens: options.maxTokens ?? 1024
      };

      const res = await axios.post(endpoint, payload, {
        timeout: timeoutMs,
        headers: {
          'Content-Type': 'application/json',
          ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {})
        }
      });

      responseText = res.data?.choices?.[0]?.message?.content || '';
    } else {
      // Google Generative Language API for Gemma
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

      const payload = {
        contents: [
          {
            parts: [{ text: (options.systemInstruction ? `${options.systemInstruction}\n\n` : '') + prompt }]
          }
        ],
        generationConfig: {
          temperature: options.temperature ?? 0.2,
          maxOutputTokens: options.maxTokens ?? 1024
        }
      };

      const res = await axios.post(endpoint, payload, {
        timeout: timeoutMs,
        headers: { 'Content-Type': 'application/json' }
      });

      const candidate = res.data?.candidates?.[0];
      if (candidate?.finishReason === 'SAFETY') {
        throw new Error('Gemma 4 response blocked by safety evaluation.');
      }

      responseText = candidate?.content?.parts?.[0]?.text || '';
    }

    const latencyMs = Date.now() - startTime;
    healthState.connected = true;
    healthState.status = 'ready';
    healthState.latencyMs = latencyMs;
    healthState.lastTested = new Date().toISOString();
    healthState.lastError = null;
    healthState.successfulRequests++;

    return {
      text: responseText.trim(),
      model,
      provider,
      latencyMs
    };
  } catch (err) {
    const latencyMs = Date.now() - startTime;
    healthState.connected = false;
    healthState.status = 'error';
    healthState.latencyMs = latencyMs;
    healthState.lastTested = new Date().toISOString();
    healthState.failedRequests++;

    const details = err.response?.data?.error?.message || err.response?.data?.message || err.message;
    healthState.lastError = `Gemma 4 inference failed (${model}): ${details}`;

    const customErr = new Error(`Gemma 4 inference failed: ${details}`);
    customErr.code = 'GEMMA_INFERENCE_FAILED';
    customErr.provider = provider;
    customErr.model = model;
    customErr.originalError = details;
    throw customErr;
  }
}

/**
 * Clean and parse JSON from model output (handles code fences)
 */
function cleanAndParseJSON(rawText, fallback = {}) {
  try {
    const cleaned = rawText
      .replace(/^```json\s*/im, '')
      .replace(/^```\s*/im, '')
      .replace(/```$/m, '')
      .trim();
    return JSON.parse(cleaned);
  } catch (e) {
    // Attempt to extract JSON substring
    const match = rawText.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch (inner) {
        // Fall back
      }
    }
    return fallback;
  }
}

// =========================================================================
// 1. Natural-language understanding & Intent Classification
// =========================================================================
export async function analyzeNaturalLanguage(text) {
  const systemInstruction = `You are the ACCESSVERSE Gemma 4 Natural Language Understanding Engine.
Analyze the user query related to pedestrian mobility, accessibility barriers, or navigation.
Return ONLY valid JSON matching this schema:
{
  "intent": "navigation_request" | "report_barrier" | "accessibility_inquiry" | "general_help",
  "urgency": "low" | "medium" | "high",
  "entities": {
    "locations": ["string"],
    "barriersMentioned": ["string"],
    "mobilityAids": ["string"]
  },
  "summary": "Brief 1-sentence summary of user intent"
}`;

  const prompt = `Analyze this user input:\n"${text}"`;
  const result = await invokeGemma(prompt, { systemInstruction, temperature: 0.1 });
  const parsed = cleanAndParseJSON(result.text, {
    intent: 'general_help',
    urgency: 'low',
    entities: { locations: [], barriersMentioned: [], mobilityAids: [] },
    summary: text.slice(0, 100)
  });

  return {
    ...parsed,
    model: result.model,
    provider: result.provider,
    latencyMs: result.latencyMs
  };
}

// =========================================================================
// 2. Voice Transcription Interpretation
// =========================================================================
export async function interpretVoiceTranscription(rawTranscript) {
  const systemInstruction = `You are ACCESSVERSE Gemma 4 Voice Interpreter.
Clean speech-to-text audio artifacts, fill missing punctuation, resolve spoken numbers or street acronyms, and extract the intended navigation command.
Return ONLY valid JSON:
{
  "cleanedTranscript": "Grammatically clean transcribed sentence",
  "action": "plan_route" | "report_hazard" | "ask_question",
  "confidence": 0.95
}`;

  const prompt = `Raw speech transcript:\n"${rawTranscript}"`;
  const result = await invokeGemma(prompt, { systemInstruction, temperature: 0.1 });
  const parsed = cleanAndParseJSON(result.text, {
    cleanedTranscript: rawTranscript,
    action: 'ask_question',
    confidence: 0.8
  });

  return {
    ...parsed,
    model: result.model,
    provider: result.provider
  };
}

// =========================================================================
// 3. Pickup and Destination Extraction
// =========================================================================
export async function extractJourneyCoordinates(query) {
  const systemInstruction = `You are ACCESSVERSE Gemma 4 Journey Coordinate & Waypoint Extractor.
Extract the origin (pickup) and destination landmarks or addresses from natural language.
Return ONLY valid JSON:
{
  "originQuery": "Extracted starting location name or address",
  "destinationQuery": "Extracted destination name or address",
  "avoidancePreferences": ["stairs", "steep_slopes", "cobblestones"],
  "isComplete": true
}`;

  const prompt = `User query:\n"${query}"`;
  const result = await invokeGemma(prompt, { systemInstruction, temperature: 0.1 });
  return {
    ...cleanAndParseJSON(result.text, { originQuery: '', destinationQuery: '', avoidancePreferences: [], isComplete: false }),
    model: result.model,
    provider: result.provider
  };
}

// =========================================================================
// 4. Mobility Requirement Identification
// =========================================================================
export async function identifyMobilityRequirements(description) {
  const systemInstruction = `You are ACCESSVERSE Gemma 4 Mobility Profiler.
Identify the user's specific mobility requirements and map them to one of our 6 adaptive profiles:
- "manual_wheelchair"
- "power_wheelchair"
- "walker_cane"
- "stroller_pram"
- "visual_guide"
- "standard_pedestrian"

Return ONLY valid JSON:
{
  "suggestedProfile": "manual_wheelchair",
  "keyRequirements": ["step-free", "curb_cuts_required", "max_slope_6_percent"],
  "explanation": "Why this profile is recommended based on user statements"
}`;

  const prompt = `User statement:\n"${description}"`;
  const result = await invokeGemma(prompt, { systemInstruction, temperature: 0.1 });
  return {
    ...cleanAndParseJSON(result.text, { suggestedProfile: 'manual_wheelchair', keyRequirements: [], explanation: '' }),
    model: result.model,
    provider: result.provider
  };
}

// =========================================================================
// 5. Barrier Category Classification
// =========================================================================
export async function categorizeBarrierDescription(text) {
  if (!text || text.trim().length === 0) {
    return {
      category: 'Other',
      severity: 'medium',
      confidence: 0.5,
      suggestedTitle: 'Reported Obstacle',
      notes: 'No description provided.'
    };
  }

  const systemInstruction = `You are the ACCESSVERSE Gemma 4 Spatial Barrier Classifier.
Match the eyewitness barrier report to EXACTLY ONE of these standard categories:
- Broken Footpath
- Blocked Footpath
- Construction
- Stairs
- Inaccessible Ramp
- Uneven Surface
- Road Blockage
- Missing Tactile Path
- Unsafe Crossing
- Other

Also evaluate severity: "low", "medium", "high", or "critical". (Stairs without ramps, deep trenches, or high drop-offs are high or critical for wheeled mobility).

Return ONLY valid JSON:
{
  "category": "Broken Footpath",
  "severity": "high",
  "confidence": 0.95,
  "suggestedTitle": "Short 3-6 word hazard title",
  "accessibilityImpact": "Concise 1-sentence explanation of who is impacted"
}`;

  const prompt = `Eyewitness report:\n"${text}"`;
  const result = await invokeGemma(prompt, { systemInstruction, temperature: 0.1 });
  const parsed = cleanAndParseJSON(result.text, {
    category: 'Other',
    severity: 'medium',
    confidence: 0.8,
    suggestedTitle: 'Accessibility Barrier',
    accessibilityImpact: 'Impedes accessible pedestrian travel.'
  });

  return {
    ...parsed,
    model: result.model,
    provider: result.provider
  };
}

// =========================================================================
// 6. Barrier Description Summarisation
// =========================================================================
export async function summarizeBarrierDescription(detailedDescription) {
  const systemInstruction = `You are ACCESSVERSE Gemma 4 Barrier Summarizer.
Condense an eyewitness barrier report into a concise municipal notification.
Return ONLY valid JSON:
{
  "title": "3 to 6 word descriptive title",
  "shortSummary": "1 concise sentence summary",
  "recommendedAction": "Immediate advice for pedestrian navigators"
}`;

  const prompt = `Report:\n"${detailedDescription}"`;
  const result = await invokeGemma(prompt, { systemInstruction, temperature: 0.2 });
  return {
    ...cleanAndParseJSON(result.text, { title: 'Reported Obstacle', shortSummary: detailedDescription, recommendedAction: 'Use caution' }),
    model: result.model,
    provider: result.provider
  };
}

// =========================================================================
// 7. Accessibility Question Answering (Grounded in Live Shared Database)
// =========================================================================
export async function chatWithAccessibilityAssistant(message, conversationHistory = [], userLocation = null) {
  // Query actual active barriers from database to strictly ground the model
  let activeBarriers = [];
  try {
    activeBarriers = db.prepare(`
      SELECT category, description, lat, lng, address, severity, verificationCount
      FROM barriers
      WHERE status = 'active'
      ORDER BY createdAt DESC
      LIMIT 10
    `).all();
  } catch (err) {
    console.warn('[GemmaService] Database read warning:', err.message);
  }

  const databaseContext = activeBarriers.map(b =>
    `• [${b.category}] at ${b.address || `Coords (${b.lat.toFixed(4)}, ${b.lng.toFixed(4)})`}: "${b.description}" (Severity: ${b.severity}, Verified by ${b.verificationCount} citizens)`
  ).join('\n');

  const systemInstruction = `You are ACCESSVERSE AI, powered by Google's Gemma 4 open intelligence model.
Your mission is to empower individuals with diverse mobility requirements (manual and power wheelchair navigators, walker/cane users, stroller pushers, visually impaired citizens) to navigate cities safely and independently.

CRITICAL RULES:
1. Ground your answers strictly in the real active community barriers in our shared database:
${databaseContext || 'No active barriers currently recorded in this corridor.'}
2. Never invent fake barriers, street names, or non-existent ramps.
3. Be supportive, concise, practical, and format with bullet points for easy reading on mobile screens.`;

  const conversationFormatted = conversationHistory
    .map(h => `${h.role === 'user' ? 'User' : 'Assistant (Gemma 4)'}: ${h.content}`)
    .join('\n');

  const prompt = `${conversationFormatted ? `${conversationFormatted}\n` : ''}User: ${message}\nAssistant (Gemma 4):`;

  const result = await invokeGemma(prompt, { systemInstruction, temperature: 0.3, maxTokens: 800 });

  return {
    reply: result.text,
    model: result.model,
    provider: result.provider,
    latencyMs: result.latencyMs,
    barrierContextCount: activeBarriers.length
  };
}

// =========================================================================
// 8. Alternative Route Explanations
// =========================================================================
export async function explainRouteComparison({ originalRoute, alternativeRoute, blockingBarriers, mobilityProfile }) {
  const barrierSummaries = (blockingBarriers || []).map(b =>
    `- ${b.category} at ${b.address || `${b.lat?.toFixed(4)}, ${b.lng?.toFixed(4)}`}: "${b.description}" (Severity: ${b.severity})`
  ).join('\n');

  const context = `
MOBILITY PROFILE: ${mobilityProfile || 'manual_wheelchair'}
ORIGINAL ROUTE (RED):
- Distance: ${Math.round(originalRoute?.distance || 0)} meters
- Duration: approx ${Math.round((originalRoute?.duration || 0) / 60)} minutes
- Status: Blocked by active community barriers

BARRIERS CAUSING REROUTING:
${barrierSummaries || 'None identified'}

ALTERNATIVE ROUTE (GREEN):
- Distance: ${alternativeRoute ? Math.round(alternativeRoute.distance) : 0} meters
- Duration: approx ${alternativeRoute ? Math.round(alternativeRoute.duration / 60) : 0} minutes
- Status: Avoids all active obstacles with safe pedestrian clearance
`;

  const systemInstruction = `You are ACCESSVERSE Gemma 4 Route Explainer.
Explain to the user clearly and concisely why the green alternative route was selected over the red blocked route.
Mention the specific barrier(s) bypassed, distance/duration trade-off, and practical advice for navigating with mobility profile "${mobilityProfile}".
Keep the explanation grounded strictly in the provided metrics. Do not fabricate hypothetical hazards. 2-3 short paragraphs maximum.`;

  const result = await invokeGemma(context, { systemInstruction, temperature: 0.2 });

  return {
    explanation: result.text,
    model: result.model,
    provider: result.provider,
    latencyMs: result.latencyMs
  };
}

// =========================================================================
// 9. Community Barrier Summaries
// =========================================================================
export async function summarizeCommunityBarriers(corridorName, barriersList = []) {
  const total = barriersList.length;
  const activeCount = barriersList.filter(b => b.status === 'active').length;
  const resolvedCount = barriersList.filter(b => b.status === 'resolved').length;

  const topCategories = {};
  barriersList.forEach(b => {
    topCategories[b.category] = (topCategories[b.category] || 0) + 1;
  });

  const categoriesText = Object.entries(topCategories)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([cat, count]) => `${cat} (${count})`)
    .join(', ');

  const systemInstruction = `You are ACCESSVERSE Gemma 4 Community Intelligence Analyst.
Summarize regional urban accessibility health for city planners and disabled pedestrians.
Generate a concise 2-paragraph executive overview.`;

  const prompt = `Corridor: ${corridorName || 'Metropolitan Core'}
Total Recorded Reports: ${total}
Active Barriers: ${activeCount}
Resolved Municipal Repairs: ${resolvedCount}
Top Obstacle Types: ${categoriesText || 'None'}`;

  const result = await invokeGemma(prompt, { systemInstruction, temperature: 0.3 });

  return {
    summary: result.text,
    model: result.model,
    provider: result.provider,
    latencyMs: result.latencyMs
  };
}

// =========================================================================
// Real-Time Health & Status Probe
// =========================================================================
export function getGemmaStatus() {
  const { model, apiKey, baseUrl, provider } = getGemmaConfig();
  const configured = !!apiKey || !!baseUrl;

  return {
    provider,
    model,
    configured,
    connected: healthState.connected,
    status: configured ? healthState.status : 'unconfigured',
    lastTested: healthState.lastTested,
    latencyMs: healthState.latencyMs,
    error: healthState.lastError || (configured ? null : 'GEMMA_API_KEY is not configured in server/.env (or set GEMMA_BASE_URL for a local inference server).'),
    stats: {
      successfulRequests: healthState.successfulRequests,
      failedRequests: healthState.failedRequests
    },
    capabilities: [
      'natural_language_understanding',
      'voice_transcription_interpretation',
      'pickup_destination_extraction',
      'mobility_requirement_identification',
      'barrier_category_classification',
      'barrier_description_summarisation',
      'accessibility_question_answering',
      'alternative_route_explanations',
      'community_barrier_summaries'
    ]
  };
}

/**
 * Perform a real, live test inference request through Gemma 4
 */
export async function testGemmaConnection() {
  const { model, provider } = getGemmaConfig();
  const startTime = Date.now();

  try {
    const testPrompt = 'Respond with exactly: "Gemma 4 online and operational."';
    const result = await invokeGemma(testPrompt, {
      systemInstruction: 'You are Gemma 4. Answer the connectivity test precisely.',
      temperature: 0.1,
      maxTokens: 50
    });

    return {
      success: true,
      provider,
      model,
      reply: result.text,
      latencyMs: result.latencyMs || (Date.now() - startTime),
      testedAt: new Date().toISOString()
    };
  } catch (err) {
    return {
      success: false,
      provider,
      model,
      error: err.message,
      code: err.code || 'CONNECTION_FAILED',
      latencyMs: Date.now() - startTime,
      testedAt: new Date().toISOString()
    };
  }
}

