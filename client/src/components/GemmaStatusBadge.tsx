import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Server,
  Cpu,
  Activity,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Key
} from 'lucide-react';
import { aiApi } from '../services/api';
import { AiModelStatus } from '../types';

interface GemmaStatusBadgeProps {
  compact?: boolean;
  onStatusChange?: (status: AiModelStatus | null) => void;
}

export const GemmaStatusBadge: React.FC<GemmaStatusBadgeProps> = ({
  compact = false,
  onStatusChange
}) => {
  const [status, setStatus] = useState<AiModelStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);
  const [expanded, setExpanded] = useState(false);

  const fetchStatus = async (refresh = false) => {
    setLoading(true);
    try {
      const data = await aiApi.getStatus(refresh);
      setStatus(data);
      onStatusChange?.(data);
    } catch (err) {
      console.error('[GemmaStatusBadge] Error fetching status:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleTestPing = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await aiApi.testConnection();
      setTestResult(res);
      // Refresh status from cached test state
      await fetchStatus(false);
    } catch (err: any) {
      setTestResult({
        success: false,
        error: err.response?.data?.error || err.message,
        code: err.response?.data?.code || 'CONNECTION_FAILED'
      });
      await fetchStatus(false);
    } finally {
      setTesting(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  if (!status) {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-sage/20 text-muted text-xs">
        <Activity className="w-3.5 h-3.5 animate-spin" />
        <span>Probing Gemma 4 connection...</span>
      </div>
    );
  }

  const isConnected = status.connected && status.status === 'ready';
  const isUnconfigured = status.status === 'unconfigured';

  // Compact Pill Mode (e.g. for header or side panel)
  if (compact) {
    return (
      <div
        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border ${
          isConnected
            ? 'bg-emerald-50 text-emerald-800 border-emerald-200 shadow-sm'
            : isUnconfigured
            ? 'bg-amber-50 text-amber-900 border-amber-200'
            : 'bg-rose-50 text-rose-800 border-rose-200'
        }`}
        title={`Model: ${status.model} | Provider: ${status.provider} | Status: ${status.status}`}
      >
        <span
          className={`w-2 h-2 rounded-full flex-shrink-0 ${
            isConnected
              ? 'bg-emerald-500 animate-pulse'
              : isUnconfigured
              ? 'bg-amber-400'
              : 'bg-rose-500'
          }`}
        />
        <span className="font-semibold text-[11px]">
          {status.model}
        </span>
        <span className="text-[10px] uppercase font-bold opacity-80">
          {isConnected ? 'Connected' : isUnconfigured ? 'Unconfigured' : 'Disconnected'}
        </span>
      </div>
    );
  }

  // Full Detailed Status Card
  return (
    <div className="bg-white rounded-2xl border border-softborder p-4 sm:p-5 shadow-subtle space-y-4">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-softborder">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${
              isConnected
                ? 'bg-emerald-100 text-emerald-700'
                : isUnconfigured
                ? 'bg-amber-100 text-amber-800'
                : 'bg-rose-100 text-rose-700'
            }`}
          >
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-charcoal">
                Gemma 4 Genuine Model Status
              </h3>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  isConnected
                    ? 'bg-emerald-100 text-emerald-800'
                    : isUnconfigured
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isConnected
                      ? 'bg-emerald-500 animate-pulse'
                      : isUnconfigured
                      ? 'bg-amber-500'
                      : 'bg-rose-500'
                  }`}
                />
                {isConnected ? 'Connected' : isUnconfigured ? 'Unconfigured' : 'Disconnected'}
              </span>
            </div>
            <p className="text-xs text-muted">
              Live backend connection telemetry — not a simulated indicator.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fetchStatus(true)}
            disabled={loading}
            className="p-2 rounded-xl text-charcoal hover:bg-sage/30 border border-softborder transition text-xs flex items-center gap-1"
            title="Refresh status"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleTestPing}
            disabled={testing || isUnconfigured}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-subtle transition ${
              isUnconfigured
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200'
                : 'bg-primary text-white hover:bg-primary-hover'
            }`}
          >
            <Activity className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
            <span>{testing ? 'Pinging Model...' : 'Run Test Inference'}</span>
          </button>
        </div>
      </div>

      {/* Grid of Telemetry Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-3 bg-background rounded-xl border border-softborder">
          <p className="text-[10px] uppercase font-bold text-muted flex items-center gap-1">
            <Server className="w-3 h-3 text-secondary" />
            AI Provider
          </p>
          <p className="text-xs font-semibold text-charcoal mt-1">
            {status.provider}
          </p>
        </div>

        <div className="p-3 bg-background rounded-xl border border-softborder">
          <p className="text-[10px] uppercase font-bold text-muted flex items-center gap-1">
            <Cpu className="w-3 h-3 text-secondary" />
            Active Model
          </p>
          <p className="text-xs font-mono font-bold text-primary mt-1">
            {status.model}
          </p>
        </div>

        <div className="p-3 bg-background rounded-xl border border-softborder">
          <p className="text-[10px] uppercase font-bold text-muted flex items-center gap-1">
            <Activity className="w-3 h-3 text-secondary" />
            Inference Latency
          </p>
          <p className="text-xs font-semibold text-charcoal mt-1">
            {status.latencyMs !== null ? `${status.latencyMs} ms` : 'Not measured yet'}
          </p>
        </div>

        <div className="p-3 bg-background rounded-xl border border-softborder">
          <p className="text-[10px] uppercase font-bold text-muted flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-secondary" />
            Last Verification
          </p>
          <p className="text-xs text-charcoal mt-1 truncate">
            {status.lastTested ? new Date(status.lastTested).toLocaleTimeString() : 'Never'}
          </p>
        </div>
      </div>

      {/* Error or Configuration Notice */}
      {status.error && (
        <div
          className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
            isUnconfigured
              ? 'bg-amber-50/80 border-amber-200/80 text-amber-950'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2 font-bold">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>
              {isUnconfigured ? 'Gemma 4 Configuration Required' : 'Connection Failure'}
            </span>
          </div>
          <p className="text-[11px] leading-relaxed">
            {status.error}
          </p>
        </div>
      )}

      {/* Test Execution Result Display */}
      {testResult && (
        <div
          className={`p-3.5 rounded-xl border text-xs space-y-1 ${
            testResult.success
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-bold flex items-center gap-1.5">
              {testResult.success ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600" />
              )}
              {testResult.success ? 'Real Gemma 4 Inference Verified!' : 'Execution Failed'}
            </span>
            {testResult.latencyMs && (
              <span className="text-[10px] font-mono opacity-80">
                {testResult.latencyMs}ms
              </span>
            )}
          </div>
          {testResult.reply && (
            <p className="font-mono text-[11px] bg-white/70 p-2 rounded-lg border border-emerald-200 mt-1">
              "{testResult.reply}"
            </p>
          )}
          {testResult.error && (
            <p className="text-[11px] text-rose-800 mt-1">
              {testResult.error}
            </p>
          )}
        </div>
      )}

      {/* Setup Guide Collapsible Accordion */}
      <div className="pt-1">
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="text-xs text-primary font-semibold hover:underline flex items-center gap-1"
        >
          <Key className="w-3.5 h-3.5" />
          <span>How to configure Gemma 4 credentials</span>
          {expanded ? <ChevronUp className="w-3 h-3 ml-1" /> : <ChevronDown className="w-3 h-3 ml-1" />}
        </button>

        {expanded && (
          <div className="mt-3 p-4 bg-background rounded-xl border border-softborder text-xs space-y-2 text-charcoal">
            <p className="font-semibold text-charcoal">
              Two supported options for genuine Gemma 4 integration:
            </p>
            <div className="space-y-2 pt-1">
              <div className="p-2.5 bg-white rounded-lg border border-softborder">
                <span className="font-bold text-primary">Option A: Google AI Studio (Gemini API)</span>
                <p className="text-[11px] text-muted mt-0.5">
                  1. Obtain a free API key from Google AI Studio (<code className="bg-sage/40 px-1 rounded">https://aistudio.google.com</code>).
                </p>
                <p className="text-[11px] text-muted">
                  2. Open <code className="bg-sage/40 px-1 rounded">server/.env</code> and add:
                </p>
                <pre className="font-mono text-[10px] bg-gray-900 text-gray-100 p-2 rounded mt-1 overflow-x-auto">
{`GEMMA_MODEL=gemma-4-26b-a4b-it
GEMMA_API_KEY=your_google_api_key_here`}
                </pre>
              </div>

              <div className="p-2.5 bg-white rounded-lg border border-softborder">
                <span className="font-bold text-secondary">Option B: Local Gemma Inference (Ollama / vLLM)</span>
                <p className="text-[11px] text-muted mt-0.5">
                  If running locally, set the base URL in <code className="bg-sage/40 px-1 rounded">server/.env</code>:
                </p>
                <pre className="font-mono text-[10px] bg-gray-900 text-gray-100 p-2 rounded mt-1 overflow-x-auto">
{`GEMMA_MODEL=gemma-4-26b-a4b-it
GEMMA_BASE_URL=http://localhost:11434/v1`}
                </pre>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

