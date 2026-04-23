'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import FileUpload from '@/components/FileUpload';
import SignupModal from '@/components/SignupModal';
import { uploadFile, analyzeFile } from '@/lib/api';
import { Loader2, CheckCircle, AlertCircle, Lock } from 'lucide-react';
import { useFreemium } from '@/hooks/useFreemium';

export default function UploadPage() {
  const router = useRouter();
  
  // 🎯 Freemium hook
  const {
    analysisCount,
    remaining,
    canUserAnalyze,
    limitMessage,
    recordAnalysis,
    showSignupModal,
    modalTrigger,
    closeSignupModal
  } = useFreemium();

  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState<'idle' | 'uploading' | 'analyzing' | 'success' | 'error'>('idle');
  const [error, setError] = useState<string>('');
  const [analysisData, setAnalysisData] = useState<any>(null);

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    setError('');
    setCurrentStep('idle');
    setUploadProgress(0);
  };

  /**
   * Main upload and analysis flow:
   * 1. Validates the file and user limits.
   * 2. Uploads the file to the server.
   * 3. Triggers the AI analysis.
   * 4. Records the analysis in the local storage (freemium tracking).
   */
  const handleUpload = async () => {
    if (!file) {
      setError('Veuillez sélectionner un fichier');
      return;
    }

    // Pre-upload validation for freemium users
    if (!canUserAnalyze) {
      setError('Limite d\'analyses atteinte. Créez un compte gratuit pour continuer !');
      return;
    }

    setIsUploading(true);
    setError('');
    setCurrentStep('uploading');

    try {
      // Step 1: Upload the file
      const uploadResult = await uploadFile(file, (progress: number) => {
        setUploadProgress(progress);
      });

      // Step 2: Trigger the analysis on the uploaded file
      setCurrentStep('analyzing');
      const analysisResult = await analyzeFile(uploadResult.file_id);

      // Step 3: Record the analysis for the freemium system
      recordAnalysis(analysisResult.analysis_id, file.name);
      
      // Store data for the conversion modal (social proof)
      setAnalysisData({
        total_reviews: analysisResult.total_reviews || 0,
        satisfaction: analysisResult.positive_percentage || 0,
        issues_found: analysisResult.top_keywords?.length || 0
      });

      setCurrentStep('success');

      // Final step: Redirect to the dashboard
      setTimeout(() => {
        router.push(`/dashboard/${analysisResult.analysis_id}`);
      }, 1500);

    } catch (err: any) {
      console.error('Upload error:', err);
      setCurrentStep('error');
      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        "Erreur lors de l'upload. Vérifiez que le backend est lancé."
      );
      setIsUploading(false);
    }
  };

  const resetUpload = () => {
    setFile(null);
    setIsUploading(false);
    setUploadProgress(0);
    setCurrentStep('idle');
    setError('');
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-16 px-4 sm:px-6 lg:px-8 flex flex-col items-center">
      <div className="w-full max-w-2xl lg:max-w-3xl">
        <br></br>
        {/* En-tête avec badge */}
        <header className="text-center mb-12 pt-12">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-900 dark:text-white mb-3">
            Upload de Feedbacks 💬
          </h1>
          <p className="text-lg sm:text-xl text-gray-600 dark:text-gray-400 max-w-xl mx-auto">
            Chargez votre fichier pour lancer l'analyse de vos avis clients en quelques secondes.
          </p>
          
          {/* Badge de limite */}
          <div className="mt-4 inline-flex items-center gap-2">
            <span className={`px-4 py-2 rounded-full text-sm font-medium ${
              remaining === 0 
                ? 'bg-red-100 text-red-700' 
                : remaining === 1 
                ? 'bg-orange-100 text-orange-700' 
                : 'bg-green-100 text-green-700'
            }`}>
              {limitMessage}
            </span>
          </div>
        </header>

        {/* Carte d'Upload */}
        <section className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl p-8 sm:p-12 border border-gray-100 dark:border-gray-700">
          
          {/* Message limite atteinte */}
          {!canUserAnalyze && (
            <div className="mb-6 p-4 bg-orange-50 border-2 border-orange-200 rounded-lg">
              <div className="flex items-start gap-3">
                <Lock className="h-6 w-6 text-orange-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold text-orange-900 mb-1">
                    🔥 Limite d'analyses atteinte !
                  </p>
                  <p className="text-sm text-orange-700 mb-3">
                    Vous avez utilisé vos {analysisCount} analyses gratuites.
                  </p>
                  <button
                    onClick={() => router.push('/register')}
                    className="bg-orange-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-orange-700 transition"
                  >
                    Créer un compte gratuit → 5 analyses/mois
                  </button>
                </div>
              </div>
            </div>
          )}

          <FileUpload onFileSelect={handleFileSelect} />

          {/* Barre de progression */}
          {(currentStep === 'uploading' || currentStep === 'analyzing') && (
            <div className="mt-8">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {currentStep === 'uploading' ? 'Upload en cours...' : 'Analyse en cours...'}
                </span>
                <span className="text-sm font-medium text-indigo-600">
                  {currentStep === 'uploading' ? `${uploadProgress}%` : 'Traitement...'}
                </span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
                <div
                  className={`h-3 rounded-full transition-all duration-300 ${
                    currentStep === 'uploading'
                      ? 'bg-indigo-600'
                      : 'bg-green-600 animate-pulse'
                  }`}
                  style={{ width: currentStep === 'uploading' ? `${uploadProgress}%` : '100%' }}
                />
              </div>
            </div>
          )}

          {/* Succès */}
          {currentStep === 'success' && (
            <div className="mt-8 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3">
              <CheckCircle className="h-6 w-6 text-green-600" />
              <div>
                <p className="font-semibold text-green-900">Analyse terminée !</p>
                <p className="text-sm text-green-700">Redirection vers le dashboard...</p>
              </div>
            </div>
          )}

          {/* Bouton principal */}
          {file && currentStep === 'idle' && (
            <div className="mt-8 text-center">
              <button
                onClick={handleUpload}
                disabled={isUploading || !canUserAnalyze}
                className="bg-indigo-600 text-white px-8 py-4 rounded-lg text-lg font-semibold hover:bg-indigo-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed inline-flex items-center gap-2"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>Envoi en cours...</span>
                  </>
                ) : !canUserAnalyze ? (
                  <>
                    <Lock className="h-5 w-5" />
                    <span>Limite atteinte</span>
                  </>
                ) : (
                  'Lancer l\'analyse'
                )}
              </button>
              
              {canUserAnalyze && remaining > 0 && (
                <p className="mt-3 text-sm text-gray-600">
                  {remaining === 1 
                    ? '⚠️ Dernière analyse gratuite !' 
                    : `✨ ${remaining} analyses restantes`}
                </p>
              )}
            </div>
          )}

          {/* Erreur */}
          {error && (
            <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
              <AlertCircle className="h-6 w-6 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold text-red-900">Erreur</p>
                <p className="text-sm text-red-700">{error}</p>
                <button
                  onClick={resetUpload}
                  className="mt-3 text-sm text-red-600 hover:text-red-800 underline"
                >
                  Réessayer
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Info format */}
        <section className="mt-10">
          <h3 className="font-bold text-lg sm:text-xl text-gray-900 dark:text-white mb-3 flex items-center gap-2">
            <span className="text-indigo-600 dark:text-indigo-400">💡</span> Format du fichier attendu :
          </h3>
          <ul className="text-sm sm:text-base text-gray-700 dark:text-gray-300 space-y-2 pl-5 list-disc">
            <li className="font-medium">Une colonne unique pour les avis/commentaires clients.</li>
            <li>Formats supportés : <strong>CSV</strong> ou <strong>XLSX</strong>.</li>
            <li>Taille maximale : <strong>10MB</strong>.</li>
            <li>Encodage : <strong>UTF-8</strong> recommandé.</li>
          </ul>
        </section>
      </div>

      {/* ✨ MODAL DE CONVERSION */}
      <SignupModal
        isOpen={showSignupModal}
        onClose={closeSignupModal}
        trigger={modalTrigger as any}
        analysisData={analysisData}
      />
    </div>
  );
}