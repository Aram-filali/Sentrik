'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  getOrCreateSessionId,
  getAnalysisCount,
  incrementAnalysisCount,
  canAnalyze,
  saveAnalysisRecord,
  getAnalysisHistory,
  shouldShowSignupModal,
  markModalAsShown,
  getSessionStats,
  getLimitMessage,
  AnalysisRecord
} from '@/lib/sessionManager';

/**
 * 🎯 Hook React pour gérer le système Freemium
 * 
 * Usage:
 * const { canUserAnalyze, recordAnalysis, showModal, stats } = useFreemium();
 */
export function useFreemium() {
  const [sessionId, setSessionId] = useState<string>('');
  const [analysisCount, setAnalysisCount] = useState<number>(0);
  const [remaining, setRemaining] = useState<number>(0);
  const [canUserAnalyze, setCanUserAnalyze] = useState<boolean>(true);
  const [history, setHistory] = useState<AnalysisRecord[]>([]);
  const [limitMessage, setLimitMessage] = useState<string>('');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);

  // État du modal de conversion
  const [showSignupModal, setShowSignupModal] = useState(false);
  const [modalTrigger, setModalTrigger] = useState<string>('');

  /**
   * 🔄 Initialiser les données de session
   */
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // ✅ Vérifier l'authentification
    const token = localStorage.getItem('token');
    const authenticated = !!token;
    setIsAuthenticated(authenticated);

    if (authenticated) {
      // ✅ Utilisateur connecté = pas de limites freemium
      console.log('✅ Utilisateur authentifié - limites désactivées');
      setCanUserAnalyze(true);
      setRemaining(999); // Illimité
      setAnalysisCount(0);
      setLimitMessage('');
      setSessionId('');
      setHistory([]);
    } else {
      // ❌ Utilisateur anonyme = appliquer les limites
      console.log('❌ Utilisateur anonyme - limites activées');
      const id = getOrCreateSessionId();
      setSessionId(id);
      
      const count = getAnalysisCount();
      setAnalysisCount(count);

      const { allowed, remaining: rem } = canAnalyze();
      setCanUserAnalyze(allowed);
      setRemaining(rem);

      const analysisHistory = getAnalysisHistory();
      setHistory(analysisHistory);

      const message = getLimitMessage();
      setLimitMessage(message);
    }
  }, []);

  /**
   * 📝 Enregistrer une nouvelle analyse
   */
  const recordAnalysis = useCallback((analysisId: string, fileName: string) => {
    // Si l'utilisateur est authentifié, ne pas enregistrer dans le localStorage
    if (isAuthenticated) {
      console.log('✅ Utilisateur authentifié - pas de tracking local');
      return 0;
    }

    const newCount = incrementAnalysisCount();
    setAnalysisCount(newCount);

    saveAnalysisRecord(analysisId, fileName);
    
    const analysisHistory = getAnalysisHistory();
    setHistory(analysisHistory);

    const { allowed, remaining: rem } = canAnalyze();
    setCanUserAnalyze(allowed);
    setRemaining(rem);

    const message = getLimitMessage();
    setLimitMessage(message);

    // Déclencher le modal après la première analyse
    if (newCount === 1) {
      setTimeout(() => {
        triggerSignupModal('after_analysis');
      }, 30000); // 30 secondes après l'analyse
    }

    // Déclencher le modal à la 2ème analyse
    if (newCount === 2) {
      setTimeout(() => {
        triggerSignupModal('second_analysis');
      }, 5000); // 5 secondes après
    }

    return newCount;
  }, [isAuthenticated]);

  /**
   * 🎯 Déclencher le modal de conversion
   */
  const triggerSignupModal = useCallback((trigger: string) => {
    // Ne jamais afficher le modal si l'utilisateur est connecté
    if (isAuthenticated) {
      console.log('✅ Utilisateur connecté - pas de modal');
      return;
    }

    if (shouldShowSignupModal(trigger)) {
      setModalTrigger(trigger);
      setShowSignupModal(true);
      markModalAsShown(trigger);
    }
  }, [isAuthenticated]);

  /**
   * ❌ Fermer le modal
   */
  const closeSignupModal = useCallback(() => {
    setShowSignupModal(false);
  }, []);

  /**
   * 🔄 Rafraîchir les stats
   */
  const refreshStats = useCallback(() => {
    // Vérifier l'auth à chaque refresh
    const token = localStorage.getItem('token');
    const authenticated = !!token;
    setIsAuthenticated(authenticated);

    if (authenticated) {
      // Utilisateur connecté
      setCanUserAnalyze(true);
      setRemaining(999);
      setAnalysisCount(0);
      setLimitMessage('');
    } else {
      // Utilisateur anonyme
      const stats = getSessionStats();
      setSessionId(stats.sessionId);
      setAnalysisCount(stats.analysisCount);
      setRemaining(stats.remaining);
      
      const { allowed } = canAnalyze();
      setCanUserAnalyze(allowed);

      const analysisHistory = getAnalysisHistory();
      setHistory(analysisHistory);

      const message = getLimitMessage();
      setLimitMessage(message);
    }
  }, []);

  /**
   * 🚫 Vérifier la limite avant une action
   */
  const checkLimit = useCallback((action: 'export' | 'history'): boolean => {
    if (isAuthenticated) return true;

    const { allowed } = canAnalyze();
    
    if (!allowed) {
      triggerSignupModal('limit_reached');
      return false;
    }

    return true;
  }, [isAuthenticated, triggerSignupModal]);

  /**
   * 📤 Tenter d'exporter (déclenche modal si nécessaire)
   */
  const tryExport = useCallback(() => {
    if (isAuthenticated) return;
    triggerSignupModal('export');
  }, [isAuthenticated, triggerSignupModal]);

  /**
   * 📚 Tenter d'accéder à l'historique (déclenche modal si nécessaire)
   */
  const tryAccessHistory = useCallback(() => {
    if (isAuthenticated) return;
    triggerSignupModal('history');
  }, [isAuthenticated, triggerSignupModal]);

  return {
    // Session info
    sessionId,
    analysisCount,
    remaining,
    canUserAnalyze,
    limitMessage,
    history,
    isAuthenticated,

    // Actions
    recordAnalysis,
    refreshStats,
    checkLimit,
    tryExport,
    tryAccessHistory,

    // Modal state
    showSignupModal,
    modalTrigger,
    triggerSignupModal,
    closeSignupModal,

    // Stats complets
    stats: {
      sessionId,
      analysisCount,
      remaining,
      historyCount: history.length
    }
  };
}

/**
 * 🎨 Hook pour afficher un badge de limite
 */
export function useFreemiumBadge() {
  const { remaining, analysisCount, isAuthenticated } = useFreemium();

  const getBadgeColor = () => {
    if (isAuthenticated) return 'blue';
    if (remaining === 0) return 'red';
    if (remaining === 1) return 'orange';
    return 'green';
  };

  const getBadgeText = () => {
    if (isAuthenticated) return '✨ Compte actif';
    if (remaining === 0) return '🔒 Limite atteinte';
    return `${remaining} restante${remaining > 1 ? 's' : ''}`;
  };

  return {
    color: getBadgeColor(),
    text: getBadgeText(),
    remaining,
    analysisCount,
    isAuthenticated
  };
}