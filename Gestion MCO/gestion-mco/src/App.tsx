import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { getCached, setCached, clearAllCache, clearSiteData } from "./utils/cache";
import { AnimatedBackground } from "./components/AnimatedBackground";
import { Toaster } from "./components/ui/sonner";
import { DataProviderWithActivity } from "./contexts/DataProviderWithActivity";
import { supabase } from "./utils/supabase/client";
import { projectId, publicAnonKey } from "./utils/supabase/info";
import { toast } from "sonner";
import { usePresence } from "./hooks/usePresence";
import { useAndroidBackButton } from "./hooks/useAndroidBackButton";
import { useVersionCheck } from "./hooks/useVersionCheck";
import { UpdateBanner } from "./components/UpdateBanner";
import { initFigmaEngine } from "./utils/FigmaEngine";
import { logError } from "./utils/secureLogger";
import { robustSignOut } from "./utils/auth";
import { LoginPage } from "./components/LoginPage";
import { SelectOrgPage } from "./components/features/SelectOrgPage";
import { Dashboard } from "./components/Dashboard";
import { GarageDashboard } from "./components/GarageDashboard";
// import { MechanicDashboard } from "./components/MechanicDashboard"; // REMPLACÉ par MecaniqueCarrosserieDashboard
import MecaniqueCarrosserieDashboard from "./components/MecaniqueCarrosserieDashboard";
import { TaxiFleetDashboard } from "./components/TaxiFleetDashboard";
import { BudgetDashboard } from "./components/BudgetDashboard";
import { OccasionSearchDashboard } from "./components/occasion/OccasionSearchDashboard";
import { FirstUserSetup } from "./components/FirstUserSetup";
import { ForgotPasswordPage } from "./components/ForgotPasswordPage";
import { UpdatePasswordPage } from "./components/UpdatePasswordPage";
import { OrganizationType } from "./components/OrganizationTypeSelector";
import { GoogleOAuthProvider } from '@react-oauth/google';
import { GOOGLE_CLIENT_ID } from './config/google';

// Le client Supabase est maintenant importé comme singleton
// Updated: 2025-01-07 - Fixed Input component forwardRef

type Screen = 'login' | 'selectOrg' | 'dashboard' | 'forgotPassword' | 'updatePassword' | 'firstSetup';

interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: string;
  theme?: string;
}

function App() {
  const [screen, setScreen] = useState<Screen>('login');

  // Si on a été redirigé vers /api/clear-site-data (SPA a servi la page au lieu du serveur), vider et revenir à /
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.pathname === '/api/clear-site-data') {
      clearSiteData().then(() => window.location.replace('/'));
    }
  }, []);

  const [user, setUser] = useState<UserProfile | null>(null);
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [selectedOrg, setSelectedOrg] = useState<any | null>(null);
  const [isLoadingOrgs, setIsLoadingOrgs] = useState(false);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('system');

  // Fonction pour charger le profil utilisateur avec cache et retry optimisé
  // SOLUTION COMPLÈTE : Cache + Retry limité + Pas de Promise.race
  const loadUserProfileWithRetry = async (userId: string, userEmail: string, retryCount = 0) => {
    const maxRetries = 2; // Réduire à 2 tentatives pour éviter les attentes trop longues
    const cacheKey = `user_profile_${userId}`;
    
    // 1. Vérifier le cache d'abord (instantané)
    const cachedProfile = getCached<any>(cacheKey);
    if (cachedProfile && retryCount === 0) {
      const userProfile = {
        id: userId,
        email: userEmail,
        name: cachedProfile.name || userEmail.split('@')[0] || 'Utilisateur',
        role: cachedProfile.role || 'user',
        theme: cachedProfile.theme || 'system'
      };
      setUser(userProfile);
      if (cachedProfile.theme) setTheme(cachedProfile.theme as any);
      
      // Recharger en arrière-plan pour mettre à jour le cache (non bloquant)
      loadUserProfileWithRetry(userId, userEmail, -1); // -1 = mode silencieux (pas de retry)
      return;
    }
    
    // 2. Si pas de cache ou retry, charger depuis Supabase
    try {
      // Ne pas afficher de messages de tentative - chargement silencieux
      // Le cache garantit que l'utilisateur voit son profil immédiatement
      
      // Requête SANS Promise.race pour éviter les AbortError prématurés
      // On laisse Supabase gérer son propre timeout naturellement (60s par défaut)
      const { data: profile, error: profileError } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', userId)
        .single();
      
      if (profileError) {
        const error = profileError;
        
        // Si le profil n'existe vraiment pas (code PGRST116)
        if (error.code === 'PGRST116' || error.message?.includes('No rows')) {
          // Si on a un cache, on l'utilise même s'il est expiré
          if (cachedProfile) {
            const userProfile = {
              id: userId,
              email: userEmail,
              name: cachedProfile.name || userEmail.split('@')[0] || 'Utilisateur',
              role: cachedProfile.role || 'user',
              theme: cachedProfile.theme || 'system'
            };
            setUser(userProfile);
          }
          return;
        }
        
        // Si c'est un AbortError ou timeout et qu'on peut réessayer (seulement si pas en mode silencieux)
        if (retryCount >= 0 && retryCount < maxRetries && 
            (error.name === 'AbortError' || 
             error.name === 'TimeoutError' ||
             error.message?.includes('aborted') || 
             error.message?.includes('signal') ||
             error.message?.includes('Timeout') ||
             error.message?.includes('timeout') ||
             error.message?.includes('fetch'))) {
          // Backoff réduit : 2s, 4s max
          const delay = Math.min(2000 * (retryCount + 1), 4000);
          // Ne pas afficher de message - les AbortError sont normaux sur connexion lente
          // Le cache garantit que l'application fonctionne
          await new Promise(resolve => setTimeout(resolve, delay));
          return loadUserProfileWithRetry(userId, userEmail, retryCount + 1);
        }
        
        // Si on a un cache même expiré, l'utiliser en dernier recours
        if (cachedProfile) {
          // Ne pas afficher de message - utilisation silencieuse du cache
          const userProfile = {
            id: userId,
            email: userEmail,
            name: cachedProfile.name || userEmail.split('@')[0] || 'Utilisateur',
            role: cachedProfile.role || 'user',
            theme: cachedProfile.theme || 'system'
          };
          setUser(userProfile);
        }
        // Si pas de cache et erreur, on continue silencieusement avec le profil minimal
        // (pas besoin d'afficher un message d'erreur)
        return;
      }
      
      // 3. Profil chargé avec succès - sauvegarder dans le cache
      if (profile) {
        // Profil chargé avec succès
        
        // Sauvegarder dans le cache (TTL: 5 minutes)
        setCached(cacheKey, profile, 5);
        
        const userProfile = {
          id: userId,
          email: userEmail,
          name: profile.name || userEmail.split('@')[0] || 'Utilisateur',
          role: profile.role || 'user',
          theme: profile.theme || 'system'
        };
        setUser(userProfile);
        if (profile.theme) setTheme(profile.theme as any);
      }
    } catch (err: any) {
      // Gérer les erreurs non capturées (seulement si pas en mode silencieux)
      if (retryCount >= 0 && retryCount < maxRetries && 
          (err.name === 'AbortError' || err.message?.includes('aborted') || err.message?.includes('fetch'))) {
        const delay = Math.min(2000 * (retryCount + 1), 4000);
        // Ne pas afficher de message - retry silencieux
        await new Promise(resolve => setTimeout(resolve, delay));
        return loadUserProfileWithRetry(userId, userEmail, retryCount + 1);
      }
      
      // Si on a un cache, l'utiliser en dernier recours
      if (cachedProfile) {
        // Utilisation silencieuse du cache
        const userProfile = {
          id: userId,
          email: userEmail,
          name: cachedProfile.name || userEmail.split('@')[0] || 'Utilisateur',
          role: cachedProfile.role || 'user',
          theme: cachedProfile.theme || 'system'
        };
        setUser(userProfile);
      }
      // Si pas de cache et erreur, on continue silencieusement avec le profil minimal
    }
  };

  // Gestionnaire d'erreur global pour capturer les AbortError non gérés
  useEffect(() => {
    // Capturer les erreurs de promesses non gérées (comme les AbortError de Supabase)
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const error = event.reason;
      
      // Ignorer silencieusement les AbortError - c'est normal sur connexion lente
      if (error?.name === 'AbortError' || 
          error?.message?.includes('aborted') || 
          error?.message?.includes('signal is aborted')) {
        // Ne pas afficher l'erreur dans la console - c'est géré normalement
        event.preventDefault(); // Empêcher l'affichage dans la console
        return;
      }
      
      // Pour les autres erreurs, on les laisse passer (elles seront affichées normalement)
    };

    // Capturer les erreurs JavaScript non gérées
    const handleError = (event: ErrorEvent) => {
      const error = event.error;
      
      // Ignorer silencieusement les AbortError
      if (error?.name === 'AbortError' || 
          error?.message?.includes('aborted') || 
          error?.message?.includes('signal is aborted')) {
        event.preventDefault(); // Empêcher l'affichage dans la console
        return;
      }
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    window.addEventListener('error', handleError);

    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      window.removeEventListener('error', handleError);
    };
  }, []);

  // Détection nouveau déploiement : message "Actualisez la page" + vidage cache à l'actualisation
  const { isChecking: isCheckingVersion, updateAvailable, applyUpdate, refreshing } = useVersionCheck();

  // Activer le système de présence
  usePresence();

  // Initialiser le moteur Figma (Alt+D)
  useEffect(() => {
    initFigmaEngine();
  }, []);

  // Gestion du thème
  useEffect(() => {
    const applyTheme = (t: 'light' | 'dark' | 'system') => {
      const root = window.document.documentElement;
      root.classList.remove('light', 'dark');

      if (t === 'system') {
        const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        root.classList.add(systemTheme);
      } else {
        root.classList.add(t);
      }
    };

    if (theme === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handleChange = () => applyTheme('system');
      mediaQuery.addEventListener('change', handleChange);
      applyTheme('system');
      return () => mediaQuery.removeEventListener('change', handleChange);
    } else {
      applyTheme(theme);
    }
  }, [theme]);

  // Vider le cache à chaque chargement/actualisation pour forcer le rechargement des données fraîches
  useEffect(() => {
    clearAllCache();
  }, []);

  // Vérifier s'il y a une session active au chargement
  // ⚠️ ATTENTION : Ne vérifier la session QUE si la vérification de version est terminée
  useEffect(() => {
    // Attendre que la vérification de version soit terminée
    if (isCheckingVersion) return;

    let isCheckingSession = true;

    const checkSession = async () => {
      try {
        // Vérification session en cours
        
        // Vérifier la session Supabase SANS timeout artificiel
        // On laisse Supabase gérer son timeout naturel (60s par défaut)
        // Cela évite les AbortError causés par Promise.race
        let sessionResult;
        try {
          // Pas de Promise.race - laisser Supabase gérer son timeout naturellement
          sessionResult = await supabase.auth.getSession();
        } catch (sessionError: any) {
          // Gérer les AbortError spécifiquement - ne pas afficher d'erreur si c'est juste un AbortError
          // Supabase peut annuler des requêtes pour diverses raisons (timeout interne, etc.)
          // On continue silencieusement avec session null
          if (sessionError.name === 'AbortError' || sessionError.message?.includes('aborted')) {
            // Ne pas afficher d'avertissement - c'est géré normalement par le cache
            sessionResult = { data: { session: null } };
          } else {
            // Autres erreurs sont importantes, on les affiche
            await logError('Erreur vérification session', sessionError);
            throw sessionError;
          }
        }
        
        const { data: { session } } = sessionResult;
        
        if (!isCheckingSession) {
          // Vérification annulée
          return;
        }
        
        if (session) {
          // Session active trouvée
          setAccessToken(session.access_token);
          
          // Profil minimal IMMÉDIAT pour ne pas bloquer l'interface
          const minimalProfile = {
            id: session.user.id,
            email: session.user.email || '',
            name: session.user.email?.split('@')[0] || 'Utilisateur',
            role: 'user',
            theme: 'system'
          };
          setUser(minimalProfile);
          
          // Restaurer selectedOrg du localStorage si présent → rester sur la page (dashboard)
          const stored = localStorage.getItem('selectedOrg');
          if (stored) {
            try {
              const orgData = JSON.parse(stored);
              if (orgData?.id) {
                setSelectedOrg(orgData);
                setScreen('dashboard');
                loadUserProfileWithRetry(session.user.id, session.user.email || '');
                return;
              }
            } catch { /* ignore */ }
          }
          
          setScreen('selectOrg');
          
          // Charger le profil complet en arrière-plan (non bloquant) avec retry
          loadUserProfileWithRetry(session.user.id, session.user.email || '');
        } else {
          // Aucune session active
          setScreen('login');
        }
      } catch (error) {
        await logError('ERREUR lors de checkSession', error);
        // En cas d'erreur, on affiche quand même le login
        setScreen('login');
      } finally {
        isCheckingSession = false;
      }
    };
    
    checkSession();
    
    // Écouter les changements d'auth
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      // Auth change event détecté
      
      if (event === 'SIGNED_IN' && session) {
        // Utilisateur connecté (ID et email masqués pour sécurité)
        setAccessToken(session.access_token);
        
        const minimalProfile = {
          id: session.user.id,
          email: session.user.email || '',
          name: session.user.email?.split('@')[0] || 'Utilisateur',
          role: 'user',
          theme: 'system' as const
        };
        setUser(minimalProfile);
        
        // Rester sur la dernière page : restaurer selectedOrg depuis localStorage si présent
        const stored = localStorage.getItem('selectedOrg');
        if (stored) {
          try {
            const orgData = JSON.parse(stored);
            if (orgData?.id) {
              setSelectedOrg(orgData);
              setScreen('dashboard');
              loadUserProfileWithRetry(session.user.id, session.user.email || '');
              return;
            }
          } catch { /* ignore */ }
        }
        setScreen('selectOrg');
        loadUserProfileWithRetry(session.user.id, session.user.email || '');
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
        setAccessToken(null);
        setOrganizations([]);
        setSelectedOrg(null);
        setScreen('login');
      }
    });
    
    return () => {
      // Nettoyage du listener onAuthStateChange
      subscription.unsubscribe();
    };
  }, [isCheckingVersion]);

  // Charger les organisations quand on arrive sur l'écran de sélection
  // Utiliser une ref pour éviter les appels multiples simultanés
  const isLoadingOrgsRef = useRef(false);
  const hasTriedLoadingRef = useRef(false);
  const loadOrgsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const loadOrgsControllerRef = useRef<AbortController | null>(null);
  
  useEffect(() => {
    // Nettoyer le timeout précédent si le composant se démonte ou change
    if (loadOrgsTimeoutRef.current) {
      clearTimeout(loadOrgsTimeoutRef.current);
      loadOrgsTimeoutRef.current = null;
    }
    
    // Réinitialiser le flag si on change d'écran
    if (screen !== 'selectOrg') {
      hasTriedLoadingRef.current = false;
      isLoadingOrgsRef.current = false;
      // Annuler la requête en cours si on change d'écran
      if (loadOrgsControllerRef.current) {
        loadOrgsControllerRef.current.abort();
        loadOrgsControllerRef.current = null;
      }
      return;
    }
    
    // Charger seulement si toutes les conditions sont réunies ET qu'on n'a pas déjà essayé
    if (screen === 'selectOrg' && accessToken && user && organizations.length === 0 && 
        !isLoadingOrgsRef.current && !hasTriedLoadingRef.current) {
      // Conditions remplies pour charger les organisations
      
      hasTriedLoadingRef.current = true;
      // Appeler loadOrganizations sans mettre isLoadingOrgsRef.current = true
      // La fonction le fera elle-même après avoir vérifié qu'elle n'est pas déjà en cours
      loadOrganizations().catch(async (error) => {
        // Gérer les erreurs silencieusement
        if (error?.name !== 'AbortError' && !error?.message?.includes('aborted')) {
          await logError('Erreur loadOrganizations', error);
        }
        isLoadingOrgsRef.current = false;
      }).then(() => {
        isLoadingOrgsRef.current = false;
        // loadOrganizations terminé
      });
    } else {
      // Conditions non remplies pour charger les organisations
    }
    
    return () => {
      // Cleanup : annuler la requête si le composant se démonte
      if (loadOrgsControllerRef.current) {
        loadOrgsControllerRef.current.abort();
        loadOrgsControllerRef.current = null;
      }
      if (loadOrgsTimeoutRef.current) {
        clearTimeout(loadOrgsTimeoutRef.current);
        loadOrgsTimeoutRef.current = null;
      }
    };
  }, [screen, accessToken, user, organizations.length]);

  const loadOrganizations = async (retryCount = 0) => {
    if (!user) {
      // loadOrganizations: Pas d'utilisateur, arrêt
      setIsLoadingOrgs(false);
      isLoadingOrgsRef.current = false;
      return;
    }
    
    const cacheKey = `organizations_${user.id}`;
    
    // 1. Vérifier le cache d'abord (instantané) - seulement si pas en retry
    if (retryCount === 0) {
      const cachedOrgs = getCached<any[]>(cacheKey);
      if (cachedOrgs && cachedOrgs.length > 0) {
        // Organisations chargées depuis le cache
        setOrganizations(cachedOrgs);
        setIsLoadingOrgs(false);
        isLoadingOrgsRef.current = false;
        
        // Recharger en arrière-plan pour mettre à jour le cache (non bloquant)
        loadOrganizations(-1); // -1 = mode silencieux
        return;
      }
    }
    
    // loadOrganizations appelé
    
    // Si déjà en cours de chargement et qu'on n'est pas en retry, ne pas relancer
    if (isLoadingOrgsRef.current && retryCount === 0) {
      // Chargement déjà en cours
      setIsLoadingOrgs(false);
      return;
    }
    
    // Marquer comme en cours de chargement MAINTENANT (après la vérification)
    isLoadingOrgsRef.current = true;
    setIsLoadingOrgs(true);
    if (retryCount >= 0) {
      // Début du chargement
    }
    
    const maxRetries = 2; // Réduire à 2 tentatives
    
    try {
      // Tentative de chargement des organisations
      
      // Délai progressif pour éviter les conflits avec d'autres requêtes
      // En local, les requêtes peuvent être annulées si lancées trop rapidement
      if (retryCount > 0) {
        const delay = Math.min(500 * retryCount, 1500); // 500ms, 1000ms max
        // Attente avant la requête
        await new Promise(resolve => setTimeout(resolve, delay));
      }
      
      // Vérifier que le composant est toujours monté avant de continuer
      // En mode développement React, le composant peut être démonté/remonté
      if (!user) {
        // User perdu, arrêt
        return;
      }
      
      // Utiliser la requête avec jointure directement (comme sur Vercel)
      // Mais avec une gestion d'erreur plus robuste pour les AbortError
      let result;
      
      try {
        // Requête avec jointure (identique à Vercel qui fonctionne)
        const queryResult = await supabase
          .from('organization_members')
          .select(`
            organization_id,
            role,
            organizations (
              id,
              name,
              type,
              status,
              is_deleted
            )
          `)
          .eq('user_id', user.id);
        
        // Réponse Supabase reçue
        
        if (queryResult.error) {
          throw queryResult.error;
        }
        
        // Traiter les données
        result = {
          data: (queryResult.data || []).filter((item: any) => {
            const hasOrg = !!item.organizations;
            const notDeleted = !item.organizations?.is_deleted;
            return hasOrg && notDeleted;
          }),
          error: null
        };
      } catch (queryError: any) {
        // Erreur dans la requête
        await logError('Erreur requête organisations', queryError);
        result = {
          data: null,
          error: queryError
        };
      }
      
      // Réponse reçue

      // Gérer les erreurs
      if (result.error) {
        const error = result.error;
        
        // Si c'est un AbortError ou timeout et qu'on peut réessayer (seulement si pas en mode silencieux)
        if (retryCount >= 0 && retryCount < maxRetries && 
            (error.name === 'AbortError' || 
             error.name === 'TimeoutError' ||
             error.message?.includes('aborted') || 
             error.message?.includes('signal') ||
             error.message?.includes('Timeout') ||
             error.message?.includes('timeout'))) {
          // Backoff réduit : 2s, 4s max
          const delay = Math.min(2000 * (retryCount + 1), 4000);
          // Ne pas afficher de message - les AbortError sont normaux sur connexion lente
          await new Promise(resolve => setTimeout(resolve, delay));
          return loadOrganizations(retryCount + 1);
        }
        
        // Si on a un cache, l'utiliser en dernier recours
        const cachedOrgs = getCached<any[]>(cacheKey);
        if (cachedOrgs && cachedOrgs.length > 0) {
          // Utilisation du cache après erreur
          setOrganizations(cachedOrgs);
          setIsLoadingOrgs(false);
          isLoadingOrgsRef.current = false;
          return;
        }
        
        // Si toutes les tentatives ont échoué avec AbortError, 
        // c'est probablement un problème d'environnement local
        // On accepte un tableau vide et on laisse l'utilisateur continuer
        if (retryCount >= 0) {
          const isAbortError = error.name === 'AbortError' || 
                               error.message?.includes('aborted') ||
                               error.message?.includes('signal');
          
          if (!isAbortError) {
            await logError('Erreur non récupérable chargement organisations', error);
          }
        }
        
        // Accepter un tableau vide - ne pas bloquer l'application
        setOrganizations([]);
        setIsLoadingOrgs(false);
        isLoadingOrgsRef.current = false;
        
        // Si on est en mode production ou si ce n'est pas un AbortError, afficher un toast
        // Mais ne pas afficher pour AbortError car c'est probablement un problème local
        if (retryCount >= 0 && !(error.name === 'AbortError' || error.message?.includes('aborted'))) {
          toast.error("Impossible de charger les organisations. Vérifiez votre connexion.", {
            duration: 5000
          });
        }
        return;
      }
      
      // Traiter les données et mapper au format attendu
      const orgs = (result.data || [])
        .map((item: any) => {
          // Vérifier que les données sont présentes
          if (!item.organizations) {
            return null;
          }
          
          return {
            id: item.organization_id,
            organization_id: item.organization_id,
            role: item.role,
            name: item.organizations.name || 'Organisation sans nom',
            type: item.organizations.type || 'entreprise',
            is_deleted: item.organizations.is_deleted || false
          };
        })
        .filter((org: any) => org !== null); // Filtrer les null
      
      // Sauvegarder dans le cache (TTL: 5 minutes)
      if (orgs.length > 0) {
        setCached(cacheKey, orgs, 5);
      }
      
      setOrganizations(orgs);
      
      // Mettre les flags à false après avoir chargé les données avec succès
      setIsLoadingOrgs(false);
      isLoadingOrgsRef.current = false;
      
    } catch (error: any) {
      // Si on peut encore réessayer (seulement si pas en mode silencieux)
      if (retryCount >= 0 && retryCount < maxRetries && 
          (error?.name === 'AbortError' || 
           error?.message?.includes('aborted') || 
           error?.message?.includes('signal') ||
           error?.message?.includes('Timeout'))) {
        const delay = Math.min(2000 * (retryCount + 1), 4000);
        // Ne pas afficher de message - retry silencieux
        await new Promise(resolve => setTimeout(resolve, delay));
        return loadOrganizations(retryCount + 1);
      }
      
      // Si on a un cache, l'utiliser en dernier recours
      const cachedOrgs = getCached<any[]>(cacheKey);
      if (cachedOrgs && cachedOrgs.length > 0) {
        // Utilisation du cache après exception
        setOrganizations(cachedOrgs);
        setIsLoadingOrgs(false);
        isLoadingOrgsRef.current = false;
        return;
      }
      
      // Si toutes les tentatives ont échoué et pas de cache
      if (retryCount >= 0) {
        await logError('Échec définitif chargement organisations', error);
      }
      setOrganizations([]);
    } finally {
      // Ne mettre les flags à false que si toutes les tentatives sont épuisées
      // ou si on a réussi à charger les données
      if (retryCount >= 0) {
        // Vérifier si toutes les tentatives sont épuisées
        // Ne pas vérifier organizations.length car il peut être mis à jour après
        const allRetriesExhausted = retryCount >= maxRetries;
        
        if (allRetriesExhausted) {
          setIsLoadingOrgs(false);
          isLoadingOrgsRef.current = false;
          // loadOrganizations terminé
        }
        // Si on a réussi à charger des données, elles seront dans setOrganizations
        // et les flags seront mis à false dans le bloc de succès (ligne 705)
        // Si on est en retry et qu'on n'a pas encore épuisé toutes les tentatives,
        // ne pas mettre les flags à false car on va relancer
      } else {
        // Mode silencieux - ne pas toucher aux flags
      }
    }
  };

  const handleLogin = async (email: string, password: string) => {
    try {
      // Tentative de connexion
      
      // Timeout de sécurité pour la connexion
      const loginPromise = supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      const { data, error } = await Promise.race([
        loginPromise,
        new Promise<{ data: any; error: Error }>((_, reject) => 
          setTimeout(() => reject(new Error('Timeout de connexion (30 secondes)')), 30000)
        )
      ]);

      if (error) throw error;
      
      // Connexion réussie
      // Le useEffect onAuthStateChange s'occupera du reste
    } catch (error) {
      await logError('Erreur de connexion', error);
      throw error;
    }
  };

  const handleLogout = async () => {
    try {
      await robustSignOut();
      // Déconnexion réussie (gère le 403 sur /auth/v1/logout)
      // Le useEffect onAuthStateChange s'occupera du reste
    } catch (error) {
      await logError('Erreur de déconnexion', error);
    }
  };

  const handleOrganizationSelect = (org: any) => {
    // Organisation sélectionnée
    const selectedOrgData = {
      id: org.id || org.organization_id,
      name: org.name,
      type: org.type || 'entreprise', // Fallback si type manquant
      role: org.role
    };
    
    // Données sauvegardées dans localStorage
    
    setSelectedOrg(selectedOrgData);
    localStorage.setItem('selectedOrg', JSON.stringify(selectedOrgData));
    
    // Vérifier que les données sont bien sauvegardées
    const verify = localStorage.getItem('selectedOrg');
    // Vérification localStorage après sauvegarde
    
    // 🔥 Déclencher l'événement pour que DataContext recharge les données
    // Utiliser un CustomEvent pour forcer le rechargement
    const event = new CustomEvent('organizationChanged', { 
      detail: { organizationId: selectedOrgData.id }
    });
    window.dispatchEvent(event);
    // Événement organizationChanged dispatché
    
    // Forcer aussi un événement storage pour être sûr
    window.dispatchEvent(new StorageEvent('storage', {
      key: 'selectedOrg',
      newValue: JSON.stringify(selectedOrgData),
      storageArea: localStorage
    }));
    
    setScreen('dashboard');
  };

  const handleCreateOrg = async (name: string, type: string) => {
    if (!user) return;
    
    try {
      // S'assurer que le type est bien transmis (ne pas utiliser || car "planning" est truthy)
      // Seulement utiliser 'entreprise' si type est vraiment vide/null/undefined
      const finalType = (type && type.trim() !== '') ? type.trim() : 'entreprise';
      
      const { data: newOrg, error: orgError } = await supabase
        .from('organizations')
        .insert([{ 
          name, 
          type: finalType, 
          status: 'active',
          is_deleted: false,
          created_by: user.id 
        }])
        .select('id')
        .single();
        
      if (orgError) {
        await logError('Erreur création organisation', orgError);
        throw orgError;
      }

      const organizationId = newOrg?.id ?? null;
      if (!organizationId) {
        const err = new Error('Organisation créée mais ID non récupéré (vérifier RLS SELECT sur organizations)');
        await logError('Erreur création organisation', err);
        throw err;
      }
      
      const { error: memberError } = await supabase
        .from('organization_members')
        .upsert([{
          organization_id: organizationId,
          user_id: user.id,
          role: 'creator'
        }], {
          onConflict: 'organization_id,user_id'
        });
        
      if (memberError) {
        await logError('Erreur ajout membre', memberError);
        throw memberError;
      }
      toast.success("Organisation créée avec succès");
      // Réinitialiser le flag pour permettre un nouveau chargement
      hasTriedLoadingRef.current = false;
      isLoadingOrgsRef.current = false;
      loadOrganizations();
    } catch (error) {
      await logError('Erreur création organisation', error);
      
      // Message d'erreur plus spécifique
      if (error?.code === '23505') {
        toast.error("Cette organisation existe déjà pour cet utilisateur");
      } else {
        toast.error("Erreur lors de la création de l'organisation");
      }
    }
  };

  const handleDeleteOrg = async (orgId: string) => {
    try {
      // ⚠️ SUPPRESSION RÉELLE (pas soft delete)
      const { error } = await supabase
        .from('organizations')
        .delete()
        .eq('id', orgId);
        
      if (error) throw error;
      toast.success("Organisation supprimée définitivement");
      // Réinitialiser le flag pour permettre un nouveau chargement
      hasTriedLoadingRef.current = false;
      isLoadingOrgsRef.current = false;
      loadOrganizations();
    } catch (error) {
      await logError('Erreur suppression organisation', error);
      toast.error("Erreur lors de la suppression");
    }
  };

  const handleUpdateOrg = async (orgId: string, name: string) => {
    try {
      const { error } = await supabase
        .from('organizations')
        .update({ name })
        .eq('id', orgId);
        
      if (error) throw error;
      
      toast.success("Organisation mise à jour");
      // Réinitialiser le flag pour permettre un nouveau chargement
      hasTriedLoadingRef.current = false;
      isLoadingOrgsRef.current = false;
      loadOrganizations();
    } catch (error) {
      await logError('Erreur mise à jour organisation', error);
      toast.error("Erreur lors de la mise à jour");
    }
  };

  const handleChangeOrganization = () => {
    // Changement d'organisation
    
    localStorage.removeItem('selectedOrg');
    setSelectedOrg(null);
    setScreen('selectOrg');
  };

  const handleFirstUserSetupComplete = async (adminData: { email: string; password: string; name: string }) => {
    try {
      // Configuration du premier utilisateur terminée
      // Se connecter automatiquement
      await handleLogin(adminData.email, adminData.password);
    } catch (error) {
      await logError('Erreur connexion après setup', error);
      setScreen('login');
    }
  };

  // Détecter Android pour ajuster le layout
  const isAndroid = typeof window !== 'undefined' && (
    (window as any).Capacitor?.getPlatform() === 'android' ||
    /android/i.test(navigator.userAgent)
  );

  // Règle 500 : Gestion du bouton retour Android
  useAndroidBackButton({
    onBack: () => {
      const modals = document.querySelectorAll('[role="dialog"]:not([aria-hidden="true"])');
      if (modals.length > 0) {
        const lastModal = modals[modals.length - 1] as HTMLElement;
        const closeButton = lastModal.querySelector('[data-close-dialog], [aria-label*="close" i], [aria-label*="fermer" i], [data-slot="dialog-close"]');
        if (closeButton) {
          (closeButton as HTMLElement).click();
          return true;
        }
        // Ne pas utiliser aria-hidden : un descendant peut avoir le focus → avertissement a11y.
        // Retirer le focus de la modale avant de la masquer.
        const active = document.activeElement as HTMLElement | null;
        if (active && lastModal.contains(active)) {
          active.blur();
          document.body.focus();
        }
        lastModal.style.display = 'none';
        return true;
      }
      return false;
    },
    enabled: true
  });

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <DataProviderWithActivity
        organizationId={
          screen === 'dashboard' && selectedOrg ? (selectedOrg.id ?? selectedOrg.organization_id ?? null) : undefined
        }
      >
        <UpdateBanner onRefresh={applyUpdate} refreshing={refreshing} updateAvailable={updateAvailable} />
        <div 
          className="app-scroll-wrapper size-full relative overflow-x-hidden flex flex-col" 
          style={{ 
            paddingTop: isAndroid ? '0' : '100px', 
            minHeight: isAndroid ? 'auto' : '100vh',
            height: isAndroid ? 'auto' : '100vh',
            maxHeight: isAndroid ? 'none' : '100vh',
            overflowY: isAndroid ? 'visible' : 'auto',
            overflowX: 'hidden',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {/* AnimatedBackground désactivé pour login et forgotPassword car ils ont leur propre fond */}
          {screen !== 'login' && screen !== 'forgotPassword' && <AnimatedBackground />}

        <div 
          className="size-full relative z-10 flex flex-col min-h-0" 
          style={{ 
            minHeight: isAndroid ? 'auto' : 'min-content',
            height: isAndroid ? 'auto' : 'min-content'
          }}
        >
          {screen === 'firstSetup' && (
            <FirstUserSetup onComplete={handleFirstUserSetupComplete} />
          )}

          {screen === 'login' && (
            <LoginPage
              onLogin={handleLogin}
              onForgotPassword={() => setScreen('forgotPassword')}
            />
          )}

          {screen === 'forgotPassword' && (
            <ForgotPasswordPage
              onBack={() => setScreen('login')}
            />
          )}

          {screen === 'updatePassword' && (
            <UpdatePasswordPage
              onSuccess={() => setScreen('login')}
              onCancel={() => setScreen('login')}
            />
          )}

          {screen === 'selectOrg' && user && accessToken && (
            <SelectOrgPage
              organizations={organizations}
              onSelect={handleOrganizationSelect}
              isLoading={isLoadingOrgs}
              onCreateOrg={handleCreateOrg}
              onDeleteOrg={handleDeleteOrg}
              onUpdateOrg={handleUpdateOrg}
              onLogout={handleLogout}
              userEmail={user.email}
              userTheme={theme as 'light' | 'dark' | 'system'}
              onThemeChange={(newTheme: 'light' | 'dark' | 'system') => {
                setTheme(newTheme);
                // Sauvegarder dans localStorage et mettre à jour le profil utilisateur
                if (user) {
                  const updatedUser = { ...user, theme: newTheme };
                  setUser(updatedUser);
                  localStorage.setItem('user', JSON.stringify(updatedUser));
                }
              }}
              userRole={undefined}
              onRetryLoad={() => {
                // Réessayer de charger les organisations - réinitialiser le flag
                // onRetryLoad appelé - Réinitialisation des flags
                hasTriedLoadingRef.current = false;
                isLoadingOrgsRef.current = false; // S'assurer qu'il est à false
                // loadOrganizations() mettra isLoadingOrgsRef.current = true lui-même
                loadOrganizations().finally(() => {
                  isLoadingOrgsRef.current = false;
                });
              }}
            />
          )}

          {screen === 'dashboard' && user && selectedOrg && accessToken && (
            <>
              {(selectedOrg.type === 'mechanic' || selectedOrg.type === 'Mécanique et Carrosserie') ? (
                <MecaniqueCarrosserieDashboard
                  organizationId={selectedOrg.id}
                  organizationName={selectedOrg.name}
                  userEmail={user.email}
                  userRole={user.role === 'admin' ? 'admin' : (selectedOrg.role || user.role)}
                  onLogout={handleLogout}
                  onBackToOrgs={handleChangeOrganization}
                  isDarkMode={theme === 'dark' || theme === 'system'}
                />
              ) : selectedOrg.type === 'taxi-fleet' ? (
                <TaxiFleetDashboard
                  organizationName={selectedOrg.name}
                  userEmail={user.email}
                  onLogout={handleLogout}
                  onBackToOrgs={handleChangeOrganization}
                  userTheme={theme}
                  onThemeChange={(newTheme: 'light' | 'dark' | 'system') => {
                    setTheme(newTheme);
                    if (user) {
                      const updatedUser = { ...user, theme: newTheme };
                      setUser(updatedUser);
                      localStorage.setItem('user', JSON.stringify(updatedUser));
                    }
                  }}
                />
              ) : selectedOrg.type === 'budget' ? (
                <BudgetDashboard
                  organizationName={selectedOrg.name}
                  userEmail={user.email}
                  onLogout={handleLogout}
                  onBackToOrgs={handleChangeOrganization}
                  userTheme={theme}
                  onThemeChange={(newTheme: 'light' | 'dark' | 'system') => {
                    setTheme(newTheme);
                    if (user) {
                      const updatedUser = { ...user, theme: newTheme };
                      setUser(updatedUser);
                      localStorage.setItem('user', JSON.stringify(updatedUser));
                    }
                  }}
                />
              ) : selectedOrg.type === 'recherche-vehicules-occasion' ? (
                <OccasionSearchDashboard
                  organizationId={selectedOrg.id}
                  organizationName={selectedOrg.name}
                  userEmail={user.email}
                  userName={user.name}
                  userRole={user.role === 'admin' ? 'admin' : (selectedOrg.role || user.role)}
                  onLogout={handleLogout}
                  onBackToOrgs={handleChangeOrganization}
                  userTheme={theme}
                  onThemeChange={(newTheme: 'light' | 'dark' | 'system') => {
                    setTheme(newTheme);
                    if (user) {
                      const updatedUser = { ...user, theme: newTheme };
                      setUser(updatedUser);
                      localStorage.setItem('user', JSON.stringify(updatedUser));
                    }
                  }}
                />
              ) : (
                <Dashboard
                  organizationName={selectedOrg.name}
                  userEmail={user.email}
                  onLogout={handleLogout}
                  onBackToOrgs={handleChangeOrganization}
                  userTheme={theme}
                  onThemeChange={(newTheme: 'light' | 'dark' | 'system') => {
                    setTheme(newTheme);
                    if (user) {
                      const updatedUser = { ...user, theme: newTheme };
                      setUser(updatedUser);
                      localStorage.setItem('user', JSON.stringify(updatedUser));
                    }
                  }}
                  userRole={user.role === 'admin' ? 'admin' : (selectedOrg.role || user.role)}
                />
              )}
            </>
          )}
        </div>

        <Toaster position="top-right" />
      </div>
    </DataProviderWithActivity>
    </GoogleOAuthProvider>
  );
}

export default App;
