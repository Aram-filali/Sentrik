import { AlertTriangle } from 'lucide-react';

interface TopIssuesProps {
  keywords: Array<{
    keyword: string;
    count: number;
    sentiment: string;
  }>;
}

export default function TopIssues({ keywords }: TopIssuesProps) {
  // Filtrer uniquement les mots-clés négatifs et prendre le top 10
  const negativeKeywords = keywords
    .filter(k => k.sentiment === 'negative')
    .slice(0, 10);

  const getSentimentBadge = (sentiment: string) => {
    const styles = {
      negative: 'bg-red-100 text-red-800 border-red-200',
      positive: 'bg-green-100 text-green-800 border-green-200',
      neutral: 'bg-amber-100 text-amber-800 border-amber-200',
    };
    
    const labels = {
      negative: 'Négatif',
      positive: 'Positif',
      neutral: 'Neutre',
    };

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-semibold border ${styles[sentiment as keyof typeof styles]}`}>
        {labels[sentiment as keyof typeof labels]}
      </span>
    );
  };

  if (negativeKeywords.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <AlertTriangle className="h-6 w-6 text-red-600" />
          Problèmes Principaux
        </h2>
        <div className="text-center py-8">
          <p className="text-gray-500">Aucun problème majeur détecté 🎉</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
        <AlertTriangle className="h-6 w-6 text-red-600" />
        Top 10 Problèmes Principaux
      </h2>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b-2 border-gray-200">
              <th className="text-left py-3 px-4 font-semibold text-gray-700">Rang</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-700">Mot-clé</th>
              <th className="text-center py-3 px-4 font-semibold text-gray-700">Occurrences</th>
              <th className="text-center py-3 px-4 font-semibold text-gray-700">Sentiment</th>
            </tr>
          </thead>
          <tbody>
            {negativeKeywords.map((keyword, index) => (
              <tr 
                key={index} 
                className="border-b border-gray-100 hover:bg-gray-50 transition"
              >
                <td className="py-3 px-4">
                  <span className="flex items-center justify-center w-8 h-8 rounded-full bg-red-100 text-red-800 font-bold text-sm">
                    {index + 1}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <span className="font-medium text-gray-900">{keyword.keyword}</span>
                </td>
                <td className="py-3 px-4 text-center">
                  <span className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 font-semibold">
                    {keyword.count}
                  </span>
                </td>
                <td className="py-3 px-4 text-center">
                  {getSentimentBadge(keyword.sentiment)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
        <p className="text-sm text-red-800">
          <strong>⚠️ Attention :</strong> Ces mots-clés reviennent fréquemment dans les avis négatifs. 
          Ils représentent les points d'amélioration prioritaires.
        </p>
      </div>
    </div>
  );
}