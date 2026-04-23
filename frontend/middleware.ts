import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Routes publiques (accessibles sans connexion)
  const publicRoutes = ['/', '/login', '/register']
  
  // Routes protégées (nécessitent une connexion)
  const protectedRoutes = ['/history', '/dashboard']

  // Vérifier si c'est une route publique
  const isPublicRoute = publicRoutes.some(route => pathname === route)
  
  // Vérifier si c'est une route protégée
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route))

  // ⚠️ IMPORTANT: Le middleware ne peut pas accéder à localStorage
  // Il faut vérifier côté client dans les composants
  // On laisse passer toutes les requêtes et on gère l'auth dans les pages

  // Rediriger depuis /login ou /register vers /history si déjà connecté
  // (vérification côté client via useEffect)

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/',
    '/login',
    '/register',
    '/upload',
    '/history/:path*',
    '/dashboard/:path*',
  ],
}