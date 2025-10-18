import { AlertCircle } from 'lucide-react';

interface TopKeywordsProps {
  keywords: Array<{
    keyword: string;
    count: number;
    sentiment: string;
  }>;
}

export default function TopKeywords({ keywords }: TopKeywordsProps) {
  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex items-center gap-2 mb-6">
        <AlertCircle className="h-6 w-6 text-red-600" />
        <h2 className="text-2xl font-bold text-gray-900">
          Problèmes Principaux
        </h2>
      </div>
      
      <div className="space-y-3">
        {keywords.slice(0, 10).map((item, index) => (
          <div
            key={index}
            className="flex items-center justify-between p-3 bg-red-50 rounded-lg hover:bg-red-100 transition"
          >
            <div className="flex items-center gap-3">
              <span className="flex items-center justify-center w-8 h-8 bg-red-600 text-white rounded-full text-sm font-bold">
                {index + 1}
              </span>
              <span className="font-medium text-gray-900">{item.keyword}</span>
            </div>
            <span className="text-red-600 font-semibold">
              {item.count} mentions
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}