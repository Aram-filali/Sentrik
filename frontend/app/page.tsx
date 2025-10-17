import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="text-center px-6 py-12 relative">
        {/* Cercle décoratif derrière le contenu */}
        <div className="absolute inset-0 flex justify-center items-center">
          <div className="w-72 h-72 bg-indigo-200 rounded-full opacity-30 animate-pulse"></div>
        </div>

        <h1 className="relative text-8xl font-extrabold text-gray-900 mb-4 animate-fadeIn">
          Sentrik
        </h1>
        <p className="relative text-xl text-gray-700 mb-2 animate-fadeIn delay-200">
          Analyse de Feedbacks clients par IA
        </p>
        <p className="relative text-md text-gray-500 mb-8 animate-fadeIn delay-400">
          Uploadez vos avis, obtenez des insights en quelques secondes
        </p>

        <Link
          href="/upload"
          className="relative inline-block bg-indigo-300 text-gray-900 px-8 py-4 rounded-lg text-lg font-semibold hover:bg-indigo-400 transition shadow-lg hover:shadow-xl transform hover:scale-105"
        >
          Commencer l'analyse →
        </Link>
      </div>
    </div>
  );
}
