import axios from 'axios';
import { GoogleGenAI } from '@google/genai';
import { db } from '../db/database.js';

const isPlaceholderValue = (val) => {
  if (!val || typeof val !== 'string') return true;
  const trimmed = val.trim();
  if (!trimmed) return true;
  return /^(MY_|YOUR_|REPLACE_|ENTER_|PLACEHOLDER|changeme|null|undefined)/i.test(trimmed) ||
    /(_HERE|_KEY|_PLACEHOLDER)$/i.test(trimmed);
};

const isValidHttpUrl = (val) => {
  if (!val || typeof val !== 'string') return false;
  return /^https?:\/\/.+/i.test(val.trim());
};

const sanitizeApiKey = (val) => (isPlaceholderValue(val) ? '' : val.trim());

// Configuration variables read dynamically from process.env
const getGemmaConfig = () => {
  const rawModel = (process.env.GEMMA_MODEL || '').trim();
  const model = rawModel || 'gemma-4-26b-a4b-it';
  const modelSource = rawModel ? 'GEMMA_MODEL' : 'default';

  const rawGemmaKey = process.env.GEMMA_API_KEY;
  const rawGeminiKey = process.env.GEMINI_API_KEY;
  const gemmaKey = sanitizeApiKey(rawGemmaKey);
  const geminiKey = sanitizeApiKey(rawGeminiKey);

  const apiKey = gemmaKey || geminiKey || '';
  const apiKeySource = gemmaKey ? 'GEMMA_API_KEY' : geminiKey ? 'GEMINI_API_KEY' : 'none';
  const hasPlaceholderGemmaKey = !!(rawGemmaKey && rawGemmaKey.trim() && isPlaceholderValue(rawGemmaKey));

  const rawBaseUrl = (process.env.GEMMA_BASE_URL || '').trim();
  const baseUrl = isValidHttpUrl(rawBaseUrl) ? rawBaseUrl : '';
  const invalidBaseUrl = !!(rawBaseUrl && !isPlaceholderValue(rawBaseUrl) && !baseUrl);

  const timeoutMs = parseInt(process.env.GEMMA_TIMEOUT_MS || '15000', 10);
  const provider = baseUrl ? 'Local Gemma Server (Ollama/vLLM)' : 'Google AI Studio Gemini API';

  return {
    model,
    modelSource,
    apiKey,
    apiKeySource,
    hasPlaceholderGemmaKey,
    baseUrl,
    invalidBaseUrl,
    timeoutMs,
    provider
  };
};

// State tracker for connection health
const healthState = {
  lastTested: null,
  lastProbedAt: 0,
  connected: false,
  status: 'unconfigured', // 'ready' | 'unconfigured' | 'error'
  modelAvailable: null,
  latencyMs: null,
  lastError: null,
  lastErrorCode: null,
  successfulRequests: 0,
  failedRequests: 0
};

function createGenAIClient(apiKey, timeoutMs) {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
      timeout: timeoutMs
    }
  });
}

function classifyGeminiError(err, model) {
  const rawMsg = err?.response?.data?.error?.message || err?.response?.data?.message || err?.message || 'Unknown error';
  const statusCode = err?.status || err?.response?.status || err?.code;

  if (/API key not valid|API_KEY_INVALID/i.test(rawMsg) || statusCode === 400 && /key/i.test(rawMsg)) {
    return {
      code: 'GEMMA_INVALID_API_KEY',
      message: `Invalid Google AI Studio API key: ${rawMsg}. Verify GEMMA_API_KEY in Settings → Secrets.`
    };
  }
  if (statusCode === 403 || /PERMISSION_DENIED/i.test(rawMsg)) {
    return {
      code: 'GEMMA_PERMISSION_DENIED',
      message: `API key lacks permission to access '${model}': ${rawMsg}`
    };
  }
  if (statusCode === 404 || /NOT_FOUND|not found|is not supported/i.test(rawMsg)) {
    return {
      code: 'GEMMA_MODEL_NOT_FOUND',
      message: `Model '${model}' is not available via the Gemini API: ${rawMsg}`
    };
  }
  if (statusCode === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(rawMsg)) {
    return {
      code: 'GEMMA_QUOTA_EXCEEDED',
      message: `Gemini API quota or rate limit exceeded for '${model}': ${rawMsg}`
    };
  }
  return {
    code: 'GEMMA_INFERENCE_FAILED',
    message: `Gemma 4 inference failed (${model}): ${rawMsg}`
  };
}

function getUnconfiguredMessage(config) {
  if (config.hasPlaceholderGemmaKey) {
    return 'GEMMA_API_KEY is currently set to a placeholder value rather than a real Google AI Studio API key. Update GEMMA_API_KEY in Settings → Secrets.';
  }
  return 'GEMMA_API_KEY is not set in server environment variables. Add GEMMA_API_KEY and GEMMA_MODEL in Settings → Secrets (or set a valid http(s) GEMMA_BASE_URL for a local inference server).';
}

/**
 * Execute raw inference against the configured Gemma 4 provider
 * Never fakes responses. Throws descriptive errors when unconfigured or unreachable.
 */
export async function invokeGemma(prompt, options = {}) {
  const config = getGemmaConfig();
  const { model, apiKey, baseUrl, timeoutMs, provider } = config;
  const startTime = Date.now();

  // Strict check: if neither API key nor local URL is provided, report honest unconfigured error
  if (!apiKey && !baseUrl) {
    const errorMsg = getUnconfiguredMessage(config);
    healthState.connected = false;
    healthState.status = 'unconfigured';
    healthState.modelAvailable = false;
    healthState.lastError = errorMsg;
    healthState.lastErrorCode = 'GEMMA_UNCONFIGURED';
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
      // Google AI Studio Gemini API via @google/genai SDK
      const ai = createGenAIClient(apiKey, timeoutMs);
      const fullPrompt = (options.systemInstruction ? `${options.systemInstruction}\n\n` : '') + prompt;

      if (model.startsWith('gemini-')) {
        const interaction = await ai.interactions.create({
          model,
          input: prompt,
          ...(options.systemInstruction ? { system_instruction: options.systemInstruction } : {}),
          store: false
        });
        responseText = interaction.output_text || '';
      } else {
        const response = await ai.models.generateContent({
          model,
          contents: fullPrompt,
          config: {
            temperature: options.temperature ?? 0.2,
            maxOutputTokens: options.maxTokens ?? 1024
          }
        });

        const candidate = response.candidates?.[0];
        if (candidate?.finishReason === 'SAFETY') {
          throw new Error('Gemma 4 response blocked by safety evaluation.');
        }

        responseText = response.text || candidate?.content?.parts?.[0]?.text || '';
      }
    }

    const latencyMs = Date.now() - startTime;
    healthState.connected = true;
    healthState.status = 'ready';
    healthState.modelAvailable = true;
    healthState.latencyMs = latencyMs;
    healthState.lastTested = new Date().toISOString();
    healthState.lastProbedAt = Date.now();
    healthState.lastError = null;
    healthState.lastErrorCode = null;
    healthState.successfulRequests++;

    return {
      text: responseText.trim(),
      model,
      provider,
      latencyMs
    };
  } catch (err) {
    const latencyMs = Date.now() - startTime;
    const classified = classifyGeminiError(err, model);

    healthState.connected = false;
    healthState.status = 'error';
    healthState.modelAvailable = classified.code === 'GEMMA_MODEL_NOT_FOUND' ? false : healthState.modelAvailable;
    healthState.latencyMs = latencyMs;
    healthState.lastTested = new Date().toISOString();
    healthState.lastProbedAt = Date.now();
    healthState.lastError = classified.message;
    healthState.lastErrorCode = classified.code;
    healthState.failedRequests++;

    const customErr = new Error(classified.message);
    customErr.code = classified.code;
    customErr.provider = provider;
    customErr.model = model;
    customErr.originalError = err?.message || classified.message;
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
const PROBE_CACHE_TTL_MS = 30000;

export async function verifyProviderConnection({ force = false } = {}) {
  const config = getGemmaConfig();
  const { model, apiKey, baseUrl, timeoutMs } = config;
  const configured = !!apiKey || !!baseUrl;

  if (!configured) {
    healthState.connected = false;
    healthState.status = 'unconfigured';
    healthState.modelAvailable = false;
    healthState.lastError = getUnconfiguredMessage(config);
    healthState.lastErrorCode = 'GEMMA_UNCONFIGURED';
    return;
  }

  // Reuse recent probe unless forced
  if (!force && healthState.lastProbedAt && (Date.now() - healthState.lastProbedAt) < PROBE_CACHE_TTL_MS && healthState.status !== 'unconfigured') {
    return;
  }

  const startTime = Date.now();
  try {
    if (baseUrl) {
      const cleanBase = baseUrl.replace(/\/+$/, '');
      await axios.get(`${cleanBase}/models`, {
        timeout: Math.min(timeoutMs, 8000),
        headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {}
      });
    } else {
      const ai = createGenAIClient(apiKey, Math.min(timeoutMs, 8000));
      await ai.models.get({ model });
    }

    healthState.connected = true;
    healthState.status = 'ready';
    healthState.modelAvailable = true;
    healthState.latencyMs = Date.now() - startTime;
    healthState.lastTested = new Date().toISOString();
    healthState.lastProbedAt = Date.now();
    healthState.lastError = null;
    healthState.lastErrorCode = null;
  } catch (err) {
    const classified = classifyGeminiError(err, model);
    let detailedMessage = classified.message;

    // If model wasn't found, inspect available models from Gemini API to provide actionable guidance
    if (classified.code === 'GEMMA_MODEL_NOT_FOUND' && !baseUrl && apiKey) {
      try {
        const ai = createGenAIClient(apiKey, Math.min(timeoutMs, 8000));
        const pager = await ai.models.list({ config: { pageSize: 50 } });
        const availableGemma = [];
        for await (const m of pager) {
          const shortName = (m.name || '').replace(/^models\//, '');
          if (/gemma|gemini-4/i.test(shortName)) {
            availableGemma.push(shortName);
          }
          if (availableGemma.length >= 6) break;
        }
        if (availableGemma.length > 0) {
          detailedMessage += ` Available models on this API key include: ${availableGemma.join(', ')}.`;
        }
      } catch {
        // Ignore secondary listing error
      }
    }

    healthState.connected = false;
    healthState.status = 'error';
    healthState.modelAvailable = classified.code === 'GEMMA_MODEL_NOT_FOUND' ? false : null;
    healthState.latencyMs = Date.now() - startTime;
    healthState.lastTested = new Date().toISOString();
    healthState.lastProbedAt = Date.now();
    healthState.lastError = detailedMessage;
    healthState.lastErrorCode = classified.code;
  }
}

export async function getGemmaStatus({ refresh = false } = {}) {
  await verifyProviderConnection({ force: refresh });

  const config = getGemmaConfig();
  const { model, modelSource, apiKey, apiKeySource, baseUrl, invalidBaseUrl, provider } = config;
  const configured = !!apiKey || !!baseUrl;

  return {
    provider,
    model,
    modelSource,
    apiKeySource,
    configured,
    connected: configured ? healthState.connected : false,
    status: configured ? healthState.status : 'unconfigured',
    modelAvailable: configured ? healthState.modelAvailable : false,
    invalidBaseUrlIgnored: invalidBaseUrl,
    lastTested: healthState.lastTested,
    latencyMs: healthState.latencyMs,
    error: configured ? healthState.lastError : getUnconfiguredMessage(config),
    errorCode: configured ? healthState.lastErrorCode : 'GEMMA_UNCONFIGURED',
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

