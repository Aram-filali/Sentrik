import { ThumbsDown } from 'lucide-react';

interface WorstReviewsProps {
  reviews: Array<{
    text: string;
    sentiment: string;
    score: number;
  }>;
}

export default function WorstReviews({ reviews }: WorstReviewsProps) {
  return (
    <div className="bg-white rounded-xl shadow-lg p-6 mt-8">
      <div className="flex items-center gap-2 mb-6">
        <ThumbsDown className="h-6 w-6 text-red-600" />
        <h2 className="text-2xl font-bold text-gray-900">
          Top 10 Pires Avis
        </h2>
      </div>
      
      <div className="space-y-4">
        {reviews.map((review, index) => (
          <div
            key={index}
            className="p-4 bg-gray-50 rounded-lg border-l-4 border-red-500 hover:shadow-md transition"
          >
            <div className="flex items-start justify-between mb-2">
              <span className="text-xs font-semibold text-gray-500">
                Avis #{index + 1}
              </span>
              <span className="text-xs font-semibold text-red-600">
                Score: {(review.score * 100).toFixed(0)}%
              </span>
            </div>
            <p className="text-gray-800 leading-relaxed">
              "{review.text}"
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}