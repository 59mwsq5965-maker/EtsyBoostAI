import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import { createChatCompletion } from '@/sdk/api-clients/OpenAIGPTChat';

// ============================================================================
// Type Definitions
// ============================================================================

export interface OptimizeListingInput {
  originalTitle: string;
  originalDescription: string;
  toneStyle?: string;
  customInstructions?: string;
  isPremium?: boolean;
}

export interface OptimizedListing {
  optimizedTitle: string;
  optimizedDescription: string;
  keywords: string[];
  tags: string[];
}

export interface BatchOptimizeListingsInput {
  listings: Array<{
    originalTitle: string;
    originalDescription: string;
  }>;
  toneStyle?: string;
  customInstructions?: string;
}

export interface BatchOptimizedListingsResponse {
  optimizedListings: OptimizedListing[];
}

export interface MarketIntelligenceInput {
  userTitle: string;
  userDescription: string;
}

export interface KeywordGap {
  keyword: string;
  searchVolume: 'High' | 'Medium' | 'Low';
  competition: 'High' | 'Medium' | 'Low';
  opportunity: string;
}

export interface MarketIntelligenceResponse {
  marketCategory: string;
  targetAudience: string;
  priceRange: string;
  keywordGaps: KeywordGap[];
  differentiationStrategies: string[];
  industryBenchmarks: {
    metric: string;
    recommendation: string;
    why: string;
  }[];
  strategicRecommendations: string[];
  suggestedTags: string[];
  marketAnalysis: string;
}

export interface ListingScoreInput {
  title: string;
  description: string;
  tags: string[];
}

export interface ListingScoreResponse {
  // Original scores
  titleScore: number;
  tagScore: number;
  descriptionScore: number;
  overallScore: number;
  suggestions: string[];

  // Optimized versions with individual scores
  optimizedTitle: string;
  optimizedTitleScore: number;
  optimizedDescription: string;
  optimizedDescriptionScore: number;
  optimizedTags: string[];
  optimizedTagsScore: number;
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Safely parse JSON response from GPT, handling markdown code blocks
 */
function parseGPTResponse<T>(content: string): T {
  try {
    // Remove markdown code blocks if present
    const cleaned = content
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();

    return JSON.parse(cleaned) as T;
  } catch (error) {
    throw new Error(`Failed to parse GPT response: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Call GPT API with proper headers and error handling
 */
async function callGPT(systemPrompt: string, userPrompt: string): Promise<string> {
  const response = await createChatCompletion({
    body: {
      model: 'MaaS_4.1',
      messages: [
        {
          role: 'system',
          content: systemPrompt,
        },
        {
          role: 'user',
          content: userPrompt,
        },
      ],
    },
    headers: {
      'X-CREAO-API-NAME': 'OpenAIGPTChat',
      'X-CREAO-API-PATH': '/v1/ai/zWwyutGgvEGWwzSa/chat/completions',
      'X-CREAO-API-ID': '688a0b64dc79a2533460892c',
    },
  });

  if (response.error) {
    console.error('GPT API error:', response.error);
    throw new Error('GPT API request failed');
  }

  if (!response.data?.choices?.[0]?.message?.content) {
    console.error('Invalid GPT response structure:', response.data);
    throw new Error('No response content from GPT');
  }

  return response.data.choices[0].message.content;
}

// ============================================================================
// Hook 1: useOptimizeListing
// ============================================================================

/**
 * Generate optimized title, description, keywords, and tags from original listing
 */
export function useOptimizeListing(): UseMutationResult<
  OptimizedListing,
  Error,
  OptimizeListingInput
> {
  return useMutation({
    mutationFn: async (input: OptimizeListingInput): Promise<OptimizedListing> => {
      if (!input.originalTitle?.trim()) {
        throw new Error('Original title is required');
      }

      if (!input.originalDescription?.trim()) {
        throw new Error('Original description is required');
      }

      const toneGuidance = input.toneStyle
        ? `Use a ${input.toneStyle} tone.`
        : 'Use a professional and engaging tone suitable for Etsy.';

      const customGuidance = input.customInstructions
        ? `\n\nADDITIONAL INSTRUCTIONS: ${input.customInstructions}`
        : '';

      const keywordCount = input.isPremium ? '20-25 relevant SEO keywords' : '5 relevant SEO keywords';

      const systemPrompt = `You are an expert Etsy SEO specialist. Your job is to optimize product listings for maximum visibility and conversions on Etsy. ${toneGuidance}${customGuidance}

Return ONLY a valid JSON object with this exact structure (no markdown, no explanation):
{
  "optimizedTitle": "string (max 140 characters, front-loaded with important keywords)",
  "optimizedDescription": "string (compelling, SEO-optimized, includes benefits and features)",
  "keywords": ["string array of ${keywordCount}"],
  "tags": ["string array of 13 Etsy tags, each max 20 characters"]
}`;

      const userPrompt = `Optimize this Etsy listing:

ORIGINAL TITLE:
${input.originalTitle}

ORIGINAL DESCRIPTION:
${input.originalDescription}`;

      const content = await callGPT(systemPrompt, userPrompt);
      return parseGPTResponse<OptimizedListing>(content);
    },
  });
}

// ============================================================================
// Hook 2: useBatchOptimizeListings
// ============================================================================

/**
 * Optimize multiple listings at once (premium feature)
 */
export function useBatchOptimizeListings(): UseMutationResult<
  BatchOptimizedListingsResponse,
  Error,
  BatchOptimizeListingsInput
> {
  return useMutation({
    mutationFn: async (input: BatchOptimizeListingsInput): Promise<BatchOptimizedListingsResponse> => {
      if (!input.listings || input.listings.length === 0) {
        throw new Error('At least one listing is required');
      }

      if (input.listings.length > 10) {
        throw new Error('Maximum 10 listings per batch');
      }

      for (let i = 0; i < input.listings.length; i++) {
        const listing = input.listings[i];
        if (!listing?.originalTitle?.trim() || !listing?.originalDescription?.trim()) {
          throw new Error(`Listing ${i + 1} is missing required title or description`);
        }
      }

      const toneGuidance = input.toneStyle
        ? `Use a ${input.toneStyle} tone for all listings.`
        : 'Use a professional and engaging tone suitable for Etsy.';

      const customGuidance = input.customInstructions
        ? `\n\nADDITIONAL INSTRUCTIONS: ${input.customInstructions}`
        : '';

      const systemPrompt = `You are an expert Etsy SEO specialist. Your job is to optimize multiple product listings for maximum visibility and conversions on Etsy. ${toneGuidance}${customGuidance}

Return ONLY a valid JSON object with this exact structure (no markdown, no explanation):
{
  "optimizedListings": [
    {
      "optimizedTitle": "string (max 140 characters)",
      "optimizedDescription": "string (compelling, SEO-optimized)",
      "keywords": ["string array of 13-15 keywords"],
      "tags": ["string array of 13 tags, each max 20 characters"]
    }
  ]
}`;

      const listingsText = input.listings
        .map((listing, index) =>
          `LISTING ${index + 1}:
TITLE: ${listing.originalTitle}
DESCRIPTION: ${listing.originalDescription}
`
        )
        .join('\n---\n\n');

      const userPrompt = `Optimize these ${input.listings.length} Etsy listings:

${listingsText}`;

      const content = await callGPT(systemPrompt, userPrompt);
      return parseGPTResponse<BatchOptimizedListingsResponse>(content);
    },
  });
}

// ============================================================================
// Hook 3: useMarketIntelligence
// ============================================================================

/**
 * Analyze user's listing to provide market intelligence, keyword gaps, and strategic recommendations
 */
export function useMarketIntelligence(): UseMutationResult<
  MarketIntelligenceResponse,
  Error,
  MarketIntelligenceInput
> {
  return useMutation({
    mutationFn: async (input: MarketIntelligenceInput): Promise<MarketIntelligenceResponse> => {
      if (!input.userTitle?.trim()) {
        throw new Error('Your listing title is required');
      }

      if (!input.userDescription?.trim()) {
        throw new Error('Your listing description is required');
      }

      const systemPrompt = `You are an expert Etsy marketplace strategist. Analyze a user's listing and provide comprehensive market intelligence, keyword gap analysis, and actionable strategic recommendations.

Your analysis should be based on:
- Etsy marketplace trends and best practices
- SEO keyword research principles
- Product positioning strategies
- Industry benchmarks for successful listings

Return ONLY a valid JSON object with this exact structure (no markdown, no explanation):
{
  "marketCategory": "string identifying the primary market category/niche (e.g., 'Handmade Jewelry', 'Vintage Home Decor', 'Digital Art Prints')",
  "targetAudience": "string describing the ideal customer profile (demographics, interests, shopping behavior)",
  "priceRange": "string suggesting competitive price positioning (e.g., '$15-35 - Mid-range handmade', '$50-150 - Premium artisan')",
  "keywordGaps": [
    {
      "keyword": "specific keyword phrase the user is missing",
      "searchVolume": "High|Medium|Low",
      "competition": "High|Medium|Low",
      "opportunity": "why this keyword is valuable and how to use it"
    }
  ],
  "differentiationStrategies": ["array of 5-7 specific ways to stand out from competitors in this market"],
  "industryBenchmarks": [
    {
      "metric": "specific benchmark (e.g., 'Photo Count', 'Description Length', 'Tag Usage')",
      "recommendation": "what top performers do",
      "why": "why this matters for SEO and conversions"
    }
  ],
  "strategicRecommendations": ["array of 6-8 prioritized action items to improve market positioning"],
  "suggestedTags": ["array of 13 high-opportunity Etsy tags based on keyword gap analysis"],
  "marketAnalysis": "string with 2-3 paragraph deep dive into the market landscape, trends, and positioning strategy"
}

Provide 8-10 keyword gaps focusing on high-opportunity, low-competition keywords. Include 5-7 industry benchmarks covering photos, descriptions, tags, pricing, shipping, and customer service.`;

      const userPrompt = `Analyze this Etsy listing and provide market intelligence:

USER'S LISTING TITLE:
${input.userTitle}

USER'S LISTING DESCRIPTION:
${input.userDescription}

Provide comprehensive market intelligence including:
1. Market category and target audience identification
2. Keyword gap analysis (what valuable keywords are missing)
3. Differentiation strategies to stand out
4. Industry benchmarks from top-performing listings
5. Strategic recommendations prioritized by impact
6. Optimized tags based on keyword opportunities`;

      const content = await callGPT(systemPrompt, userPrompt);
      return parseGPTResponse<MarketIntelligenceResponse>(content);
    },
  });
}

// ============================================================================
// Hook 4: useListingScore
// ============================================================================

/**
 * Generate SEO scores and actionable suggestions for a listing
 */
export function useListingScore(): UseMutationResult<
  ListingScoreResponse,
  Error,
  ListingScoreInput
> {
  return useMutation({
    mutationFn: async (input: ListingScoreInput): Promise<ListingScoreResponse> => {
      if (!input.title?.trim()) {
        throw new Error('Title is required');
      }

      if (!input.description?.trim()) {
        throw new Error('Description is required');
      }

      if (!input.tags || input.tags.length === 0) {
        throw new Error('At least one tag is required');
      }

      const systemPrompt = `You are an expert Etsy SEO auditor. Evaluate listings, provide scores (0-100), and generate optimized versions with their projected scores.

Return ONLY a valid JSON object with this exact structure (no markdown, no explanation):
{
  "titleScore": number (0-100, score for the ORIGINAL title),
  "tagScore": number (0-100, score for the ORIGINAL tags),
  "descriptionScore": number (0-100, score for the ORIGINAL description),
  "overallScore": number (0-100, average of the three original scores),
  "suggestions": ["array of 5-8 specific, actionable suggestions to improve the listing"],
  "optimizedTitle": "string (max 140 characters, an OPTIMIZED version of the title)",
  "optimizedTitleScore": number (90-100, projected score for the optimized title),
  "optimizedDescription": "string (an OPTIMIZED version of the description with SEO improvements)",
  "optimizedDescriptionScore": number (90-100, projected score for the optimized description),
  "optimizedTags": ["array of 13 OPTIMIZED Etsy tags, each max 20 characters"],
  "optimizedTagsScore": number (90-100, projected score for the optimized tags)
}

Scoring criteria:
- Title: Front-loaded keywords, optimal length (100-140 chars), clarity, no keyword stuffing
- Tags: All 13 tags used, diverse keywords, relevant terms, proper length (under 20 chars each)
- Description: SEO keywords naturally integrated, compelling copy, clear benefits, proper formatting

The optimized versions should demonstrate best practices and score 90-100 points.`;

      const userPrompt = `Score this Etsy listing:

TITLE:
${input.title}

DESCRIPTION:
${input.description}

TAGS (${input.tags.length}/13):
${input.tags.join(', ')}

Provide scores and actionable suggestions for improvement.`;

      const content = await callGPT(systemPrompt, userPrompt);
      const parsed = parseGPTResponse<ListingScoreResponse>(content);

      // Validate original scores are within range
      if (parsed.titleScore < 0 || parsed.titleScore > 100) {
        throw new Error('Invalid title score returned');
      }
      if (parsed.tagScore < 0 || parsed.tagScore > 100) {
        throw new Error('Invalid tag score returned');
      }
      if (parsed.descriptionScore < 0 || parsed.descriptionScore > 100) {
        throw new Error('Invalid description score returned');
      }

      // Validate optimized scores are within range
      if (parsed.optimizedTitleScore < 0 || parsed.optimizedTitleScore > 100) {
        throw new Error('Invalid optimized title score returned');
      }
      if (parsed.optimizedTagsScore < 0 || parsed.optimizedTagsScore > 100) {
        throw new Error('Invalid optimized tags score returned');
      }
      if (parsed.optimizedDescriptionScore < 0 || parsed.optimizedDescriptionScore > 100) {
        throw new Error('Invalid optimized description score returned');
      }

      return parsed;
    },
  });
}
