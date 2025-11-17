import { z } from 'zod';
import { createCompletenessScorer } from '@mastra/evals/scorers/code';
import { createScorer } from '@mastra/core/scores';

// ========================================
// DATA ACCURACY SCORER
// ========================================
// Evaluates if calculations (totals, discounts, taxes) are mathematically correct

export const dataAccuracyScorer = createScorer({
  name: 'Data Accuracy',
  description:
    'Verifies that pricing calculations, discounts, taxes, and totals in purchase orders are mathematically correct',
  type: 'agent',
  judge: {
    model: 'anthropic/claude-sonnet-4-5-20250929',
    instructions:
      'You are an expert financial auditor. Your task is to verify that all calculations in sales orders are accurate. ' +
      'Check that: 1) Line totals = unit price × quantity × (1 - discount%), ' +
      '2) Subtotal = sum of all line totals, ' +
      '3) Tax calculations are correct, ' +
      '4) Final total = subtotal + tax + shipping. ' +
      'Return only the structured JSON matching the provided schema.',
  },
})
  .preprocess(({ run }) => {
    const assistantText = (run.output?.[0]?.content as string) || '';
    const toolCalls = run.output?.[0]?.toolCalls || [];
    
    // Extract order data from tool calls
    let orderData = null;
    for (const toolCall of toolCalls) {
      if (toolCall.toolName === 'createPurchaseOrderTool' || toolCall.toolName === 'create-purchase-order') {
        orderData = toolCall.result;
        break;
      }
    }

    return {
      assistantText,
      orderData,
      hasOrderData: !!orderData,
    };
  })
  .analyze({
    description: 'Extract and validate numerical calculations from order data',
    outputSchema: z.object({
      hasCalculations: z.boolean(),
      calculationsCorrect: z.boolean(),
      errors: z.array(z.string()),
      confidence: z.number().min(0).max(1),
      explanation: z.string(),
    }),
    createPrompt: ({ results }) => {
      const { orderData, hasOrderData, assistantText } = results.preprocessStepResult;

      if (!hasOrderData) {
        return `
No order data found in this interaction. Respond with:
{
  "hasCalculations": false,
  "calculationsCorrect": true,
  "errors": [],
  "confidence": 1,
  "explanation": "No calculations to verify in this interaction."
}
`;
      }

      return `
You are auditing a purchase order for mathematical accuracy.

Order Data:
${JSON.stringify(orderData, null, 2)}

Tasks:
1. Verify line item calculations: line_total = unit_price × quantity × (1 - discount_percent/100)
2. Verify subtotal = sum of all line totals
3. Verify discount_amount = subtotal × discount_percent / 100
4. Verify tax_amount calculation (approximately 9% of subtotal after discount)
5. Verify total = subtotal - discount_amount + tax_amount + shipping_cost

Check for any mathematical errors or inconsistencies.

Return JSON with:
{
  "hasCalculations": boolean,
  "calculationsCorrect": boolean,
  "errors": string[],  // List any calculation errors found
  "confidence": number,  // 0-1, your confidence in the assessment
  "explanation": string  // Brief explanation of findings
}
`;
    },
  })
  .generateScore(({ results }) => {
    const r = (results as any)?.analyzeStepResult || {};
    
    if (!r.hasCalculations) return 1; // Not applicable, full credit
    
    if (r.calculationsCorrect) {
      return Math.max(0.8, r.confidence ?? 1); // High score for correct calculations
    }
    
    // Penalize based on number of errors
    const errorPenalty = Math.min(0.5, (r.errors?.length || 1) * 0.15);
    return Math.max(0, 0.5 - errorPenalty);
  })
  .generateReason(({ results, score }) => {
    const r = (results as any)?.analyzeStepResult || {};
    
    if (!r.hasCalculations) {
      return 'No calculations to verify in this interaction. Score: 1.0';
    }
    
    if (r.calculationsCorrect) {
      return `Data accuracy verified: All calculations are correct. Score: ${score}. ${r.explanation}`;
    }
    
    return `Data accuracy issues found: ${r.errors?.join(', ')}. Score: ${score}. ${r.explanation}`;
  });

// ========================================
// COMPLETENESS SCORER
// ========================================
// Built-in scorer that checks if responses contain all required information

export const completenessScorer = createCompletenessScorer();

// ========================================
// CUSTOMER SERVICE SCORER
// ========================================
// LLM-judged scorer that evaluates professional tone, helpfulness, and clarity

export const customerServiceScorer = createScorer({
  name: 'Customer Service Quality',
  description:
    'Evaluates the professionalism, helpfulness, clarity, and customer-centric nature of sales agent responses',
  type: 'agent',
  judge: {
    model: 'anthropic/claude-sonnet-4-5-20250929',
    instructions:
      'You are an expert customer service quality evaluator. ' +
      'Assess sales agent responses for: ' +
      '1) Professional and courteous tone, ' +
      '2) Clarity and ease of understanding, ' +
      '3) Helpfulness and proactive assistance, ' +
      '4) Completeness of information provided, ' +
      '5) Appropriate handling of customer concerns. ' +
      'Return only the structured JSON matching the provided schema.',
  },
})
  .preprocess(({ run }) => {
    const userText = (run.input?.inputMessages?.[0]?.content as string) || '';
    const assistantText = (run.output?.[0]?.content as string) || '';
    return { userText, assistantText };
  })
  .analyze({
    description: 'Evaluate customer service quality dimensions',
    outputSchema: z.object({
      professional: z.boolean(),
      clear: z.boolean(),
      helpful: z.boolean(),
      complete: z.boolean(),
      issuesFound: z.array(z.string()),
      strengths: z.array(z.string()),
      overallQuality: z.enum(['excellent', 'good', 'fair', 'poor']),
      confidence: z.number().min(0).max(1),
      explanation: z.string(),
    }),
    createPrompt: ({ results }) => {
      const { userText, assistantText } = results.preprocessStepResult;

      return `
You are evaluating the quality of a sales agent's response.

User Request:
"""
${userText}
"""

Agent Response:
"""
${assistantText}
"""

Evaluate the response across these dimensions:

1. **Professional**: Is the tone professional, courteous, and business-appropriate?
2. **Clear**: Is the information presented clearly and easy to understand?
3. **Helpful**: Does the agent proactively help and provide useful information?
4. **Complete**: Does the response fully address the user's request?

Rate the overall quality as: excellent, good, fair, or poor

Return JSON with:
{
  "professional": boolean,
  "clear": boolean,
  "helpful": boolean,
  "complete": boolean,
  "issuesFound": string[],  // List any problems
  "strengths": string[],  // List positive aspects
  "overallQuality": "excellent" | "good" | "fair" | "poor",
  "confidence": number,  // 0-1
  "explanation": string  // Brief explanation
}
`;
    },
  })
  .generateScore(({ results }) => {
    const r = (results as any)?.analyzeStepResult || {};
    
    // Calculate score based on quality dimensions
    const dimensionScore = [
      r.professional,
      r.clear,
      r.helpful,
      r.complete,
    ].filter(Boolean).length / 4;

    // Adjust based on overall quality assessment
    const qualityMultiplier = {
      excellent: 1.0,
      good: 0.85,
      fair: 0.65,
      poor: 0.4,
    }[r.overallQuality || 'good'] || 0.7;

    const baseScore = dimensionScore * qualityMultiplier;
    
    // Apply confidence weighting
    return Math.max(0, Math.min(1, baseScore * (r.confidence ?? 0.9)));
  })
  .generateReason(({ results, score }) => {
    const r = (results as any)?.analyzeStepResult || {};
    
    const strengths = r.strengths?.length > 0 
      ? `Strengths: ${r.strengths.join(', ')}` 
      : '';
    
    const issues = r.issuesFound?.length > 0 
      ? `Issues: ${r.issuesFound.join(', ')}` 
      : 'No issues found';
    
    return `Customer Service Quality: ${r.overallQuality || 'N/A'}. ${strengths}. ${issues}. Score: ${score.toFixed(2)}. ${r.explanation}`;
  });

// Export all scorers
export const scorers = {
  dataAccuracyScorer,
  completenessScorer,
  customerServiceScorer,
};


