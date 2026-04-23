'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getAnalysisResults } from '@/lib/api';
import StatsCards from '@/components/StatsCards';
import SentimentChart from '@/components/SentimentChart';
import TopIssues from '@/components/TopIssues';
import TopReviews from '@/components/TopReviews';
import SignupModal from '@/components/SignupModal';
import { Loader2, AlertCircle, ArrowLeft, Download, Share2 } from 'lucide-react';
import { AnalysisData } from '@/types/api';
import { useFreemium } from '@/hooks/useFreemium';

function DashboardContent() {
  const params = useParams();
  const router = useRouter();
  const analysisId = params.id as string;

  const {
    tryExport,
    tryAccessHistory,
    showSignupModal,
    modalTrigger,
    closeSignupModal,
    triggerSignupModal
  } = useFreemium();

  const [data, setData] = useState<AnalysisData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>('');

  const isAuthenticated = typeof window !== 'undefined' && localStorage.getItem('token');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        console.log('🔄 Fetching analysis results for ID:', analysisId);
        
        // ✅ Les données sont déjà normalisées par getAnalysisResults
        const result = await getAnalysisResults(analysisId);
        
        console.log('📦 Normalized data received:', result);
        
        setData(result);
        setError('');

        if (!isAuthenticated) {
          setTimeout(() => {
            triggerSignupModal('after_analysis');
          }, 30000);
        }
      } catch (err: any) {
        console.error('❌ Error fetching analysis:', err);
        setError(
          err.response?.data?.detail || err.message || 'Erreur lors de la récupération des données'
        );
      } finally {
        setIsLoading(false);
      }
    };

    if (analysisId) {
      fetchData();
    }
  }, [analysisId, isAuthenticated, triggerSignupModal]);

  const handleExport = () => {
    if (isAuthenticated) {
      console.log('Export PDF pour utilisateur connecté');
      alert('Fonctionnalité d\'export PDF en cours de développement');
    } else {
      tryExport();
    }
  };

  const handleHistory = () => {
    if (isAuthenticated) {
      router.push('/history');
    } else {
      tryAccessHistory();
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: 'Analyse Sentrik',
        text: `Découvrez mon analyse de ${data?.total_reviews} avis clients`,
        url: window.location.href
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('Lien copié dans le presse-papiers !');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center pt-16">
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
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4 pt-16">
        <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full">
          <AlertCircle className="h-12 w-12 text-red-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-2">
            Erreur
          </h2>
          <p className="text-gray-600 text-center mb-6">{error || 'Données non disponibles'}</p>
          <button
            onClick={handleHistory}
            className="block w-full bg-indigo-600 text-white py-3 rounded-lg text-center font-semibold hover:bg-indigo-700 transition"
          >
            Retour à l'historique
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8 px-4 pt-20">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={handleHistory}
            className="mb-4 flex items-center gap-2 text-gray-600 hover:text-gray-900 transition"
          >
            <ArrowLeft className="h-5 w-5" />
            <span className="font-medium">Retour à l'historique</span>
          </button>
          
          {!isAuthenticated && (
            <div className="mb-6 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl shadow-lg p-5 text-white">
              <div className="flex items-center justify-between gap-4">
                <div className="flex-1">
                  <h3 className="text-lg font-bold mb-1 flex items-center gap-2">
                    💾 Sauvegardez cette analyse
                  </h3>
                  <p className="text-indigo-100 text-sm">
                    Créez un compte gratuit pour accéder à votre historique et suivre vos progrès
                  </p>
                </div>
                <button
                  onClick={() => router.push('/register')}
                  className="px-6 py-3 bg-white text-indigo-600 rounded-lg font-semibold hover:bg-indigo-50 transition whitespace-nowrap shadow-md"
                >
                  Créer mon compte
                </button>
              </div>
            </div>
          )}
          
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">
                Analyse des Feedbacks
              </h1>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 text-sm text-gray-600">
                <div className="inline-flex items-center gap-2 bg-gray-100 px-3 py-1.5 rounded-lg">
                  <span className="font-semibold text-gray-500">📄</span>
                  <span className="text-gray-900 font-medium">{data.filename}</span>
                </div>
                <span className="hidden sm:inline text-gray-400">•</span>
                <div 
                  className="inline-flex items-center gap-2 bg-gray-100 px-3 py-1.5 rounded-lg font-mono text-xs group cursor-pointer hover:bg-gray-200 transition"
                  title={`ID complet: ${analysisId}\nCliquez pour copier`}
                  onClick={() => {
                    navigator.clipboard.writeText(analysisId);
                    alert('ID copié dans le presse-papiers !');
                  }}
                >
                  <span className="font-semibold text-gray-500">ID:</span>
                  <span className="text-gray-900">{analysisId.slice(0, 8)}...</span>
                  <span className="text-gray-400 group-hover:text-gray-600">📋</span>
                </div>
                <span className="hidden sm:inline text-gray-400">•</span>
                <div className="flex items-center gap-2">
                  <span className="text-gray-500">📅</span>
                  <span className="font-medium">
                    {new Date(data.created_at).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={handleExport}
                className="inline-flex items-center gap-2 bg-indigo-600 text-white px-4 py-2.5 rounded-lg shadow hover:shadow-lg hover:bg-indigo-700 transition font-semibold"
              >
                <Download className="h-5 w-5" />
                <span className="hidden sm:inline">Exporter PDF</span>
                <span className="sm:hidden">PDF</span>
              </button>

              <button
                onClick={handleShare}
                className="inline-flex items-center gap-2 bg-white text-gray-700 px-4 py-2.5 rounded-lg shadow hover:shadow-lg transition font-semibold border border-gray-200"
              >
                <Share2 className="h-5 w-5" />
                <span className="hidden sm:inline">Partager</span>
              </button>

              <button
                onClick={() => router.push('/upload')}
                className="inline-flex items-center gap-2 bg-white text-gray-700 px-4 py-2.5 rounded-lg shadow hover:shadow-lg transition font-semibold border border-gray-200"
              >
                <span>Nouvelle analyse</span>
              </button>
            </div>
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

        {!isAuthenticated && (
          <div className="mt-8 bg-gradient-to-r from-orange-400 to-red-500 rounded-2xl shadow-xl p-6 text-white">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-center sm:text-left">
                <h3 className="text-xl font-bold mb-1">
                  🚀 Débloquez toutes les fonctionnalités
                </h3>
                <p className="text-orange-100">
                  Export PDF, historique illimité, comparaisons temporelles et bien plus...
                </p>
              </div>
              <button
                onClick={() => router.push('/register')}
                className="px-6 py-3 bg-white text-orange-600 rounded-lg font-semibold hover:bg-orange-50 transition whitespace-nowrap shadow-md"
              >
                Créer un compte gratuit
              </button>
            </div>
          </div>
        )}
      </div>

      <SignupModal
        isOpen={showSignupModal}
        onClose={closeSignupModal}
        trigger={modalTrigger as any}
        analysisData={data ? {
          total_reviews: data.total_reviews,
          satisfaction: data.positive_percentage,
          issues_found: data.top_keywords.length
        } : undefined}
      />
    </div>
  );
}

export default function DashboardPage() {
  return <DashboardContent />;
}