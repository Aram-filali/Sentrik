'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { Home, History, LogIn, UserPlus, LogOut, Menu, X } from 'lucide-react'

export default function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, isAuthenticated, logout } = useAuth()
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  // Détecter le scroll pour changer l'opacité
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Ne pas afficher la navbar sur certaines pages
  const hiddenRoutes = ['/login', '/register']
  if (hiddenRoutes.includes(pathname)) return null

  // Déterminer quelle page est active
  const isHomePage = pathname === '/'
  const isHistoryPage = pathname === '/history'
  const isUploadPage = pathname === '/upload'
  const isDashboardPage = pathname.startsWith('/dashboard')

  const handleLogout = () => {
    logout()
    router.push('/')
  }

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'bg-white/95 backdrop-blur-md shadow-lg'
          : 'bg-white/70 backdrop-blur-sm'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo */}
          <Link 
            href="/" 
            className="flex items-center gap-2 text-2xl font-bold text-indigo-600 hover:text-indigo-700 transition-colors"
          >
            <span className="bg-gradient-to-r from-indigo-600 to-blue-500 bg-clip-text text-transparent">
              Sentrik
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-1">
            {/* Home - masqué si on est déjà sur la home */}
            {!isHomePage && (
              <Link
                href="/"
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 transition-colors font-medium"
              >
                <Home className="h-4 w-4" />
                Accueil
              </Link>
            )}

            {/* History - masqué si on est déjà sur l'historique */}
            {isAuthenticated && !isHistoryPage && (
              <Link
                href="/history"
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 transition-colors font-medium"
              >
                <History className="h-4 w-4" />
                Historique
              </Link>
            )}

            {/* Séparateur si authentifié */}
            {isAuthenticated && (
              <div className="h-6 w-px bg-gray-300 mx-2" />
            )}

            {/* Buttons selon l'état d'authentification */}
            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                {/* User info */}
                <div className="text-right px-3">
                  <p className="text-sm font-semibold text-gray-900">
                    {user?.full_name || user?.email?.split('@')[0]}
                  </p>
                  <p className="text-xs text-gray-500">
                    {user?.company_name}
                  </p>
                </div>
                
                {/* Logout */}
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors font-medium"
                >
                  <LogOut className="h-4 w-4" />
                  Déconnexion
                </button>
              </div>
            ) : (
              <>
                {/* Login */}
                <Link
                  href="/login"
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 transition-colors font-medium"
                >
                  <LogIn className="h-4 w-4" />
                  Connexion
                </Link>
                
                {/* Signup */}
                <Link
                  href="/register"
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors font-medium shadow-md hover:shadow-lg"
                >
                  <UserPlus className="h-4 w-4" />
                  S'inscrire
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-gray-700 hover:bg-indigo-50 transition-colors"
          >
            {isMobileMenuOpen ? (
              <X className="h-6 w-6" />
            ) : (
              <Menu className="h-6 w-6" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-white/95 backdrop-blur-md border-t border-gray-200 shadow-lg">
          <div className="px-4 py-3 space-y-2">
            
            {/* Home */}
            {!isHomePage && (
              <Link
                href="/"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 transition-colors font-medium"
              >
                <Home className="h-5 w-5" />
                Accueil
              </Link>
            )}

            {/* History */}
            {isAuthenticated && !isHistoryPage && (
              <Link
                href="/history"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 transition-colors font-medium"
              >
                <History className="h-5 w-5" />
                Historique
              </Link>
            )}

            {isAuthenticated ? (
              <>
                {/* User info mobile */}
                <div className="px-4 py-3 bg-gray-50 rounded-lg">
                  <p className="text-sm font-semibold text-gray-900">
                    {user?.full_name || user?.email}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {user?.company_name}
                  </p>
                </div>
                
                {/* Logout mobile */}
                <button
                  onClick={() => {
                    handleLogout()
                    setIsMobileMenuOpen(false)
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors font-medium"
                >
                  <LogOut className="h-5 w-5" />
                  Déconnexion
                </button>
              </>
            ) : (
              <>
                {/* Login mobile */}
                <Link
                  href="/login"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 transition-colors font-medium"
                >
                  <LogIn className="h-5 w-5" />
                  Connexion
                </Link>
                
                {/* Signup mobile */}
                <Link
                  href="/register"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors font-medium shadow-md"
                >
                  <UserPlus className="h-5 w-5" />
                  S'inscrire
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  )
}