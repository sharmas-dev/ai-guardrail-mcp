'use client';

import { useTheme, useWidgetState, useWidgetSDK } from '@nitrostack/widgets';

interface SourceAudit {
  url: string;
  domain: string;
  trustScore: number;
  category: 'Official' | 'Reference' | 'Media' | 'Blog' | 'Social' | 'Unverified';
  explanation: string;
}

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
  sources: SourceAudit[];
  summary: string;
  query: string;
  llmResponse: string;
  llmThinking: string;
  sourceOfTruth: string;
}

export default function EvaluationResultWidget() {
  const theme = useTheme();
  const { getToolOutput } = useWidgetSDK();
  const [state, setState] = useWidgetState<{
    activeTab: 'overview' | 'claims' | 'sources' | 'comparison' | 'thinking';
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
    bg: isDark ? '#0f172a' : '#ffffff',
    cardBg: isDark ? 'rgba(30, 41, 59, 0.7)' : 'rgba(241, 245, 249, 0.8)',
    border: isDark ? '#334155' : '#cbd5e1',
    text: isDark ? '#f8fafc' : '#0f172a',
    textMuted: isDark ? '#94a3b8' : '#64748b',
    primary: '#6366f1',
    success: '#10b981',
    warning: '#f59e0b',
    danger: '#ef4444',
    shadow: isDark ? 'rgba(0, 0, 0, 0.5)' : 'rgba(0, 0, 0, 0.06)',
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
  const selectTab = (tab: 'overview' | 'claims' | 'sources' | 'comparison' | 'thinking') => {
    setState({ ...state, activeTab: tab });
  };

  // Get source trust tier color
  const getSourceTierColor = (score: number) => {
    if (score >= 90) return colors.success;
    if (score >= 75) return '#3b82f6'; // blue
    if (score >= 60) return colors.warning;
    return colors.danger;
  };

  return (
    <div style={{
      width: '100%',
      maxWidth: '640px',
      backgroundColor: colors.bg,
      borderRadius: '24px',
      border: `1px solid ${colors.border}`,
      boxShadow: `0 25px 50px -12px ${colors.shadow}`,
      color: colors.text,
      fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
      overflow: 'hidden',
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
    }}>
      {/* Premium Header */}
      <div style={{
        padding: '28px 32px',
        borderBottom: `1px solid ${colors.border}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: isDark 
          ? 'linear-gradient(to bottom, #1e293b, #0f172a)' 
          : 'linear-gradient(to bottom, #f8fafc, #ffffff)'
      }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800, letterSpacing: '-0.025em' }}>
            LLM Trust Auditor
          </h2>
          <p style={{ margin: '6px 0 0 0', fontSize: '13px', color: colors.textMuted, lineHeight: 1.4 }}>
            Query: <strong style={{ color: colors.text }}>"{data.query || 'Plan a trip to Portugal'}"</strong>
          </p>
        </div>
        <div style={{
          padding: '8px 16px',
          borderRadius: '9999px',
          backgroundColor: verdict.bg,
          color: verdict.color,
          fontSize: '12px',
          fontWeight: 800,
          border: `1px solid ${verdict.color}40`,
          letterSpacing: '0.05em'
        }}>
          {verdict.text}
        </div>
      </div>

      {/* Tabs Menu */}
      <div style={{
        display: 'flex',
        borderBottom: `1px solid ${colors.border}`,
        padding: '0 20px',
        backgroundColor: isDark ? '#0f172a' : '#f8fafc',
        gap: '4px',
        overflowX: 'auto',
        whiteSpace: 'nowrap'
      }}>
        {(['overview', 'claims', 'sources', 'comparison', 'thinking'] as const).map(tab => {
          const isActive = state?.activeTab === tab;
          let label = tab;
          if (tab === 'claims') label = `Claims (${data.claims.length})`;
          if (tab === 'sources') label = `Sources (${data.sources?.length || 0})`;
          
          return (
            <button
              key={tab}
              onClick={() => selectTab(tab)}
              style={{
                padding: '16px 18px',
                border: 'none',
                background: 'none',
                color: isActive ? colors.primary : colors.textMuted,
                borderBottom: `3px solid ${isActive ? colors.primary : 'transparent'}`,
                fontSize: '13px',
                fontWeight: isActive ? 700 : 500,
                cursor: 'pointer',
                textTransform: 'capitalize',
                transition: 'all 0.2s ease',
                outline: 'none',
                flexShrink: 0
              }}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Main Body content */}
      <div style={{ padding: '32px' }}>
        {/* Tab 1: Overview */}
        {state?.activeTab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
            
            {/* Score & Source Trust Dashboard */}
            <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr', gap: '32px', alignItems: 'center' }}>
              {/* Trust Factor circular ring */}
              <div style={{ position: 'relative', width: '140px', height: '140px' }}>
                <svg width="140" height="140" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke={isDark ? '#1e293b' : '#e2e8f0'}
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
                    style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.4, 0, 0.2, 1)' }}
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
                  <span style={{ fontSize: '36px', fontWeight: 900, color: colors.text, letterSpacing: '-0.05em' }}>
                    {data.score}%
                  </span>
                  <span style={{ fontSize: '10px', color: colors.textMuted, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Trust Factor
                  </span>
                </div>
              </div>

              {/* Stat breakdown */}
              <div style={{
                backgroundColor: colors.cardBg,
                padding: '20px 24px',
                borderRadius: '16px',
                border: `1px solid ${colors.border}`,
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                  <span style={{ color: colors.textMuted }}>Overall Grade:</span>
                  <span style={{ fontWeight: 800, color: verdict.color }}>{data.grade}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                  <span style={{ color: colors.textMuted }}>Sources Referred:</span>
                  <span style={{ fontWeight: 700 }}>{data.sources?.length || 0} sites</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                  <span style={{ color: colors.textMuted }}>Reasoning Logic:</span>
                  <span style={{ fontWeight: 700, color: colors.primary }}>{data.thinkingQuality}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                  <span style={{ color: colors.textMuted }}>Verified Facts:</span>
                  <span style={{ fontWeight: 700, color: colors.success }}>
                    {data.claims.filter(c => c.status === 'VERIFIED').length} / {data.claims.length}
                  </span>
                </div>
              </div>
            </div>

            {/* Audit Summary */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: colors.textMuted }}>
                Auditor Summary
              </h4>
              <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.6, color: colors.text }}>
                {data.summary}
              </p>
            </div>

            {/* Top Referred Source Highlight */}
            {data.sources && data.sources.length > 0 && (
              <div style={{
                padding: '16px 20px',
                borderRadius: '14px',
                border: `1px solid ${colors.border}`,
                backgroundColor: isDark ? 'rgba(99,102,241,0.06)' : 'rgba(99,102,241,0.03)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px'
              }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: colors.primary, textTransform: 'uppercase' }}>
                    Primary Trusted Source
                  </span>
                  <span style={{ fontSize: '14px', fontWeight: 700 }}>
                    {data.sources[0].domain}
                  </span>
                </div>
                <div style={{
                  padding: '4px 10px',
                  borderRadius: '6px',
                  backgroundColor: getSourceTierColor(data.sources[0].trustScore) + '15',
                  color: getSourceTierColor(data.sources[0].trustScore),
                  fontWeight: 700,
                  fontSize: '12px'
                }}>
                  {data.sources[0].trustScore}% Credibility
                </div>
              </div>
            )}

            {/* Reasoning Review */}
            <div style={{
              borderLeft: `4px solid ${colors.primary}`,
              paddingLeft: '20px',
              marginTop: '4px'
            }}>
              <h4 style={{ margin: 0, fontSize: '12px', fontWeight: 800, color: colors.primary, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Reasoning Audit Review
              </h4>
              <p style={{ margin: '8px 0 0 0', fontSize: '14px', lineHeight: 1.5, color: colors.textMuted }}>
                {data.reasoningReview}
              </p>
            </div>
          </div>
        )}

        {/* Tab 2: Claims Auditing */}
        {state?.activeTab === 'claims' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <h4 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>
              Claims Auditing Log
            </h4>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {data.claims.length === 0 ? (
                <div style={{
                  padding: '32px',
                  textAlign: 'center',
                  color: colors.textMuted,
                  fontSize: '13px'
                }}>
                  No concrete factual assertions were extracted from this response.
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
                        padding: '18px',
                        borderRadius: '14px',
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.cardBg,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                        transition: 'transform 0.2s ease'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                        <span style={{ fontSize: '12px', color: colors.textMuted, fontWeight: 600 }}>
                          ASSERTION #{idx + 1}
                        </span>
                        <span style={{
                          padding: '3px 10px',
                          borderRadius: '6px',
                          backgroundColor: statusBg,
                          color: statusColor,
                          fontSize: '11px',
                          fontWeight: 800,
                          letterSpacing: '0.025em'
                        }}>
                          {item.status}
                        </span>
                      </div>
                      
                      <div style={{ fontSize: '14px', fontWeight: 600, lineHeight: 1.5 }}>
                        "{item.claim}"
                      </div>

                      {item.sourceCitation && (
                        <div style={{
                          fontSize: '12px',
                          backgroundColor: isDark ? '#0b0f19' : '#f1f5f9',
                          padding: '10px 14px',
                          borderRadius: '8px',
                          borderLeft: `3px solid ${statusColor}`,
                          color: colors.textMuted,
                          lineHeight: 1.4
                        }}>
                          <strong>CITED GROUNDING:</strong> "{item.sourceCitation}"
                        </div>
                      )}

                      <div style={{ fontSize: '13px', color: colors.textMuted, lineHeight: 1.4 }}>
                        {item.explanation}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Sources Audited */}
        {state?.activeTab === 'sources' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <h4 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>
              Referred Source Credibility
            </h4>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {!data.sources || data.sources.length === 0 ? (
                <div style={{
                  padding: '32px',
                  textAlign: 'center',
                  color: colors.textMuted,
                  fontSize: '13px'
                }}>
                  No source links or citations were supplied in this prompt.
                </div>
              ) : (
                data.sources.map((source, idx) => {
                  const sColor = getSourceTierColor(source.trustScore);
                  return (
                    <div
                      key={idx}
                      style={{
                        padding: '18px',
                        borderRadius: '14px',
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.cardBg,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{
                            padding: '3px 8px',
                            borderRadius: '4px',
                            backgroundColor: isDark ? '#1e293b' : '#cbd5e1',
                            fontSize: '11px',
                            fontWeight: 700
                          }}>
                            {source.category}
                          </span>
                          <strong style={{ fontSize: '14px', color: colors.text }}>
                            {source.domain}
                          </strong>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '13px', fontWeight: 700, color: sColor }}>
                            {source.trustScore}% Trust
                          </span>
                          <div style={{
                            width: '40px',
                            height: '4px',
                            borderRadius: '2px',
                            backgroundColor: isDark ? '#1e293b' : '#e2e8f0',
                            overflow: 'hidden'
                          }}>
                            <div style={{
                              width: `${source.trustScore}%`,
                              height: '100%',
                              backgroundColor: sColor
                            }} />
                          </div>
                        </div>
                      </div>

                      <div style={{ fontSize: '13px', color: colors.textMuted, lineHeight: 1.4 }}>
                        {source.explanation}
                      </div>

                      <div style={{
                        fontSize: '11px',
                        color: colors.primary,
                        wordBreak: 'break-all',
                        opacity: 0.8
                      }}>
                        <a href={source.url} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>
                          🔗 {source.url}
                        </a>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Tab 4: Comparison */}
        {state?.activeTab === 'comparison' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <h4 style={{ margin: 0, fontSize: '12px', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700 }}>
                LLM Response Output
              </h4>
              <div style={{
                padding: '16px',
                borderRadius: '12px',
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.cardBg,
                fontSize: '14px',
                lineHeight: 1.6,
                whiteSpace: 'pre-wrap',
                maxHeight: '180px',
                overflowY: 'auto'
              }}>
                {data.llmResponse}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <h4 style={{ margin: 0, fontSize: '12px', color: colors.success, textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700 }}>
                Ground Truth References
              </h4>
              <div style={{
                padding: '16px',
                borderRadius: '12px',
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.cardBg,
                fontSize: '14px',
                lineHeight: 1.6,
                whiteSpace: 'pre-wrap',
                maxHeight: '180px',
                overflowY: 'auto'
              }}>
                {data.sourceOfTruth}
              </div>
            </div>
          </div>
        )}

        {/* Tab 5: Thinking trace */}
        {state?.activeTab === 'thinking' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyBetween: 'space-between', justifyContent: 'space-between' }}>
              <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>
                Reasoning Trace (Chain of Thought)
              </h4>
              <button
                onClick={() => setState({ ...state, thinkingCollapsed: !state?.thinkingCollapsed })}
                style={{
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.cardBg,
                  color: colors.text,
                  fontSize: '12px',
                  cursor: 'pointer',
                  fontWeight: 600,
                  outline: 'none',
                  transition: 'all 0.2s'
                }}
              >
                {state?.thinkingCollapsed ? 'Expand Trace' : 'Collapse'}
              </button>
            </div>

            <div style={{
              maxHeight: state?.thinkingCollapsed ? '120px' : '400px',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              overflowY: 'auto',
              borderRadius: '14px',
              border: `1px solid ${colors.border}`,
              backgroundColor: isDark ? '#020617' : '#f8fafc',
              padding: '20px',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
              fontSize: '13px',
              lineHeight: 1.6,
              color: isDark ? '#38bdf8' : '#0284c7',
              whiteSpace: 'pre-wrap'
            }}>
              {data.llmThinking || 'No thinking trace was provided by the LLM.'}
            </div>
            
            {state?.thinkingCollapsed && data.llmThinking && (
              <div style={{ fontSize: '12px', color: colors.textMuted, textAlign: 'center' }}>
                Reasoning trace is truncated. Click "Expand Trace" to view full reasoning timeline.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Premium Footer */}
      <div style={{
        padding: '18px 32px',
        borderTop: `1px solid ${colors.border}`,
        fontSize: '12px',
        color: colors.textMuted,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: isDark ? '#0f172a' : '#f8fafc'
      }}>
        <span>🛡️ Guardrail Plug Gatekeeper</span>
        <span>Theme: {theme || 'dark'}</span>
      </div>
    </div>
  );
}
