'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useFreemium } from '@/hooks/useFreemium';
import { Upload, Lock } from 'lucide-react';
import SignupModal from '@/components/SignupModal';

export default function Home() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  
  /**
   * Freemium Hook: Manages usage limits, authentication state, 
   * and conversion modals (signup/login).
   */
  const {
    analysisCount,
    remaining,
    canUserAnalyze,
    limitMessage,
    isAuthenticated,
    showSignupModal,
    modalTrigger,
    closeSignupModal,
    triggerSignupModal
  } = useFreemium();

  // Handle client-side mounting to prevent hydration errors (Next.js 14 pattern)
  useEffect(() => {
    setMounted(true);
  }, []);

  /**
   * Navigation handler for the primary CTA.
   * Redirects to upload or triggers the signup modal if limits are reached.
   */
  const handleAnalysisClick = () => {
    if (!canUserAnalyze && !isAuthenticated) {
      triggerSignupModal('limit_reached');
    } else {
      router.push('/upload');
    }
  };

  return (
    <>
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 px-4">
        <div className="text-center px-6 py-12 relative max-w-4xl w-full">

          {/* Badge de limite en haut - Seulement après montage */}
          {mounted && !isAuthenticated && (
            <div className="relative mb-6 animate-fadeIn">
              <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium shadow-md ${
                remaining === 0 
                  ? 'bg-red-100 text-red-700 border-2 border-red-300' 
                  : remaining === 1 
                  ? 'bg-orange-100 text-orange-700 border-2 border-orange-300' 
                  : 'bg-green-100 text-green-700 border-2 border-green-300'
              }`}>
                {remaining === 0 && <Lock className="h-4 w-4" />}
                {limitMessage}
              </div>
            </div>
          )}
          
          {/* Cercle décoratif */}
          <div className="absolute inset-0 flex justify-center items-center pointer-events-none">
            <div className="w-72 h-72 bg-indigo-200 rounded-full opacity-30 animate-pulse"></div>
          </div>

          {/* Titre principal */}
          <h1 className="relative text-6xl sm:text-8xl font-extrabold text-gray-900 mb-4 animate-fadeIn">
            Sentrik
          </h1>
          
          <p className="relative text-xl sm:text-2xl text-gray-700 mb-2 animate-fadeIn delay-200">
            Analyse de Feedbacks clients par IA
          </p>
          
          <p className="relative text-md sm:text-lg text-gray-500 mb-8 animate-fadeIn delay-400">
            Uploadez vos avis, obtenez des insights en quelques secondes
          </p>

          {/* Bouton principal */}
          <div className="relative mb-6">
            {mounted && canUserAnalyze ? (
              <Link
                href="/upload"
                className="inline-flex items-center gap-2 bg-indigo-600 text-white px-8 py-4 rounded-xl text-lg font-semibold hover:bg-indigo-700 transition shadow-lg hover:shadow-xl transform hover:scale-105"
              >
                <Upload className="h-5 w-5" />
                Commencer l'analyse →
              </Link>
            ) : mounted && !canUserAnalyze && !isAuthenticated ? (
              <div className="inline-block">
                <button
                  onClick={handleAnalysisClick}
                  className="inline-flex items-center gap-2 bg-gray-400 text-white px-8 py-4 rounded-xl text-lg font-semibold hover:bg-gray-500 transition cursor-pointer"
                >
                  <Lock className="h-5 w-5" />
                  Limite atteinte
                </button>
                <p className="mt-3 text-sm text-gray-600">
                  <button 
                    onClick={() => triggerSignupModal('limit_reached')}
                    className="text-indigo-600 hover:text-indigo-700 font-semibold underline"
                  >
                    Créez un compte gratuit
                  </button>
                  {' '}pour continuer
                </p>
              </div>
            ) : (
              // Placeholder pendant le chargement
              <div className="inline-flex items-center gap-2 bg-indigo-600 text-white px-8 py-4 rounded-xl text-lg font-semibold opacity-50">
                <Upload className="h-5 w-5" />
                Commencer l'analyse →
              </div>
            )}
          </div>

          {/* CTA pour signup (proche de la limite) */}
          {mounted && !isAuthenticated && remaining <= 1 && remaining > 0 && (
            <div className="relative mt-12 bg-gradient-to-r from-orange-400 to-red-500 rounded-2xl shadow-xl p-6 text-white animate-fadeIn delay-900">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-left">
                  <h3 className="text-xl font-bold mb-1">
                    🔥 {remaining === 1 ? 'Dernière analyse gratuite !' : 'Bientôt à court d\'analyses !'}
                  </h3>
                  <p className="text-orange-100">
                    Créez un compte gratuit pour obtenir <strong>5 analyses par mois</strong> à vie !
                  </p>
                </div>
                <Link
                  href="/register"
                  className="px-6 py-3 bg-white text-orange-600 rounded-lg font-semibold hover:bg-orange-50 transition whitespace-nowrap shadow-md"
                >
                  Créer mon compte
                </Link>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* 🎯 Modal de conversion */}
      {mounted && (
        <SignupModal
          isOpen={showSignupModal}
          onClose={closeSignupModal}
          trigger={modalTrigger as any}
          analysisData={
            analysisCount > 0
              ? {
                  total_reviews: 150,
                  satisfaction: 85,
                  issues_found: 12
                }
              : undefined
          }
        />
      )}

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-fadeIn {
          animation: fadeIn 0.6s ease-out forwards;
          opacity: 0;
        }

        .delay-200 { animation-delay: 0.2s; }
        .delay-400 { animation-delay: 0.4s; }
        .delay-500 { animation-delay: 0.5s; }
        .delay-900 { animation-delay: 0.9s; }
      `}</style>
    </>
  );
}