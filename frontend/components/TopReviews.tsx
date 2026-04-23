import { MessageSquare, ThumbsDown } from 'lucide-react';

interface Review {
  text: string;
  sentiment: string;
  score: number;
  confidence: number;
  stars: number;
}

interface TopReviewsProps {
  reviews: Review[];
}

export default function TopReviews({ reviews }: TopReviewsProps) {
  if (!reviews || reviews.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <ThumbsDown className="h-6 w-6 text-red-600" />
          Top 10 Avis Négatifs
        </h2>
        <div className="text-center py-8">
          <p className="text-gray-500">Aucun avis négatif détecté 🎉</p>
        </div>
      </div>
    );
  }

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment.toLowerCase()) {
      case 'négatif':
      case 'negative':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'positif':
      case 'positive':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'neutre':
      case 'neutral':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getSentimentLabel = (sentiment: string) => {
    switch (sentiment.toLowerCase()) {
      case 'négatif':
      case 'negative':
        return 'Négatif';
      case 'positif':
      case 'positive':
        return 'Positif';
      case 'neutre':
      case 'neutral':
        return 'Neutre';
      default:
        return sentiment;
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
        <ThumbsDown className="h-6 w-6 text-red-600" />
        Top 10 Avis Négatifs
      </h2>

      <div className="space-y-4">
        {reviews.slice(0, 10).map((review, index) => (
          <div 
            key={index}
            className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <span className="flex items-center justify-center w-8 h-8 bg-red-600 text-white rounded-full text-sm font-bold">
                  {index + 1}
                </span>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getSentimentColor(review.sentiment)}`}>
                  {getSentimentLabel(review.sentiment)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {review.stars && (
                  <div className="flex items-center gap-1">
                    <span className="text-yellow-500">⭐</span>
                    <span className="text-sm font-semibold text-gray-700">
                      {review.stars}/5
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MessageSquare className="h-5 w-5 text-gray-400 flex-shrink-0 mt-1" />
              <p className="text-gray-700 leading-relaxed">{review.text}</p>
            </div>

            <div className="mt-3 flex items-center gap-4 text-sm text-gray-500">
              <span>
                Score: <strong className="text-gray-700">{review.score.toFixed(2)}</strong>
              </span>
              <span>•</span>
              <span>
                Confiance: <strong className="text-gray-700">{(review.confidence).toFixed(1)}%</strong>
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
        <p className="text-sm text-red-800">
          <strong>⚠️ Action requise :</strong> Ces avis négatifs nécessitent une attention immédiate. 
          Analysez les points communs pour identifier les problèmes récurrents.
        </p>
      </div>
    </div>
  );
}