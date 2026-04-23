// Types pour les avis
export interface Review {
  text: string;
  sentiment: string;
  score: number;
  confidence: number;
  stars: number;
}

// Types pour les mots-clés
export interface Keyword {
  keyword: string;
  count: number;
  sentiment: string;
}

// Type principal pour les données d'analyse
export interface AnalysisData {
  analysis_id: string;
  filename: string;
  created_at: string;
  
  total_reviews: number;
  positive_count: number;
  negative_count: number;
  neutral_count: number;
  positive_percentage: number;
  negative_percentage: number;
  neutral_percentage: number;
  
  top_keywords: Keyword[];
  worst_reviews: Review[];
  best_reviews?: Review[];
}

// Type pour la réponse brute de l'API backend
export interface ApiAnalysisResponse {
  success: boolean;
  analysis_id: string;
  filename: string;
  upload_date?: string;
  
  statistics: {
    total_reviews: number;
    positive_count: number;
    negative_count: number;
    neutral_count: number;
    positive_percentage: number;
    negative_percentage: number;
    neutral_percentage: number;
    average_score: number;
    average_confidence: number;
  };
  
  problematic_keywords: Array<{
    keyword: string;
    count: number;
  }>;
  
  top_negative_reviews: Array<{
    text: string;
    sentiment: string;
    score: number;
    confidence: number;
    stars: number;
  }>;
  
  top_positive_reviews?: Array<{
    text: string;
    sentiment: string;
    score: number;
    confidence: number;
    stars: number;
  }>;
  
  metadata?: {
    retrieved_from?: string;
    retrieved_at?: string;
    processed_at?: string;
  };
}

// Fonction de normalisation (optionnelle, car déjà faite dans api.ts)
export function normalizeApiResponse(apiResponse: ApiAnalysisResponse): AnalysisData {
  return {
    analysis_id: apiResponse.analysis_id,
    filename: apiResponse.filename,
    created_at: apiResponse.upload_date || apiResponse.metadata?.processed_at || new Date().toISOString(),
    
    total_reviews: apiResponse.statistics.total_reviews,
    positive_count: apiResponse.statistics.positive_count,
    negative_count: apiResponse.statistics.negative_count,
    neutral_count: apiResponse.statistics.neutral_count,
    positive_percentage: apiResponse.statistics.positive_percentage,
    negative_percentage: apiResponse.statistics.negative_percentage,
    neutral_percentage: apiResponse.statistics.neutral_percentage,
    
    top_keywords: apiResponse.problematic_keywords.map(kw => ({
      keyword: kw.keyword,
      count: kw.count,
      sentiment: 'negative'
    })),
    
    worst_reviews: apiResponse.top_negative_reviews.map(review => ({
      text: review.text,
      sentiment: review.sentiment,
      score: review.score,
      confidence: review.confidence,
      stars: review.stars
    })),
    
    best_reviews: apiResponse.top_positive_reviews?.map(review => ({
      text: review.text,
      sentiment: review.sentiment,
      score: review.score,
      confidence: review.confidence,
      stars: review.stars
    }))
  };
}