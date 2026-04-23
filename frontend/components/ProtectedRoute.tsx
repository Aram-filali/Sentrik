'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { Loader2 } from 'lucide-react'

interface ProtectedRouteProps {
  children: React.ReactNode
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, token, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && !token) {
      // Sauvegarder l'URL actuelle pour redirection après login
      const currentPath = window.location.pathname
      sessionStorage.setItem('redirectAfterLogin', currentPath)
      
      console.log('🔒 Pas de token, sauvegarde de l\'URL:', currentPath)
      
      // Rediriger vers login
      router.push('/login?message=Connectez-vous pour accéder à cette page')
    }
  }, [loading, token, router])

  // Afficher un loader pendant la vérification
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-16 w-16 text-indigo-600 animate-spin mx-auto mb-4" />
          <p className="text-xl font-semibold text-gray-700">
            Vérification de l'authentification...
          </p>
        </div>
      </div>
    )
  }

  // Pas de token = ne rien afficher (redirection en cours)
  if (!token) {
    return null
  }

  // Token présent = afficher le contenu
  return <>{children}</>
}