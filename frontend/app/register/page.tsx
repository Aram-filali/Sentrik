'use client'

import React, { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Sparkles, AlertCircle, CheckCircle, Loader2 } from 'lucide-react'
import { migrateAnonymousAnalyses } from '@/lib/api'
// ✅ FIX 1: Import correct des fonctions (pas d'objet sessionManager)
import { 
  getOrCreateSessionId, 
  getAnalysisHistory, 
  clearAnonymousSession,
  AnalysisRecord 
} from '@/lib/sessionManager'

// Messages contextuels selon le trigger
const TRIGGER_MESSAGES = {
  limit_reached: {
    icon: '🔥',
    title: 'Débloquez vos analyses !',
    subtitle: 'Créez votre compte pour continuer à analyser vos feedbacks',
    benefits: [
      '5 analyses gratuites par mois',
      'Historique sauvegardé',
      'Export PDF inclus'
    ]
  },
  after_analysis: {
    icon: '💾',
    title: 'Sauvegardez vos résultats !',
    subtitle: 'Créez un compte pour ne jamais perdre vos analyses',
    benefits: [
      'Accès permanent à vos analyses',
      'Comparaison temporelle',
      'Alertes automatiques'
    ]
  },
  export: {
    icon: '📄',
    title: 'Exportez vos rapports !',
    subtitle: 'Créez un compte pour générer des PDF professionnels',
    benefits: [
      'Export PDF illimité',
      'Personnalisation complète',
      'Partage sécurisé'
    ]
  },
  history: {
    icon: '📊',
    title: 'Suivez votre progression !',
    subtitle: 'Créez un compte pour accéder à votre historique',
    benefits: [
      'Historique complet',
      'Graphiques d\'évolution',
      'Annotations personnalisées'
    ]
  },
  default: {
    icon: '✨',
    title: 'Rejoignez Sentrik',
    subtitle: 'Analysez vos feedbacks clients avec l\'IA',
    benefits: [
      '5 analyses gratuites par mois',
      'Historique illimité',
      'Export PDF inclus'
    ]
  }
}

export default function RegisterPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [fullName, setFullName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { register } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()

  // 🎯 Récupérer le trigger et les stats de session
  const trigger = searchParams.get('trigger') || 'default'
  const message = TRIGGER_MESSAGES[trigger as keyof typeof TRIGGER_MESSAGES] || TRIGGER_MESSAGES.default
  const [sessionStats, setSessionStats] = useState<any>(null)

  useEffect(() => {
    // ✅ FIX 2: Utiliser les fonctions directement
    const sessionId = getOrCreateSessionId()
    const analyses = getAnalysisHistory()
    
    if (analyses && analyses.length > 0) {
      setSessionStats({
        analysisCount: analyses.length,
        sessionId: sessionId
      })
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    // Validation
    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas')
      return
    }

    if (password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères')
      return
    }

    if (!companyName.trim()) {
      setError('Le nom de l\'entreprise est requis')
      return
    }

    setLoading(true)

    try {
      console.log('📝 Inscription en cours...')
      
      // 1️⃣ Créer le compte
      const user = await register(email, password, companyName, fullName || undefined)
      console.log('✅ Compte créé:', user)

      // 2️⃣ 🚨 MIGRATION DES DONNÉES ANONYMES
      const analyses = getAnalysisHistory()
      
      if (analyses && analyses.length > 0) {
        console.log('🔄 Migration des données anonymes en cours...')
        console.log('📦 Données à migrer:', analyses)
        
        try {
          // ✅ FIX 3: Typage correct avec AnalysisRecord
          const analysisIds = analyses.map((a: AnalysisRecord) => a.analysisId)
          
          // Appeler l'endpoint de migration
          const migrationResult = await migrateAnonymousAnalyses(analysisIds)
          
          console.log('✅ Données migrées:', migrationResult)
          
          // Afficher un message si certaines migrations ont échoué
          if (migrationResult.failed_ids && migrationResult.failed_ids.length > 0) {
            console.warn('⚠️ Certaines analyses n\'ont pas pu être migrées:', migrationResult.failed_ids)
          }
          
        } catch (migrationError: any) {
          console.error('⚠️ Erreur migration (non-bloquante):', migrationError)
          // On continue même si la migration échoue
        }
      }

      // 3️⃣ 🧹 NETTOYER LA SESSION ANONYME
      console.log('🧹 Nettoyage de la session anonyme...')
      clearAnonymousSession()
      console.log('✅ Session anonyme nettoyée')

      // 4️⃣ Redirection intelligente selon le trigger
      console.log('🎉 Inscription réussie, redirection...')
      
      if (trigger === 'limit_reached' || trigger === 'after_analysis') {
        router.push('/upload?welcome=true')
      } else if (trigger === 'export') {
        router.push('/history')
      } else if (trigger === 'history') {
        router.push('/history')
      } else {
        router.push('/history')
      }

    } catch (err: any) {
      console.error('❌ Erreur inscription:', err)
      setError(err.message || 'Erreur lors de l\'inscription')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 px-4 py-12">
      <div className="max-w-2xl w-full">
        <div className="grid md:grid-cols-2 gap-6">
          
          {/* 🎨 Colonne gauche - Bénéfices contextuels */}
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-6 flex flex-col justify-center">
            <div className="text-center mb-6">
              <div className="text-5xl mb-3">{message.icon}</div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                {message.title}
              </h2>
              <p className="text-gray-600">
                {message.subtitle}
              </p>
            </div>

            {/* Stats de la session anonyme */}
            {sessionStats && sessionStats.analysisCount > 0 && (
              <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-blue-900 mb-1">
                      Vos analyses seront sauvegardées
                    </p>
                    <p className="text-xs text-blue-700">
                      Vous avez déjà fait <strong>{sessionStats.analysisCount}</strong> analyse{sessionStats.analysisCount > 1 ? 's' : ''}.
                      {sessionStats.analysisCount > 1 ? ' Elles' : ' Elle'} seront automatiquement liées à votre compte !
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Liste des bénéfices */}
            <div className="space-y-3">
              {message.benefits.map((benefit, index) => (
                <div key={index} className="flex items-start gap-3">
                  <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <span className="text-gray-700 text-sm">{benefit}</span>
                </div>
              ))}
            </div>

            {/* Trust badges */}
            <div className="mt-6 pt-6 border-t border-gray-200 text-center">
              <p className="text-xs text-gray-500">
                ✨ Gratuit pour toujours • 🔒 Données sécurisées
              </p>
            </div>
          </div>

          {/* 📝 Colonne droite - Formulaire */}
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="text-center mb-6">
              <h1 className="text-2xl font-bold text-gray-900">
                Créer un compte
              </h1>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                  Email *
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-gray-900 bg-white placeholder-gray-400 text-sm"
                  placeholder="votre@email.com"
                />
              </div>

              <div>
                <label htmlFor="companyName" className="block text-sm font-medium text-gray-700 mb-1">
                  Nom de l'entreprise *
                </label>
                <input
                  id="companyName"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-gray-900 bg-white placeholder-gray-400 text-sm"
                  placeholder="Acme Inc."
                />
              </div>

              <div>
                <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 mb-1">
                  Nom complet
                </label>
                <input
                  id="fullName"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-gray-900 bg-white placeholder-gray-400 text-sm"
                  placeholder="John Doe"
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                  Mot de passe *
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-gray-900 bg-white placeholder-gray-400 text-sm"
                  placeholder="••••••••"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Minimum 6 caractères
                </p>
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
                  Confirmer le mot de passe *
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-gray-900 bg-white placeholder-gray-400 text-sm"
                  placeholder="••••••••"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed mt-4 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Inscription en cours...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    S'inscrire
                  </>
                )}
              </button>
            </form>

            {/* Login Link */}
            <div className="mt-6 text-center">
              <p className="text-gray-600 text-sm">
                Déjà un compte ?{' '}
                <Link 
                  href={`/login${trigger !== 'default' ? `?trigger=${trigger}` : ''}`}
                  className="text-blue-600 hover:text-blue-700 font-semibold"
                >
                  Se connecter
                </Link>
              </p>
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}