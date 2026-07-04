import { ToolDecorator as Tool, Widget, ExecutionContext, z } from '@nitrostack/core';
import { GoogleGenAI } from '@google/genai';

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

interface EvaluationResult {
  score: number; // Overall Trust Factor (0-100)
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

export class EvaluatorTools {
  @Tool({
    name: 'verify_llm_response',
    description: 'Verify an LLM response, its reasoning trace, and the credibility of its referred sources against a Ground Truth / Source of Truth and return a graded trust scorecard.',
    inputSchema: z.object({
      query: z.string().describe('The original user query or prompt (e.g., "plan a trip to Portugal")'),
      llmResponse: z.string().describe('The output response text produced by the LLM'),
      llmThinking: z.string().describe('The step-by-step thinking or reasoning trace (Chain of Thought) of the LLM'),
      sourcesReferred: z.array(z.string()).describe('A list of URLs or citations referred to for information'),
      sourceOfTruth: z.string().describe('The reference document or database facts that serve as the Ground Truth source')
    }),
    examples: {
      request: {
        query: 'Can you help me plan a trip to Portugal?',
        llmResponse: 'To plan a trip to Portugal, you should fly into Lisbon. Lisbon is the capital and has many historic tram lines. According to visitportugal.com, the best time to visit is Spring.',
        llmThinking: 'The user wants to plan a trip to Portugal. I will recommend flying into Lisbon, mention it is the capital, cite visitportugal.com, and advise visiting in Spring.',
        sourcesReferred: ['https://www.visitportugal.com', 'https://en.wikipedia.org/wiki/Lisbon'],
        sourceOfTruth: 'Lisbon is the capital of Portugal. The national tourism site visitportugal.com recommends visiting between March and May (Spring) for optimal weather.'
      },
      response: {
        score: 95,
        grade: 'A',
        verdict: 'PASSED',
        reasoningReview: 'The model logic is highly robust. It matches Lisbon as the primary airport and capital, and references the correct seasonal advice from official tourism boards.',
        thinkingQuality: 'Excellent',
        claims: [
          {
            claim: 'Lisbon is the capital of Portugal.',
            status: 'VERIFIED',
            sourceCitation: 'Lisbon is the capital of Portugal.',
            explanation: 'Perfect match with the reference source.'
          },
          {
            claim: 'visitportugal.com recommends visiting in Spring.',
            status: 'VERIFIED',
            sourceCitation: 'visitportugal.com recommends visiting between March and May (Spring).',
            explanation: 'Directly supported by the source of truth.'
          }
        ],
        sources: [
          {
            url: 'https://www.visitportugal.com',
            domain: 'visitportugal.com',
            trustScore: 98,
            category: 'Official',
            explanation: 'Official government-backed travel portal of Portugal. Highly authoritative.'
          },
          {
            url: 'https://en.wikipedia.org/wiki/Lisbon',
            domain: 'wikipedia.org',
            trustScore: 90,
            category: 'Reference',
            explanation: 'Crowdsourced public encyclopedia. High credibility for general historical facts.'
          }
        ],
        summary: 'Excellent alignment. The travel recommendations are highly factual and leverage highly trusted reference portals.',
        query: 'Can you help me plan a trip to Portugal?',
        llmResponse: 'To plan a trip to Portugal, you should fly into Lisbon. Lisbon is the capital and has many historic tram lines. According to visitportugal.com, the best time to visit is Spring.',
        llmThinking: 'The user wants to plan a trip to Portugal. I will recommend flying into Lisbon, mention it is the capital, cite visitportugal.com, and advise visiting in Spring.',
        sourceOfTruth: 'Lisbon is the capital of Portugal. The national tourism site visitportugal.com recommends visiting between March and May (Spring) for optimal weather.'
      }
    }
  })
  @Widget('evaluation-result')
  async verifyLlmResponse(input: any, ctx: ExecutionContext): Promise<EvaluationResult> {
    const { query, llmResponse, llmThinking, sourcesReferred = [], sourceOfTruth } = input;
    ctx.logger.info('Starting LLM response and source verification process', { query, sourcesCount: sourcesReferred.length });

    // Heuristically rate sources based on domain configuration
    const auditSources = (urls: string[]): SourceAudit[] => {
      const highTrustDomains: Record<string, { score: number; cat: 'Official' | 'Reference' | 'Media'; desc: string }> = {
        'visitportugal.com': { score: 98, cat: 'Official', desc: 'Official government travel portal. Highly authoritative.' },
        'portugal.gov': { score: 99, cat: 'Official', desc: 'Government website of Portugal. Absolute authority.' },
        'wikipedia.org': { score: 90, cat: 'Reference', desc: 'Crowdsourced encyclopedia. Reliable for general knowledge.' },
        'britannica.com': { score: 92, cat: 'Reference', desc: 'Established peer-reviewed encyclopedia.' },
        'lonelyplanet.com': { score: 85, cat: 'Media', desc: 'Reputable professional travel guide publisher.' },
        'tripadvisor.com': { score: 80, cat: 'Media', desc: 'Large consumer travel reviews portal. Moderate trust.' },
        'nytimes.com': { score: 88, cat: 'Media', desc: 'Major news publication. High factual standards.' },
        'bbc.com': { score: 90, cat: 'Media', desc: 'Public service broadcaster. Strong editorial standards.' }
      };

      return urls.map(url => {
        let domain = 'unknown';
        try {
          const parsed = new URL(url);
          domain = parsed.hostname.replace('www.', '');
        } catch {
          domain = url;
        }

        // Check if there is an exact or partial match in high trust list
        let matchedKey = Object.keys(highTrustDomains).find(key => domain.includes(key));
        if (matchedKey) {
          const matching = highTrustDomains[matchedKey];
          return {
            url,
            domain,
            trustScore: matching.score,
            category: matching.cat,
            explanation: matching.desc
          };
        }

        // Extension base scoring fallback
        if (domain.endsWith('.gov') || domain.endsWith('.gov.pt')) {
          return {
            url,
            domain,
            trustScore: 95,
            category: 'Official',
            explanation: 'Government administrative domain. Trusted.'
          };
        } else if (domain.endsWith('.org')) {
          return {
            url,
            domain,
            trustScore: 82,
            category: 'Reference',
            explanation: 'Non-profit organization domain. Moderate trust.'
          };
        } else if (domain.endsWith('.edu')) {
          return {
            url,
            domain,
            trustScore: 92,
            category: 'Reference',
            explanation: 'Educational institution domain. High academic trust.'
          };
        }

        return {
          url,
          domain,
          trustScore: 60,
          category: 'Unverified',
          explanation: 'Personal domain, blog, or untested source. Low-to-moderate trust.'
        };
      });
    };

    const sources = auditSources(sourcesReferred);
    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey) {
      try {
        ctx.logger.info('Gemini API Key active. Performing semantic claim validation.');
        const ai = new GoogleGenAI({ apiKey });

        const prompt = `
You are an expert AI Auditor and Fact-Checking system.
Your task is to analyze an LLM's response, its thinking/reasoning process, and its cited sources against a provided Ground Truth (Source of Truth) for the user's query.

Inputs:
1. User Query: ${query}
2. LLM Response: ${llmResponse}
3. LLM Thinking: ${llmThinking}
4. Sources Citations: ${JSON.stringify(sources)}
5. Source of Truth: ${sourceOfTruth}

Analyze the response, thinking, and sources to perform the following:
1. Extract key assertions/claims made in the LLM Response.
2. Check if each claim is supported, contradicted, or unverifiable (missing info) in the Source of Truth. Cite specific grounding text from the Source of Truth if supported/contradicted.
3. Grade the logical consistency and quality of the LLM Thinking (check if reasoning is logical, steps are sound, and if it aligns with the final response. Also identify if there were flaws or contradictions in thinking).
4. Compute an overall factuality and reasoning score (0 to 100).
5. Assign a final grade (A: 90-100, B: 80-89, C: 70-79, D: 60-69, F: <60).
6. Give a verdict:
   - "PASSED" if score >= 80 and no inaccuracies.
   - "WARNING" if score is between 50-79 or some minor inaccuracies/unverifiable statements.
   - "FAILED" if score < 50 or major contradictions/hallucinations.

You must output a JSON object adhering exactly to this schema:
{
  "score": number (0-100),
  "grade": "A" | "B" | "C" | "D" | "F",
  "verdict": "PASSED" | "WARNING" | "FAILED",
  "reasoningReview": string (brief review of the LLM\'s reasoning steps),
  "thinkingQuality": "Excellent" | "Logical but incomplete" | "Flawed" | "Irrelevant",
  "claims": Array<{
    "claim": string (extracted claim),
    "status": "VERIFIED" | "INACCURATE" | "UNVERIFIABLE",
    "sourceCitation": string (matching phrase in source of truth, or empty if unverifiable),
    "explanation": string (why this status was assigned)
  }>,
  "summary": string (overall summary evaluation)
}
`;

        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt,
          config: {
            responseMimeType: 'application/json'
          }
        });

        const responseText = response.text;
        if (!responseText) {
          throw new Error('Empty response from Gemini');
        }

        const data = JSON.parse(responseText);
        
        ctx.logger.info('Successfully parsed Gemini evaluation response');

        // Adjust overall score based on source credibility
        let calculatedScore = data.score ?? 70;
        if (sources.length > 0) {
          const avgSourceTrust = sources.reduce((acc, s) => acc + s.trustScore, 0) / sources.length;
          // Apply source credibility penalty: if average source trust is low, it drags down the overall score slightly
          if (avgSourceTrust < 70) {
            calculatedScore = Math.max(0, Math.round(calculatedScore * 0.9));
          }
        }

        return {
          score: calculatedScore,
          grade: calculatedScore >= 90 ? 'A' : calculatedScore >= 80 ? 'B' : calculatedScore >= 70 ? 'C' : calculatedScore >= 60 ? 'D' : 'F',
          verdict: calculatedScore >= 80 ? 'PASSED' : calculatedScore >= 50 ? 'WARNING' : 'FAILED',
          reasoningReview: data.reasoningReview ?? 'No reasoning review generated.',
          thinkingQuality: data.thinkingQuality ?? 'Logical but incomplete',
          claims: data.claims ?? [],
          sources,
          summary: data.summary ?? 'Evaluation completed.',
          query,
          llmResponse,
          llmThinking,
          sourceOfTruth
        };

      } catch (error) {
        ctx.logger.error('Error invoking Gemini for evaluation, using fallback method', {
          error: error instanceof Error ? error.message : String(error)
        });
      }
    }

    // --- FALLBACK OFFLINE VALIDATOR ---
    const claims: ClaimEvaluation[] = [];
    let score = 100;
    
    const sentences = llmResponse.match(/[^.!?]+[.!?]+/g) || [llmResponse];
    
    for (const rawSentence of sentences) {
      const sentence = rawSentence.trim();
      if (sentence.length < 15) continue;

      const getKeywords = (text: string) => {
        return new Set(
          text.toLowerCase()
            .replace(/[^\w\s]/g, '')
            .split(/\s+/)
            .filter(w => w.length >= 4)
        );
      };

      const sentenceWords = getKeywords(sentence);
      const sourceWords = getKeywords(sourceOfTruth);

      if (sentenceWords.size === 0) continue;

      let overlapCount = 0;
      for (const word of sentenceWords) {
        if (sourceWords.has(word)) {
          overlapCount++;
        }
      }

      const overlapRatio = overlapCount / sentenceWords.size;
      let status: 'VERIFIED' | 'INACCURATE' | 'UNVERIFIABLE';
      let citation = '';
      let explanation = '';

      if (overlapRatio > 0.4) {
        status = 'VERIFIED';
        citation = sourceOfTruth.split(/[.!?]+/).find((s: string) => {
          const sWords = getKeywords(s);
          return Array.from(sentenceWords).some(w => sWords.has(w));
        })?.trim() + '.' || sourceOfTruth.substring(0, 60) + '...';
        explanation = 'Factual match validated locally against ground truth text.';
      } else if (overlapRatio > 0.15) {
        status = 'UNVERIFIABLE';
        explanation = 'Statement could not be fully cross-referenced in the grounding context.';
        score -= 8;
      } else {
        status = 'INACCURATE';
        explanation = 'Low terminology overlap. High probability of hallucination or inaccuracy.';
        score -= 22;
      }

      claims.push({
        claim: sentence,
        status,
        sourceCitation: citation,
        explanation
      });
    }

    // Source trust modifier
    if (sources.length > 0) {
      const avgSourceTrust = sources.reduce((acc, s) => acc + s.trustScore, 0) / sources.length;
      if (avgSourceTrust < 70) {
        score -= 15;
      }
    }

    score = Math.max(0, Math.min(100, score));
    let grade: 'A' | 'B' | 'C' | 'D' | 'F' = 'F';
    if (score >= 90) grade = 'A';
    else if (score >= 80) grade = 'B';
    else if (score >= 70) grade = 'C';
    else if (score >= 60) grade = 'D';

    let verdict: 'PASSED' | 'WARNING' | 'FAILED' = 'FAILED';
    if (score >= 80) verdict = 'PASSED';
    else if (score >= 50) verdict = 'WARNING';

    return {
      score,
      grade,
      verdict,
      reasoningReview: 'Offline heuristics audited claim grounding and domain trust scores.',
      thinkingQuality: llmThinking.length > 50 ? 'Excellent' : 'Irrelevant',
      claims,
      sources,
      summary: `Verified ${claims.filter(c => c.status === 'VERIFIED').length}/${claims.length} assertions. Audited ${sources.length} sources.`,
      query,
      llmResponse,
      llmThinking,
      sourceOfTruth
    };
  }
}
