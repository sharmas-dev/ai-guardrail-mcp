'use client';

import { useTheme, useWidgetState, useWidgetSDK } from '@nitrostack/widgets';

interface ClaimEvaluation {
  claim: string;
  status: 'VERIFIED' | 'INACCURATE' | 'UNVERIFIABLE';
  sourceCitation: string;
  explanation: string;
}

interface EvaluationData {
  score: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  verdict: 'PASSED' | 'WARNING' | 'FAILED';
  reasoningReview: string;
  thinkingQuality: 'Excellent' | 'Logical but incomplete' | 'Flawed' | 'Irrelevant';
  claims: ClaimEvaluation[];
  summary: string;
  llmResponse: string;
  llmThinking: string;
  sourceOfTruth: string;
}

export default function EvaluationResultWidget() {
  const theme = useTheme();
  const { getToolOutput } = useWidgetSDK();
  const [state, setState] = useWidgetState<{
    activeTab: 'overview' | 'claims' | 'comparison' | 'thinking';
    thinkingCollapsed: boolean;
  }>(() => ({
    activeTab: 'overview',
    thinkingCollapsed: true
  }));

  const data = getToolOutput<EvaluationData>();

  if (!data) {
    return (
      <div style={{
        padding: '32px',
        textAlign: 'center',
        color: theme === 'dark' ? '#f3f4f6' : '#1f2937',
        fontFamily: 'Inter, sans-serif'
      }}>
        <div className="animate-pulse" style={{ fontSize: '16px', fontWeight: 500 }}>
          Retrieving LLM evaluation scorecard...
        </div>
      </div>
    );
  }

  const isDark = theme === 'dark';
  
  // Theme styling overrides
  const colors = {
    bg: isDark ? '#111827' : '#ffffff',
    cardBg: isDark ? 'rgba(31, 41, 55, 0.6)' : 'rgba(243, 244, 246, 0.8)',
    border: isDark ? '#374151' : '#e5e7eb',
    text: isDark ? '#f9fafb' : '#111827',
    textMuted: isDark ? '#9ca3af' : '#4b5563',
    primary: '#6366f1',
    success: '#10b981',
    warning: '#f59e0b',
    danger: '#ef4444',
    shadow: isDark ? 'rgba(0, 0, 0, 0.4)' : 'rgba(0, 0, 0, 0.05)',
  };

  // Verdict Color Logic
  const getVerdictDetails = (verdict: 'PASSED' | 'WARNING' | 'FAILED') => {
    switch (verdict) {
      case 'PASSED':
        return { color: colors.success, bg: 'rgba(16, 185, 129, 0.15)', text: 'PASSED' };
      case 'WARNING':
        return { color: colors.warning, bg: 'rgba(245, 158, 11, 0.15)', text: 'FLAGGED' };
      case 'FAILED':
        return { color: colors.danger, bg: 'rgba(239, 68, 68, 0.15)', text: 'FAILED' };
    }
  };

  const verdict = getVerdictDetails(data.verdict);

  // Tab switching handler
  const selectTab = (tab: 'overview' | 'claims' | 'comparison' | 'thinking') => {
    setState({ ...state, activeTab: tab });
  };

  return (
    <div style={{
      width: '100%',
      maxWidth: '640px',
      backgroundColor: colors.bg,
      borderRadius: '20px',
      border: `1px solid ${colors.border}`,
      boxShadow: `0 20px 40px ${colors.shadow}`,
      color: colors.text,
      fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
      overflow: 'hidden',
      transition: 'all 0.3s ease'
    }}>
      {/* Premium Header */}
      <div style={{
        padding: '24px 28px',
        borderBottom: `1px solid ${colors.border}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: isDark 
          ? 'linear-gradient(to bottom, #1f2937, #111827)' 
          : 'linear-gradient(to bottom, #f9fafb, #ffffff)'
      }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700, letterSpacing: '-0.025em' }}>
            LLM Guardrail Auditor
          </h2>
          <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: colors.textMuted }}>
            Real-time factuality & reasoning assessment
          </p>
        </div>
        <div style={{
          padding: '6px 14px',
          borderRadius: '9999px',
          backgroundColor: verdict.bg,
          color: verdict.color,
          fontSize: '12px',
          fontWeight: 700,
          border: `1px solid ${verdict.color}30`,
          letterSpacing: '0.05em'
        }}>
          {verdict.text}
        </div>
      </div>

      {/* Tabs */}
      <div style={{
        display: 'flex',
        borderBottom: `1px solid ${colors.border}`,
        padding: '0 16px',
        backgroundColor: isDark ? '#111827' : '#f9fafb',
        gap: '4px'
      }}>
        {(['overview', 'claims', 'comparison', 'thinking'] as const).map(tab => {
          const isActive = state?.activeTab === tab;
          return (
            <button
              key={tab}
              onClick={() => selectTab(tab)}
              style={{
                padding: '14px 16px',
                border: 'none',
                background: 'none',
                color: isActive ? colors.primary : colors.textMuted,
                borderBottom: `2px solid ${isActive ? colors.primary : 'transparent'}`,
                fontSize: '13px',
                fontWeight: isActive ? 600 : 500,
                cursor: 'pointer',
                textTransform: 'capitalize',
                transition: 'all 0.2s ease',
                outline: 'none'
              }}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* Main Body */}
      <div style={{ padding: '28px' }}>
        {/* Tab 1: Overview */}
        {state?.activeTab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Score and Core Metrics Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr', gap: '24px', alignItems: 'center' }}>
              {/* Animated Circular Gauge */}
              <div style={{ position: 'relative', width: '130px', height: '130px' }}>
                <svg width="130" height="130" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke={isDark ? '#374151' : '#e5e7eb'}
                    strokeWidth="10"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke={verdict.color}
                    strokeWidth="10"
                    strokeDasharray="251.2"
                    strokeDashoffset={251.2 - (251.2 * data.score) / 100}
                    strokeLinecap="round"
                    transform="rotate(-90 50 50)"
                    style={{ transition: 'stroke-dashoffset 1s cubic-bezier(0.4, 0, 0.2, 1)' }}
                  />
                </svg>
                <div style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <span style={{ fontSize: '32px', fontWeight: 800, color: colors.text, letterSpacing: '-0.05em' }}>
                    {data.score}
                  </span>
                  <span style={{ fontSize: '11px', color: colors.textMuted, fontWeight: 600, textTransform: 'uppercase' }}>
                    Score (Grade {data.grade})
                  </span>
                </div>
              </div>

              {/* Detailed Breakdown Card */}
              <div style={{
                backgroundColor: colors.cardBg,
                padding: '20px',
                borderRadius: '16px',
                border: `1px solid ${colors.border}`,
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                  <span style={{ color: colors.textMuted }}>Reasoning Path:</span>
                  <span style={{ fontWeight: 600, color: data.thinkingQuality === 'Excellent' ? colors.success : colors.warning }}>
                    {data.thinkingQuality}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                  <span style={{ color: colors.textMuted }}>Total Claims Evaluated:</span>
                  <span style={{ fontWeight: 600 }}>{data.claims.length}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                  <span style={{ color: colors.textMuted }}>Accuracy Rate:</span>
                  <span style={{ fontWeight: 600, color: colors.success }}>
                    {data.claims.length > 0 
                      ? Math.round((data.claims.filter(c => c.status === 'VERIFIED').length / data.claims.length) * 100)
                      : 100}%
                  </span>
                </div>
              </div>
            </div>

            {/* Overall Verdict & Summary */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: colors.text }}>
                Auditor Summary
              </h4>
              <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5, color: colors.textMuted }}>
                {data.summary}
              </p>
            </div>

            {/* Reasoning Review */}
            <div style={{
              borderLeft: `3px solid ${colors.primary}`,
              paddingLeft: '16px',
              margin: '8px 0'
            }}>
              <h4 style={{ margin: 0, fontSize: '13px', fontWeight: 600, color: colors.primary, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Reasoning Audit
              </h4>
              <p style={{ margin: '6px 0 0 0', fontSize: '14px', lineHeight: 1.5, color: colors.textMuted }}>
                {data.reasoningReview}
              </p>
            </div>
          </div>
        )}

        {/* Tab 2: Claims Auditing */}
        {state?.activeTab === 'claims' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 600 }}>
              Factuality Breakdown ({data.claims.length} Extracted Claims)
            </h4>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {data.claims.length === 0 ? (
                <div style={{
                  padding: '24px',
                  textAlign: 'center',
                  color: colors.textMuted,
                  fontSize: '13px'
                }}>
                  No concrete claims extracted from LLM response.
                </div>
              ) : (
                data.claims.map((item, idx) => {
                  let statusColor = colors.success;
                  let statusBg = 'rgba(16, 185, 129, 0.08)';
                  if (item.status === 'INACCURATE') {
                    statusColor = colors.danger;
                    statusBg = 'rgba(239, 68, 68, 0.08)';
                  } else if (item.status === 'UNVERIFIABLE') {
                    statusColor = colors.warning;
                    statusBg = 'rgba(245, 158, 11, 0.08)';
                  }

                  return (
                    <div
                      key={idx}
                      style={{
                        padding: '16px',
                        borderRadius: '12px',
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.cardBg,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                        <span style={{ fontSize: '13px', color: colors.textMuted, fontWeight: 500 }}>
                          Claim #{idx + 1}
                        </span>
                        <span style={{
                          padding: '2px 8px',
                          borderRadius: '4px',
                          backgroundColor: statusBg,
                          color: statusColor,
                          fontSize: '11px',
                          fontWeight: 700
                        }}>
                          {item.status}
                        </span>
                      </div>
                      
                      <div style={{ fontSize: '14px', fontWeight: 500, lineHeight: 1.4 }}>
                        "{item.claim}"
                      </div>

                      {item.sourceCitation && (
                        <div style={{
                          fontSize: '12px',
                          backgroundColor: isDark ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.6)',
                          padding: '8px 12px',
                          borderRadius: '6px',
                          borderLeft: `2px solid ${statusColor}`,
                          color: colors.textMuted
                        }}>
                          <strong>CITED GROUNDING:</strong> "{item.sourceCitation}"
                        </div>
                      )}

                      <div style={{ fontSize: '13px', color: colors.textMuted, fontStyle: 'italic' }}>
                        {item.explanation}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Comparison */}
        {state?.activeTab === 'comparison' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <h4 style={{ margin: 0, fontSize: '13px', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                LLM Response Output
              </h4>
              <div style={{
                padding: '16px',
                borderRadius: '12px',
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.cardBg,
                fontSize: '14px',
                lineHeight: 1.5,
                whiteSpace: 'pre-wrap'
              }}>
                {data.llmResponse}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <h4 style={{ margin: 0, fontSize: '13px', color: colors.success, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Ground Truth (Source of Truth)
              </h4>
              <div style={{
                padding: '16px',
                borderRadius: '12px',
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.cardBg,
                fontSize: '14px',
                lineHeight: 1.5,
                whiteSpace: 'pre-wrap'
              }}>
                {data.sourceOfTruth}
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Thinking Chain */}
        {state?.activeTab === 'thinking' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 600 }}>
                LLM Thinking / Chain of Thought
              </h4>
              <button
                onClick={() => setState({ ...state, thinkingCollapsed: !state?.thinkingCollapsed })}
                style={{
                  padding: '4px 10px',
                  borderRadius: '6px',
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.cardBg,
                  color: colors.text,
                  fontSize: '12px',
                  cursor: 'pointer',
                  outline: 'none'
                }}
              >
                {state?.thinkingCollapsed ? 'Expand Trace' : 'Collapse'}
              </button>
            </div>

            <div style={{
              maxHeight: state?.thinkingCollapsed ? '120px' : '400px',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              overflowY: 'auto',
              borderRadius: '12px',
              border: `1px solid ${colors.border}`,
              backgroundColor: isDark ? '#0b0f19' : '#f3f4f6',
              padding: '16px',
              fontFamily: 'SFMono-Regular, Consolas, Monaco, monospace',
              fontSize: '13px',
              lineHeight: 1.6,
              color: isDark ? '#38bdf8' : '#0369a1',
              whiteSpace: 'pre-wrap'
            }}>
              {data.llmThinking || 'No thinking trace was provided by the LLM.'}
            </div>
            
            {state?.thinkingCollapsed && data.llmThinking && (
              <div style={{ fontSize: '12px', color: colors.textMuted, textAlign: 'center' }}>
                Reasoning trace is truncated. Click "Expand Trace" to view the full details.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Premium Footer */}
      <div style={{
        padding: '16px 28px',
        borderTop: `1px solid ${colors.border}`,
        fontSize: '12px',
        color: colors.textMuted,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: isDark ? '#111827' : '#f9fafb'
      }}>
        <span>🛡️ Guardrail Plug Gatekeeper</span>
        <span>Theme: {theme || 'dark'}</span>
      </div>
    </div>
  );
}
