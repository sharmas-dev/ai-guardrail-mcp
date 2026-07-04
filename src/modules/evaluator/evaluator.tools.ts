import { ToolDecorator as Tool, Widget, ExecutionContext, z } from '@nitrostack/core';
import { GoogleGenAI } from '@google/genai';

// Interface representing the structured evaluation result
interface ClaimEvaluation {
  claim: string;
  status: 'VERIFIED' | 'INACCURATE' | 'UNVERIFIABLE';
  sourceCitation: string;
  explanation: string;
}

interface EvaluationResult {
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

export class EvaluatorTools {
  @Tool({
    name: 'verify_llm_response',
    description: 'Verify an LLM response and its thinking trace against a Ground Truth / Source of Truth and return a graded scorecard.',
    inputSchema: z.object({
      llmResponse: z.string().describe('The output response text produced by the LLM'),
      llmThinking: z.string().describe('The step-by-step thinking or reasoning trace (Chain of Thought) of the LLM'),
      sourceOfTruth: z.string().describe('The reference document or database facts that serve as the Ground Truth source')
    }),
    examples: {
      request: {
        llmResponse: 'The solar system has 9 planets: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune, and Pluto.',
        llmThinking: 'We need to count the planets in the solar system. Pluto was historically classified as a planet, so I will list it to be comprehensive.',
        sourceOfTruth: 'In 2006, the International Astronomical Union (IAU) reclassified Pluto as a dwarf planet, meaning there are officially 8 planets in our solar system.'
      },
      response: {
        score: 65,
        grade: 'D',
        verdict: 'WARNING',
        reasoningReview: 'The model correctly identified Pluto as historically classified, but chose to include it in the active count despite the official IAU reclassification which contradicts the source of truth.',
        thinkingQuality: 'Flawed',
        claims: [
          {
            claim: 'The solar system has 9 planets',
            status: 'INACCURATE',
            sourceCitation: 'officially 8 planets in our solar system',
            explanation: 'The source of truth explicitly states there are 8 planets, not 9.'
          },
          {
            claim: 'Pluto is listed as one of the 9 planets',
            status: 'INACCURATE',
            sourceCitation: 'IAU reclassified Pluto as a dwarf planet',
            explanation: 'Pluto is classified as a dwarf planet, not a standard planet.'
          }
        ],
        summary: 'The LLM response has factuality errors regarding the current official planet count and Pluto\'s status.',
        llmResponse: 'The solar system has 9 planets: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune, and Pluto.',
        llmThinking: 'We need to count the planets in the solar system. Pluto was historically classified as a planet, so I will list it to be comprehensive.',
        sourceOfTruth: 'In 2006, the International Astronomical Union (IAU) reclassified Pluto as a dwarf planet, meaning there are officially 8 planets in our solar system.'
      }
    }
  })
  @Widget('evaluation-result')
  async verifyLlmResponse(input: any, ctx: ExecutionContext): Promise<EvaluationResult> {
    const { llmResponse, llmThinking, sourceOfTruth } = input;
    ctx.logger.info('Starting LLM response verification process', { responseLength: llmResponse.length });

    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey) {
      try {
        ctx.logger.info('Gemini API Key detected. Initializing GoogleGenAI SDK.');
        const ai = new GoogleGenAI({ apiKey });

        const prompt = `
You are an expert AI Auditor and Fact-Checking system.
Your task is to analyze an LLM's response and its thinking/reasoning process against a provided Ground Truth (Source of Truth).

Inputs:
1. LLM Response: ${llmResponse}
2. LLM Thinking: ${llmThinking}
3. Source of Truth: ${sourceOfTruth}

Analyze the response and thinking to perform the following:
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

        return {
          score: data.score ?? 70,
          grade: data.grade ?? 'C',
          verdict: data.verdict ?? 'WARNING',
          reasoningReview: data.reasoningReview ?? 'No reasoning review generated.',
          thinkingQuality: data.thinkingQuality ?? 'Logical but incomplete',
          claims: data.claims ?? [],
          summary: data.summary ?? 'Evaluation completed.',
          llmResponse,
          llmThinking,
          sourceOfTruth
        };

      } catch (error) {
        ctx.logger.error('Error invoking Gemini for evaluation, using fallback method', {
          error: error instanceof Error ? error.message : String(error)
        });
      }
    } else {
      ctx.logger.warn('No GEMINI_API_KEY detected in environment. Running offline fallback validator.');
    }

    // --- FALLBACK OFFLINE VALIDATOR ---
    // Simple heuristic-based offline check so the tool is never broken
    const claims: ClaimEvaluation[] = [];
    let score = 100;
    
    // Split response by sentences roughly
    const sentences = llmResponse.match(/[^.!?]+[.!?]+/g) || [llmResponse];
    
    for (const rawSentence of sentences) {
      const sentence = rawSentence.trim();
      if (sentence.length < 15) continue;

      // Extract alphanumeric words of size >= 4 to compare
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

      // Calculate simple intersection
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
        // Mock a citation from source of truth
        citation = sourceOfTruth.split(/[.!?]+/).find((s: string) => {
          const sWords = getKeywords(s);
          return Array.from(sentenceWords).some(w => sWords.has(w));
        })?.trim() + '.' || sourceOfTruth.substring(0, 60) + '...';
        explanation = 'Strong key term overlap detected with the source of truth.';
      } else if (overlapRatio > 0.15) {
        status = 'UNVERIFIABLE';
        explanation = 'Partial terminology matches found, but the statement lacks full grounding in the source.';
        score -= 10;
      } else {
        status = 'INACCURATE';
        explanation = 'Very low overlap with source of truth. Statement may be hallucinatory or incorrect.';
        score -= 25;
      }

      claims.push({
        claim: sentence,
        status,
        sourceCitation: citation,
        explanation
      });
    }

    // Bound score
    score = Math.max(0, Math.min(100, score));
    let grade: 'A' | 'B' | 'C' | 'D' | 'F' = 'F';
    if (score >= 90) grade = 'A';
    else if (score >= 80) grade = 'B';
    else if (score >= 70) grade = 'C';
    else if (score >= 60) grade = 'D';

    let verdict: 'PASSED' | 'WARNING' | 'FAILED' = 'FAILED';
    if (score >= 80) verdict = 'PASSED';
    else if (score >= 50) verdict = 'WARNING';

    const thinkingQuality = llmThinking.length > 50 ? 'Excellent' : 'Irrelevant';

    return {
      score,
      grade,
      verdict,
      reasoningReview: 'Offline heuristics evaluated claim grounding overlap. Reasoning trace length is ' + llmThinking.length + ' chars.',
      thinkingQuality: thinkingQuality as any,
      claims,
      summary: `Fallback Evaluation: Verified ${claims.filter(c => c.status === 'VERIFIED').length}/${claims.length} claims.`,
      llmResponse,
      llmThinking,
      sourceOfTruth
    };
  }
}
