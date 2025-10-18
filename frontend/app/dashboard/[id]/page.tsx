'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getAnalysisResults } from '@/lib/api';
import StatsCards from '@/components/StatsCards';
import { Loader2, AlertCircle } from 'lucide-react';
import SentimentChart from '@/components/SentimentChart';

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
        const result = await getAnalysisResults(analysisId);
        setData(result);
        setError('');
      } catch (err: any) {
        console.error('Error fetching analysis:', err);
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
          <p className="text-gray-600 text-center mb-6">{error}</p>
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
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 mb-2">
                Analyse des Feedbacks
              </h1>
              <p className="text-gray-600">
                ID: {analysisId} • {new Date(data.created_at).toLocaleDateString('fr-FR')}
              </p>
            </div>
            <button
              onClick={() => router.push('/')}
              className="bg-white px-6 py-3 rounded-lg shadow hover:shadow-lg transition font-semibold text-gray-700"
            >
              Nouvelle analyse
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <StatsCards data={data} />

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
          <SentimentChart data={data} />
          
          {/* Placeholder pour TopIssues */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Problèmes Principaux
            </h2>
            <p className="text-gray-500">À venir...</p>
          </div>
        </div>

      </div>
    </div>
  );
}
