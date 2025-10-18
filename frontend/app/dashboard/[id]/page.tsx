'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getAnalysisResults } from '@/lib/api';
import StatsCards from '@/components/StatsCards';
import SentimentChart from '@/components/SentimentChart';
import TopIssues from '@/components/TopIssues';
import TopReviews from '@/components/TopReviews';
import { Loader2, AlertCircle, ArrowLeft } from 'lucide-react';

interface AnalysisData {
  analysis_id: string;
  total_reviews: number;
  positive_count: number;
  negative_count: number;
  neutral_count: number;
  positive_percentage: number;
  negative_percentage: number;
  neutral_percentage: number;
  top_keywords: Array<{
    keyword: string;
    count: number;
    sentiment: string;
  }>;
  worst_reviews: Array<{
    text: string;
    sentiment: string;
    score: number;
  }>;
  created_at: string;
}

export default function DashboardPage() {
  const params = useParams();
  const router = useRouter();
  const analysisId = params.id as string;

  const [data, setData] = useState<AnalysisData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        console.log('🔄 Fetching analysis results for ID:', analysisId);
        
        const result = await getAnalysisResults(analysisId);
        console.log('📦 Raw API Response:', result);
        console.log('📊 Data structure:', {
          hasTopKeywords: !!result.top_keywords,
          topKeywordsLength: result.top_keywords?.length,
          hasWorstReviews: !!result.worst_reviews,
          worstReviewsLength: result.worst_reviews?.length,
          allKeys: Object.keys(result)
        });
        
        // Normaliser les données pour éviter les valeurs undefined
        const normalizedData: AnalysisData = {
          analysis_id: result.analysis_id || analysisId,
          total_reviews: result.total_reviews || 0,
          positive_count: result.positive_count || 0,
          negative_count: result.negative_count || 0,
          neutral_count: result.neutral_count || 0,
          positive_percentage: result.positive_percentage || 0,
          negative_percentage: result.negative_percentage || 0,
          neutral_percentage: result.neutral_percentage || 0,
          top_keywords: result.top_keywords || [],
          worst_reviews: result.worst_reviews || [],
          created_at: result.created_at || new Date().toISOString(),
        };
        
        console.log('✅ Normalized data:', normalizedData);
        setData(normalizedData);
        setError('');
      } catch (err: any) {
        console.error('❌ Error fetching analysis:', err);
        console.error('Error details:', {
          message: err.message,
          response: err.response?.data,
          status: err.response?.status
        });
        setError(
          err.response?.data?.detail || 'Erreur lors de la récupération des données'
        );
      } finally {
        setIsLoading(false);
      }
    };

    if (analysisId) {
      fetchData();
    }
  }, [analysisId]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-16 w-16 text-indigo-600 animate-spin mx-auto mb-4" />
          <p className="text-xl font-semibold text-gray-700">
            Chargement des résultats...
          </p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full">
          <AlertCircle className="h-12 w-12 text-red-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-2">
            Erreur
          </h2>
          <p className="text-gray-600 text-center mb-6">{error || 'Données non disponibles'}</p>
          <button
            onClick={() => router.push('/')}
            className="block w-full bg-indigo-600 text-white py-3 rounded-lg text-center font-semibold hover:bg-indigo-700 transition"
          >
            Retour à l'accueil
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.push('/')}
            className="mb-4 flex items-center gap-2 text-gray-600 hover:text-gray-900 transition"
          >
            <ArrowLeft className="h-5 w-5" />
            <span className="font-medium">Retour</span>
          </button>
          
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">
                Analyse des Feedbacks
              </h1>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 text-sm text-gray-600">
                <div 
                  className="inline-flex items-center gap-2 bg-gray-100 px-3 py-1.5 rounded-lg font-mono text-xs group cursor-pointer hover:bg-gray-200 transition"
                  title={`ID complet: ${analysisId}\nCliquez pour copier`}
                  onClick={() => {
                    navigator.clipboard.writeText(analysisId);
                    alert('ID copié dans le presse-papiers !');
                  }}
                >
                  <span className="font-semibold text-gray-500">ID:</span>
                  <span className="text-gray-900">{analysisId.slice(0, 13)}...</span>
                  <span className="text-gray-400 group-hover:text-gray-600">📋</span>
                </div>
                <span className="hidden sm:inline text-gray-400">•</span>
                <div className="flex items-center gap-2">
                  <span className="text-gray-500">📅</span>
                  <span className="font-medium">
                    {new Date(data.created_at).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric'
                    })}
                  </span>
                  <span className="text-gray-400">à</span>
                  <span className="font-medium">
                    {new Date(data.created_at).toLocaleTimeString('fr-FR', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={() => router.push('/')}
              className="bg-white px-6 py-3 rounded-lg shadow hover:shadow-lg transition font-semibold text-gray-700 whitespace-nowrap"
            >
              Nouvelle analyse
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <StatsCards data={data} />

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
          <SentimentChart data={data} />
          <TopIssues keywords={data.top_keywords} />
        </div>

        {/* Top Reviews Section */}
        <div className="mt-8">
          <TopReviews reviews={data.worst_reviews} />
        </div>

        {/* Footer Info */}
        <div className="mt-8 bg-white rounded-xl shadow-lg p-6">
          <h3 className="font-bold text-lg text-gray-900 mb-3">
            📊 Résumé de l'analyse
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-gray-600">Total d'avis</p>
              <p className="font-bold text-gray-900 text-xl">{data.total_reviews}</p>
            </div>
            <div>
              <p className="text-gray-600">Mots-clés détectés</p>
              <p className="font-bold text-gray-900 text-xl">{data.top_keywords.length}</p>
            </div>
            <div>
              <p className="text-gray-600">Avis négatifs</p>
              <p className="font-bold text-red-600 text-xl">{data.negative_count}</p>
            </div>
            <div>
              <p className="text-gray-600">Taux de satisfaction</p>
              <p className="font-bold text-green-600 text-xl">
                {data.positive_percentage.toFixed(1)}%
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}