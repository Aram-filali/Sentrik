import { ThumbsDown, AlertCircle } from 'lucide-react';

interface TopReviewsProps {
  reviews: Array<{
    text: string;
    sentiment: string;
    score: number;
  }>;
}

export default function TopReviews({ reviews }: TopReviewsProps) {
  // Prendre uniquement les 10 premiers (déjà triés par le backend)
  const topWorstReviews = reviews.slice(0, 10);

  const getSentimentColor = (sentiment: string) => {
    const colors = {
      negative: 'border-red-300 bg-red-50',
      positive: 'border-green-300 bg-green-50',
      neutral: 'border-amber-300 bg-amber-50',
    };
    return colors[sentiment as keyof typeof colors] || 'border-gray-300 bg-gray-50';
  };

  const getSentimentIcon = (sentiment: string) => {
    if (sentiment === 'negative') {
      return <ThumbsDown className="h-5 w-5 text-red-600" />;
    }
    return <AlertCircle className="h-5 w-5 text-amber-600" />;
  };

  if (topWorstReviews.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <ThumbsDown className="h-6 w-6 text-red-600" />
          Top 10 Pires Avis
        </h2>
        <div className="text-center py-8">
          <p className="text-gray-500">Aucun avis négatif trouvé 🎉</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
        <ThumbsDown className="h-6 w-6 text-red-600" />
        Top 10 Pires Avis
      </h2>

      <div className="space-y-4">
        {topWorstReviews.map((review, index) => (
          <div
            key={index}
            className={`border-2 rounded-lg p-4 transition hover:shadow-md ${getSentimentColor(review.sentiment)}`}
          >
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-red-200 text-red-800 font-bold text-sm">
                  {index + 1}
                </div>
              </div>
              
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  {getSentimentIcon(review.sentiment)}
                  <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                    {review.sentiment}
                  </span>
                  <span className="ml-auto text-sm font-medium text-gray-700">
                    Score: {review.score.toFixed(2)}
                  </span>
                </div>
                
                <p className="text-gray-800 leading-relaxed">
                  "{review.text}"
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <p className="text-sm text-blue-800">
          <strong>💡 Conseil :</strong> Analysez ces avis en priorité pour identifier 
          les problèmes récurrents et améliorer l'expérience client.
        </p>
      </div>
    </div>
  );
}