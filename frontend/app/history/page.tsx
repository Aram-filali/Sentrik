'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { X, FileText, Download } from 'lucide-react'

// ✅ Configuration de l'URL du backend
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000'

// Fonction utilitaire pour extraire le nom original du fichier
const getOriginalFilename = (filename: string): string => {
  const match = filename.match(/[a-f0-9-]{36}(.+)$/i)
  if (match) {
    const extension = match[1]
    return `fichier${extension}`
  }
  return filename
}

interface Analysis {
  id: string
  filename: string
  total_reviews: number
  avg_sentiment: number
  positive_count: number
  negative_count: number
  neutral_count: number
  created_at: string
}

interface HistoryResponse {
  total: number
  analyses: Analysis[]
}

interface FilePreviewProps {
  fileId: string
  filename: string
  onClose: () => void
}

const FilePreviewModal = ({ fileId, filename, onClose }: FilePreviewProps) => {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [fileData, setFileData] = useState<any>(null)

  useEffect(() => {
    const fetchFilePreview = async () => {
      try {
        setLoading(true)
        const token = localStorage.getItem('token')
        
        // ✅ Appel direct au backend FastAPI
        const response = await fetch(`${BACKEND_URL}/api/results/${fileId}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        })
        
        if (!response.ok) {
          throw new Error('Erreur de chargement')
        }
        
        const data = await response.json()
        setFileData(data)
      } catch (err: any) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchFilePreview()
  }, [fileId, filename])

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center gap-3">
            <FileText className="h-6 w-6 text-blue-600" />
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Aperçu du fichier
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                {getOriginalFilename(filename)}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-4 text-gray-600">Chargement...</p>
              </div>
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
              <p className="text-red-800 font-semibold">Erreur</p>
              <p className="text-red-600 mt-2">{error}</p>
            </div>
          ) : fileData ? (
            <div className="space-y-6">
              {/* Statistiques */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="font-semibold text-blue-900 mb-3">
                  📊 Statistiques du fichier
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-xs text-blue-700">Total avis</p>
                    <p className="text-lg font-bold text-blue-900">
                      {fileData.statistics?.total_reviews || 0}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-green-700">Positifs</p>
                    <p className="text-lg font-bold text-green-900">
                      {fileData.statistics?.positive_count || 0}
                      <span className="text-sm ml-1">
                        ({fileData.statistics?.positive_percentage || 0}%)
                      </span>
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-red-700">Négatifs</p>
                    <p className="text-lg font-bold text-red-900">
                      {fileData.statistics?.negative_count || 0}
                      <span className="text-sm ml-1">
                        ({fileData.statistics?.negative_percentage || 0}%)
                      </span>
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-700">Neutres</p>
                    <p className="text-lg font-bold text-gray-900">
                      {fileData.statistics?.neutral_count || 0}
                      <span className="text-sm ml-1">
                        ({fileData.statistics?.neutral_percentage || 0}%)
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Aperçu des avis */}
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">
                  👁️ Aperçu des avis les plus critiques
                </h3>
                <div className="space-y-3 max-h-96 overflow-auto">
                  {fileData.top_negative_reviews?.slice(0, 5).map((review: any, idx: number) => (
                    <div key={idx} className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span className={`text-xs font-semibold px-2 py-1 rounded ${
                          review.sentiment === 'Négatif' ? 'bg-red-100 text-red-700' :
                          review.sentiment === 'Positif' ? 'bg-green-100 text-green-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {review.sentiment}
                        </span>
                        <div className="flex items-center gap-1">
                          {'⭐'.repeat(review.stars || 0)}
                        </div>
                      </div>
                      <p className="text-sm text-gray-700">{review.text}</p>
                      <p className="text-xs text-gray-500 mt-2">
                        Score: {(review.score * 100).toFixed(1)}% | 
                        Confiance: {(review.confidence * 100).toFixed(1)}%
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Mots-clés problématiques */}
              {fileData.problematic_keywords && fileData.problematic_keywords.length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-3">
                    🔍 Mots-clés problématiques
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {fileData.problematic_keywords.map((kw: any, idx: number) => (
                      <span
                        key={idx}
                        className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm font-medium"
                      >
                        {kw.keyword} ({kw.count})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="border-t p-4 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Fermer
          </button>
          <button
            onClick={() => {
              window.location.href = `/dashboard/${fileId}`
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            Voir l'analyse complète
          </button>
        </div>
      </div>
    </div>
  )
}

export default function HistoryPage() {
  const router = useRouter()
  const [data, setData] = useState<HistoryResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [previewFile, setPreviewFile] = useState<{ id: string; filename: string } | null>(null)

  useEffect(() => {
    fetchHistory()
  }, [])

  const fetchHistory = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('token')
      
      if (!token) {
        router.push('/login')
        return
      }
      
      // ✅ Appel direct au backend FastAPI
      const response = await fetch(`${BACKEND_URL}/api/history`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })
      
      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem('token')
          router.push('/login')
          return
        }
        throw new Error('Erreur de chargement')
      }
      
      const result = await response.json()
      setData(result)
      setError(null)
    } catch (err: any) {
      console.error('Erreur fetch history:', err)
      setError(err.message || 'Une erreur est survenue')
    } finally {
      setLoading(false)
    }
  }

  const handleViewAnalysis = (id: string) => {
    router.push(`/dashboard/${id}`)
  }

  const formatDate = (isoDate: string) => {
    const date = new Date(isoDate)
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-12">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Historique des analyses
              </h1>
              <p className="mt-2 text-gray-600">
                {data?.total || 0} analyse{(data?.total || 0) > 1 ? 's' : ''} au total
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => router.push('/')}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Nouvelle analyse
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Chargement de l'historique...</p>
            </div>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md mx-auto">
            <p className="text-red-800 font-semibold">Erreur</p>
            <p className="text-red-600 mt-2">{error}</p>
            <button
              onClick={fetchHistory}
              className="mt-4 bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
            >
              Réessayer
            </button>
          </div>
        ) : !data?.analyses.length ? (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <div className="max-w-md mx-auto">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <h3 className="mt-4 text-lg font-medium text-gray-900">
                Aucune analyse pour le moment
              </h3>
              <p className="mt-2 text-gray-500">
                Commencez par importer un fichier CSV pour analyser vos avis clients
              </p>
              <button
                onClick={() => router.push('/')}
                className="mt-6 inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Créer votre première analyse →
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {data.analyses.map((analysis) => (
              <div
                key={analysis.id}
                className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow p-6"
              >
                <div className="flex items-center justify-between">
                  {/* Infos principales */}
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setPreviewFile({ id: analysis.id, filename: analysis.filename })}
                        className="text-lg font-semibold text-blue-600 hover:text-blue-800 hover:underline transition-colors text-left"
                      >
                        {getOriginalFilename(analysis.filename)}
                      </button>
                      <FileText className="h-5 w-5 text-gray-400" />
                    </div>
                    <p className="text-sm text-gray-500 mt-1">
                      Analysé le {formatDate(analysis.created_at)}
                    </p>
                    <div className="flex items-center gap-4 mt-2">
                      <span className="text-xs text-gray-600">
                        {analysis.total_reviews} avis
                      </span>
                      <span className="text-xs text-green-600">
                        ✓ {analysis.positive_count} positifs
                      </span>
                      <span className="text-xs text-red-600">
                        ✗ {analysis.negative_count} négatifs
                      </span>
                    </div>
                  </div>

                  {/* Bouton Voir */}
                  <button
                    onClick={() => handleViewAnalysis(analysis.id)}
                    className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium"
                  >
                    Voir détails
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal de prévisualisation */}
      {previewFile && (
        <FilePreviewModal
          fileId={previewFile.id}
          filename={previewFile.filename}
          onClose={() => setPreviewFile(null)}
        />
      )}
    </div>
  )
}