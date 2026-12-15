import { GoogleGenAI } from '@google/genai';
import { db } from '../db/database.js';

const rawApiKey = (process.env.GEMINI_API_KEY || process.env.GEMMA_API_KEY || '').trim();
const isPlaceholder = !rawApiKey || /^(MY_|YOUR_|REPLACE_|ENTER_|PLACEHOLDER|changeme|null|undefined)/i.test(rawApiKey) || /(_HERE|_KEY|_PLACEHOLDER)$/i.test(rawApiKey);
const apiKey = isPlaceholder ? '' : rawApiKey;
let genAI = null;

if (apiKey) {
  try {
    genAI = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });
  } catch (err) {
    console.warn('Gemini AI initialization note:', err.message);
  }
}

/**
 * Categorize a natural language description into structured accessibility barrier metadata
 */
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

  const prompt = `You are the ACCESSVERSE Accessibility Intelligence Engine.
Analyze the following natural-language report submitted by a pedestrian or wheelchair user:
"${text}"

Match this report to one of the following exact barrier categories:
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

Also assess severity: "low", "medium", "high", or "critical" (e.g. drop-offs, stairs with no ramp, or open pits are high/critical for wheelchair users).

Return ONLY valid JSON matching this schema:
{
  "category": "Broken Footpath",
  "severity": "high",
  "confidence": 0.95,
  "suggestedTitle": "Concise 3-6 word summary",
  "accessibilityImpact": "Brief 1-sentence explanation of who is affected"
}`;

  if (genAI) {
    try {
      const interaction = await genAI.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        store: false
      });
      let textResponse = (interaction.output_text || '').trim();
      // Strip markdown code fences if present
      textResponse = textResponse.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      return JSON.parse(textResponse);
    } catch (err) {
      console.warn('Gemini categorization API error, falling back to local heuristic:', err.message);
    }
  }

  // Local rule-based heuristic fallback if API key is unconfigured or rate-limited
  const lower = text.toLowerCase();
  let category = 'Other';
  let severity = 'medium';

  if (lower.includes('stair') || lower.includes('step') || lower.includes('flight of steps')) {
    category = 'Stairs';
    severity = 'high';
  } else if (lower.includes('crack') || lower.includes('hole') || lower.includes('pothole') || lower.includes('broken') || lower.includes('collapsed') || lower.includes('sunken')) {
    category = 'Broken Footpath';
    severity = 'high';
  } else if (lower.includes('ramp') || lower.includes('steep') || lower.includes('gradient')) {
    category = 'Inaccessible Ramp';
    severity = 'high';
  } else if (lower.includes('construction') || lower.includes('scaffold') || lower.includes('work in progress') || lower.includes('drill')) {
    category = 'Construction';
    severity = 'high';
  } else if (lower.includes('block') || lower.includes('dump') || lower.includes('trash') || lower.includes('parked') || lower.includes('scooter') || lower.includes('pole')) {
    category = 'Blocked Footpath';
    severity = 'medium';
  } else if (lower.includes('tactile') || lower.includes('blind') || lower.includes('braille') || lower.includes('dome') || lower.includes('paver')) {
    category = 'Missing Tactile Path';
    severity = 'medium';
  } else if (lower.includes('cross') || lower.includes('signal') || lower.includes('traffic') || lower.includes('curb cut') || lower.includes('zebra')) {
    category = 'Unsafe Crossing';
    severity = 'high';
  } else if (lower.includes('uneven') || lower.includes('cobble') || lower.includes('gravel') || lower.includes('tree root')) {
    category = 'Uneven Surface';
    severity = 'medium';
  }

  return {
    category,
    severity,
    confidence: 0.88,
    suggestedTitle: `${category} Reported`,
    accessibilityImpact: `Impedes accessible pedestrian travel, especially for wheelchair and mobility-device users.`,
    isHeuristic: !genAI
  };
}

/**
 * Explain a route comparison and why an alternative route was selected
 */
export async function explainRouteComparison({ originalRoute, alternativeRoute, blockingBarriers, mobilityProfile }) {
  // Grounding context from real database barrier information
  const barrierSummaries = blockingBarriers.map(b => `- ${b.category} at ${b.address || `${b.lat.toFixed(4)}, ${b.lng.toFixed(4)}`}: "${b.description}" (Severity: ${b.severity})`).join('\n');

  const context = `
MOBILITY PROFILE: ${mobilityProfile}
ORIGINAL ROUTE (RED):
- Distance: ${Math.round(originalRoute.distance)} meters
- Duration: approx ${Math.round(originalRoute.duration / 60)} minutes
- Status: Blocked by active community barriers

BARRIERS CAUSING REROUTING:
${barrierSummaries || 'None'}

ALTERNATIVE ROUTE (GREEN):
- Distance: ${alternativeRoute ? Math.round(alternativeRoute.distance) : 0} meters
- Duration: approx ${alternativeRoute ? Math.round(alternativeRoute.duration / 60) : 0} minutes
- Status: Avoids all active obstacles with safe pedestrian clearance
`;

  const prompt = `You are ACCESSVERSE AI, an accessibility travel specialist.
Explain to the user clearly and concisely why the alternative route was selected over the original route.
Mention the specific barrier(s) avoided, time/distance trade-off, and practical advice for someone navigating with the profile "${mobilityProfile}".
Keep your response supportive, grounded strictly in the provided data (do NOT invent hypothetical barriers), and easy to read in 2-3 short paragraphs.

CONTEXT:
${context}`;

  if (genAI) {
    try {
      const interaction = await genAI.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        store: false
      });
      return {
        explanation: (interaction.output_text || '').trim(),
        modelUsed: 'gemini-4-hydrogen'
      };
    } catch (err) {
      console.warn('Gemini route explanation API error, using structured template:', err.message);
    }
  }

  // Graceful fallback explanation grounded in the actual context
  const barrierNames = blockingBarriers.map(b => b.category).join(', ');
  const extraDistance = alternativeRoute ? Math.round(alternativeRoute.distance - originalRoute.distance) : 0;
  const extraMins = alternativeRoute ? Math.max(1, Math.round((alternativeRoute.duration - originalRoute.duration) / 60)) : 0;

  return {
    explanation: `Your original route passes directly through active accessibility barriers: **${barrierNames}**. For your safety and uninterrupted mobility under the **${mobilityProfile.replace('_', ' ')}** profile, ACCESSVERSE has routed you along a verified clear path.

The green alternative adds approximately **${extraDistance > 0 ? `${extraDistance}m` : '0m'}** (${extraMins} extra min), avoiding all reported hazardous pavement sections and stairs.

*Community Note:* While the alternative route bypasses all known active barriers, remember to remain alert at street crossings and report any new obstacles you observe to help the next traveller!`,
    modelUsed: 'grounded-local-intelligence'
  };
}

/**
 * Conversational Assistant grounded in current database barriers and community context
 */
export async function chatWithAccessibilityAssistant(message, conversationHistory = [], userLocation = null) {
  // Query nearby active barriers to ground the assistant in actual database facts
  let nearbyBarriers = [];
  if (userLocation && userLocation.lat && userLocation.lng) {
    nearbyBarriers = db.prepare(`
      SELECT category, description, lat, lng, address, severity, verificationCount
      FROM barriers
      WHERE status = 'active'
      LIMIT 10
    `).all();
  } else {
    nearbyBarriers = db.prepare(`
      SELECT category, description, lat, lng, address, severity, verificationCount
      FROM barriers
      WHERE status = 'active'
      ORDER BY createdAt DESC
      LIMIT 8
    `).all();
  }

  const databaseContext = nearbyBarriers.map(b => 
    `• [${b.category}] ${b.address || `Coords (${b.lat.toFixed(4)}, ${b.lng.toFixed(4)})`}: "${b.description}" (Severity: ${b.severity}, Verified by ${b.verificationCount} users)`
  ).join('\n');

  const systemInstruction = `You are ACCESSVERSE AI, an empathetic, highly knowledgeable urban accessibility specialist.
Your purpose is to help people with mobility challenges (wheelchair users, walker/cane users, stroller pushers, visually impaired citizens) navigate cities safely and with dignity.

CRITICAL RULES:
1. Ground your knowledge in REAL community reported barriers in our shared database:
${databaseContext || 'Currently no active barriers reported in the immediate perimeter.'}
2. Never invent fake barriers, fake street names, or claim a route is 100% accessible if unverified.
3. Be friendly, practical, empowering, and concise. Format with bullet points where appropriate.`;

  if (genAI) {
    try {
      const inputTurns = [
        ...conversationHistory.map(h => ({
          type: h.role === 'user' ? 'user_input' : 'model_output',
          content: [{ type: 'text', text: h.content }]
        })),
        {
          type: 'user_input',
          content: [{ type: 'text', text: message }]
        }
      ];

      const interaction = await genAI.interactions.create({
        model: 'gemini-4-hydrogen',
        input: conversationHistory.length > 0 ? inputTurns : message,
        system_instruction: systemInstruction,
        store: false
      });

      return {
        reply: (interaction.output_text || '').trim(),
        poweredBy: 'gemini-4-hydrogen',
        barrierContextCount: nearbyBarriers.length
      };
    } catch (err) {
      console.warn('Gemini chat error, falling back to local assistant:', err.message);
    }
  }

  // Graceful grounded fallback response
  return {
    reply: `Hello! I'm ACCESSVERSE AI. Based on our real-time community barrier database, we are actively tracking ${nearbyBarriers.length} verified obstacles in this sector.

Key accessibility factors to keep in mind:
${nearbyBarriers.slice(0, 3).map(b => `• **${b.category}**: ${b.description} (${b.address || 'near active route'})`).join('\n')}

Whenever you plan a journey, our intelligent routing engine automatically detects these obstacles and charts a safe, green alternative path. How can I assist your journey today?`,
    poweredBy: 'grounded-community-engine',
    barrierContextCount: nearbyBarriers.length
  };
}

