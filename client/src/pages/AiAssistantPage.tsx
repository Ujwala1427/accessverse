import React, { useState } from 'react';
import {
  Sparkles,
  Send,
  Loader2,
  Bot,
  User,
  ShieldAlert,
  ArrowRight,
  HelpCircle,
  Layers,
  Compass,
  Cpu,
  MapPin,
  Mic,
  Activity,
  AlertCircle
} from 'lucide-react';
import { aiApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { GemmaStatusBadge } from '../components/GemmaStatusBadge';
import { AiModelStatus } from '../types';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  poweredBy?: string;
  model?: string;
  isError?: boolean;
}

export const AiAssistantPage: React.FC = () => {
  const { user } = useAuth();
  const [modelStatus, setModelStatus] = useState<AiModelStatus | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-0',
      role: 'model',
      content: `Hello ${user ? user.name.split(' ')[0] : 'there'}! I am **ACCESSVERSE AI**, your urban accessibility co-pilot powered by **Google Gemma 4**.

I am connected to our shared community barrier memory and live routing engine. I can evaluate route safety, explain why alternative detours were chosen over blocked paths, or help you structure new barrier reports.

How can I assist your journey today?`,
      poweredBy: 'Google Gemma 4',
      model: 'gemma-4-26b-a4b-it'
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  // Playground tool tabs
  const [activeTab, setActiveTab] = useState<'categorize' | 'journey' | 'mobility'>('categorize');

  // Categorization tool state
  const [sampleText, setSampleText] = useState('Outside the central library there are 5 steep concrete steps with no ramp and a damaged handrail.');
  const [catResult, setCatResult] = useState<any>(null);
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError] = useState<string | null>(null);

  // Journey Extraction tool state
  const [journeyQuery, setJourneyQuery] = useState('Take me from Trinity Church to MG Road Metro without any stairs for my manual wheelchair.');
  const [journeyResult, setJourneyResult] = useState<any>(null);
  const [journeyLoading, setJourneyLoading] = useState(false);
  const [journeyError, setJourneyError] = useState<string | null>(null);

  // Mobility Profiler tool state
  const [mobilityQuery, setMobilityQuery] = useState('I use an electric wheelchair that requires wide dropped curbs and cannot navigate steep ramps above 6 percent slope.');
  const [mobilityResult, setMobilityResult] = useState<any>(null);
  const [mobilityLoading, setMobilityLoading] = useState(false);
  const [mobilityError, setMobilityError] = useState<string | null>(null);

  const quickPrompts = [
    'Is Market St safe for manual wheelchair users?',
    'Why does the routing engine avoid stairs for strollers?',
    'How do I report an inaccessible curb ramp?',
    'Summarize active barriers tracked in the central corridor',
  ];

  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend || input;
    if (!text.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: text.trim(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const history = messages
        .filter((m) => !m.isError)
        .slice(1)
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      const res = await aiApi.chat({
        message: text.trim(),
        conversationHistory: history,
      });

      const modelMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        role: 'model',
        content: res.reply,
        poweredBy: res.provider,
        model: res.model
      };

      setMessages((prev) => [...prev, modelMsg]);
    } catch (err: any) {
      console.error('[AiAssistantPage] Chat error:', err);
      const serverError = err.response?.data?.error || err.response?.data?.message || err.message;
      const errorCode = err.response?.data?.code || 'GEMMA_ERROR';

      let helpfulMsg = `⚠️ **Gemma 4 Connection Note**\n${serverError}`;
      if (errorCode === 'GEMMA_UNCONFIGURED') {
        helpfulMsg = `⚠️ **Gemma 4 Model is Unconfigured**\n\nThe server requires valid credentials to run genuine Gemma 4 inference. Please add your \`GEMMA_API_KEY\` (or configure \`GEMMA_BASE_URL\` for local inference) in \`server/.env\` and test the connection above.`;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now() + 1}`,
          role: 'model',
          content: helpfulMsg,
          poweredBy: 'Gemma 4 Diagnostics',
          isError: true
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleCategorizeTool = async () => {
    if (!sampleText.trim()) return;
    setCatLoading(true);
    setCatResult(null);
    setCatError(null);
    try {
      const res = await aiApi.categorize(sampleText.trim());
      setCatResult(res);
    } catch (err: any) {
      setCatError(err.response?.data?.error || err.message);
    } finally {
      setCatLoading(false);
    }
  };

  const handleJourneyTool = async () => {
    if (!journeyQuery.trim()) return;
    setJourneyLoading(true);
    setJourneyResult(null);
    setJourneyError(null);
    try {
      const res = await aiApi.extractJourney(journeyQuery.trim());
      setJourneyResult(res);
    } catch (err: any) {
      setJourneyError(err.response?.data?.error || err.message);
    } finally {
      setJourneyLoading(false);
    }
  };

  const handleMobilityTool = async () => {
    if (!mobilityQuery.trim()) return;
    setMobilityLoading(true);
    setMobilityResult(null);
    setMobilityError(null);
    try {
      const res = await aiApi.identifyMobility(mobilityQuery.trim());
      setMobilityResult(res);
    } catch (err: any) {
      setMobilityError(err.response?.data?.error || err.message);
    } finally {
      setMobilityLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Page Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Cpu className="w-5 h-5 text-primary" />
          <span className="text-xs font-bold uppercase tracking-wider text-primary">
            Google Gemma 4 Multimodal Intelligence
          </span>
        </div>
        <h1 className="text-3xl font-serif font-bold text-charcoal">
          Gemma 4 Accessibility Intelligence
        </h1>
        <p className="text-sm text-muted max-w-3xl">
          Genuine Google Gemma 4 model integration for real-time natural language understanding, voice intent extraction, obstacle taxonomy classification, and grounded urban route explanations.
        </p>
      </div>

      {/* Genuine Model Status Telemetry Card */}
      <GemmaStatusBadge onStatusChange={setModelStatus} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Side: Conversational Chat (7 Cols) */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-softborder shadow-elevated flex flex-col h-[680px] overflow-hidden">
          {/* Chat Header */}
          <div className="p-4 border-b border-softborder bg-sage-light/40 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-primary text-sage flex items-center justify-center font-bold">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-charcoal">ACCESSVERSE Intelligence Agent</p>
                <p className="text-[10px] text-muted flex items-center gap-1">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      modelStatus?.connected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'
                    }`}
                  />
                  <span>
                    {modelStatus?.connected
                      ? `Live Gemma 4 (${modelStatus.model})`
                      : 'Gemma 4 Disconnected'}
                  </span>
                </p>
              </div>
            </div>

            <span className="text-[10px] font-mono font-semibold px-2.5 py-0.5 rounded-full bg-white text-primary border border-softborder">
              {modelStatus?.model || 'gemma-4-26b-a4b-it'}
            </span>
          </div>

          {/* Messages Container */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            {messages.map((m) => {
              const isUser = m.role === 'user';
              return (
                <div
                  key={m.id}
                  className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
                >
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 text-xs font-bold ${
                      isUser
                        ? 'bg-secondary text-white'
                        : m.isError
                        ? 'bg-rose-600 text-white'
                        : 'bg-primary text-white'
                    }`}
                  >
                    {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                  </div>

                  <div
                    className={`max-w-[85%] rounded-2xl p-4 text-xs leading-relaxed space-y-1 shadow-subtle ${
                      isUser
                        ? 'bg-primary text-white rounded-tr-none'
                        : m.isError
                        ? 'bg-rose-50 border border-rose-200 text-rose-950 rounded-tl-none'
                        : 'bg-background border border-softborder text-charcoal rounded-tl-none'
                    }`}
                  >
                    <p className="whitespace-pre-line">{m.content}</p>
                    {m.model && !m.isError && (
                      <p className="text-[9px] text-muted pt-1 border-t border-softborder font-mono">
                        Model: {m.model} · {m.poweredBy}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-muted p-2">
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                <span>Gemma 4 is analyzing spatial facts & formulating grounded guidance...</span>
              </div>
            )}
          </div>

          {/* Quick Prompt Chips */}
          <div className="p-3 bg-white border-t border-softborder flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            {quickPrompts.map((qp, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSendMessage(qp)}
                className="px-3 py-1 rounded-lg bg-sage/30 hover:bg-sage text-primary text-[11px] font-semibold whitespace-nowrap transition"
              >
                {qp}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <div className="p-4 bg-white border-t border-softborder">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Gemma 4 about wheelchair routes, curb obstacles, or detour rationale..."
                className="flex-1 text-xs px-4 py-3 rounded-xl border border-softborder focus:border-primary focus:ring-1 focus:ring-primary outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="p-3 rounded-xl bg-primary text-white hover:bg-primary-hover shadow-subtle transition disabled:opacity-40"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Right Side: Gemma 4 Capability Sandboxes (5 Cols) */}
        <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-softborder shadow-elevated flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-softborder">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-warning" />
                <h2 className="text-base font-serif font-bold text-charcoal">
                  Gemma 4 Capabilities Playground
                </h2>
              </div>
            </div>

            {/* Tab Selector */}
            <div className="flex items-center gap-1 bg-background p-1 rounded-xl border border-softborder mt-4 mb-4">
              <button
                type="button"
                onClick={() => setActiveTab('categorize')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition ${
                  activeTab === 'categorize'
                    ? 'bg-primary text-white shadow-subtle'
                    : 'text-charcoal hover:bg-sage/40'
                }`}
              >
                Categorizer
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('journey')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition ${
                  activeTab === 'journey'
                    ? 'bg-primary text-white shadow-subtle'
                    : 'text-charcoal hover:bg-sage/40'
                }`}
              >
                Journey Extract
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('mobility')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition ${
                  activeTab === 'mobility'
                    ? 'bg-primary text-white shadow-subtle'
                    : 'text-charcoal hover:bg-sage/40'
                }`}
              >
                Mobility Profiler
              </button>
            </div>

            {/* TAB 1: Barrier Categorization */}
            {activeTab === 'categorize' && (
              <div className="space-y-3">
                <p className="text-xs text-muted leading-relaxed">
                  Gemma 4 classifies unstructured natural-language reports into our 10 standard accessibility barrier categories:
                </p>

                <textarea
                  value={sampleText}
                  onChange={(e) => setSampleText(e.target.value)}
                  rows={3}
                  className="w-full text-xs p-3 rounded-xl border border-softborder focus:border-primary outline-none"
                />

                <button
                  type="button"
                  onClick={handleCategorizeTool}
                  disabled={catLoading || !sampleText.trim()}
                  className="w-full py-2.5 rounded-xl bg-secondary text-white text-xs font-bold shadow-subtle hover:bg-secondary-hover transition flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {catLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  <span>Classify with Gemma 4</span>
                </button>

                {catError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                    {catError}
                  </div>
                )}

                {catResult && (
                  <div className="p-4 rounded-xl bg-sage-light/60 border border-sage space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-primary">Category:</span>
                      <span className="px-2 py-0.5 rounded bg-primary text-white font-bold text-[10px]">
                        {catResult.category}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-primary">Severity:</span>
                      <span className="capitalize font-semibold text-barrier">
                        {catResult.severity}
                      </span>
                    </div>
                    <p className="text-muted pt-1 border-t border-sage">
                      {catResult.accessibilityImpact || catResult.suggestedTitle}
                    </p>
                    {catResult.model && (
                      <p className="text-[10px] text-muted font-mono pt-1">
                        Model: {catResult.model}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: Journey Extraction */}
            {activeTab === 'journey' && (
              <div className="space-y-3">
                <p className="text-xs text-muted leading-relaxed">
                  Gemma 4 extracts origin, destination landmarks, and avoidance constraints from spoken or written instructions:
                </p>

                <textarea
                  value={journeyQuery}
                  onChange={(e) => setJourneyQuery(e.target.value)}
                  rows={3}
                  className="w-full text-xs p-3 rounded-xl border border-softborder focus:border-primary outline-none"
                />

                <button
                  type="button"
                  onClick={handleJourneyTool}
                  disabled={journeyLoading || !journeyQuery.trim()}
                  className="w-full py-2.5 rounded-xl bg-primary text-white text-xs font-bold shadow-subtle hover:bg-primary-hover transition flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {journeyLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
                  <span>Extract Waypoints with Gemma 4</span>
                </button>

                {journeyError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                    {journeyError}
                  </div>
                )}

                {journeyResult && (
                  <div className="p-4 rounded-xl bg-sage-light/60 border border-sage space-y-2 text-xs">
                    <div>
                      <span className="font-bold text-primary">Origin:</span>
                      <p className="font-mono text-[11px] text-charcoal">{journeyResult.originQuery || 'Not detected'}</p>
                    </div>
                    <div>
                      <span className="font-bold text-primary">Destination:</span>
                      <p className="font-mono text-[11px] text-charcoal">{journeyResult.destinationQuery || 'Not detected'}</p>
                    </div>
                    {journeyResult.avoidancePreferences?.length > 0 && (
                      <div>
                        <span className="font-bold text-primary">Avoidances:</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {journeyResult.avoidancePreferences.map((av: string, i: number) => (
                            <span key={i} className="px-2 py-0.5 rounded bg-sage text-primary font-semibold text-[10px]">
                              {av}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: Mobility Requirements Profiler */}
            {activeTab === 'mobility' && (
              <div className="space-y-3">
                <p className="text-xs text-muted leading-relaxed">
                  Gemma 4 maps descriptive user requirements to one of our 6 adaptive routing profiles:
                </p>

                <textarea
                  value={mobilityQuery}
                  onChange={(e) => setMobilityQuery(e.target.value)}
                  rows={3}
                  className="w-full text-xs p-3 rounded-xl border border-softborder focus:border-primary outline-none"
                />

                <button
                  type="button"
                  onClick={handleMobilityTool}
                  disabled={mobilityLoading || !mobilityQuery.trim()}
                  className="w-full py-2.5 rounded-xl bg-secondary text-white text-xs font-bold shadow-subtle hover:bg-secondary-hover transition flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {mobilityLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4" />}
                  <span>Identify Mobility Profile</span>
                </button>

                {mobilityError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                    {mobilityError}
                  </div>
                )}

                {mobilityResult && (
                  <div className="p-4 rounded-xl bg-sage-light/60 border border-sage space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-primary">Recommended Profile:</span>
                      <span className="px-2 py-0.5 rounded bg-primary text-white font-bold text-[10px] capitalize">
                        {mobilityResult.suggestedProfile?.replace('_', ' ')}
                      </span>
                    </div>
                    {mobilityResult.explanation && (
                      <p className="text-muted pt-1 border-t border-sage">
                        {mobilityResult.explanation}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="p-3 rounded-xl bg-background border border-softborder text-[11px] text-muted space-y-1">
            <p className="font-semibold text-charcoal flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-secondary" />
              Real Inference Architecture
            </p>
            <p>
              Pedestrian routing algorithms and spatial calculations execute in the deterministic geometry engine; Gemma 4 powers natural-language reasoning, intent identification, and contextual explanations.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
