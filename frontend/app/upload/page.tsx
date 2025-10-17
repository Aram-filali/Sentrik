'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import FileUpload from '@/components/FileUpload'; // Assurez-vous que ce composant est stylisé
import { uploadFile } from '@/lib/api';
import { Loader2 } from 'lucide-react';

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string>('');
  const router = useRouter();

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    setError('');
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Veuillez sélectionner un fichier');
      return;
    }

    setIsUploading(true);
    setError('');

    try {
      const result = await uploadFile(file);
      
      router.push(`/dashboard/${result.analysis_id}`);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors de l\'upload. Réessayez.');
      setIsUploading(false);
    }
  };

  // NOUVELLES CLASSES APPLIQUÉES
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-16 px-4 sm:px-6 lg:px-8 flex items-start justify-center">
      <div className="w-full max-w-2xl lg:max-w-3xl"> {/* Conteneur principal plus étroit sur mobile */}
        
        {/* En-tête de la page */}
        <div className="text-center mb-10 md:mb-16">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-900 dark:text-white tracking-tight mb-3">
            Upload de Feedbacks 💬
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-400 max-w-md mx-auto">
            Chargez votre fichier pour lancer l'analyse de vos avis clients en quelques secondes.
          </p>
        </div>

        {/* Carte principale d'Upload */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 sm:p-10 border border-gray-100 dark:border-gray-700"> {/* Plus de padding, ombre plus prononcée, bordure */}
          <FileUpload onFileSelect={handleFileSelect} />

          {/* Bouton d'Action (Analyse) */}
          {file && (
            <div className="mt-10 text-center">
              <button
                onClick={handleUpload}
                disabled={isUploading}
                className="w-full sm:w-auto bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-10 py-4 rounded-xl text-xl font-bold shadow-lg hover:from-indigo-700 hover:to-purple-700 transition duration-300 ease-in-out transform hover:scale-[1.02] disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed disabled:shadow-md inline-flex items-center justify-center gap-3"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="h-6 w-6 animate-spin" />
                    <span className='text-sm sm:text-xl'>Analyse en cours...</span>
                  </>
                ) : (
                  <span className='text-sm sm:text-xl'>Lancer l'analyse des {file.name}</span>
                )}
              </button>
            </div>
          )}

          {/* Message d'Erreur */}
          {error && (
            <div className="mt-6 p-4 bg-red-100 dark:bg-red-900 border border-red-300 dark:border-red-700 rounded-xl">
              <p className="text-red-700 dark:text-red-300 text-center font-medium">{error}</p>
            </div>
          )}
        </div>
        <br></br>

        {/* Bloc d'information sur le Format */}
          <h3 className="font-bold text-lg text-gray-900 dark:text-white mb-3 flex items-center gap-2">
            <span className="text-indigo-600 dark:text-indigo-400">💡</span> Format du fichier attendu :
          </h3>
          <ul className="text-sm text-gray-700 dark:text-gray-300 space-y-2 pl-5 list-disc">
            <li className='font-medium'>Une colonne unique pour les **avis/commentaires clients** (le cœur de l'analyse).</li>
            <li>Formats supportés : **CSV** ou **XLSX**.</li>
            <li>Taille maximale : **10MB**.</li>
            <li>Encodage : **UTF-8** fortement recommandé.</li>
          </ul>

        
      </div>
    </div>
  );
}