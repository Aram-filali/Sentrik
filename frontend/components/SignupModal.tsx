'use client';

import { useState } from 'react';
import { X, Check, Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface SignupModalProps {
  isOpen: boolean;
  onClose: () => void;
  trigger: 'after_analysis' | 'export' | 'history' | 'limit_reached' | 'second_analysis';
  analysisData?: {
    total_reviews: number;
    satisfaction: number;
    issues_found: number;
  };
}

const TRIGGER_CONTENT = {
  after_analysis: {
    title: '🎉 Analyse terminée avec succès !',
    subtitle: 'Sauvegardez ces insights précieux',
    description: 'Créez un compte gratuit pour ne jamais perdre vos analyses et suivre vos progrès dans le temps.',
    features: [
      'Historique illimité de vos analyses',
      'Comparaison temporelle des performances',
      'Export PDF de vos rapports',
      'Alertes automatiques sur les tendances'
    ],
    cta: 'Créer mon compte gratuit',
    emoji: '💾'
  },
  export: {
    title: '📄 Export PDF Premium',
    subtitle: 'Générez des rapports professionnels',
    description: 'Créez un compte pour exporter vos analyses en PDF et les partager avec votre équipe.',
    features: [
      'Exports PDF illimités',
      'Personnalisation complète du rapport',
      'Ajout du logo de votre entreprise',
      'Partage sécurisé par email'
    ],
    cta: "M'inscrire pour exporter",
    emoji: '📊'
  },
  history: {
    title: '📊 Historique des analyses',
    subtitle: 'Suivez votre progression',
    description: 'Accédez à toutes vos analyses passées et comparez vos performances dans le temps.',
    features: [
      'Accès à tout votre historique',
      'Graphiques d\'évolution temporelle',
      'Filtres et recherche avancée',
      'Annotations personnalisées'
    ],
    cta: 'Accéder à mon historique',
    emoji: '📈'
  },
  limit_reached: {
    title: '🔥 Limite atteinte !',
    subtitle: 'Continuez sans interruption',
    description: 'Vous avez utilisé votre analyse gratuite. Créez un compte pour 5 analyses par mois.',
    features: [
      '5 analyses gratuites par mois',
      'Historique de toutes vos analyses',
      'Export PDF inclus',
      'Support par email'
    ],
    cta: 'Débloquer mes analyses',
    emoji: '🚀'
  },
  second_analysis: {
    title: '🔥 Vous aimez Sentrik !',
    subtitle: 'Passez à la vitesse supérieure',
    description: 'Créez un compte gratuit pour des analyses illimitées et bien plus encore.',
    features: [
      '5 analyses mensuelles gratuites',
      'Sauvegarde automatique des résultats',
      'Comparaison entre analyses',
      'Notifications sur les changements'
    ],
    cta: 'Continuer avec un compte',
    emoji: '⚡'
  }
};

export default function SignupModal({ isOpen, onClose, trigger, analysisData }: SignupModalProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const content = TRIGGER_CONTENT[trigger];

  if (!isOpen) return null;

  const handleSignup = () => {
    setIsLoading(true);
    router.push('/register');
  };

  const handleLogin = () => {
    router.push('/login');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm animate-fadeIn">
      <div className="relative bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto animate-slideUp">

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-gray-100 transition-colors z-10"
          aria-label="Fermer"
        >
          <X className="h-6 w-6 text-gray-500" />
        </button>

        {/* Header */}
        <div className="p-8 text-center">
          <div className="flex justify-center items-center gap-3 mb-2">
            <span className="text-4xl">{content.emoji}</span>
            <h2 className="text-2xl font-bold text-gray-900">{content.title}</h2>
          </div>
          <p className="text-gray-600 text-lg">{content.subtitle}</p>
        </div>

        {/* Stats (if available) */}
        {analysisData && (
          <div className="bg-gray-50 p-6 border-b border-gray-100">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-indigo-600">{analysisData.total_reviews}</div>
                <div className="text-sm text-gray-600">Avis analysés</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-600">{analysisData.satisfaction.toFixed(0)}%</div>
                <div className="text-sm text-gray-600">Satisfaction</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-orange-600">{analysisData.issues_found}</div>
                <div className="text-sm text-gray-600">Points d'amélioration</div>
              </div>
            </div>
          </div>
        )}

        {/* Content */}
        <div className="px-8 pb-8 space-y-6">

          <p className="text-gray-700 text-base">{content.description}</p>

          {/* Features list */}
          <div className="space-y-2">
            {content.features.map((feature, index) => (
              <div key={index} className="flex items-start gap-3 p-2 rounded-lg hover:bg-gray-50 transition-colors">
                <div className="flex-shrink-0 w-6 h-6 bg-green-100 rounded-full flex items-center justify-center mt-0.5">
                  <Check className="h-4 w-4 text-green-600" />
                </div>
                <span className="text-gray-700 flex-1 text-sm">{feature}</span>
              </div>
            ))}
          </div>

          {/* CTA Buttons empilés */}
          <div className="flex flex-col gap-3 mt-4">
            <button
              onClick={handleSignup}
              disabled={isLoading}
              className="w-full bg-rose-100 text-rose-700 py-3 rounded-lg font-semibold text-lg shadow-sm hover:bg-rose-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <Sparkles className="h-5 w-5" />
              {content.cta}
            </button>

            <button
              onClick={handleLogin}
              className="w-full bg-white text-gray-700 py-3 rounded-lg font-semibold border border-gray-200 hover:bg-gray-50 transition-colors"
            >
              J'ai déjà un compte
            </button>

            <button
              onClick={onClose}
              className="w-full text-gray-500 py-2 text-sm hover:text-gray-700 transition-colors"
            >
              Non merci, continuer sans compte
            </button>
          </div>

          {/* Trust indicators */}
          <div className="mt-6 pt-4 border-t border-gray-200 text-center text-sm text-gray-500 space-y-1">
            <div>Gratuit pour toujours • Sans carte bancaire • Données sécurisées</div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes slideUp {
          from { transform: translateY(20px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }

        .animate-fadeIn { animation: fadeIn 0.2s ease-out; }
        .animate-slideUp { animation: slideUp 0.3s ease-out; }
      `}</style>
    </div>
  );
}
