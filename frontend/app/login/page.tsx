'use client'

import React, { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { AlertCircle, LogIn } from 'lucide-react'
import { clearAnonymousSession } from '@/lib/sessionManager'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const searchParams = useSearchParams()
  const router = useRouter()

  // Afficher le message depuis les paramètres d'URL
  const urlMessage = searchParams.get('message')
  const trigger = searchParams.get('trigger')

  useEffect(() => {
    if (urlMessage) {
      setError(urlMessage)
    }
  }, [urlMessage])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!email || !password) {
      setError('Veuillez remplir tous les champs')
      return
    }

    setLoading(true)

    try {
      // 1️⃣ Login
      const user = await login(email, password)
      console.log('✅ Connexion réussie:', user.email)

      // 2️⃣ 🧹 NETTOYER LA SESSION ANONYME
      // Important : supprimer les limites freemium après connexion
      clearAnonymousSession()

      // 3️⃣ Redirection intelligente selon le trigger
      if (trigger === 'limit_reached' || trigger === 'after_analysis') {
        router.push('/upload?welcome=true')
      } else if (trigger === 'export') {
        router.push('/dashboard?action=export')
      } else if (trigger === 'history') {
        router.push('/history')
      } else {
        // Redirection par défaut
        router.push('/upload')
      }

    } catch (err: any) {
      console.error('Erreur login:', err)
      setError(err.message || 'Email ou mot de passe incorrect')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Connexion
          </h1>
          <p className="text-gray-600">
            Connectez-vous à votre compte Sentrik
          </p>
        </div>

        {/* Info Message */}
        {urlMessage && (
          <div className="mb-6 bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded-lg flex items-start gap-2">
            <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
            <p className="text-sm">{urlMessage}</p>
          </div>
        )}

        {/* Message contextuel selon trigger */}
        {trigger && !urlMessage && (
          <div className="mb-6 bg-indigo-50 border border-indigo-200 text-indigo-700 px-4 py-3 rounded-lg">
            <p className="text-sm">
              {trigger === 'limit_reached' && '🔥 Connectez-vous pour continuer vos analyses !'}
              {trigger === 'export' && '📄 Connectez-vous pour exporter vos rapports'}
              {trigger === 'history' && '📊 Connectez-vous pour accéder à votre historique'}
              {trigger === 'after_analysis' && '💾 Connectez-vous pour sauvegarder vos résultats'}
            </p>
          </div>
        )}

        {/* Error Message */}
        {error && !urlMessage && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-gray-900 bg-white placeholder-gray-400"
              placeholder="votre@email.com"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
              Mot de passe
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-gray-900 bg-white placeholder-gray-400"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed mt-6 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                Connexion...
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4" />
                Se connecter
              </>
            )}
          </button>
        </form>

        {/* Register Link */}
        <div className="mt-6 text-center">
          <p className="text-gray-600">
            Pas encore de compte ?{' '}
            <Link 
              href={`/register${trigger ? `?trigger=${trigger}` : ''}`}
              className="text-blue-600 hover:text-blue-700 font-semibold"
            >
              S'inscrire
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}