'use client'

import React, { createContext, useContext, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface User {
  id: string
  email: string
  company_name: string | null
  full_name: string | null
  created_at: string
}

interface AuthContextType {
  user: User | null
  token: string | null
  loading: boolean
  isAuthenticated: boolean  // ✅ Ajouté
  login: (email: string, password: string) => Promise<User>
  logout: () => void
  register: (email: string, password: string, companyName: string, fullName?: string) => Promise<User>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const API_URL = 'http://localhost:8000'

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  // ✅ Calculer isAuthenticated basé sur user et token
  const isAuthenticated = !!user && !!token

  // Charger le token au démarrage
  useEffect(() => {
    const savedToken = localStorage.getItem('token')
    if (savedToken) {
      setToken(savedToken)
      fetchUserInfo(savedToken)
    } else {
      setLoading(false)
    }
  }, [])

  // Récupérer les infos utilisateur
  const fetchUserInfo = async (authToken: string): Promise<User | null> => {
    try {
      const response = await fetch(`${API_URL}/api/me`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
      })
      
      if (response.ok) {
        const userData = await response.json()
        setUser(userData)
        return userData
      } else {
        // Token invalide
        localStorage.removeItem('token')
        setToken(null)
        return null
      }
    } catch (error) {
      console.error('Erreur récupération utilisateur:', error)
      localStorage.removeItem('token')
      setToken(null)
      return null
    } finally {
      setLoading(false)
    }
  }

  const login = async (email: string, password: string): Promise<User> => {
    try {
      const response = await fetch(`${API_URL}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.detail || 'Erreur de connexion')
      }

      const data = await response.json()
      const accessToken = data.access_token

      // Sauvegarder le token
      localStorage.setItem('token', accessToken)
      setToken(accessToken)

      // ✅ Récupérer les infos utilisateur et les retourner
      const userData = await fetchUserInfo(accessToken)
      
      if (!userData) {
        throw new Error('Impossible de récupérer les informations utilisateur')
      }

      return userData
    } catch (error) {
      console.error('Erreur login:', error)
      throw error
    }
  }

  const register = async (
    email: string,
    password: string,
    companyName: string,
    fullName?: string
  ): Promise<User> => {
    try {
      // ✅ Construire le payload avec les bons noms de champs
      const payload: {
        email: string
        password: string
        company_name: string
        full_name?: string
      } = {
        email,
        password,
        company_name: companyName,
      }

      // N'ajouter full_name que s'il existe et n'est pas vide
      if (fullName && fullName.trim()) {
        payload.full_name = fullName.trim()
      }

      console.log('📤 Payload envoyé:', payload)

      const response = await fetch(`${API_URL}/api/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.detail || 'Erreur lors de l\'inscription')
      }

      const data = await response.json()
      const accessToken = data.access_token
      const userData = data.user  // ✅ User directement dans la réponse

      console.log('📥 Réponse backend:', data)

      if (!userData) {
        throw new Error('Aucune donnée utilisateur retournée par le backend')
      }

      // Sauvegarder le token et l'utilisateur
      localStorage.setItem('token', accessToken)
      setToken(accessToken)
      setUser(userData)

      console.log('✅ User récupéré:', userData)

      return userData
    } catch (error) {
      console.error('Erreur register:', error)
      throw error
    }
  }

  const logout = () => {
    localStorage.removeItem('token')
    setUser(null)
    setToken(null)
    router.push('/login')
  }

  return (
    <AuthContext.Provider value={{ 
      user, 
      token, 
      loading, 
      isAuthenticated,  // ✅ Ajouté au provider
      login, 
      logout, 
      register 
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}