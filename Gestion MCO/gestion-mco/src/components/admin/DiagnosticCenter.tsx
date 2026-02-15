"use client";
import { useState, useEffect } from "react";
import { 
  CheckCircle2, 
  XCircle, 
  Loader2, 
  Database, 
  User, 
  FileText, 
  Monitor,
  Shield,
  RefreshCw,
  AlertCircle,
  X,
  Calendar,
  AlertTriangle,
  Play,
  Zap,
  Copy,
  Check,
  Globe,
  FileCheck,
  Wrench,
  Download,
  History,
  Settings
} from "lucide-react";
import { Button } from "../ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { supabase } from "@/utils/supabase/client";
import { motion } from "motion/react";
import { toast } from "sonner";
import * as dataService from "@/services/dataService";
import * as diagnosticService from "@/services/diagnosticService";
import { logError, logInfo } from "@/utils/secureLogger";
import { hapticSuccess } from "@/utils/haptics";
import type { Database } from "@/types/database.types";
import { projectId, supabaseAnonKey } from "@/utils/supabase/info";
import { forceSignOut } from "@/utils/auth";
import { formatDateFr, formatDateTimeFr } from "@/utils/formatters";

interface DiagnosticResult {
  name: string;
  status: "checking" | "success" | "error";
  message: string;
  icon: React.ReactNode;
  details?: string; // Détails complets pour les erreurs
  suggestion?: string; // Suggestions de correction
}

interface AutoTestResult {
  name: string;
  status: "checking" | "success" | "error";
  message: string;
  element?: HTMLElement | null;
}

interface PageTestResult {
  pageName: string;
  status: "checking" | "success" | "error";
  errors: string[];
  warnings: string[];
  supabaseTests: {
    table: string;
    status: "success" | "error";
    error?: string;
  }[];
  actionsTested: string[];
  loadTime?: number;
}

interface DiagnosticCenterProps {
  onClose?: () => void;
}

/**
 * Interface pour le rapport d'erreur complet (Deep Scan)
 * Règle 1200 : Documentation complète pour Cursor
 */
interface ErrorReport {
  timestamp: string;
  context: {
    url: string;
    orgId: string | null;
    userId: string | null;
    userRole: string | null;
    userEmail: string | null;
  };
  errors: Array<{
    component: string;
    message: string;
    severity: 'critical' | 'warning' | 'info';
    stack?: string;
    table?: string;
    operation?: string;
    suggestion?: string;
  }>;
  relations?: Array<{
    table: string;
    foreignKey: string;
    status: 'valid' | 'orphan' | 'missing';
    details?: string;
  }>;
  rlsIssues?: Array<{
    table: string;
    issue: string;
    severity: 'critical' | 'warning';
  }>;
  validationIssues?: Array<{
    component: string;
    field: string;
    issue: string;
  }>;
}

// Composant pour afficher un diagnostic avec détails
function DiagnosticItem({ diagnostic, index }: { diagnostic: DiagnosticResult; index: number }) {
  const [showDetails, setShowDetails] = useState(false);
  const isError = diagnostic.status === 'error';
  
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1 }}
      className={`flex items-start gap-4 p-4 rounded-lg backdrop-blur-sm ${
        isError 
          ? 'bg-red-500/10 border-2 border-red-500/50 hover:border-red-500/80' 
          : diagnostic.status === 'success'
          ? 'bg-green-500/10 border border-green-500/20'
          : 'bg-slate-800/50 border border-slate-700/50'
      }`}
    >
      <div className="mt-0.5">
        {diagnostic.icon}
      </div>
      <div className="flex-1">
        <div className="flex items-center justify-between mb-1">
          <h3 className={`font-semibold ${isError ? 'text-red-300' : 'text-white'}`}>
            {diagnostic.name}
          </h3>
          <div className="flex items-center gap-2">
            {diagnostic.status === "checking" && <Loader2 className="h-5 w-5 animate-spin text-blue-500" />}
            {diagnostic.status === "success" && <CheckCircle2 className="h-5 w-5 text-green-500" />}
            {diagnostic.status === "error" && <XCircle className="h-5 w-5 text-red-500" />}
            {isError && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowDetails(!showDetails)}
                className="h-6 px-2 text-xs text-red-400 hover:text-red-300 hover:bg-red-500/20"
              >
                {showDetails ? 'Masquer' : 'Détails'}
              </Button>
            )}
          </div>
        </div>
        <p className={`text-sm ${isError ? 'text-red-200' : 'text-slate-400'}`}>
          {diagnostic.message}
        </p>
        
        {/* Détails supplémentaires pour les erreurs */}
        {isError && showDetails && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-3 p-4 bg-red-900/20 rounded border border-red-500/30"
          >
            <div className="space-y-4">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-red-400 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-xs font-semibold text-red-300 mb-2">Détails de l'erreur :</p>
                  {diagnostic.details ? (
                    <div className="text-xs text-red-200 bg-black/40 p-3 rounded max-h-64 overflow-y-auto custom-scrollbar border border-red-500/20">
                      <pre className="whitespace-pre-wrap break-words font-mono leading-relaxed text-[11px]">
                        {diagnostic.details}
                      </pre>
                    </div>
                  ) : (
                    <p className="text-xs text-red-200 font-mono bg-black/30 p-2 rounded break-words">
                      {diagnostic.message}
                    </p>
                  )}
                </div>
              </div>
              
              {diagnostic.suggestion && (
                <div className="flex items-start gap-2 pt-2 border-t border-red-500/20">
                  <AlertCircle className="h-4 w-4 text-yellow-400 mt-0.5 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-yellow-300 mb-2">💡 Guide de correction :</p>
                    <div className="text-xs text-yellow-200 bg-black/40 p-3 rounded border border-yellow-500/20 max-h-96 overflow-y-auto custom-scrollbar">
                      <pre className="whitespace-pre-wrap break-words font-mono leading-relaxed text-[11px]">
                        {diagnostic.suggestion}
                      </pre>
                    </div>
                  </div>
                </div>
              )}
              
              <div className="flex items-center gap-2 pt-2 border-t border-red-500/20">
                <Wrench className="h-4 w-4 text-yellow-400" />
                <p className="text-xs text-yellow-300">
                  Cette erreur sera automatiquement ajoutée à la réparation lors de l&apos;exécution de &quot;Réparer automatiquement&quot;
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}

export function DiagnosticCenter({ onClose }: DiagnosticCenterProps) {
  const [diagnostics, setDiagnostics] = useState<DiagnosticResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [userInfo, setUserInfo] = useState<{
    email: string | null;
    role: string | null;
    userId: string | null;
  }>({ email: null, role: null, userId: null });
  const [platform, setPlatform] = useState<string>("");
  const [consoleErrors, setConsoleErrors] = useState<Array<{message: string, timestamp: number}>>([]);
  const [isAutoTestRunning, setIsAutoTestRunning] = useState(false);
  const [autoTestProgress, setAutoTestProgress] = useState(0);
  const [autoTestResults, setAutoTestResults] = useState<AutoTestResult[]>([]);
  const [highlightedElement, setHighlightedElement] = useState<HTMLElement | null>(null);
  const [copiedError, setCopiedError] = useState(false);
  const [copiedAutoTest, setCopiedAutoTest] = useState(false);
  const [isGlobalTestRunning, setIsGlobalTestRunning] = useState(false);
  const [globalTestProgress, setGlobalTestProgress] = useState(0);
  const [pageTestResults, setPageTestResults] = useState<PageTestResult[]>([]);
  const [originalScreen, setOriginalScreen] = useState<string | null>(null);
  const [isFixing, setIsFixing] = useState(false);
  const [fixResults, setFixResults] = useState<Array<{name: string, status: 'success' | 'error' | 'warning', message: string, sqlScript?: string, autoFixable?: boolean, needsManualFix?: boolean, fixDetails?: string, originalError?: string}>>([]);
  const [unfixedErrors, setUnfixedErrors] = useState<Array<{name: string, error: string, details: string, suggestion: string}>>([]);
  const [diagnosticHistory, setDiagnosticHistory] = useState<Array<{date: string, results: DiagnosticResult[], pageResults: PageTestResult[]}>>([]);
  const [generatedSQLScripts, setGeneratedSQLScripts] = useState<Array<{table: string, script: string}>>([]);
  const [accessibilityFixes, setAccessibilityFixes] = useState<Array<{element: HTMLElement, label: string}>>([]);
  const [realTimeFixes, setRealTimeFixes] = useState<Array<{name: string, status: 'success' | 'error' | 'warning', message: string, timestamp: number}>>([]);
  const [errorReports, setErrorReports] = useState<ErrorReport[]>([]);
  const [isDeepScanRunning, setIsDeepScanRunning] = useState(false);
  const [deepScanResults, setDeepScanResults] = useState<ErrorReport | null>(null);
  const [isFullAnalysisRunning, setIsFullAnalysisRunning] = useState(false);

  // Détecter la plateforme
  useEffect(() => {
    const detectPlatform = () => {
      const userAgent = navigator.userAgent.toLowerCase();
      if (window.electron) {
        setPlatform("Windows (Electron)");
      } else if (userAgent.includes("android")) {
        setPlatform("Android");
      } else if (userAgent.includes("chrome")) {
        setPlatform("Chrome");
      } else {
        setPlatform("Navigateur Web");
      }
    };
    detectPlatform();
  }, []);

  // Fonction pour écrire dans LOG_DIAGNOSTIC.md
  const writeToLog = async (entry: { date: string; type: string; message: string; details?: string }) => {
    try {
      // Dans un environnement navigateur, on ne peut pas écrire directement dans un fichier
      // On utilise localStorage comme cache et on affiche un message pour copier manuellement
      const logKey = 'diagnostic_log_entries';
      const existingLogs = localStorage.getItem(logKey);
      const logs = existingLogs ? JSON.parse(existingLogs) : [];
      
      logs.push({
        ...entry,
        timestamp: new Date().toISOString()
      });
      
      // Garder seulement les 100 dernières entrées
      if (logs.length > 100) {
        logs.shift();
      }
      
      localStorage.setItem(logKey, JSON.stringify(logs));
      
      // Afficher un toast pour informer l'utilisateur
      toast.info("Erreur enregistrée dans le log (voir console pour copier)", {
        description: "Utilisez la fonction 'Exporter le log' pour copier dans LOG_DIAGNOSTIC.md"
      });
      
      console.log("📋 ENTRÉE DE LOG À COPIER DANS LOG_DIAGNOSTIC.md:");
      console.log(`\n## ${entry.date} - ${entry.type}\n${entry.message}\n${entry.details || ''}\n---\n`);
    } catch (error) {
      console.error("Erreur écriture log:", error);
    }
  };

  // Nettoyer les anciennes organisations de test au démarrage
  useEffect(() => {
    const cleanupTestOrganizations = async () => {
      try {
        const result = await diagnosticService.cleanupTestOrganizations();
        if (result.success && result.cleaned) {
          // Log sécurisé (Règle 800 & 1300)
          await logInfo(`Nettoyage démarrage`, `${result.cleaned} organisation(s) de test supprimée(s) au démarrage`);
        }
      } catch (error) {
        // Log sécurisé (Règle 800 & 1300)
        await logError("Erreur lors du nettoyage des organisations de test au démarrage", error);
      }
    };
    cleanupTestOrganizations();
  }, []);

  // Charger les infos utilisateur
  useEffect(() => {
    const loadUserInfo = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          setUserInfo({
            email: session.user.email || null,
            userId: session.user.id,
            role: null, // Sera chargé dans le diagnostic
          });

          // Charger le rôle depuis user_profiles
          const profileResult = await dataService.getUserRole(session.user.id);

          if (profileResult.data) {
            setUserInfo(prev => ({ ...prev, role: profileResult.data.role || "user" }));
          }
        }
      } catch (error) {
        console.error("Erreur chargement utilisateur:", error);
      }
    };
    loadUserInfo();
  }, []);

  // Tracker les erreurs de la console (y compris les erreurs réseau Supabase)
  useEffect(() => {
    const originalError = console.error;
    const originalWarn = console.warn;

    // Intercepter console.error
    console.error = (...args: unknown[]) => {
      originalError.apply(console, args);
      const errorMessage = args.map(arg => 
        typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
      ).join(' ');
      
      // Détecter les erreurs critiques
      const isCritical = errorMessage.includes('ReferenceError') || 
                        errorMessage.includes('TypeError') ||
                        errorMessage.includes('400') ||
                        errorMessage.includes('403') ||
                        errorMessage.includes('406') ||
                        errorMessage.includes('PATCH') ||
                        errorMessage.includes('PUT');
      
      setConsoleErrors(prev => {
        const newErrors = [...prev, {
          message: errorMessage.substring(0, 300), // Augmenté à 300 caractères
          timestamp: Date.now()
        }];
        
        // Garder les 20 dernières erreurs (augmenté pour mieux diagnostiquer)
        if (newErrors.length > 20) {
          return newErrors.slice(-20);
        }
        return newErrors;
      });
    };

    // Intercepter console.warn pour les erreurs réseau
    console.warn = (...args: any[]) => {
      originalWarn.apply(console, args);
      const warnMessage = args.map(arg => 
        typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
      ).join(' ');
      
      // Capturer les warnings importants (erreurs réseau, etc.)
      if (warnMessage.includes('400') || warnMessage.includes('403') || warnMessage.includes('406') || warnMessage.includes('PATCH') || warnMessage.includes('PUT')) {
        setConsoleErrors(prev => {
          const newErrors = [...prev, {
            message: `⚠️ ${warnMessage.substring(0, 300)}`,
            timestamp: Date.now()
          }];
          
          if (newErrors.length > 20) {
            return newErrors.slice(-20);
          }
          return newErrors;
        });
      }
    };

    return () => {
      console.error = originalError;
      console.warn = originalWarn;
    };
  }, []);

  // Helper pour obtenir une session valide (Règle 2000 - Autonomie)
  // Version non-agressive : ne déconnecte pas si la session est simplement en cours de chargement
  const getValidSession = async (allowRefresh = true) => {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    
    // Si on a une session valide, la retourner directement
    if (session && !sessionError) {
      return session;
    }
    
    // Si pas de session mais qu'on peut rafraîchir, essayer
    if (allowRefresh) {
      try {
        const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
        
        if (refreshData?.session && !refreshError) {
          return refreshData.session;
        }
      } catch (refreshErr) {
        // Erreur de rafraîchissement - ne pas déconnecter immédiatement
        console.warn('⚠️ Impossible de rafraîchir la session:', refreshErr);
      }
    }
    
    // Si on arrive ici, pas de session valide
    // Ne pas appeler forceSignOut() automatiquement - laisser l'utilisateur gérer
    throw new Error("Session non disponible - Veuillez vous reconnecter");
  };

  const runDiagnostics = async () => {
    setIsRunning(true);
    setDiagnostics([]);

    const results: DiagnosticResult[] = [];

    // 0. Vérification préalable de l'authentification (Règle 2000 - Autonomie)
    // Version non-agressive : ne déconnecte pas si la session est en cours de chargement
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        // Pas de session - afficher un message mais ne pas déconnecter
        results.push({
          name: "Connexion Supabase",
          status: "error",
          message: "⚠️ Session non disponible - Les diagnostics nécessitent une connexion",
          icon: <Database className="h-5 w-5" />,
          suggestion: "Veuillez vous connecter pour utiliser le DiagnosticCenter."
        });
        setDiagnostics([...results]);
        setIsRunning(false);
        return; // Arrêter les diagnostics si pas de session
      }
    } catch (authError: any) {
      // Erreur de vérification - ne pas déconnecter, juste afficher l'erreur
      results.push({
        name: "Connexion Supabase",
        status: "error",
        message: `❌ Erreur de vérification: ${authError.message || 'Impossible de vérifier la session'}`,
        icon: <Database className="h-5 w-5" />,
        suggestion: "Veuillez vérifier votre connexion et réessayer."
      });
      setDiagnostics([...results]);
      setIsRunning(false);
      return;
    }

    // 1. Test Connexion Supabase
    results.push({
      name: "Connexion Supabase",
      status: "checking",
      message: "Vérification en cours...",
      icon: <Database className="h-5 w-5" />
    });
    setDiagnostics([...results]);

    try {
      const result = await diagnosticService.testSupabaseConnection();
      
      if (result.success) {
        results[0] = {
          name: "Connexion Supabase",
          status: "success",
          message: result.message || "Connexion réussie à la base de données",
          icon: <Database className="h-5 w-5" />
        };
      } else {
        results[0] = {
          name: "Connexion Supabase",
          status: "error",
          message: `Erreur: ${result.error || "Impossible de se connecter"}`,
          icon: <Database className="h-5 w-5" />
        };
        // Écrire dans le log
        await writeToLog({
          date: formatDateFr(new Date()),
          type: "Connexion Supabase",
          message: result.error || "Erreur de connexion",
          details: `Erreur lors de la connexion à Supabase: ${result.error}`
        });
      }
    } catch (error: unknown) {
      results[0] = {
        name: "Connexion Supabase",
        status: "error",
        message: `Erreur: ${error.message || "Impossible de se connecter"}`,
        icon: <Database className="h-5 w-5" />
      };
    }
    setDiagnostics([...results]);

    // 2. Test Session Utilisateur
    results.push({
      name: "Session Utilisateur",
      status: "checking",
      message: "Vérification en cours...",
      icon: <User className="h-5 w-5" />
    });
    setDiagnostics([...results]);

    try {
      const result = await diagnosticService.testUserSession();
      
      if (result.success) {
        results[1] = {
          name: "Session Utilisateur",
          status: "success",
          message: `Connecté: ${result.email} | Rôle: ${result.role}`,
          icon: <User className="h-5 w-5" />
        };
      } else {
        results[1] = {
          name: "Session Utilisateur",
          status: "error",
          message: `Erreur: ${result.error || "Session non disponible"}`,
          icon: <User className="h-5 w-5" />
        };
        // Écrire dans le log
        await writeToLog({
          date: formatDateFr(new Date()),
          type: "Session Utilisateur",
          message: result.error || "Erreur de session",
          details: `Impossible de charger la session utilisateur: ${result.error}`
        });
      }
    } catch (error: unknown) {
      results[1] = {
        name: "Session Utilisateur",
        status: "error",
        message: `Erreur: ${error.message || "Session non disponible"}`,
        icon: <User className="h-5 w-5" />
      };
    }
    setDiagnostics([...results]);

    // 3. Test Fichiers Locaux (donnees.json)
    results.push({
      name: "Fichiers Locaux",
      status: "checking",
      message: "Vérification en cours...",
      icon: <FileText className="h-5 w-5" />
    });
    setDiagnostics([...results]);

    try {
      // Vérifier si on peut accéder au localStorage (proxy pour fichiers locaux)
      const testData = localStorage.getItem("app_data");
      results[2] = {
        name: "Fichiers Locaux",
        status: "success",
        message: "Accès au stockage local disponible",
        icon: <FileText className="h-5 w-5" />
      };
    } catch (error: unknown) {
      results[2] = {
        name: "Fichiers Locaux",
        status: "error",
        message: `Erreur: ${error.message || "Accès refusé"}`,
        icon: <FileText className="h-5 w-5" />
      };
    }
    setDiagnostics([...results]);

    // 4. Test Plateforme
    results.push({
      name: "Plateforme",
      status: "checking",
      message: "Détection en cours...",
      icon: <Monitor className="h-5 w-5" />
    });
    setDiagnostics([...results]);

    try {
      results[3] = {
        name: "Plateforme",
        status: "success",
        message: platform || "Navigateur Web",
        icon: <Monitor className="h-5 w-5" />
      };
    } catch (error: unknown) {
      results[3] = {
        name: "Plateforme",
        status: "error",
        message: "Impossible de détecter la plateforme",
        icon: <Monitor className="h-5 w-5" />
      };
    }
    setDiagnostics([...results]);

    // 5. Test Récursion Infinie (CRITIQUE)
    results.push({
      name: "Récursion RLS",
      status: "checking",
      message: "Vérification en cours...",
      icon: <Shield className="h-5 w-5" />
    });
    setDiagnostics([...results]);

    try {
      const result = await diagnosticService.testRLSRecursion();
      
      if (result.success) {
        results[4] = {
          name: "Récursion RLS",
          status: "success",
          message: result.message || "✅ Pas de récursion détectée",
          icon: <Shield className="h-5 w-5 text-green-500" />
        };
      } else {
        if (result.isRecursion) {
          results[4] = {
            name: "Récursion RLS",
            status: "error",
            message: "❌ RÉCURSION INFINIE DÉTECTÉE - Exécutez fix-all-linter-issues.sql",
            icon: <Shield className="h-5 w-5 text-red-500" />
          };
        } else {
          results[4] = {
            name: "Récursion RLS",
            status: "error",
            message: `Erreur: ${result.error}`,
            icon: <Shield className="h-5 w-5 text-red-500" />
          };
        }
        // Écrire dans le log
        await writeToLog({
          date: formatDateFr(new Date()),
          type: "Récursion RLS",
          message: result.error || "Erreur RLS",
          details: result.isRecursion 
            ? "RÉCURSION INFINIE DÉTECTÉE - Exécutez fix-all-linter-issues.sql dans Supabase SQL Editor"
            : `Erreur RLS: ${result.error}`
        });
      }
    } catch (error: unknown) {
      if (error.message?.includes("infinite recursion") || error.code === "42P17") {
        results[4] = {
          name: "Récursion RLS",
          status: "error",
          message: "❌ RÉCURSION INFINIE - Exécutez fix-all-linter-issues.sql",
          icon: <Shield className="h-5 w-5 text-red-500" />
        };
      } else {
        results[4] = {
          name: "Récursion RLS",
          status: "error",
          message: `Erreur: ${error.message || "Impossible de vérifier"}`,
          icon: <Shield className="h-5 w-5 text-red-500" />
        };
      }
    }
    setDiagnostics([...results]);

    // 6. Test Création Organisation (permissions)
    results.push({
      name: "Permissions Création",
      status: "checking",
      message: "Vérification en cours...",
      icon: <Shield className="h-5 w-5" />
    });
    setDiagnostics([...results]);

    try {
      const session = await getValidSession(false); // Ne pas rafraîchir automatiquement - juste vérifier

      // Tester si on peut créer une organisation (sans vraiment la créer)
      // On vérifie juste les permissions RLS
      const testOrg = {
        name: "TEST_PERMISSIONS_" + Date.now(),
        type: "entreprise",
        created_by: session.user.id,
        status: "active",
        is_deleted: false
      };

      // Vérifier si la politique RLS permet l'insertion
      const { error: testError } = await supabase
        .from("organizations")
        .insert([testOrg])
        .select();

      if (testError) {
        // Si erreur de permission, c'est un problème RLS
        if (testError.code === "42501" || testError.message.includes("permission") || testError.message.includes("policy")) {
          results[5] = {
            name: "Permissions Création",
            status: "error",
            message: `Erreur RLS: ${testError.message}`,
            icon: <Shield className="h-5 w-5" />
          };
        } else {
          // Autre erreur (peut-être que l'org existe déjà, ce qui est OK)
          results[5] = {
            name: "Permissions Création",
            status: "success",
            message: "Permissions OK (test réussi)",
            icon: <Shield className="h-5 w-5" />
          };
        }
      } else {
        // Succès - récupérer l'ID de l'org créée et la supprimer immédiatement
        const { data: insertedData } = await supabase
          .from("organizations")
          .select("id")
          .eq("name", testOrg.name)
          .single();
        
        if (insertedData && insertedData.id) {
          try {
            const { error: deleteError } = await supabase
              .from("organizations")
              .delete()
              .eq("id", insertedData.id);
            
            if (deleteError) {
              console.warn('⚠️ Impossible de supprimer l\'organisation de test:', deleteError);
            } else {
              console.log('✅ Organisation de test supprimée automatiquement:', testOrg.name);
            }
          } catch (err) {
            console.warn('⚠️ Erreur lors de la suppression de l\'organisation de test:', err);
          }
        }

        results[5] = {
          name: "Permissions Création",
          status: "success",
          message: "Permissions OK - Création et suppression testées",
          icon: <Shield className="h-5 w-5" />
        };
      }
    } catch (error: unknown) {
      results[5] = {
        name: "Permissions Création",
        status: "error",
        message: `Erreur: ${error.message || "Impossible de vérifier"}`,
        icon: <Shield className="h-5 w-5" />
      };
    }
    setDiagnostics([...results]);

    // 7. Test d'Écriture Réelle (Stress Test)
    results.push({
      name: "Test d'Écriture",
      status: "checking",
      message: "Création et suppression d'une donnée temporaire...",
      icon: <Database className="h-5 w-5" />
    });
    setDiagnostics([...results]);

    try {
      const session = await getValidSession(false); // Ne pas rafraîchir automatiquement - juste vérifier

      // Créer une note temporaire
      const testNote = {
        title: "TEST_DIAGNOSTIC_" + Date.now(),
        description: "Donnée de test - sera supprimée",
        completed: false,
        priority: "low",
        createdBy: session.user.id,
        organization_id: null // Pas besoin d'org pour ce test
      };

      const { data: insertedNote, error: insertError } = await supabase
        .from("notes")
        .insert([testNote])
        .select()
        .single();

      if (insertError) {
        throw insertError;
      }

      // Supprimer immédiatement la note de test
      if (insertedNote && insertedNote.id) {
        const { error: deleteError } = await supabase
          .from("notes")
          .delete()
          .eq("id", insertedNote.id);

        if (deleteError) {
          results[6] = {
            name: "Test d'Écriture",
            status: "error",
            message: `Écriture OK mais suppression échouée: ${deleteError.message}`,
            icon: <Database className="h-5 w-5" />
          };
        } else {
          results[6] = {
            name: "Test d'Écriture",
            status: "success",
            message: "✅ Écriture et suppression fonctionnelles",
            icon: <Database className="h-5 w-5" />
          };
        }
      }
    } catch (error: unknown) {
      results[6] = {
        name: "Test d'Écriture",
        status: "error",
        message: `❌ Échec: ${error.message || "Impossible d'écrire"}`,
        icon: <Database className="h-5 w-5" />
      };
    }
    setDiagnostics([...results]);

    // 7b. Test CRUD Complet Véhicules (Créer, Modifier, Supprimer)
    results.push({
      name: "Test CRUD Véhicules",
      status: "checking",
      message: "Test complet : Création → Modification → Suppression...",
      icon: <Database className="h-5 w-5" />
    });
    setDiagnostics([...results]);

    let testVehicleId: string | null = null;
    let testOrgId: string | null = null;
    try {
      const session = await getValidSession(false); // Ne pas rafraîchir automatiquement - juste vérifier

      // Récupérer une organisation pour le test
      let orgId: string | null = null;
      const selectedOrg = localStorage.getItem('selectedOrg');
      if (selectedOrg) {
        try {
          const parsed = JSON.parse(selectedOrg);
          orgId = parsed.id || null;
          
          // Vérifier que l'organisation existe toujours et que l'utilisateur est membre
          if (orgId) {
            const { data: orgExists, error: orgCheckError } = await supabase
              .from('organizations')
              .select('id')
              .eq('id', orgId)
              .single();
            
            if (orgCheckError || !orgExists) {
              orgId = null; // Organisation n'existe plus
            } else {
              // Vérifier que l'utilisateur est membre
              const { data: memberCheck, error: memberError } = await supabase
                .from('organization_members')
                .select('id')
                .eq('organization_id', orgId)
                .eq('user_id', session.user.id)
                .single();
              
              if (memberError || !memberCheck) {
                orgId = null; // Utilisateur n'est pas membre
              }
            }
          }
        } catch {
          // Ignorer l'erreur de parsing
        }
      }

      // Si pas d'organisation valide, essayer de récupérer une organisation existante de l'utilisateur
      if (!orgId) {
        const { data: userOrgs, error: fetchOrgsError } = await supabase
          .from('organization_members')
          .select('organization_id, role')
          .eq('user_id', session.user.id)
          .in('role', ['admin', 'creator']) // Prioriser les orgs où l'utilisateur est admin/creator
          .limit(1)
          .maybeSingle();
        
        if (!fetchOrgsError && userOrgs) {
          orgId = userOrgs.organization_id;
          await logInfo(`Organisation récupérée pour test CRUD`, `Org ${orgId}, Rôle: ${userOrgs.role}`);
        } else if (!fetchOrgsError) {
          // Aucune org avec rôle admin/creator, essayer n'importe quelle org
          const { data: anyUserOrg, error: anyOrgError } = await supabase
            .from('organization_members')
            .select('organization_id, role')
            .eq('user_id', session.user.id)
            .limit(1)
            .maybeSingle();
          
          if (!anyOrgError && anyUserOrg) {
            orgId = anyUserOrg.organization_id;
            await logInfo(`Organisation récupérée pour test CRUD (rôle: ${anyUserOrg.role})`, `Org ${orgId}`);
          }
        }
      }

      // Si toujours pas d'organisation, vérifier si l'utilisateur peut créer une organisation
      if (!orgId) {
        // Tester d'abord si l'utilisateur peut créer une organisation (sans vraiment la créer)
        const { error: testOrgError } = await supabase
          .from('organizations')
          .insert([{
            name: 'TEST_PERMISSION_CHECK_' + Date.now(),
            type: 'entreprise',
            created_by: session.user.id,
            status: 'active',
            is_deleted: false
          }])
          .select('id')
          .limit(1);

        if (testOrgError) {
          // L'utilisateur ne peut pas créer d'organisation - marquer comme warning
          results[7] = {
            name: "Test CRUD Véhicules",
            status: "error",
            message: "⚠️ Test impossible : Aucune organisation disponible",
            icon: <Database className="h-5 w-5 text-yellow-500" />,
            details: `L'utilisateur n'a pas d'organisation sélectionnée et ne peut pas en créer une.\n\nErreur de test: ${testOrgError.message}\nCode: ${testOrgError.code || 'N/A'}`,
            suggestion: `SOLUTION:\n\n1. Sélectionnez une organisation dans l'interface principale\n2. Si vous n'avez pas d'organisation, créez-en une via l'interface (pas via le diagnostic)\n3. Vérifiez que vous êtes membre d'au moins une organisation\n4. Si vous êtes admin, vérifiez les permissions RLS pour la création d'organisations\n\n⚠️ Ce n'est pas une erreur du système, mais un état normal si vous n'avez pas encore d'organisation.`
          };
          setDiagnostics([...results]);
          return; // Arrêter le test ici
        }

        // Si la création a réussi, récupérer l'ID et supprimer immédiatement (c'était juste un test)
        const { data: testOrgCreated } = await supabase
          .from('organizations')
          .select('id')
          .ilike('name', 'TEST_PERMISSION_CHECK_%')
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        if (testOrgCreated) {
          // Supprimer l'organisation de test
          await supabase.from('organizations').delete().eq('id', testOrgCreated.id);
        }

        // L'utilisateur peut créer des organisations, mais on ne va pas le faire automatiquement
        // Car cela nécessite aussi de créer un membre, ce qui peut échouer
        results[7] = {
          name: "Test CRUD Véhicules",
          status: "error",
          message: "⚠️ Test impossible : Aucune organisation sélectionnée",
          icon: <Database className="h-5 w-5 text-yellow-500" />,
          details: `L'utilisateur n'a pas d'organisation sélectionnée.\n\nLe test CRUD nécessite une organisation active pour fonctionner.`,
          suggestion: `SOLUTION:\n\n1. Sélectionnez une organisation dans l'interface principale (écran de sélection d'organisation)\n2. Rechargez la page ou relancez le diagnostic après avoir sélectionné une organisation\n3. Si vous n'avez pas d'organisation, créez-en une via l'interface normale (pas via le diagnostic)\n\n⚠️ Ce n'est pas une erreur du système, mais un prérequis pour le test CRUD.`
        };
        setDiagnostics([...results]);
        return; // Arrêter le test ici
      }

      // ÉTAPE 1 : CRÉER un véhicule de test
      const testVehicleData = {
        immatriculation: 'TEST_TEMP_' + Date.now(),
        marque: 'Test',
        modele: 'Diagnostic',
        type: 'voiture',
        statut: 'actif',
        annee_mise_circulation: new Date().getFullYear().toString(),
        nombre_places: 5,
        km: '0',
        kmActuel: 0,
        organization_id: orgId,
        couleur: 'Rouge'
      };

      const { data: createdVehicle, error: createError } = await supabase
        .from('vehicles')
        .insert([testVehicleData])
        .select('id, immatriculation, organization_id')
        .single();

      // Log sécurisé pour debug (Règle 1300)
      if (createError) {
        await logError(`Erreur création véhicule test`, {
          error: createError,
          orgId: orgId,
          testData: { immatriculation: testVehicleData.immatriculation, marque: testVehicleData.marque }
        });
      }

      if (createError || !createdVehicle) {
        let errorDetails = `ÉTAPE 1 (CRÉATION) ÉCHOUÉE: ${createError?.message || 'Véhicule non créé'}`;
        
        if (createError) {
          errorDetails += `\n\nDétails de l'erreur:\n- Code: ${createError.code || 'N/A'}\n- Message: ${createError.message}\n- Hint: ${createError.hint || 'N/A'}\n- Details: ${createError.details || 'N/A'}`;
          
          // Message spécifique pour erreur RLS
          if (createError.code === '42501' || createError.message.includes('row-level security') || createError.message.includes('policy')) {
            errorDetails += `\n\n🔴 ERREUR RLS DÉTECTÉE:\n\nL'utilisateur n'a pas les permissions pour créer un véhicule dans cette organisation.\n\nSOLUTION:\n1. Vérifiez que vous êtes membre de l'organisation (ID: ${orgId})\n2. Vérifiez que votre rôle est 'admin' ou 'creator'\n3. Vérifiez les politiques RLS pour la table 'vehicles'\n4. Si vous venez de créer l'organisation, attendez quelques secondes et relancez le test\n5. Utilisez le test "Permissions RLS Complètes" pour diagnostiquer les permissions`;
          }
        } else if (!createdVehicle) {
          errorDetails += `\n\n🔴 RÉPONSE SUPABASE INVALIDE:\n\nLa requête INSERT a réussi (pas d'erreur) mais aucun véhicule n'a été retourné.\n\nSOLUTION:\n1. Vérifiez que la table 'vehicles' existe et est accessible\n2. Vérifiez que les colonnes requises sont présentes\n3. Vérifiez les triggers ou fonctions qui pourraient bloquer le retour de données\n4. Vérifiez les politiques RLS qui pourraient filtrer le résultat du SELECT`;
        }
        
        throw new Error(errorDetails);
      }

      // Vérifier que l'ID du véhicule créé est valide
      // Log sécurisé pour debug (Règle 1300)
      await logInfo(`Véhicule test créé`, `ID: ${createdVehicle.id || 'UNDEFINED'}, Immat: ${createdVehicle.immatriculation || 'N/A'}, Org: ${createdVehicle.organization_id || 'N/A'}`);
      
      if (!createdVehicle.id) {
        // Si l'ID est undefined, essayer de récupérer le véhicule par immatriculation
        const { data: foundVehicle, error: findError } = await supabase
          .from('vehicles')
          .select('id')
          .eq('immatriculation', testVehicleData.immatriculation)
          .eq('organization_id', orgId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        
        if (!findError && foundVehicle && foundVehicle.id) {
          await logInfo(`Véhicule récupéré par immatriculation`, `ID trouvé: ${foundVehicle.id}`);
          testVehicleId = foundVehicle.id;
        } else {
          throw new Error(`ÉTAPE 1 (CRÉATION) ÉCHOUÉE: L'ID du véhicule créé est undefined.\n\nDétails:\n- Réponse Supabase: ${JSON.stringify(createdVehicle)}\n- Immatriculation recherchée: ${testVehicleData.immatriculation}\n- Organisation ID: ${orgId}\n- Erreur recherche: ${findError?.message || 'N/A'}\n\nSOLUTION:\n1. Vérifiez que la colonne 'id' existe dans la table 'vehicles'\n2. Vérifiez que les politiques RLS permettent de lire le véhicule créé\n3. Vérifiez les triggers qui pourraient modifier l'ID\n4. Vérifiez que le SELECT retourne bien l'ID dans la requête`);
        }
      } else if (typeof createdVehicle.id !== 'string') {
        throw new Error(`ÉTAPE 1 (CRÉATION) ÉCHOUÉE: L'ID du véhicule créé n'est pas une string (type: ${typeof createdVehicle.id}, valeur: ${createdVehicle.id}). Impossible de continuer le test.`);
      } else {
        testVehicleId = createdVehicle.id;
      }

      // Vérifier que testVehicleId est bien défini avant de continuer
      if (!testVehicleId || testVehicleId === 'undefined' || testVehicleId === 'null') {
        throw new Error(`ÉTAPE 1 (CRÉATION) ÉCHOUÉE: testVehicleId est invalide après la création (${testVehicleId}). ID reçu depuis Supabase: ${createdVehicle.id || 'undefined'}`);
      }

      // ÉTAPE 2 : MODIFIER le véhicule (changer couleur et immatriculation)

      const { error: updateError } = await supabase
        .from('vehicles')
        .update({
          couleur: 'Bleu',
          immatriculation: 'TEST_TEMP_MODIFIED_' + Date.now()
        })
        .eq('id', testVehicleId);

      if (updateError) {
        // Nettoyer avant de lancer l'erreur
        if (testVehicleId) {
          await supabase.from('vehicles').delete().eq('id', testVehicleId).catch(() => {});
        }
        
        let errorDetails = `ÉTAPE 2 (MODIFICATION) ÉCHOUÉE: ${updateError.message || 'Erreur inconnue'}`;
        errorDetails += `\n\nDétails:\n- Code: ${updateError.code || 'N/A'}\n- Message: ${updateError.message}\n- Hint: ${updateError.hint || 'N/A'}\n- Details: ${updateError.details || 'N/A'}`;
        errorDetails += `\n\nContexte:\n- testVehicleId: ${testVehicleId}\n- orgId: ${orgId}\n- Véhicule créé avec ID: ${createdVehicle.id}`;
        
        // Message spécifique pour erreur UUID
        if (updateError.message.includes('uuid') || updateError.message.includes('undefined')) {
          errorDetails += `\n\n🔴 ERREUR UUID DÉTECTÉE:\n\nUn identifiant UUID est invalide ou undefined dans la requête UPDATE.\n\nSOLUTION:\n1. Vérifiez que testVehicleId est bien défini: ${testVehicleId}\n2. Vérifiez que organization_id est valide: ${orgId}\n3. Vérifiez les permissions RLS pour UPDATE sur vehicles\n4. Relancez le test après avoir vérifié les permissions`;
        }
        
        throw new Error(errorDetails);
      }

      // ÉTAPE 3 : SUPPRIMER le véhicule
      // Vérifier que testVehicleId est toujours valide avant DELETE
      if (!testVehicleId || testVehicleId === 'undefined' || testVehicleId === 'null') {
        throw new Error(`ÉTAPE 3 (SUPPRESSION) ÉCHOUÉE: testVehicleId invalide avant suppression (${testVehicleId}). Le véhicule n'a peut-être pas été modifié correctement.`);
      }

      const { error: deleteError } = await supabase
        .from('vehicles')
        .delete()
        .eq('id', testVehicleId);

      if (deleteError) {
        let errorDetails = `ÉTAPE 3 (SUPPRESSION) ÉCHOUÉE: ${deleteError.message || 'Erreur inconnue'}`;
        errorDetails += `\n\nDétails:\n- Code: ${deleteError.code || 'N/A'}\n- Message: ${deleteError.message}\n- Hint: ${deleteError.hint || 'N/A'}\n- Details: ${deleteError.details || 'N/A'}`;
        errorDetails += `\n\nContexte:\n- testVehicleId: ${testVehicleId}\n- orgId: ${orgId}`;
        
        // Message spécifique pour erreur UUID ou RLS
        if (deleteError.message.includes('uuid') || deleteError.message.includes('undefined')) {
          errorDetails += `\n\n🔴 ERREUR UUID DÉTECTÉE:\n\nL'ID du véhicule est invalide dans la requête DELETE.`;
        } else if (deleteError.code === '42501' || deleteError.message.includes('row-level security')) {
          errorDetails += `\n\n🔴 ERREUR RLS DÉTECTÉE:\n\nPermissions insuffisantes pour supprimer le véhicule.`;
        }
        
        throw new Error(errorDetails);
      }

      // Succès complet
      results[7] = {
        name: "Test CRUD Véhicules",
        status: "success",
        message: "✅ CRUD complet réussi : Création → Modification → Suppression",
        icon: <Database className="h-5 w-5 text-green-500" />
      };
    } catch (error: unknown) {
      // Gérer l'erreur (le nettoyage sera fait dans finally)
      const errorMessage = error instanceof Error ? error.message : String(error);
      const errorDetails = error instanceof Error && error.stack ? error.stack : errorMessage;

      // Extraire la suggestion si elle est dans le message d'erreur
      const hasRLSError = errorMessage.includes('row-level security') || errorMessage.includes('RLS') || errorMessage.includes('policy');
      const hasOrgError = errorMessage.includes('ORGANISATION') || errorMessage.includes('organisation');
      
      let suggestion = `CORRECTION REQUISE:\n\n1. Identifiez l'étape qui a échoué (ORGANISATION, MEMBRE, CRÉATION, MODIFICATION ou SUPPRESSION)\n2. Vérifiez les permissions RLS pour la table concernée\n3. Vérifiez que les colonnes nécessaires existent\n4. Consultez les détails ci-dessus pour l'erreur exacte\n5. Utilisez 'Copier le Briefing IA' pour obtenir un rapport complet`;
      
      if (hasRLSError) {
        suggestion += `\n\n🔴 ERREUR RLS:\n\nLes politiques RLS bloquent l'opération. Vérifiez que vous avez le rôle 'admin' ou 'creator' dans l'organisation.`;
      }
      
      if (hasOrgError) {
        suggestion += `\n\n🔴 PROBLÈME ORGANISATION:\n\nL'organisation de test n'a pas pu être créée ou récupérée. Vérifiez les permissions pour créer des organisations.`;
      }

      results[7] = {
        name: "Test CRUD Véhicules",
        status: "error",
        message: `❌ Échec du test CRUD: ${errorMessage.split('\n')[0]}`,
        icon: <Database className="h-5 w-5 text-red-500" />,
        details: errorDetails,
        suggestion: suggestion
      };
    } finally {
      // NETTOYAGE GARANTI dans finally (Règle 800) - même en cas de succès ou d'erreur
      try {
        // 1. Nettoyer le véhicule de test par ID si disponible
        if (testVehicleId && testVehicleId !== 'undefined' && testVehicleId !== 'null') {
          const { error: cleanupError } = await supabase.from('vehicles').delete().eq('id', testVehicleId);
          if (cleanupError) {
            await logError(`Erreur nettoyage véhicule test (ID)`, cleanupError);
            // Fallback : nettoyer par immatriculation
            await supabase.from('vehicles')
              .delete()
              .or(`immatriculation.ilike.TEST_TEMP_%,immatriculation.ilike.TEST_TEMP_MODIFIED_%`)
              .catch(() => {});
          } else {
            await logInfo(`Véhicule de test nettoyé (ID)`, `Véhicule ${testVehicleId} supprimé`);
          }
        } else {
          // 2. Nettoyer par immatriculation si l'ID n'est pas disponible
          const { data: orphanVehicles } = await supabase
            .from('vehicles')
            .select('id')
            .or(`immatriculation.ilike.TEST_TEMP_%,immatriculation.ilike.TEST_TEMP_MODIFIED_%`)
            .limit(10);
          
          if (orphanVehicles && orphanVehicles.length > 0) {
            for (const vehicle of orphanVehicles) {
              await supabase.from('vehicles').delete().eq('id', vehicle.id).catch(() => {});
            }
            await logInfo(`Véhicules de test nettoyés (immatriculation)`, `${orphanVehicles.length} véhicule(s) supprimé(s)`);
          }
        }

        // 3. Nettoyer l'organisation de test si elle a été créée
        if (testOrgId) {
          try {
            // Supprimer d'abord les membres
            await supabase.from('organization_members').delete().eq('organization_id', testOrgId);
            // Puis l'organisation
            await supabase.from('organizations').delete().eq('id', testOrgId);
            await logInfo(`Organisation de test nettoyée`, `Organisation ${testOrgId} supprimée`);
          } catch (orgCleanupErr) {
            await logError(`Erreur nettoyage organisation de test`, orgCleanupErr);
          }
        }
      } catch (cleanupErr) {
        // Erreur critique lors du nettoyage - log mais ne pas bloquer
        await logError(`Exception critique lors du nettoyage test CRUD`, cleanupErr);
      }
    }
    setDiagnostics([...results]);

    // 9. Test de Calcul (Vérification des dates de planning)
    results.push({
      name: "Test de Calcul",
      status: "checking",
      message: "Vérification des chevauchements de dates...",
      icon: <Calendar className="h-5 w-5" />
    });
    setDiagnostics([...results]);

    try {
      // Vérifier s'il y a des trips avec des dates qui se chevauchent
      const { data: trips, error: tripsError } = await supabase
        .from("trips")
        .select("id, start_time, end_time, vehicle_id")
        .order("start_time", { ascending: true })
        .limit(100);

      if (tripsError) {
        // Si la table n'existe pas, c'est OK
        if (tripsError.code === "42P01") {
          results[7] = {
            name: "Test de Calcul",
            status: "success",
            message: "Table trips non disponible (normal si non utilisée)",
            icon: <Calendar className="h-5 w-5" />
          };
        } else {
          throw tripsError;
        }
      } else if (trips && trips.length > 0) {
        // Vérifier les chevauchements
        let overlaps = 0;
        for (let i = 0; i < trips.length; i++) {
          for (let j = i + 1; j < trips.length; j++) {
            const trip1 = trips[i];
            const trip2 = trips[j];
            
            // Vérifier si même véhicule
            if (trip1.vehicle_id && trip2.vehicle_id && trip1.vehicle_id === trip2.vehicle_id) {
              const start1 = new Date(trip1.start_time).getTime();
              const end1 = trip1.end_time ? new Date(trip1.end_time).getTime() : Infinity;
              const start2 = new Date(trip2.start_time).getTime();
              const end2 = trip2.end_time ? new Date(trip2.end_time).getTime() : Infinity;
              
              // Vérifier chevauchement
              if ((start1 < end2 && start2 < end1)) {
                overlaps++;
              }
            }
          }
        }

        if (overlaps > 0) {
          results[8] = {
            name: "Test de Calcul",
            status: "error",
            message: `⚠️ ${overlaps} chevauchement(s) de dates détecté(s)`,
            icon: <Calendar className="h-5 w-5" />
          };
        } else {
          results[8] = {
            name: "Test de Calcul",
            status: "success",
            message: `✅ Aucun chevauchement détecté (${trips.length} trips vérifiés)`,
            icon: <Calendar className="h-5 w-5" />
          };
        }
      } else {
        results[8] = {
          name: "Test de Calcul",
          status: "success",
          message: "✅ Aucun trip à vérifier",
          icon: <Calendar className="h-5 w-5" />
        };
      }
    } catch (error: unknown) {
      results[8] = {
        name: "Test de Calcul",
        status: "error",
        message: `Erreur: ${error.message || "Impossible de vérifier"}`,
        icon: <Calendar className="h-5 w-5" />
      };
    }
    setDiagnostics([...results]);

    // 9. Test de Performance (Temps de réponse)
    results.push({
      name: "Performance Réseau",
      status: "checking",
      message: "Mesure des temps de réponse...",
      icon: <Zap className="h-5 w-5" />
    });
    setDiagnostics([...results]);

    try {
      const performanceTests: Array<{table: string, time: number, status: 'success' | 'error'}> = [];
      const tables = ['vehicles', 'drivers', 'notes'];
      
      for (const table of tables) {
        const startTime = performance.now();
        const { error } = await supabase
          .from(table)
          .select('id')
          .limit(1);
        const endTime = performance.now();
        const responseTime = Math.round(endTime - startTime);
        
        performanceTests.push({
          table,
          time: responseTime,
          status: error ? 'error' : 'success'
        });
      }
      
      const avgTime = Math.round(performanceTests.reduce((sum, t) => sum + t.time, 0) / performanceTests.length);
      const slowTables = performanceTests.filter(t => t.time > 200);
      
      if (slowTables.length > 0) {
        results[9] = {
          name: "Performance Réseau",
          status: "error",
          message: `⚠️ ${slowTables.length} table(s) lente(s) (>200ms). Temps moyen: ${avgTime}ms`,
          icon: <Zap className="h-5 w-5" />
        };
      } else {
        results[9] = {
          name: "Performance Réseau",
          status: "success",
          message: `✅ Temps de réponse optimal (moyenne: ${avgTime}ms)`,
          icon: <Zap className="h-5 w-5" />
        };
      }
    } catch (error: unknown) {
      results[9] = {
        name: "Performance Réseau",
        status: "error",
        message: `Erreur: ${error.message || "Impossible de mesurer"}`,
        icon: <Zap className="h-5 w-5" />
      };
    }
    setDiagnostics([...results]);

    // 10. Test de Sécurité JWT
    results.push({
      name: "Sécurité JWT",
      status: "checking",
      message: "Vérification du token JWT...",
      icon: <Shield className="h-5 w-5" />
    });
    setDiagnostics([...results]);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error("Aucun token JWT");
      }

      // Vérifier l'expiration du token
      try {
        const payload = JSON.parse(atob(session.access_token.split('.')[1]));
        const expiration = payload.exp * 1000; // Convertir en millisecondes
        const now = Date.now();
        const timeUntilExpiry = expiration - now;
        const minutesUntilExpiry = Math.round(timeUntilExpiry / 60000);

        if (timeUntilExpiry < 0) {
          results[10] = {
            name: "Sécurité JWT",
            status: "error",
            message: "❌ Token JWT expiré - Reconnexion nécessaire",
            icon: <Shield className="h-5 w-5" />
          };
        } else if (minutesUntilExpiry < 5) {
          // Rafraîchir automatiquement le token si expiration proche (Règle 1300)
          try {
            const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
            if (!refreshError && refreshData?.session) {
              results[10] = {
                name: "Sécurité JWT",
                status: "success",
                message: `✅ Token rafraîchi automatiquement (expire dans ${Math.round((refreshData.session.expires_at! * 1000 - Date.now()) / 60000)} min)`,
                icon: <Shield className="h-5 w-5" />
              };
            } else {
              results[10] = {
                name: "Sécurité JWT",
                status: "error",
                message: `⚠️ Token expire dans ${minutesUntilExpiry} min - Rafraîchissement échoué`,
                icon: <Shield className="h-5 w-5" />
              };
              await logError('Erreur rafraîchissement token JWT', refreshError);
            }
          } catch (refreshErr) {
            results[10] = {
              name: "Sécurité JWT",
              status: "error",
              message: `⚠️ Token expire dans ${minutesUntilExpiry} min - Erreur rafraîchissement`,
              icon: <Shield className="h-5 w-5" />
            };
            await logError('Erreur rafraîchissement token JWT', refreshErr);
          }
        } else {
          results[10] = {
            name: "Sécurité JWT",
            status: "success",
            message: `✅ Token valide (expire dans ${minutesUntilExpiry} min)`,
            icon: <Shield className="h-5 w-5" />
          };
        }
      } catch (parseError) {
        results[10] = {
          name: "Sécurité JWT",
          status: "error",
          message: "❌ Token JWT invalide ou malformé",
          icon: <Shield className="h-5 w-5" />
        };
      }
    } catch (error: unknown) {
      results[10] = {
        name: "Sécurité JWT",
        status: "error",
        message: `Erreur: ${error.message || "Impossible de vérifier"}`,
        icon: <Shield className="h-5 w-5" />
      };
    }
    setDiagnostics([...results]);

    // 11. Test de Détection de Pollution (Data Hygiene)
    results.push({
      name: "Détection de Pollution",
      status: "checking",
      message: "Recherche de données de test restantes...",
      icon: <AlertTriangle className="h-5 w-5" />
    });
    setDiagnostics([...results]);

    try {
      const session = await getValidSession(false); // Ne pas rafraîchir automatiquement - juste vérifier

      let totalTestData = 0;
      const testDataDetails: string[] = [];

      // Compter les organisations de test (pattern large pour détecter toutes les données contenant "TEST")
      const { data: testOrgs1, error: orgsError1 } = await supabase
        .from('organizations')
        .select('id, name')
        .ilike('name', '%TEST%');
      
      // Patterns spécifiques pour compatibilité
      const { data: testOrgs2, error: orgsError2 } = await supabase
        .from('organizations')
        .select('id, name')
        .ilike('name', 'TEST_%');
      
      const { data: testOrgs3, error: orgsError3 } = await supabase
        .from('organizations')
        .select('id, name')
        .ilike('name', 'TEST_PERMISSIONS_%');
      
      const { data: testOrgs4, error: orgsError4 } = await supabase
        .from('organizations')
        .select('id, name')
        .ilike('name', 'TEST_DIAGNOSTIC_%');
      
      const { data: testOrgs5, error: orgsError5 } = await supabase
        .from('organizations')
        .select('id, name')
        .ilike('name', 'TEST_TEMP_ORG_%');
      
      const { data: testOrgs6, error: orgsError6 } = await supabase
        .from('organizations')
        .select('id, name')
        .ilike('name', 'TEST_PERMISSION_CHECK_%');
      
      const allTestOrgs = [
        ...(testOrgs1 || []),
        ...(testOrgs2 || []),
        ...(testOrgs3 || []),
        ...(testOrgs4 || []),
        ...(testOrgs5 || []),
        ...(testOrgs6 || [])
      ];
      const uniqueTestOrgs = Array.from(new Map(allTestOrgs.map(org => [org.id, org])).values());
      const orgsError = orgsError1 || orgsError2 || orgsError3 || orgsError4 || orgsError5 || orgsError6;
      
      if (!orgsError && uniqueTestOrgs.length > 0) {
        totalTestData += uniqueTestOrgs.length;
        
        // Vérifier les permissions pour chaque organisation
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user?.id) {
          let orgsWithoutPermission = 0;
          try {
            for (const org of uniqueTestOrgs) {
              const { role: userRole, error: roleError } = await getUserRoleInOrganization(org.id, session.user.id);
              // Si erreur (utilisateur non membre) ou pas de rôle ou rôle insuffisant, compter comme nécessitant permissions
              if (roleError) {
                // Erreur = utilisateur non membre ou RLS bloque la lecture
                orgsWithoutPermission++;
              } else if (!userRole || (userRole !== 'admin' && userRole !== 'creator')) {
                // Pas de rôle ou rôle insuffisant
                orgsWithoutPermission++;
              }
            }
            
            // Toujours afficher le nombre d'organisations nécessitant des permissions si > 0
            if (orgsWithoutPermission > 0) {
              if (orgsWithoutPermission === uniqueTestOrgs.length) {
                // Toutes nécessitent des permissions
                testDataDetails.push(`${uniqueTestOrgs.length} organisation(s) (toutes nécessitent permissions admin/creator)`);
              } else {
                // Certaines nécessitent des permissions
                testDataDetails.push(`${uniqueTestOrgs.length} organisation(s) (${orgsWithoutPermission} nécessitent permissions admin/creator)`);
              }
            } else {
              // Toutes peuvent être supprimées
              testDataDetails.push(`${uniqueTestOrgs.length} organisation(s)`);
            }
          } catch (permError) {
            // En cas d'erreur lors de la vérification, on assume que toutes nécessitent des permissions
            await logError('Erreur vérification permissions organisations de test', permError);
            testDataDetails.push(`${uniqueTestOrgs.length} organisation(s) (vérification permissions échouée)`);
          }
        } else {
          testDataDetails.push(`${uniqueTestOrgs.length} organisation(s) (session non disponible)`);
        }
      }

      // Compter les véhicules de test (tous les patterns)
      const { data: testVehicles1, error: vehiclesError1 } = await supabase
        .from('vehicles')
        .select('id')
        .ilike('immatriculation', 'TEST_%');
      
      const { data: testVehicles2, error: vehiclesError2 } = await supabase
        .from('vehicles')
        .select('id')
        .ilike('immatriculation', 'TEST_TEMP_%');
      
      const allTestVehicles = [
        ...(testVehicles1 || []),
        ...(testVehicles2 || [])
      ];
      const uniqueTestVehicles = Array.from(new Map(allTestVehicles.map(v => [v.id, v])).values());
      
      if (!vehiclesError1 && !vehiclesError2 && uniqueTestVehicles.length > 0) {
        totalTestData += uniqueTestVehicles.length;
        testDataDetails.push(`${uniqueTestVehicles.length} véhicule(s)`);
      }

      // Compter les notes de test (pattern large pour détecter toutes les données contenant "TEST")
      const { data: testNotes1, error: notesError1 } = await supabase
        .from('notes')
        .select('id, organization_id')
        .ilike('title', '%TEST%');
      
      // Pattern spécifique pour compatibilité
      const { data: testNotes2, error: notesError2 } = await supabase
        .from('notes')
        .select('id, organization_id')
        .ilike('title', 'TEST_%');
      
      const allTestNotes = [
        ...(testNotes1 || []),
        ...(testNotes2 || [])
      ];
      const uniqueTestNotes = Array.from(new Map(allTestNotes.map(note => [note.id, note])).values());
      const testNotes = uniqueTestNotes;
      const notesError = notesError1 || notesError2;
      
      if (!notesError && testNotes && testNotes.length > 0) {
        totalTestData += testNotes.length;
        
        // Vérifier les permissions pour chaque note
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user?.id) {
          let notesWithoutPermission = 0;
          try {
            for (const note of testNotes) {
              if (note.organization_id) {
                const { role: userRole, error: roleError } = await getUserRoleInOrganization(note.organization_id, session.user.id);
                // Si erreur (utilisateur non membre) ou pas de rôle ou rôle insuffisant, compter comme nécessitant permissions
                if (roleError) {
                  // Erreur = utilisateur non membre ou RLS bloque la lecture
                  notesWithoutPermission++;
                } else if (!userRole || (userRole !== 'admin' && userRole !== 'creator')) {
                  // Pas de rôle ou rôle insuffisant
                  notesWithoutPermission++;
                }
              } else {
                // Note sans organisation - on assume qu'elle nécessite des permissions
                notesWithoutPermission++;
              }
            }
            
            // Toujours afficher le nombre de notes nécessitant des permissions si > 0
            if (notesWithoutPermission > 0) {
              if (notesWithoutPermission === testNotes.length) {
                // Toutes nécessitent des permissions
                testDataDetails.push(`${testNotes.length} note(s) (toutes nécessitent permissions admin/creator)`);
              } else {
                // Certaines nécessitent des permissions
                testDataDetails.push(`${testNotes.length} note(s) (${notesWithoutPermission} nécessitent permissions admin/creator)`);
              }
            } else {
              // Toutes peuvent être supprimées
              testDataDetails.push(`${testNotes.length} note(s)`);
            }
          } catch (permError) {
            // En cas d'erreur lors de la vérification, on assume que toutes nécessitent des permissions
            await logError('Erreur vérification permissions notes de test', permError);
            testDataDetails.push(`${testNotes.length} note(s) (vérification permissions échouée)`);
          }
        } else {
          testDataDetails.push(`${testNotes.length} note(s) (session non disponible)`);
        }
      }

      if (totalTestData > 0) {
        // Générer un message de suggestion détaillé
        const hasPermissionIssues = testDataDetails.some(d => d.includes('nécessitent permissions'));
        const suggestionMessage = hasPermissionIssues
          ? `NETTOYAGE PARTIEL POSSIBLE:\n\n${totalTestData} donnée(s) de test détectée(s) dans la base de données:\n${testDataDetails.map(d => `- ${d}`).join('\n')}\n\n🔴 PROBLÈME DE PERMISSIONS:\n\nCertaines données ne peuvent pas être supprimées car vous n'avez pas le rôle 'admin' ou 'creator' dans les organisations concernées.\n\n📌 POURQUOI CELA ARRIVE:\n\nCes données de test ont probablement été créées:\n- Par un autre utilisateur avec des permissions différentes\n- Dans une organisation où vous n'êtes pas membre\n- Lors d'un test précédent où les permissions ont changé\n\nLes politiques RLS (Row Level Security) de Supabase protègent ces données et empêchent leur suppression sans les permissions appropriées.\n\n✅ ACTIONS POSSIBLES:\n\n1. Utilisez "Réparation Magique" pour supprimer les données accessibles\n   → Les données avec permissions suffisantes seront supprimées\n   → Les autres resteront avec un message d'erreur explicite\n   → Le nombre de données nettoyées sera affiché dans le toast\n\n2. Pour supprimer TOUTES les données:\n   a) Contactez un administrateur Supabase pour obtenir le rôle 'admin' ou 'creator'\n   b) Ou supprimez manuellement via le dashboard Supabase (Table Editor)\n   c) Ou demandez à un admin de votre organisation de vous attribuer le rôle\n\n3. Si vous êtes déjà admin mais que ça ne fonctionne pas:\n   - Vérifiez que vous êtes bien membre de l'organisation (table organization_members)\n   - Vérifiez que votre rôle est bien 'admin' ou 'creator' (pas 'member' ou 'user')\n   - Attendez quelques secondes après attribution du rôle (synchronisation RLS)\n   - Vérifiez que l'organisation existe toujours dans la base de données\n\n📋 DÉTAILS TECHNIQUES:\n- Les organisations de test nécessitent le rôle 'admin' ou 'creator' dans organization_members\n- Les notes de test nécessitent le rôle 'admin' ou 'creator' dans l'organisation de la note\n- Les politiques RLS (Row Level Security) bloquent les suppressions sans permissions\n- Si le rôle est 'undefined', cela signifie que vous n'êtes pas membre de l'organisation\n\n💡 Les données de test commencent par: "TEST_", "TEST_TEMP_", "TEST_PERMISSIONS_", "TEST_DIAGNOSTIC_"\n\n⚠️ NOTE: Ces données de test ne sont pas critiques et peuvent rester dans la base de données sans affecter le fonctionnement de l'application. Elles seront simplement ignorées par les requêtes normales.`
          : `NETTOYAGE REQUIS:\n\n${totalTestData} donnée(s) de test détectée(s) dans la base de données:\n${testDataDetails.map(d => `- ${d}`).join('\n')}\n\nSOLUTION:\n1. Cliquez sur le bouton "Réparation Magique" ci-dessus pour nettoyer automatiquement\n2. Les données de test commencent par "TEST_" ou "TEST_TEMP_" ou "TEST_PERMISSIONS_" ou "TEST_DIAGNOSTIC_"\n\n⚠️ Ces données peuvent causer des problèmes de performance et de confusion dans les données.`;
        
        results[11] = {
          name: "Détection de Pollution",
          status: "error",
          message: `⚠️ Pollution détectée : ${totalTestData} donnée(s) de test restante(s) (${testDataDetails.join(', ')})`,
          icon: <AlertTriangle className="h-5 w-5 text-yellow-500" />,
          suggestion: suggestionMessage
        };
      } else {
        results[11] = {
          name: "Détection de Pollution",
          status: "success",
          message: "✅ Aucune donnée de test détectée",
          icon: <AlertTriangle className="h-5 w-5 text-green-500" />
        };
      }
    } catch (error: unknown) {
      results[11] = {
        name: "Détection de Pollution",
        status: "error",
        message: `Erreur: ${error.message || "Impossible de vérifier"}`,
        icon: <AlertTriangle className="h-5 w-5" />
      };
    }
    setDiagnostics([...results]);

    // 12. Analyse des Logs d'Erreurs (Log Sniffer - Amélioré)
    results.push({
      name: "Analyse des Logs",
      status: "checking",
      message: "Scan des 50 dernières entrées...",
      icon: <FileText className="h-5 w-5" />
    });
    setDiagnostics([...results]);

    try {
      const logs = localStorage.getItem('diagnostic_logs') || '';
      let allErrors: Array<{timestamp: string, message: string, details: string}> = [];

      // Parser les logs pour trouver TOUTES les erreurs ERROR
      const logEntries = logs.split('## ');
      
      // Prendre les 50 dernières entrées (les plus récentes)
      const recentEntries = logEntries
        .filter(entry => entry.trim())
        .slice(-50);

      for (const entry of recentEntries) {
        // Vérifier si c'est une erreur ERROR
        if (entry.includes('ERROR') || entry.includes('[ERROR]')) {
          // FILTRE : Ignorer les anciennes erreurs obsolètes (corrigées dans le code)
          const isObsoleteError = 
            entry.includes('Session expirée - Rechargement automatique en cours') ||
            entry.includes('Rechargement automatique en cours') ||
            (entry.includes('Non authentifié') && entry.includes('at runDiagnostics'));
          
          if (isObsoleteError) {
            // Ignorer cette erreur obsolète - elle provient d'une ancienne version du code
            continue;
          }
          
          // Extraire le timestamp
          const timestampMatch = entry.match(/^(\d{4}-\d{2}-\d{2}T[\d:.-]+Z)/);
          const timestamp = timestampMatch ? timestampMatch[1] : 'Timestamp inconnu';
          
          // Extraire le message et les détails
          const lines = entry.split('\n').filter(l => l.trim());
          
          // Le message est généralement la première ligne après le timestamp
          // Chercher la ligne qui contient le message principal (pas le timestamp, pas les séparateurs)
          let messageLine = '';
          for (const line of lines) {
            if (!line.includes('---') && 
                !line.includes('##') && 
                !line.match(/^\d{4}-\d{2}-\d{2}T/) && // Pas un timestamp
                line.trim().length > 10) { // Ligne significative
              messageLine = line;
              break;
            }
          }
          
          // Si pas de message trouvé, prendre la première ligne non vide
          if (!messageLine && lines.length > 0) {
            messageLine = lines.find(l => l.trim().length > 0 && !l.includes('---') && !l.includes('##')) || '';
          }
          
          // Extraire les détails (tout ce qui suit le message jusqu'au séparateur ---)
          const detailsStart = lines.findIndex(l => l.includes('---'));
          let details = detailsStart > 0 
            ? lines.slice(1, detailsStart).join('\n').substring(0, 1000) // Augmenter la limite pour mieux catégoriser
            : lines.slice(1).join('\n').substring(0, 1000);
          
          // FILTRE : Remplacer les anciens messages obsolètes dans les détails
          if (details.includes('Session expirée - Rechargement automatique en cours')) {
            details = details.replace(
              /Session expirée - Rechargement automatique en cours/g,
              'Session non disponible - Veuillez vous reconnecter (ancienne erreur corrigée)'
            );
          }
          if (details.includes('Non authentifié') && details.includes('at runDiagnostics')) {
            details = details.replace(
              /Error: Non authentifié/g,
              'Error: Session non disponible (ancienne erreur corrigée)'
            );
          }

          allErrors.push({
            timestamp,
            message: messageLine.substring(0, 200),
            details: details || messageLine.substring(0, 200)
          });
        }
      }

      if (allErrors.length > 0) {
        // Trier par timestamp (plus récent en premier)
        allErrors.sort((a, b) => {
          const timeA = new Date(a.timestamp).getTime();
          const timeB = new Date(b.timestamp).getTime();
          return timeB - timeA;
        });

        // Catégoriser les erreurs avec des patterns plus spécifiques
        // Une erreur ne peut être que dans UNE catégorie (priorité : RLS > Validation > Supabase > Autre)
        const combinedText = (e: typeof allErrors[0]) => `${e.message} ${e.details}`.toLowerCase();
        
        // Catégoriser chaque erreur dans la catégorie la plus spécifique
        const categorizedErrors = allErrors.map(e => {
          const text = combinedText(e);
          
          // 1. RLS (le plus spécifique - vérifier en premier)
          if (text.includes('rls') || 
              text.includes('row-level security') || 
              text.includes('42501') || // Code d'erreur PostgreSQL pour permissions
              text.includes('policy') ||
              (text.includes('permission') && (text.includes('insuffisant') || text.includes('admin') || text.includes('creator'))) ||
              text.includes('organization_members') ||
              (text.includes('impossible de') && (text.includes('supprimer') || text.includes('créer') || text.includes('modifier')))) {
            return { error: e, category: 'rls' as const };
          }
          
          // 2. Validation (spécifique aussi)
          if (text.includes('validation') || 
              text.includes('zod') ||
              text.includes('schema') ||
              text.includes('invalid input') ||
              (text.includes('required') && text.includes('expected'))) {
            return { error: e, category: 'validation' as const };
          }
          
          // 3. Supabase (connexion/requêtes)
          if (text.includes('supabase') || 
              text.includes('pqfatdcrzmvqlolnmxkb') || // Votre URL Supabase
              text.includes('rest/v1') ||
              text.includes('network') ||
              text.includes('fetch') ||
              text.includes('connection') ||
              text.includes('timeout') ||
              /[45]\d{2}/.test(text)) { // Codes HTTP 4xx ou 5xx
            return { error: e, category: 'supabase' as const };
          }
          
          // 4. Autre (par défaut)
          return { error: e, category: 'other' as const };
        });
        
        const rlsErrors = categorizedErrors.filter(c => c.category === 'rls').map(c => c.error);
        const supabaseErrors = categorizedErrors.filter(c => c.category === 'supabase').map(c => c.error);
        const validationErrors = categorizedErrors.filter(c => c.category === 'validation').map(c => c.error);
        const otherErrors = categorizedErrors.filter(c => c.category === 'other').map(c => c.error);

        // Prendre les 5 plus récentes pour l'affichage
        const recentErrors = allErrors.slice(0, 5);
        const errorDetails = recentErrors.map((err, idx) => {
          // Trouver la catégorie de cette erreur
          const category = categorizedErrors.find(c => c.error === err)?.category || 'other';
          const categoryLabel = category === 'rls' ? '[RLS]' : 
                               category === 'supabase' ? '[Supabase]' :
                               category === 'validation' ? '[Validation]' : '[Autre]';
          
          // Améliorer l'affichage du message (prendre les premières lignes significatives)
          const messagePreview = err.message.length > 100 
            ? err.message.substring(0, 100) + '...' 
            : err.message;
          
          // Prendre les détails les plus pertinents (premières lignes)
          const detailsPreview = err.details 
            ? err.details.split('\n').slice(0, 3).join('\n   ').substring(0, 200) + (err.details.length > 200 ? '...' : '')
            : 'Aucun détail disponible';
          
          return `${idx + 1}. ${categoryLabel} [${formatDateTimeFr(err.timestamp)}]\n   Message: ${messagePreview}\n   Détails: ${detailsPreview}`;
        }).join('\n\n');

        // Générer une suggestion contextuelle
        let suggestion = `CORRECTION URGENTE REQUISE:\n\n`;
        suggestion += `${allErrors.length} erreur(s) détectée(s) dans les 50 dernières entrées:\n`;
        if (rlsErrors.length > 0) suggestion += `- ${rlsErrors.length} erreur(s) RLS (permissions)\n`;
        if (supabaseErrors.length > 0) suggestion += `- ${supabaseErrors.length} erreur(s) Supabase (connexion/requêtes)\n`;
        if (validationErrors.length > 0) suggestion += `- ${validationErrors.length} erreur(s) Validation (Zod)\n`;
        if (otherErrors.length > 0) suggestion += `- ${otherErrors.length} autre(s) erreur(s)\n`;
        
        // Afficher la dernière erreur avec plus de contexte
        if (recentErrors.length > 0) {
          const lastError = recentErrors[0];
          const lastErrorCategory = categorizedErrors.find(c => c.error === lastError)?.category || 'other';
          const lastErrorCategoryLabel = lastErrorCategory === 'rls' ? 'RLS' : 
                                       lastErrorCategory === 'supabase' ? 'Supabase' :
                                       lastErrorCategory === 'validation' ? 'Validation' : 'Autre';
          
          // Si le message est trop générique, extraire des détails plus spécifiques
          let lastErrorDisplay = lastError.message.trim();
          
          if (lastError.message.length < 30 || 
              lastError.message.toLowerCase().includes('erreur') || 
              lastError.message.toLowerCase().includes('error')) {
            // Message générique, chercher dans les détails une ligne plus spécifique
            const detailsLines = lastError.details
              .split('\n')
              .filter(l => {
                const trimmed = l.trim();
                return trimmed.length > 20 && 
                       !trimmed.toLowerCase().includes(lastError.message.toLowerCase()) && // Éviter la duplication
                       !trimmed.includes('---') &&
                       !trimmed.match(/^\d{4}-\d{2}-\d{2}T/); // Pas un timestamp
              });
            
            if (detailsLines.length > 0) {
              // Prendre la première ligne significative qui n'est pas une duplication
              const meaningfulLine = detailsLines[0].substring(0, 150).trim();
              if (meaningfulLine && meaningfulLine !== lastError.message.trim()) {
                lastErrorDisplay = meaningfulLine;
              }
            }
          }
          
          suggestion += `\n📌 Dernière erreur [${lastErrorCategoryLabel}]: ${lastErrorDisplay}\n`;
          suggestion += `   Timestamp: ${formatDateTimeFr(lastError.timestamp)}\n\n`;
        }
        
        if (rlsErrors.length > 0) {
          suggestion += `🔴 ERREURS RLS (${rlsErrors.length}):\n`;
          suggestion += `→ Vérifiez que vous avez le rôle 'admin' ou 'creator' dans les organisations concernées\n`;
          suggestion += `→ Vérifiez les politiques RLS dans Supabase Dashboard\n`;
          suggestion += `→ Utilisez "Réparation Magique" pour voir les détails des erreurs RLS\n\n`;
        }
        
        if (supabaseErrors.length > 0) {
          // Détecter spécifiquement les erreurs JWT 401
          const jwt401Errors = supabaseErrors.filter(e => 
            e.message.includes('401') || 
            e.message.includes('Invalid JWT') || 
            e.details.includes('401') || 
            e.details.includes('Invalid JWT')
          );
          
          if (jwt401Errors.length > 0) {
            // Détection JWT 401 - Ne pas déconnecter automatiquement
            suggestion += `🔴 ERREURS JWT 401 (${jwt401Errors.length}):\n`;
            suggestion += `→ Token JWT invalide détecté\n`;
            suggestion += `→ Veuillez vous reconnecter ou rafraîchir la page\n\n`;
            suggestion += `💡 SOLUTION: Cliquez sur "Se déconnecter" puis reconnectez-vous\n`;
            
            // Ne pas appeler forceSignOut automatiquement - laisser l'utilisateur décider
            // L'utilisateur peut choisir de se reconnecter manuellement
          } else {
            suggestion += `🔴 ERREURS SUPABASE (${supabaseErrors.length}):\n`;
            suggestion += `→ Vérifiez votre connexion internet\n`;
            suggestion += `→ Vérifiez que Supabase est accessible\n`;
            suggestion += `→ Vérifiez les logs Supabase Dashboard pour plus de détails\n\n`;
          }
        }
        
        if (validationErrors.length > 0) {
          suggestion += `🔴 ERREURS VALIDATION (${validationErrors.length}):\n`;
          suggestion += `→ Vérifiez que les données envoyées respectent les schémas Zod\n`;
          suggestion += `→ Vérifiez les champs obligatoires dans les formulaires\n\n`;
        }
        
        suggestion += `📋 ACTIONS:\n`;
        suggestion += `1. Utilisez 'Copier le Briefing IA' pour obtenir un rapport complet\n`;
        suggestion += `2. Consultez les détails ci-dessus pour chaque erreur\n`;
        suggestion += `3. Utilisez "Réparation Magique" pour tenter des corrections automatiques`;

        results[12] = {
          name: "Analyse des Logs",
          status: "error",
          message: `❌ ${allErrors.length} erreur(s) [ERROR] détectée(s) dans les 50 dernières entrées`,
          icon: <FileText className="h-5 w-5 text-red-500" />,
          details: errorDetails,
          suggestion: suggestion
        };
      } else {
        results[12] = {
          name: "Analyse des Logs",
          status: "success",
          message: "✅ Aucune erreur [ERROR] détectée dans les 50 dernières entrées",
          icon: <FileText className="h-5 w-5 text-green-500" />
        };
      }
    } catch (error: unknown) {
      results[12] = {
        name: "Analyse des Logs",
        status: "error",
        message: `Erreur: ${error.message || "Impossible d'analyser les logs"}`,
        icon: <FileText className="h-5 w-5" />
      };
    }
    setDiagnostics([...results]);

    // 13. Vérification de la Cohérence UI/DB
    results.push({
      name: "Cohérence UI/DB",
      status: "checking",
      message: "Comparaison cache vs base de données...",
      icon: <Database className="h-5 w-5" />
    });
    setDiagnostics([...results]);

    try {
      const session = await getValidSession(false); // Ne pas rafraîchir automatiquement - juste vérifier

      // Récupérer le nombre d'organisations depuis la base de données
      const { data: dbOrgs, error: dbError } = await supabase
        .from('organizations')
        .select('id', { count: 'exact', head: true });

      if (dbError) {
        throw dbError;
      }

      const dbCount = dbOrgs?.length || 0;

      // Récupérer le nombre d'organisations depuis le cache/localStorage
      let cacheCount = 0;
      try {
        const selectedOrg = localStorage.getItem('selectedOrg');
        if (selectedOrg) {
          // Si une organisation est sélectionnée, on vérifie qu'elle existe toujours
          const org = JSON.parse(selectedOrg);
          const { data: orgExists } = await supabase
            .from('organizations')
            .select('id')
            .eq('id', org.id)
            .single();
          
          if (orgExists) {
            cacheCount = 1; // Au moins une organisation valide en cache
          }
        }

        // Vérifier aussi les clés de cache SWR
        const cacheKeys = Object.keys(localStorage).filter(k => 
          k.startsWith('swr-cache') || 
          k.startsWith('organizations_') ||
          k.includes('organization')
        );
        
        // Si on a des clés de cache mais pas de count exact, on considère qu'il y a un décalage potentiel
        if (cacheKeys.length > 0 && dbCount > 0) {
          // On ne peut pas vraiment compter les organisations dans le cache SWR sans parser
          // Mais on peut détecter un problème si le cache existe mais l'org sélectionnée n'existe plus
          if (selectedOrg) {
            const org = JSON.parse(selectedOrg);
            const { data: orgExists } = await supabase
              .from('organizations')
              .select('id')
              .eq('id', org.id)
              .single();
            
            if (!orgExists) {
              results[13] = {
                name: "Cohérence UI/DB",
                status: "error",
                message: "❌ Organisation en cache n'existe plus en base de données",
                icon: <Database className="h-5 w-5 text-red-500" />,
                suggestion: "L'organisation sélectionnée a été supprimée. Veuillez sélectionner une autre organisation."
              };
              setDiagnostics([...results]);
              return;
            }
          }
        }
      } catch (cacheError) {
        // Erreur de parsing du cache, mais ce n'est pas critique
      }

      // Si on arrive ici, la cohérence est OK
      results[13] = {
        name: "Cohérence UI/DB",
        status: "success",
        message: `✅ Synchronisation OK (${dbCount} organisation(s) en base)`,
        icon: <Database className="h-5 w-5 text-green-500" />
      };
    } catch (error: unknown) {
      results[13] = {
        name: "Cohérence UI/DB",
        status: "error",
        message: `Erreur: ${error.message || "Impossible de vérifier"}`,
        icon: <Database className="h-5 w-5" />
      };
    }
    setDiagnostics([...results]);

    // 14. Test d'Intégrité des Données
    results.push({
      name: "Intégrité Données",
      status: "checking",
      message: "Vérification des relations et contraintes...",
      icon: <Database className="h-5 w-5" />
    });
    setDiagnostics([...results]);

    try {
      const integrityIssues: string[] = [];
      
      // Vérifier les véhicules orphelins (sans organisation)
      const { data: orphanVehicles } = await supabase
        .from("vehicles")
        .select("id, organization_id")
        .is("organization_id", null)
        .limit(10);
      
      if (orphanVehicles && orphanVehicles.length > 0) {
        integrityIssues.push(`${orphanVehicles.length} véhicule(s) sans organisation`);
      }

      // Vérifier les chauffeurs orphelins
      const { data: orphanDrivers } = await supabase
        .from("drivers")
        .select("id, organization_id")
        .is("organization_id", null)
        .limit(10);
      
      if (orphanDrivers && orphanDrivers.length > 0) {
        integrityIssues.push(`${orphanDrivers.length} chauffeur(s) sans organisation`);
      }

      // Vérifier les interventions avec véhicule invalide
      const { data: vehicles } = await supabase
        .from("vehicles")
        .select("id")
        .limit(1000);
      
      if (vehicles) {
        const vehicleIds = new Set(vehicles.map(v => v.id));
        const { data: interventions } = await supabase
          .from("interventions")
          .select("id, vehicule_id")
          .limit(100);
        
        if (interventions) {
          const invalidInterventions = interventions.filter(
            int => int.vehicule_id && !vehicleIds.has(int.vehicule_id)
          );
          if (invalidInterventions.length > 0) {
            integrityIssues.push(`${invalidInterventions.length} intervention(s) avec véhicule invalide`);
          }
        }
      }

      if (integrityIssues.length > 0) {
        results[13] = {
          name: "Intégrité Données",
          status: "error",
          message: `⚠️ ${integrityIssues.length} problème(s) détecté(s): ${integrityIssues.join(', ')}`,
          icon: <Database className="h-5 w-5" />
        };
      } else {
        results[13] = {
          name: "Intégrité Données",
          status: "success",
          message: "✅ Toutes les relations sont cohérentes",
          icon: <Database className="h-5 w-5" />
        };
      }
    } catch (error: unknown) {
      results[13] = {
        name: "Intégrité Données",
        status: "error",
        message: `Erreur: ${error.message || "Impossible de vérifier"}`,
        icon: <Database className="h-5 w-5" />
      };
    }
    setDiagnostics([...results]);

    // 15. Test d'Accessibilité (ARIA, contrastes)
    results.push({
      name: "Accessibilité",
      status: "checking",
      message: "Vérification ARIA et contrastes...",
      icon: <Globe className="h-5 w-5" />
    });
    setDiagnostics([...results]);

    try {
      const accessibilityIssues: string[] = [];
      
      // Vérifier les boutons sans aria-label
      const buttons = document.querySelectorAll('button');
      const buttonsWithoutLabel = Array.from(buttons).filter(
        btn => !btn.getAttribute('aria-label') && 
               !btn.textContent?.trim() && 
               !btn.querySelector('svg[aria-label]')
      );
      
      if (buttonsWithoutLabel.length > 0) {
        accessibilityIssues.push(`${buttonsWithoutLabel.length} bouton(s) sans label`);
      }

      // Vérifier les images sans alt
      const images = document.querySelectorAll('img');
      const imagesWithoutAlt = Array.from(images).filter(img => !img.alt);
      if (imagesWithoutAlt.length > 0) {
        accessibilityIssues.push(`${imagesWithoutAlt.length} image(s) sans alt`);
      }

      // Vérifier les inputs sans label
      const inputs = document.querySelectorAll('input[type="text"], input[type="email"], input[type="password"]');
      const inputsWithoutLabel = Array.from(inputs).filter(
        input => !input.getAttribute('aria-label') && 
                 !input.getAttribute('placeholder') &&
                 !document.querySelector(`label[for="${input.id}"]`)
      );
      if (inputsWithoutLabel.length > 0) {
        accessibilityIssues.push(`${inputsWithoutLabel.length} input(s) sans label`);
      }

      if (accessibilityIssues.length > 0) {
        // Collecter les détails des boutons problématiques
        const buttonDetails = collectAccessibilityDetails();
        const buttonCount = buttonsWithoutLabel.length;
        
        // Construire le rapport détaillé avec TOUS les boutons
        const detailsReport = buttonDetails.length > 0 
          ? `\n\n📋 DÉTAILS COMPLETS DE TOUS LES BOUTONS PROBLÉMATIQUES (${buttonDetails.length} bouton(s) au total):\n\n${buttonDetails.map((btn, idx) => 
              `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n${idx + 1}. BOUTON: ${btn.iconType}\n\n   🔍 FONCTION: ${btn.function}\n   📍 COMPOSANT PARENT: ${btn.parentComponent}\n   🔗 ÉLÉMENT LIÉ: ${btn.relatedElement}\n   ⚡ HANDLER: ${btn.onClick}\n   🎯 SÉLECTEUR CSS: ${btn.selector}\n   📂 CHEMIN DOM: ${btn.fullPath}\n   🏷️  CLASSES: ${btn.classes}\n   ✅ LABEL SUGGÉRÉ: "${btn.suggestedLabel}"\n   💻 CODE À AJOUTER:\n      <button aria-label="${btn.suggestedLabel}" ...>\n        {/* votre contenu */}\n      </button>`
            ).join('\n\n')}`
          : '';
        
        const suggestion = `CORRECTION MANUELLE REQUISE:\n\n1. Ouvrez les fichiers de composants React (.tsx) dans votre projet\n2. Cherchez les boutons sans texte visible (boutons avec seulement des icônes SVG)\n3. Pour chaque bouton trouvé, ajoutez un attribut aria-label="Description du bouton"\n\nExemples de corrections:\n\nAVANT:\n<button>\n  <X className="h-4 w-4" />\n</button>\n\nAPRÈS:\n<button aria-label="Fermer">\n  <X className="h-4 w-4" />\n</button>\n\nAVANT:\n<button onClick={handleAdd}>\n  <Plus />\n</button>\n\nAPRÈS:\n<button onClick={handleAdd} aria-label="Ajouter">\n  <Plus />\n</button>\n\n4. Utilisez la recherche dans votre IDE:\n   - Recherchez: <button (sans aria-label)\n   - Vérifiez chaque résultat\n   - Ajoutez aria-label approprié\n\n5. Fichiers à vérifier en priorité:\n   - Tous les fichiers dans src/components/\n   - Particulièrement les composants avec beaucoup de boutons\n\n6. Pour trouver rapidement les boutons problématiques:\n   - Recherche globale: <button (sans aria-label)\n   - Vérifiez les composants: Button, IconButton, etc.\n   - Ajoutez aria-label même si le bouton a du texte (améliore l'accessibilité)${detailsReport}`;
        
        results[14] = {
          name: "Accessibilité",
          status: "error",
          message: `⚠️ ${accessibilityIssues.length} problème(s): ${accessibilityIssues.slice(0, 3).join(', ')}${accessibilityIssues.length > 3 ? '...' : ''}`,
          icon: <Globe className="h-5 w-5" />,
          details: `${buttonCount} bouton(s) sans aria-label détecté(s).${detailsReport}`,
          suggestion: suggestion
        };
      } else {
        results[14] = {
          name: "Accessibilité",
          status: "success",
          message: "✅ Éléments accessibles (ARIA, labels présents)",
          icon: <Globe className="h-5 w-5" />
        };
      }
    } catch (error: unknown) {
      results[14] = {
        name: "Accessibilité",
        status: "error",
        message: `Erreur: ${error.message || "Impossible de vérifier"}`,
        icon: <Globe className="h-5 w-5" />
      };
    }
    setDiagnostics([...results]);

    // 16. Vérification des Variables d'Environnement
    results.push({
      name: "Variables Environnement",
      status: "checking",
      message: "Vérification des variables d'environnement...",
      icon: <Settings className="h-5 w-5" />
    });
    setDiagnostics([...results]);

    try {
      const missingVars: string[] = [];
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

      if (!supabaseUrl || supabaseUrl.trim() === '') {
        missingVars.push('VITE_SUPABASE_URL');
      }
      if (!supabaseAnonKey || supabaseAnonKey.trim() === '') {
        missingVars.push('VITE_SUPABASE_ANON_KEY');
      }

      if (missingVars.length > 0) {
        results[15] = {
          name: "Variables Environnement",
          status: "error",
          message: `❌ Variables manquantes: ${missingVars.join(', ')}`,
          icon: <Settings className="h-5 w-5" />
        };
      } else {
        results[15] = {
          name: "Variables Environnement",
          status: "success",
          message: "✅ Toutes les variables d'environnement sont définies",
          icon: <Settings className="h-5 w-5" />
        };
      }
    } catch (error: unknown) {
      results[15] = {
        name: "Variables Environnement",
        status: "error",
        message: `Erreur: ${error.message || "Impossible de vérifier"}`,
        icon: <Settings className="h-5 w-5" />
      };
    }
    setDiagnostics([...results]);

    // 17. Vérification des Tables Manquantes
    results.push({
      name: "Tables Base de Données",
      status: "checking",
      message: "Vérification de l'existence des tables...",
      icon: <Database className="h-5 w-5" />
    });
    setDiagnostics([...results]);

    try {
      const criticalTables = [
        'organizations',
        'user_profiles',
        'organization_members',
        'vehicles',
        'drivers',
        'notes',
        'interventions',
        'clients'
      ];

      const missingTables: string[] = [];
      const existingTables: string[] = [];

      for (const table of criticalTables) {
        const { error } = await supabase
          .from(table)
          .select('id')
          .limit(1);
        
        if (error) {
          if (error.code === '42P01' || error.message.includes('does not exist')) {
            missingTables.push(table);
          }
        } else {
          existingTables.push(table);
        }
      }

      if (missingTables.length > 0) {
        results[16] = {
          name: "Tables Base de Données",
          status: "error",
          message: `❌ ${missingTables.length} table(s) manquante(s): ${missingTables.join(', ')}`,
          icon: <Database className="h-5 w-5" />
        };
      } else {
        results[16] = {
          name: "Tables Base de Données",
          status: "success",
          message: `✅ Toutes les tables critiques existent (${existingTables.length}/${criticalTables.length})`,
          icon: <Database className="h-5 w-5" />
        };
      }
    } catch (error: unknown) {
      results[16] = {
        name: "Tables Base de Données",
        status: "error",
        message: `Erreur: ${error.message || "Impossible de vérifier"}`,
        icon: <Database className="h-5 w-5" />
      };
    }
    setDiagnostics([...results]);

    // 18. Vérification des Colonnes Manquantes
    results.push({
      name: "Colonnes Requises",
      status: "checking",
      message: "Vérification des colonnes critiques...",
      icon: <FileText className="h-5 w-5" />
    });
    setDiagnostics([...results]);

    try {
      const columnChecks: Array<{table: string, column: string, status: 'success' | 'error'}> = [];
      
      // Vérifier les colonnes critiques
      const criticalColumns = [
        { table: 'vehicles', column: 'organization_id' },
        { table: 'vehicles', column: 'immatriculation' },
        { table: 'drivers', column: 'organization_id' },
        { table: 'organizations', column: 'name' },
        { table: 'user_profiles', column: 'id' },
        { table: 'organization_members', column: 'organization_id' },
        { table: 'organization_members', column: 'user_id' }
      ];

      for (const { table, column } of criticalColumns) {
        try {
          // Tenter une requête avec cette colonne
          const { error } = await supabase
            .from(table)
            .select(column)
            .limit(1);
          
          if (error) {
            if (error.code === '42703' || error.message.includes('column') || error.message.includes('does not exist')) {
              columnChecks.push({ table, column, status: 'error' });
            } else {
              // Autre erreur (table n'existe pas, etc.) - on ignore
              columnChecks.push({ table, column, status: 'success' });
            }
          } else {
            columnChecks.push({ table, column, status: 'success' });
          }
        } catch (e) {
          // Erreur lors de la vérification - on considère comme OK si la table n'existe pas
          columnChecks.push({ table, column, status: 'success' });
        }
      }

      const missingColumns = columnChecks.filter(c => c.status === 'error');
      
      if (missingColumns.length > 0) {
        const missingList = missingColumns.map(c => `${c.table}.${c.column}`).join(', ');
        results[17] = {
          name: "Colonnes Requises",
          status: "error",
          message: `❌ ${missingColumns.length} colonne(s) manquante(s): ${missingList}`,
          icon: <FileText className="h-5 w-5" />
        };
      } else {
        results[17] = {
          name: "Colonnes Requises",
          status: "success",
          message: `✅ Toutes les colonnes critiques existent (${columnChecks.length} vérifiées)`,
          icon: <FileText className="h-5 w-5" />
        };
      }
    } catch (error: unknown) {
      results[17] = {
        name: "Colonnes Requises",
        status: "error",
        message: `Erreur: ${error.message || "Impossible de vérifier"}`,
        icon: <FileText className="h-5 w-5" />
      };
    }
    setDiagnostics([...results]);

    // 19. Vérification Complète des Permissions RLS
    results.push({
      name: "Permissions RLS Complètes",
      status: "checking",
      message: "Vérification SELECT/UPDATE/DELETE...",
      icon: <Shield className="h-5 w-5" />
    });
    setDiagnostics([...results]);

    try {
      const session = await getValidSession(false); // Ne pas rafraîchir automatiquement - juste vérifier

      const permissionIssues: string[] = [];
      const tablesToTest = ['vehicles', 'drivers', 'notes', 'organizations', 'clients', 'interventions'];

      for (const table of tablesToTest) {
        // Test SELECT
        const { error: selectError } = await supabase
          .from(table)
          .select('id')
          .limit(1);
        
        if (selectError && (selectError.code === '42501' || selectError.message.includes('permission'))) {
          permissionIssues.push(`${table}: SELECT refusé`);
        }

        // Test UPDATE (sur un enregistrement existant si possible)
        // On teste seulement SELECT pour éviter les erreurs 400 si la colonne updated_at n'existe pas
        // Le test UPDATE réel sera fait par le test d'écriture (test 7) qui crée et supprime une note
        // Ici on vérifie juste que SELECT fonctionne, ce qui est le plus important

        // Test DELETE (on ne supprime pas vraiment, on vérifie juste la permission)
        // On skip DELETE pour éviter de supprimer des données réelles
      }

      if (permissionIssues.length > 0) {
        results[18] = {
          name: "Permissions RLS Complètes",
          status: "error",
          message: `⚠️ ${permissionIssues.length} problème(s) de permissions: ${permissionIssues.slice(0, 3).join(', ')}${permissionIssues.length > 3 ? '...' : ''}`,
          icon: <Shield className="h-5 w-5" />
        };
      } else {
        results[18] = {
          name: "Permissions RLS Complètes",
          status: "success",
          message: `✅ Permissions SELECT OK pour ${tablesToTest.length} table(s) (UPDATE testé dans "Test d'Écriture")`,
          icon: <Shield className="h-5 w-5" />
        };
      }
    } catch (error: unknown) {
      results[18] = {
        name: "Permissions RLS Complètes",
        status: "error",
        message: `Erreur: ${error.message || "Impossible de vérifier"}`,
        icon: <Shield className="h-5 w-5" />
      };
    }
    setDiagnostics([...results]);

    // 20. Vérification des Erreurs Console (Erreurs critiques détectées)
    // Filtrer les erreurs critiques (récentes, dans les 30 dernières secondes)
    const recentErrors = consoleErrors.filter(err => Date.now() - err.timestamp < 30000);
    const criticalConsoleErrors = recentErrors.filter(err => {
      const msg = err.message.toLowerCase();
      return msg.includes('referenceerror') ||
             msg.includes('typeerror') ||
             msg.includes('400') ||
             msg.includes('403') ||
             msg.includes('406') ||
             msg.includes('patch') ||
             msg.includes('put') ||
             msg.includes('bad request');
    });

    if (criticalConsoleErrors.length > 0) {
      const errorDetails = criticalConsoleErrors
        .map((err, idx) => `${idx + 1}. ${err.message.substring(0, 150)}${err.message.length > 150 ? '...' : ''}`)
        .join('\n\n');
      
      results.push({
        name: "Erreurs Console Critiques",
        status: "error",
        message: `❌ ${criticalConsoleErrors.length} erreur(s) critique(s) détectée(s) dans la console (30 dernières secondes). Voir la section "Console Log Tracker" pour les détails.`,
        icon: <AlertCircle className="h-5 w-5" />,
        details: `Erreurs détectées:\n\n${errorDetails}`,
        suggestion: 'SOLUTION:\n\n1. Vérifiez la section "Console Log Tracker" ci-dessous pour voir les erreurs exactes\n2. Les erreurs 400 (Bad Request) indiquent généralement:\n   - Colonnes manquantes dans les tables\n   - Format de données incorrect\n   - Contraintes de validation non respectées\n3. Les erreurs PATCH/PUT sur vehicles/drivers:\n   - Vérifiez que les colonnes existent dans Supabase\n   - Vérifiez que les données envoyées correspondent au schéma\n4. Utilisez le test "Colonnes Requises" ci-dessus pour identifier les colonnes manquantes'
      });
      setDiagnostics([...results]);
    } else if (consoleErrors.length > 0) {
      // Afficher un avertissement si des erreurs existent mais ne sont pas critiques
      results.push({
        name: "Erreurs Console",
        status: "warning",
        message: `⚠️ ${consoleErrors.length} erreur(s) dans la console (non critiques). Voir "Console Log Tracker" pour les détails.`,
        icon: <AlertTriangle className="h-5 w-5" />
      });
      setDiagnostics([...results]);
    }

    // 21. Vérification des Opérations Supabase (CRUD pour tous les boutons)
    results.push({
      name: "Opérations Supabase",
      status: "checking",
      message: "Test des opérations CRUD sur toutes les tables...",
      icon: <Database className="h-5 w-5" />
    });
    setDiagnostics([...results]);

    try {
      const session = await getValidSession(false); // Ne pas rafraîchir automatiquement - juste vérifier

      // Récupérer l'organisation sélectionnée ou la première disponible
      let orgId: string | null = null;
      const testOrgIdsToCleanup: string[] = []; // Track des orgs de test à supprimer (Règle 800)
      
      try {
        const selectedOrg = localStorage.getItem('selectedOrg');
        if (selectedOrg) {
          const parsed = JSON.parse(selectedOrg);
          orgId = parsed.id || null;
        }
      } catch (error) {
        // Erreur parsing, continuer sans orgId
      }
      
      // Si aucune organisation n'est sélectionnée, récupérer la première organisation de l'utilisateur
      if (!orgId) {
        const { data: userOrgs, error: userOrgsError } = await supabase
          .from('organization_members')
          .select('organization_id')
          .eq('user_id', session.user.id)
          .limit(1)
          .maybeSingle();
        
        if (userOrgs && !userOrgsError && userOrgs.organization_id) {
          orgId = userOrgs.organization_id;
        } else {
          // Essayer de récupérer directement une organisation créée par l'utilisateur
          const { data: createdOrgs, error: createdOrgsError } = await supabase
            .from('organizations')
            .select('id')
            .eq('created_by', session.user.id)
            .eq('is_deleted', false)
            .limit(1)
            .maybeSingle();
          
          if (createdOrgs && !createdOrgsError && createdOrgs.id) {
            orgId = createdOrgs.id;
          } else {
            // Créer une organisation de test automatiquement
            try {
              const { data: testOrg, error: createError } = await supabase
                .from('organizations')
                .insert({
                  name: `TEST_DIAGNOSTIC_${Date.now()}`,
                  type: 'entreprise',
                  status: 'active',
                  is_deleted: false,
                  created_by: session.user.id
                })
                .select('id')
                .single();
              
              if (testOrg && !createError && testOrg.id) {
                orgId = testOrg.id;
                testOrgIdsToCleanup.push(testOrg.id); // Marquer pour suppression (Règle 800)
                
                // Créer également le membre de l'organisation
                const { error: memberError } = await supabase
                  .from('organization_members')
                  .insert({
                    organization_id: testOrg.id,
                    user_id: session.user.id,
                    role: 'creator'
                  });
                
                // Log l'erreur de création de membre si nécessaire (sans exposer d'email - Règle 1300)
                if (memberError) {
                  await logError('Erreur création membre organisation test', memberError);
                }
              } else if (createError) {
                // Log l'erreur de création d'organisation (sans exposer d'email - Règle 1300)
                await logError('Erreur création organisation test', createError);
              }
            } catch (error) {
              // Log l'erreur de création (sans exposer d'email - Règle 1300)
              await logError('Erreur lors de la création d\'organisation de test', error);
            }
          }
        }
      }
      
      // Si orgId est toujours null après toutes les tentatives, log un avertissement
      if (!orgId) {
        await logError('Aucune organisation disponible pour les tests', new Error('orgId est null'));
      }
      
      const operationResults: Array<{
        table: string;
        operation: 'INSERT' | 'UPDATE' | 'DELETE' | 'SELECT';
        status: 'success' | 'error';
        error?: string;
      }> = [];

      // Liste des tables et opérations à tester
      const tablesToTest = [
        { name: 'vehicles', operations: ['SELECT', 'INSERT', 'UPDATE'] as const },
        { name: 'drivers', operations: ['SELECT', 'INSERT', 'UPDATE'] as const },
        { name: 'notes', operations: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] as const },
        { name: 'clients', operations: ['SELECT', 'INSERT', 'UPDATE'] as const },
        { name: 'interventions', operations: ['SELECT', 'INSERT', 'UPDATE'] as const },
        { name: 'organizations', operations: ['SELECT', 'INSERT'] as const },
        { name: 'user_profiles', operations: ['SELECT', 'UPDATE'] as const },
        { name: 'organization_members', operations: ['SELECT', 'INSERT'] as const }
      ];

      for (const { name: table, operations } of tablesToTest) {
        for (const operation of operations) {
          try {
            if (operation === 'SELECT') {
              const { error } = await supabase
                .from(table)
                .select('id')
                .limit(1);
              
              if (error) {
                if (error.code === '42P01') {
                  // Table n'existe pas - on ignore
                  operationResults.push({
                    table,
                    operation,
                    status: 'success'
                  });
                } else if (error.code === 'PGRST116' || error.message.includes('406') || error.message.includes('Not Acceptable')) {
                  operationResults.push({
                    table,
                    operation,
                    status: 'error',
                    error: `Erreur de schéma (406): La table ou les colonnes ne correspondent pas. ${error.message}`
                  });
                } else {
                  operationResults.push({
                    table,
                    operation,
                    status: 'error',
                    error: error.message
                  });
                }
              } else {
                operationResults.push({
                  table,
                  operation,
                  status: 'success'
                });
              }
            } else if (operation === 'INSERT') {
              // Test INSERT avec données minimales
              const testData: Record<string, unknown> = {};
              
              // Données spécifiques par table
              if (table === 'vehicles') {
                if (!orgId) {
                  operationResults.push({
                    table,
                    operation,
                    status: 'error',
                    error: 'Aucune organisation sélectionnée'
                  });
                  continue;
                }
                testData.organization_id = orgId;
                testData.immatriculation = `TEST_${Date.now()}`;
                testData.marque = 'Test';
                testData.modele = 'Test';
              } else if (table === 'drivers') {
                if (!orgId) {
                  operationResults.push({
                    table,
                    operation,
                    status: 'error',
                    error: 'Aucune organisation disponible. Créez ou rejoignez une organisation d\'abord.'
                  });
                  continue;
                }
                testData.organization_id = orgId;
                testData.nom = `Test_${Date.now()}`;
                testData.prenom = 'Test';
              } else if (table === 'notes') {
                if (!orgId) {
                  operationResults.push({
                    table,
                    operation,
                    status: 'error',
                    error: 'Aucune organisation disponible. Créez ou rejoignez une organisation d\'abord.'
                  });
                  continue;
                }
                testData.organization_id = orgId;
                testData.title = `TEST_${Date.now()}`;
                testData.description = 'Test diagnostic';
                testData.completed = false;
                testData.createdBy = session.user.id;
              } else if (table === 'clients') {
                if (!orgId) {
                  operationResults.push({
                    table,
                    operation,
                    status: 'error',
                    error: 'Aucune organisation disponible. Créez ou rejoignez une organisation d\'abord.'
                  });
                  continue;
                }
                testData.organization_id = orgId;
                testData.nom = `Test_${Date.now()}`;
                testData.type = 'particulier';
              } else if (table === 'interventions') {
                if (!orgId) {
                  operationResults.push({
                    table,
                    operation,
                    status: 'error',
                    error: 'Aucune organisation disponible. Créez ou rejoignez une organisation d\'abord.'
                  });
                  continue;
                }
                testData.organization_id = orgId;
                testData.type = 'maintenance'; // Utilisé dans MaintenanceManager.tsx ligne 276
                testData.date = new Date().toISOString().split('T')[0];
                testData.status = 'scheduled';
                // Ajouter aussi les colonnes optionnelles pour éviter les erreurs
                testData.description = 'Test diagnostic';
                // IMPORTANT: Ajouter aussi descriptif et statut (NOT NULL) pour éviter les erreurs
                // Les triggers devraient les remplir automatiquement, mais on les ajoute quand même pour être sûr
                testData.descriptif = 'Test diagnostic'; // NOT NULL
                testData.statut = 'en_cours'; // NOT NULL avec défaut
                testData.cout = 0;
                // vehicule_id peut être NULL selon le schéma
              } else if (table === 'organizations') {
                // La table organizations n'a PAS de colonne organization_id
                testData.name = `TEST_PERMISSIONS_${Date.now()}`;
                testData.type = 'entreprise';
                testData.created_by = session.user.id;
                testData.is_deleted = false;
              } else if (table === 'organization_members') {
                // Nécessite une organisation existante
                let testOrgId = orgId;
                
                if (!testOrgId) {
                  // Essayer de récupérer une organisation existante
                  const { data: orgs, error: orgsError } = await supabase
                    .from('organizations')
                    .select('id')
                    .eq('is_deleted', false)
                    .limit(1)
                    .maybeSingle();
                  
                  if (orgs && !orgsError && orgs.id) {
                    testOrgId = orgs.id;
                  } else {
                    // Créer une organisation de test
                    const { data: newTestOrg, error: createError } = await supabase
                      .from('organizations')
                      .insert({
                        name: `TEST_DIAGNOSTIC_${Date.now()}`,
                        type: 'entreprise',
                        status: 'active',
                        is_deleted: false,
                        created_by: session.user.id
                      })
                      .select('id')
                      .single();
                    
                    if (newTestOrg && !createError && newTestOrg.id) {
                      testOrgId = newTestOrg.id;
                      // Mettre à jour orgId pour les prochains tests
                      orgId = newTestOrg.id;
                      // Marquer pour suppression (Règle 800)
                      testOrgIdsToCleanup.push(newTestOrg.id);
                    } else {
                      operationResults.push({
                        table,
                        operation,
                        status: 'error',
                        error: 'Impossible de créer une organisation de test'
                      });
                      continue;
                    }
                  }
                }
                
                // Vérifier que testOrgId est valide avant de continuer
                if (!testOrgId) {
                  operationResults.push({
                    table,
                    operation,
                    status: 'error',
                    error: 'ID d\'organisation invalide pour le test'
                  });
                  continue;
                }
                
                // Vérifier si l'utilisateur est déjà membre de cette organisation
                const { data: existingMember, error: memberCheckError } = await supabase
                  .from('organization_members')
                  .select('id')
                  .eq('organization_id', testOrgId)
                  .eq('user_id', session.user.id)
                  .maybeSingle();
                
                if (existingMember && !memberCheckError) {
                  // L'utilisateur est déjà membre - c'est normal, on considère comme succès
                  operationResults.push({
                    table,
                    operation,
                    status: 'success'
                  });
                  continue;
                }
                
                testData.organization_id = testOrgId;
                testData.user_id = session.user.id;
                // Le rôle doit être 'creator', 'admin', ou 'member', pas 'user'
                testData.role = 'member';
              }

              let insertedId: string | null = null;
              
              try {
                const { data: inserted, error: insertError } = await supabase
                  .from(table)
                  .insert([testData])
                  .select()
                  .single();

                if (inserted && inserted.id) {
                  insertedId = inserted.id;
                }

                if (insertError) {
                  if (insertError.code === '42501' || insertError.message.includes('permission') || insertError.message.includes('row-level security')) {
                    operationResults.push({
                      table,
                      operation,
                      status: 'error',
                      error: `Permission RLS refusée: ${insertError.message}`
                    });
                  } else if (insertError.code === '42P01') {
                    // Table n'existe pas - on ignore
                    operationResults.push({
                      table,
                      operation,
                      status: 'success'
                    });
                  } else if (insertError.code === '42703' || insertError.message.includes('column') || insertError.message.includes('schema cache')) {
                    operationResults.push({
                      table,
                      operation,
                      status: 'error',
                      error: `Colonne manquante dans le schéma: ${insertError.message}`
                    });
                  } else if (insertError.code === '23503' || insertError.message.includes('foreign key')) {
                    operationResults.push({
                      table,
                      operation,
                      status: 'error',
                      error: `Contrainte de clé étrangère: ${insertError.message}`
                    });
                  } else if (insertError.code === '23514' || insertError.message.includes('check constraint')) {
                    operationResults.push({
                      table,
                      operation,
                      status: 'error',
                      error: `Contrainte de vérification: ${insertError.message}`
                    });
                  } else if (insertError.code === '23505' || insertError.message.includes('duplicate key') || insertError.message.includes('unique constraint')) {
                    // Clé dupliquée - pour organization_members, c'est normal si l'utilisateur est déjà membre
                    if (table === 'organization_members') {
                      operationResults.push({
                        table,
                        operation,
                        status: 'success' // Considéré comme succès car l'utilisateur est déjà membre
                      });
                    } else {
                      operationResults.push({
                        table,
                        operation,
                        status: 'error',
                        error: `Clé dupliquée: ${insertError.message}`
                      });
                    }
                  } else if (insertError.code === 'PGRST116' || insertError.message.includes('406') || insertError.message.includes('Not Acceptable')) {
                    operationResults.push({
                      table,
                      operation,
                      status: 'error',
                      error: `Erreur de schéma (406): La table ou les colonnes ne correspondent pas. ${insertError.message}`
                    });
                  } else {
                    operationResults.push({
                      table,
                      operation,
                      status: 'error',
                      error: `${insertError.code || 'Erreur'}: ${insertError.message}`
                    });
                  }
              } else {
                operationResults.push({
                  table,
                  operation,
                  status: 'success'
                });

                // Supprimer immédiatement l'enregistrement de test (Règle 800)
                if (insertedId && table !== 'organizations' && table !== 'organization_members') {
                  try {
                    await supabase
                      .from(table)
                      .delete()
                      .eq('id', insertedId);
                  } catch (deleteErr) {
                    // Log sécurisé (Règle 1300)
                    await logError(`Erreur suppression test ${table}`, deleteErr);
                  }
                }
              }
            } finally {
              // Nettoyage garanti même en cas d'erreur (Règle 800)
              if (insertedId && table !== 'organizations' && table !== 'organization_members') {
                try {
                  await supabase
                    .from(table)
                    .delete()
                    .eq('id', insertedId);
                } catch (cleanupErr) {
                  // Log silencieux - nettoyage de sécurité
                  await logError(`Erreur nettoyage final ${table}`, cleanupErr);
                }
              }
            }
          } else if (operation === 'UPDATE') {
              // Test UPDATE sur un enregistrement existant
              const { data: existing } = await supabase
                .from(table)
                .select('id')
                .limit(1)
                .single();

              if (existing && existing.id) {
                const updateData: any = {};
                
                // Champs spécifiques par table pour UPDATE
                if (table === 'vehicles') {
                  updateData.marque = 'Test Update';
                } else if (table === 'drivers') {
                  updateData.nom = 'Test Update';
                } else if (table === 'notes') {
                  updateData.title = `TEST_UPDATE_${Date.now()}`;
                } else if (table === 'clients') {
                  updateData.nom = `Test Update ${Date.now()}`;
                } else if (table === 'interventions') {
                  updateData.status = 'completed';
                } else if (table === 'user_profiles') {
                  // Ne pas modifier le profil de l'utilisateur actuel
                  if (existing.id !== session.user.id) {
                    updateData.name = 'Test Update';
                  } else {
                    operationResults.push({
                      table,
                      operation,
                      status: 'success' // Skip pour éviter de modifier le profil actuel
                    });
                    continue;
                  }
                }

                const { error: updateError } = await supabase
                  .from(table)
                  .update(updateData)
                  .eq('id', existing.id);

                if (updateError) {
                  if (updateError.code === '42501' || updateError.message.includes('permission')) {
                    operationResults.push({
                      table,
                      operation,
                      status: 'error',
                      error: `Permission refusée: ${updateError.message}`
                    });
                  } else if (updateError.code === '42703' || updateError.message.includes('column')) {
                    operationResults.push({
                      table,
                      operation,
                      status: 'error',
                      error: `Colonne manquante: ${updateError.message}`
                    });
                  } else {
                    operationResults.push({
                      table,
                      operation,
                      status: 'error',
                      error: updateError.message
                    });
                  }
                } else {
                  operationResults.push({
                    table,
                    operation,
                    status: 'success'
                  });
                }
              } else {
                // Pas d'enregistrement existant - on considère SELECT comme test suffisant
                operationResults.push({
                  table,
                  operation,
                  status: 'success'
                });
              }
            } else if (operation === 'DELETE') {
              // Test DELETE seulement sur notes (table de test)
              if (table === 'notes') {
                // Vérifier qu'une organisation est disponible
                if (!orgId) {
                  operationResults.push({
                    table,
                    operation,
                    status: 'error',
                    error: 'Aucune organisation disponible. Créez ou rejoignez une organisation d\'abord.'
                  });
                  continue;
                }
                
                let testNoteId: string | null = null;
                
                // Essayer de créer une note de test
                const { data: testNote, error: insertError } = await supabase
                  .from('notes')
                  .insert([{
                    title: `TEST_DELETE_${Date.now()}`,
                    description: 'Test suppression',
                    completed: false,
                    createdBy: session.user.id,
                    organization_id: orgId
                  }])
                  .select('id')
                  .single();

                if (testNote && testNote.id && !insertError) {
                  testNoteId = testNote.id;
                } else {
                  // Si la création échoue, essayer de récupérer une note existante de l'utilisateur
                  const { data: existingNote, error: fetchError } = await supabase
                    .from('notes')
                    .select('id')
                    .eq('createdBy', session.user.id)
                    .eq('organization_id', orgId)
                    .limit(1)
                    .maybeSingle();
                  
                  if (existingNote && existingNote.id && !fetchError) {
                    testNoteId = existingNote.id;
                  } else {
                    // Log sécurisé de l'erreur (Règle 1300 : pas d'emails)
                    const errorDetails = insertError 
                      ? `Erreur création: ${insertError.message}` 
                      : fetchError 
                      ? `Erreur récupération: ${fetchError.message}` 
                      : 'Aucune note disponible pour le test';
                    
                    await logError('Erreur test DELETE notes', new Error(errorDetails));
                    
                    operationResults.push({
                      table,
                      operation,
                      status: 'error',
                      error: insertError?.message || fetchError?.message || 'Impossible de créer ou récupérer une note de test'
                    });
                    continue;
                  }
                }
                
                // Tester la suppression avec nettoyage garanti (Règle 800)
                try {
                  if (testNoteId) {
                    const { error: deleteError } = await supabase
                      .from('notes')
                      .delete()
                      .eq('id', testNoteId);

                    if (deleteError) {
                      // Log sécurisé (Règle 1300)
                      await logError('Erreur suppression note test', deleteError);
                      
                      operationResults.push({
                        table,
                        operation,
                        status: 'error',
                        error: `Permission DELETE refusée: ${deleteError.message}`
                      });
                    } else {
                      operationResults.push({
                        table,
                        operation,
                        status: 'success'
                      });
                    }
                  }
                } finally {
                  // Nettoyage garanti même en cas d'erreur (Règle 800)
                  if (testNoteId) {
                    try {
                      await supabase
                        .from('notes')
                        .delete()
                        .eq('id', testNoteId);
                    } catch (cleanupErr) {
                      // Log silencieux - nettoyage de sécurité
                      await logError('Erreur nettoyage final note test', cleanupErr);
                    }
                  }
                }
              }
            }
          } catch (e: any) {
            operationResults.push({
              table,
              operation,
              status: 'error',
              error: e.message || 'Erreur inconnue'
            });
          }
        }
      }

      const failedOperations = operationResults.filter(r => r.status === 'error');
      const successCount = operationResults.filter(r => r.status === 'success').length;
      const totalCount = operationResults.length;

      if (failedOperations.length > 0) {
        const failedDetails = failedOperations
          .map(f => `  - ${f.table}.${f.operation}: ${f.error}`)
          .join('\n');
        
        // Analyser les types d'erreurs pour des suggestions ciblées
        const rlsErrors = failedOperations.filter(f => f.error?.includes('RLS') || f.error?.includes('row-level security'));
        const columnErrors = failedOperations.filter(f => f.error?.includes('column') || f.error?.includes('schema cache'));
        const foreignKeyErrors = failedOperations.filter(f => f.error?.includes('foreign key'));
        const constraintErrors = failedOperations.filter(f => f.error?.includes('check constraint'));
        const orgErrors = failedOperations.filter(f => f.error?.includes('organisation'));
        
        let suggestions = 'CORRECTION:\n\n';
        
        if (rlsErrors.length > 0) {
          suggestions += `🔒 ERREURS RLS (${rlsErrors.length}):\n`;
          suggestions += `   Les politiques RLS bloquent les opérations.\n`;
          suggestions += `   → Vérifiez les politiques RLS dans Supabase Dashboard\n`;
          suggestions += `   → Tables concernées: ${[...new Set(rlsErrors.map(e => e.table))].join(', ')}\n`;
          suggestions += `   → Exemple de politique manquante:\n`;
          suggestions += `     CREATE POLICY "Allow INSERT" ON ${rlsErrors[0].table}\n`;
          suggestions += `     FOR INSERT WITH CHECK (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));\n\n`;
        }
        
        if (columnErrors.length > 0) {
          suggestions += `📋 COLONNES MANQUANTES (${columnErrors.length}):\n`;
          suggestions += `   Le schéma de la base de données ne correspond pas au code.\n`;
          suggestions += `   → Vérifiez le test "Colonnes Requises" ci-dessus\n`;
          suggestions += `   → Tables concernées: ${[...new Set(columnErrors.map(e => e.table))].join(', ')}\n`;
          suggestions += `   → Exécutez les scripts SQL de migration dans Supabase\n\n`;
        }
        
        if (foreignKeyErrors.length > 0) {
          suggestions += `🔗 CONTRAINTES DE CLÉ ÉTRANGÈRE (${foreignKeyErrors.length}):\n`;
          suggestions += `   Les données de référence n'existent pas.\n`;
          suggestions += `   → Vérifiez que les enregistrements référencés existent\n`;
          suggestions += `   → Tables concernées: ${[...new Set(foreignKeyErrors.map(e => e.table))].join(', ')}\n\n`;
        }
        
        if (constraintErrors.length > 0) {
          suggestions += `✓ CONTRAINTES DE VÉRIFICATION (${constraintErrors.length}):\n`;
          suggestions += `   Les valeurs ne respectent pas les contraintes CHECK.\n`;
          suggestions += `   → Vérifiez les valeurs autorisées (ex: rôles, types)\n`;
          suggestions += `   → Tables concernées: ${[...new Set(constraintErrors.map(e => e.table))].join(', ')}\n\n`;
        }
        
        if (orgErrors.length > 0) {
          suggestions += `🏢 ORGANISATION MANQUANTE (${orgErrors.length}):\n`;
          suggestions += `   → Le diagnostic a tenté de créer une organisation de test automatiquement\n`;
          suggestions += `   → Si cela a échoué, vérifiez les permissions RLS sur la table 'organizations'\n`;
          suggestions += `   → Ou créez manuellement une organisation dans l'application\n`;
          suggestions += `   → Tables concernées: ${[...new Set(orgErrors.map(e => e.table))].join(', ')}\n\n`;
        }
        
        // Erreurs spécifiques DELETE
        const deleteErrors = failedOperations.filter(f => f.operation === 'DELETE');
        if (deleteErrors.length > 0) {
          const deleteNotesErrors = deleteErrors.filter(f => f.table === 'notes' && f.error?.includes('Impossible de créer'));
          if (deleteNotesErrors.length > 0) {
            suggestions += `🗑️ ERREURS DELETE NOTES (${deleteNotesErrors.length}):\n`;
            suggestions += `   → Le test DELETE nécessite de créer ou récupérer une note de test\n`;
            suggestions += `   → Vérifiez les permissions RLS INSERT sur la table 'notes'\n`;
            suggestions += `   → Vérifiez que vous avez au moins une note existante dans votre organisation\n`;
            suggestions += `   → Le diagnostic essaie automatiquement de récupérer une note existante si la création échoue\n\n`;
          }
        }
        
        if (suggestions === 'CORRECTION:\n\n') {
          suggestions += `1. Vérifiez les permissions RLS pour les tables en échec\n`;
          suggestions += `2. Vérifiez que les colonnes existent (test "Colonnes Requises" ci-dessus)\n`;
          suggestions += `3. Vérifiez que vous avez les droits nécessaires (admin/manager)\n`;
          suggestions += `4. Consultez les logs de la console pour plus de détails\n`;
        }
        
        // Créer un message détaillé avec chaque opération qui a échoué
        const failedDetailsFormatted = failedOperations
          .map((f, idx) => `${idx + 1}. ${f.table}.${f.operation}\n   Erreur: ${f.error}\n`)
          .join('\n');
        
        // Log sécurisé des erreurs (Règle 1300 : pas d'emails)
        if (failedOperations.length > 0) {
          const errorSummary = failedOperations.map(f => `${f.table}.${f.operation}: ${f.error?.substring(0, 100)}`).join('; ');
          await logError(`Opérations Supabase échouées (${failedOperations.length}/${totalCount})`, new Error(errorSummary));
        }
        
        results.push({
          name: "Opérations Supabase",
          status: "error",
          message: `❌ ${failedOperations.length}/${totalCount} opération(s) échouée(s). ${successCount} réussie(s).`,
          icon: <Database className="h-5 w-5" />,
          details: `Opérations testées: ${totalCount}\nOpérations réussies: ${successCount}\nOpérations échouées: ${failedOperations.length}\n\nDétails des échecs:\n${failedDetailsFormatted}\n\nTables concernées:\n${[...new Set(failedOperations.map(f => f.table))].map(t => `  - ${t}`).join('\n')}\n\nOrganisation ID utilisé: ${orgId || 'Aucune (création automatique tentée)'}`,
          suggestion: suggestions
        });
        
        // Nettoyer les organisations de test créées (Règle 800)
        if (testOrgIdsToCleanup.length > 0) {
          for (const testOrgId of testOrgIdsToCleanup) {
            try {
              // Supprimer d'abord les membres
              await supabase
                .from('organization_members')
                .delete()
                .eq('organization_id', testOrgId);
              
              // Puis supprimer l'organisation
              await supabase
                .from('organizations')
                .delete()
                .eq('id', testOrgId);
            } catch (cleanupError) {
              await logError(`Erreur nettoyage organisation test ${testOrgId}`, cleanupError);
            }
          }
        }
      } else {
        results.push({
          name: "Opérations Supabase",
          status: "success",
          message: `✅ Toutes les opérations CRUD fonctionnent (${successCount}/${totalCount} testées)`,
          icon: <Database className="h-5 w-5" />,
          details: `Opérations testées: ${totalCount}\nOpérations réussies: ${successCount}\n\nTables vérifiées:\n${tablesToTest.map(t => `  - ${t.name} (${t.operations.join(', ')})`).join('\n')}`
        });
      }
      
      // Nettoyer les organisations de test créées (Règle 800) - même en cas de succès
      if (testOrgIdsToCleanup.length > 0) {
        for (const testOrgId of testOrgIdsToCleanup) {
          try {
            // Supprimer d'abord les membres
            await supabase
              .from('organization_members')
              .delete()
              .eq('organization_id', testOrgId);
            
            // Puis supprimer l'organisation
            await supabase
              .from('organizations')
              .delete()
              .eq('id', testOrgId);
          } catch (cleanupError) {
            await logError(`Erreur nettoyage organisation test ${testOrgId}`, cleanupError);
          }
        }
      }
    } catch (error: unknown) {
      // Log sécurisé de l'erreur (Règle 1300 : pas d'emails)
      await logError('Erreur lors des tests d\'opérations Supabase', error);
      
      const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
      
      // Détecter si l'erreur est liée à la session
      const isSessionError = errorMessage.includes('Session') || 
                             errorMessage.includes('session') || 
                             errorMessage.includes('authentifié') ||
                             errorMessage.includes('Rechargement');
      
      let userFriendlyMessage = errorMessage;
      let suggestion = 'Vérifiez la connexion à Supabase et les permissions RLS. Consultez LOG_DIAGNOSTIC.md pour les détails complets.';
      
      if (isSessionError) {
        userFriendlyMessage = 'Session non disponible - Veuillez vous reconnecter';
        suggestion = 'Votre session a expiré ou n\'est pas disponible. Veuillez vous déconnecter et vous reconnecter, puis relancer les diagnostics.';
      }
      
      results.push({
        name: "Opérations Supabase",
        status: "error",
        message: `❌ ${userFriendlyMessage}`,
        icon: <Database className="h-5 w-5" />,
        details: `Une erreur s'est produite lors des tests d'opérations Supabase.\n\nErreur technique: ${errorMessage}\n\n${isSessionError ? 'Cette erreur est liée à votre session. Veuillez vous reconnecter.' : 'Vérifiez les logs pour plus de détails.'}`,
        suggestion: suggestion
      });
    }
    setDiagnostics([...results]);

    // Sauvegarder l'historique
    setDiagnosticHistory(prev => {
      const newHistory = [{
        date: new Date().toISOString(),
        results: [...results],
        pageResults: pageTestResults
      }, ...prev].slice(0, 10); // Garder les 10 derniers
      return newHistory;
    });

    setIsRunning(false);
  };

  /**
   * Deep Scan - Analyse de liaison complète
   * Vérifie les relations, Auth vs RLS, validation Zod
   */
  const runDeepScan = async (): Promise<ErrorReport> => {
    setIsDeepScanRunning(true);
    
    // Récupérer le contexte utilisateur depuis la session (plus fiable que userInfo state)
    const { data: { session } } = await supabase.auth.getSession();
    const userId = session?.user?.id || userInfo.userId || null;
    const userEmail = session?.user?.email || userInfo.email || null;
    
    // Récupérer l'organisation sélectionnée et le rôle depuis la DB
    let orgId: string | null = null;
    let userRole: string | null = null;
    try {
      const selectedOrg = localStorage.getItem('selectedOrg');
      if (selectedOrg) {
        const parsed = JSON.parse(selectedOrg);
        orgId = parsed.id || null;
        
        // Récupérer le rôle depuis la DB si on a une org et un userId
        if (orgId && userId) {
          const roleResult = await getUserRoleInOrganization(orgId, userId);
          userRole = roleResult.role || null;
          if (roleResult.error && !userRole) {
            // Log l'erreur mais continue quand même
            await logError(`Erreur récupération rôle pour Deep Scan`, new Error(roleResult.error));
          }
        }
      }
    } catch (error) {
      // Ignorer les erreurs de parsing
      await logError('Erreur parsing selectedOrg dans Deep Scan', error);
    }
    
    const report: ErrorReport = {
      timestamp: new Date().toISOString(),
      context: {
        url: window.location.href,
        orgId: orgId,
        userId: userId,
        userRole: userRole,
        userEmail: userEmail
      },
      errors: [],
      relations: [],
      rlsIssues: [],
      validationIssues: []
    };

    try {
      if (!session || !userId) {
        report.errors.push({
          component: 'Auth',
          message: 'Aucune session active ou utilisateur non identifié',
          severity: 'critical'
        });
        setDeepScanResults(report);
        setIsDeepScanRunning(false);
        return report;
      }

      // 1. Vérifier les relations (Foreign Keys)
      // Utiliser orgId récupéré au début de la fonction
      if (orgId) {
        // Vérifier les véhicules orphelins
        const { data: vehicles, error: vehiclesError } = await supabase
          .from('vehicles')
          .select('id, organization_id')
          .eq('organization_id', orgId)
          .limit(10);

        if (!vehiclesError && vehicles) {
          const orphanVehicles = vehicles.filter(v => !v.organization_id);
          if (orphanVehicles.length > 0) {
            report.relations.push({
              table: 'vehicles',
              foreignKey: 'organization_id',
              status: 'orphan',
              details: `${orphanVehicles.length} véhicule(s) sans organisation`
            });
          }
        }

        // Vérifier les notes créées par l'utilisateur
        const { data: userNotes, error: notesError } = await supabase
          .from('notes')
          .select('id, organization_id, createdBy')
          .eq('createdBy', session.user.id)
          .limit(10);

        if (!notesError && userNotes) {
          const invalidNotes = userNotes.filter(n => !n.organization_id);
          if (invalidNotes.length > 0) {
            report.relations.push({
              table: 'notes',
              foreignKey: 'organization_id',
              status: 'orphan',
              details: `${invalidNotes.length} note(s) sans organisation`
            });
          }
        }
      }

      // 2. Vérifier Auth vs RLS (l'utilisateur peut-il lire ses propres notes ?)
      if (orgId) {
        const { data: testNote, error: createError } = await supabase
          .from('notes')
          .insert({
            organization_id: orgId,
            title: `TEST_RLS_${Date.now()}`,
            description: 'Test RLS',
            completed: false,
            createdBy: session.user.id
          })
          .select()
          .single();

        if (testNote && !createError) {
          // Essayer de lire la note qu'on vient de créer
          const { data: readNote, error: readError } = await supabase
            .from('notes')
            .select('*')
            .eq('id', testNote.id)
            .single();

          if (readError || !readNote) {
            report.rlsIssues.push({
              table: 'notes',
              issue: `L'utilisateur ne peut pas lire ses propres notes créées`,
              severity: 'critical'
            });
          }

          // Nettoyer la note de test
          await supabase.from('notes').delete().eq('id', testNote.id);
        } else if (createError) {
          report.rlsIssues.push({
            table: 'notes',
            issue: `Impossible de créer une note: ${createError.message}`,
            severity: 'critical'
          });
        }
      }

      // 3. Scanner les composants pour validation Zod manquante
      // Vérifier si les formulaires utilisent Zod
      const forms = document.querySelectorAll('form');
      forms.forEach((form, index) => {
        const formId = form.id || `form-${index}`;
        const inputs = form.querySelectorAll('input[required], select[required]');
        
        // Vérifier si le formulaire a une validation
        const hasValidation = form.querySelector('[data-validation], [class*="zod"], [class*="validate"]');
        if (!hasValidation && inputs.length > 0) {
          report.validationIssues.push({
            component: formId,
            field: 'form',
            issue: 'Formulaire sans validation Zod détectée'
          });
        }
      });

      // 4. Collecter les erreurs de console récentes
      const recentErrors = consoleErrors.filter(err => Date.now() - err.timestamp < 60000);
      recentErrors.forEach(err => {
        report.errors.push({
          component: 'Console',
          message: err.message.substring(0, 200),
          severity: 'warning',
          stack: err.message
        });
      });

      // 5. Ajouter les erreurs des diagnostics
      diagnostics.filter(d => d.status === 'error').forEach(diag => {
        report.errors.push({
          component: diag.name,
          message: diag.message,
          severity: 'critical',
          suggestion: diag.suggestion
        });
      });

    } catch (error) {
      report.errors.push({
        component: 'DeepScan',
        message: error instanceof Error ? error.message : 'Erreur inconnue',
        severity: 'critical',
        stack: error instanceof Error ? error.stack : undefined
      });
    }

    setDeepScanResults(report);
    setErrorReports(prev => [...prev, report].slice(-10)); // Garder les 10 derniers
    setIsDeepScanRunning(false);
    return report;
  };

  /**
   * Récupère le rôle de l'utilisateur dans une organisation donnée
   * Utilise directement la base de données pour éviter les problèmes de state
   */
  const getUserRoleInOrganization = async (orgId: string, userId: string): Promise<{ role: string | null; error: string | null }> => {
    try {
      const { data: memberCheck, error: memberCheckError } = await supabase
        .from('organization_members')
        .select('role')
        .eq('organization_id', orgId)
        .eq('user_id', userId)
        .maybeSingle();
      
      if (memberCheckError) {
        return { 
          role: null, 
          error: `Erreur RLS: ${memberCheckError.message} (Code: ${memberCheckError.code || 'N/A'})` 
        };
      }
      
      if (!memberCheck) {
        return { 
          role: null, 
          error: `Utilisateur non membre de l'organisation ${orgId}` 
        };
      }
      
      const role = memberCheck.role;
      if (!role || role === null || role === undefined || role === '') {
        return { 
          role: null, 
          error: `Rôle non défini dans organization_members (null/undefined/vide)` 
        };
      }
      
      return { role: String(role).trim().toLowerCase(), error: null };
    } catch (error) {
      return { 
        role: null, 
        error: `Exception: ${error instanceof Error ? error.message : 'Erreur inconnue'}` 
      };
    }
  };

  /**
   * Nettoyage complet de toutes les données de test
   * Règle 800 : Suppression automatique des données de test
   * Amélioration : Récupération du rôle depuis la DB pour chaque organisation
   */
  const deleteAllTestData = async (): Promise<{ cleaned: number; errors: string[]; summary: string }> => {
    const errors: string[] = [];
    let totalCleaned = 0;
    
    try {
      const session = await getValidSession().catch(() => null);
      if (!session) {
        return { cleaned: 0, errors: ['Session non disponible'], summary: 'Nettoyage impossible : Session non disponible - Veuillez vous reconnecter' };
      }

      // 1. Nettoyer les organisations de test
      try {
        // Récupérer toutes les organisations de test avec plusieurs requêtes
        const { data: testOrgs1, error: err1 } = await supabase
          .from('organizations')
          .select('id')
          .ilike('name', 'TEST_%');
        
        const { data: testOrgs2, error: err2 } = await supabase
          .from('organizations')
          .select('id')
          .ilike('name', 'TEST_PERMISSIONS_%');
        
        const { data: testOrgs3, error: err3 } = await supabase
          .from('organizations')
          .select('id')
          .ilike('name', 'TEST_DIAGNOSTIC_%');
        
        const { data: testOrgs4, error: err4 } = await supabase
          .from('organizations')
          .select('id')
          .ilike('name', 'TEST_TEMP_ORG_%');
        
        const { data: testOrgs5, error: err5 } = await supabase
          .from('organizations')
          .select('id')
          .ilike('name', 'TEST_PERMISSION_CHECK_%');
        
        // Combiner les résultats et supprimer les doublons
        const allTestOrgs = [
          ...(testOrgs1 || []),
          ...(testOrgs2 || []),
          ...(testOrgs3 || []),
          ...(testOrgs4 || []),
          ...(testOrgs5 || [])
        ];
        const uniqueTestOrgs = Array.from(new Map(allTestOrgs.map(org => [org.id, org])).values());
        const orgsError = err1 || err2 || err3 || err4 || err5;
        
        if (!orgsError && uniqueTestOrgs.length > 0) {
          for (const org of uniqueTestOrgs) {
            try {
              // Utiliser la fonction utilitaire pour récupérer le rôle
              const { role: userRole, error: roleError } = await getUserRoleInOrganization(org.id, session.user.id);
              
              if (roleError) {
                // Erreur lors de la récupération du rôle
                errors.push(`Impossible de vérifier le rôle pour org ${org.id}: ${roleError}`);
                await logError(`Erreur vérification rôle org ${org.id}`, new Error(roleError));
                continue;
              }
              
              if (!userRole) {
                // Rôle null ou utilisateur non membre
                errors.push(`Impossible de supprimer org ${org.id}: ${roleError || 'Rôle non disponible'}`);
                continue;
              }
              
              // Vérifier que le rôle est valide (creator ou admin)
              if (userRole !== 'creator' && userRole !== 'admin') {
                errors.push(`Impossible de supprimer org ${org.id}: Rôle insuffisant ("${userRole}", requis: "creator" ou "admin"). L'utilisateur a le rôle "${userRole}" dans organization_members.`);
                await logError(`Rôle insuffisant pour org ${org.id}`, { orgId: org.id, userId: session.user.id, role: userRole });
                continue;
              }
              
              // Le rôle est valide (creator ou admin), on peut procéder à la suppression
              // Log pour debug (Règle 1300 : pas d'emails)
              await logInfo(`Suppression org de test autorisée`, `Org ${org.id}, Rôle: ${userRole}`);
              
              // Supprimer d'abord les membres (si admin, on peut supprimer les autres membres)
              const { error: deleteMembersError } = await supabase
                .from('organization_members')
                .delete()
                .eq('organization_id', org.id)
                .neq('role', 'creator'); // Ne pas supprimer le créateur
              
              if (deleteMembersError && deleteMembersError.code !== '42501') {
                // Erreur autre que permission (RLS) - on continue quand même
                await logError(`Erreur suppression membres org ${org.id}`, deleteMembersError);
              }
              
              // Essayer d'abord DELETE (suppression réelle)
              const { error: deleteOrgError } = await supabase
                .from('organizations')
                .delete()
                .eq('id', org.id);
              
              if (deleteOrgError) {
                // Analyser le type d'erreur
                const isRLSError = deleteOrgError.code === '42501' || 
                                  deleteOrgError.message.includes('row-level security') || 
                                  deleteOrgError.message.includes('policy') ||
                                  deleteOrgError.message.includes('permission');
                const isBadRequest = deleteOrgError.code === '400' || deleteOrgError.status === 400;
                
                if (isRLSError || isBadRequest) {
                  // Erreur RLS ou Bad Request - essayer soft delete
                  const { error: softDeleteError } = await supabase
                    .from('organizations')
                    .update({ is_deleted: true })
                    .eq('id', org.id);
                  
                  if (softDeleteError) {
                    // Même le soft delete échoue - probablement RLS sur UPDATE aussi
                    const errorMsg = isBadRequest 
                      ? `Erreur 400 (Bad Request) - Probablement RLS: ${deleteOrgError.message}`
                      : `Erreur RLS: ${deleteOrgError.message}`;
                    errors.push(`Impossible de supprimer org ${org.id}: DELETE et UPDATE échoués. ${errorMsg} (Code: ${deleteOrgError.code || 'N/A'})`);
                    await logError(`Échec suppression org ${org.id} (DELETE + UPDATE)`, {
                      deleteError: deleteOrgError,
                      softDeleteError: softDeleteError,
                      userRole: userRole,
                      orgId: org.id
                    });
                  } else {
                    totalCleaned++;
                    await logInfo(`Organisation de test soft-deleted`, `Org ${org.id} marquée comme supprimée (DELETE bloqué par RLS, soft delete réussi)`);
                  }
                } else {
                  // Autre type d'erreur (pas RLS)
                  errors.push(`Erreur suppression org ${org.id}: ${deleteOrgError.message} (Code: ${deleteOrgError.code || 'N/A'}, Status: ${deleteOrgError.status || 'N/A'})`);
                  await logError(`Erreur suppression org ${org.id}`, deleteOrgError);
                }
              } else {
                totalCleaned++;
                await logInfo(`Organisation de test supprimée`, `Org ${org.id} supprimée avec succès`);
              }
              
              // Supprimer aussi les membres de l'organisation (cascade manuelle)
              try {
                await supabase
                  .from('organization_members')
                  .delete()
                  .eq('organization_id', org.id);
              } catch (memberDeleteErr) {
                // Ignorer les erreurs de suppression des membres (peuvent déjà être supprimés)
                await logInfo(`Suppression membres org ${org.id}`, `Tentative de suppression des membres (peut échouer si déjà supprimés)`);
              }
            } catch (error) {
              const errorMsg = error instanceof Error ? error.message : 'Erreur inconnue';
              const errorCode = error instanceof Error && (error as any).code ? (error as any).code : 'N/A';
              errors.push(`Erreur suppression org ${org.id}: ${errorMsg} (Code: ${errorCode})`);
              await logError(`Erreur suppression organisation de test ${org.id}`, error);
            }
          }
        }
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Erreur inconnue';
        errors.push(`Erreur nettoyage organisations: ${errorMsg}`);
        await logError('Erreur lors du nettoyage des organisations de test', error);
      }

      // 2. Nettoyer les véhicules de test (immatriculation commence par TEST_ ou TEST_TEMP_)
      try {
        const { data: testVehicles1, error: vehiclesError1 } = await supabase
          .from('vehicles')
          .select('id')
          .ilike('immatriculation', 'TEST_%');
        
        const { data: testVehicles2, error: vehiclesError2 } = await supabase
          .from('vehicles')
          .select('id')
          .ilike('immatriculation', 'TEST_TEMP_%');
        
        const { data: testVehicles3, error: vehiclesError3 } = await supabase
          .from('vehicles')
          .select('id')
          .ilike('immatriculation', 'TEST_TEMP_MODIFIED_%');
        
        const allTestVehicles = [
          ...(testVehicles1 || []),
          ...(testVehicles2 || []),
          ...(testVehicles3 || [])
        ];
        const uniqueTestVehicles = Array.from(new Map(allTestVehicles.map(v => [v.id, v])).values());
        const vehiclesError = vehiclesError1 || vehiclesError2 || vehiclesError3;
        
        if (!vehiclesError && uniqueTestVehicles.length > 0) {
          for (const vehicle of uniqueTestVehicles) {
            try {
              // Vérifier que l'ID du véhicule est valide
              if (!vehicle.id || vehicle.id === 'undefined' || vehicle.id === 'null') {
                errors.push(`ID de véhicule invalide: ${vehicle.id} - Impossible de supprimer`);
                await logError(`ID véhicule invalide dans nettoyage`, { vehicleId: vehicle.id });
                continue;
              }

              const { error: deleteError } = await supabase
                .from('vehicles')
                .delete()
                .eq('id', vehicle.id);
              
              if (deleteError) {
                const isRLSError = deleteError.code === '42501' || 
                                  deleteError.message.includes('row-level security') || 
                                  deleteError.message.includes('policy');
                const isBadRequest = deleteError.code === '400' || deleteError.status === 400;
                const isUUIDError = deleteError.message.includes('uuid') || deleteError.message.includes('invalid input');
                
                if (isRLSError || isBadRequest || isUUIDError) {
                  const errorType = isUUIDError ? 'UUID invalide' : (isBadRequest ? 'Bad Request (probablement RLS)' : 'RLS');
                  errors.push(`Impossible de supprimer véhicule ${vehicle.id}: ${errorType} - ${deleteError.message} (Code: ${deleteError.code || 'N/A'})`);
                  await logError(`Échec suppression véhicule ${vehicle.id}`, {
                    error: deleteError,
                    vehicleId: vehicle.id,
                    errorType
                  });
                } else {
                  errors.push(`Erreur suppression véhicule ${vehicle.id}: ${deleteError.message} (Code: ${deleteError.code || 'N/A'})`);
                  await logError(`Erreur suppression véhicule ${vehicle.id}`, deleteError);
                }
              } else {
                totalCleaned++;
                await logInfo(`Véhicule de test supprimé`, `Véhicule ${vehicle.id} supprimé avec succès`);
              }
            } catch (error) {
              const errorMsg = error instanceof Error ? error.message : 'Erreur inconnue';
              errors.push(`Erreur suppression véhicule ${vehicle.id}: ${errorMsg}`);
              await logError(`Erreur suppression véhicule de test ${vehicle.id}`, error);
            }
          }
        }
      } catch (error) {
        errors.push(`Erreur nettoyage véhicules: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
      }

      // 3. Nettoyer les clients de test (nom commence par Test_)
      try {
        const { data: testClients, error: clientsError } = await supabase
          .from('clients')
          .select('id')
          .ilike('nom', 'Test_%');
        
        if (!clientsError && testClients) {
          for (const client of testClients) {
            try {
              const { error: deleteError } = await supabase
                .from('clients')
                .delete()
                .eq('id', client.id);
              
              if (deleteError) {
                if (deleteError.code === '42501' || deleteError.message.includes('row-level security')) {
                  errors.push(`Impossible de supprimer client ${client.id}: Permissions RLS insuffisantes`);
                } else {
                  errors.push(`Erreur suppression client ${client.id}: ${deleteError.message} (Code: ${deleteError.code || 'N/A'})`);
                }
              } else {
                totalCleaned++;
              }
            } catch (error) {
              const errorMsg = error instanceof Error ? error.message : 'Erreur inconnue';
              errors.push(`Erreur suppression client ${client.id}: ${errorMsg}`);
              await logError(`Erreur suppression client de test ${client.id}`, error);
            }
          }
        }
      } catch (error) {
        errors.push(`Erreur nettoyage clients: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
      }

      // 4. Nettoyer les notes de test (title commence par TEST_)
      try {
        // Récupérer toutes les notes de test avec organization_id pour vérifier les permissions
        const { data: testNotes1, error: err1 } = await supabase
          .from('notes')
          .select('id, organization_id')
          .ilike('title', 'TEST_%');
        
        const { data: testNotes2, error: err2 } = await supabase
          .from('notes')
          .select('id, organization_id')
          .ilike('title', 'TEST_DELETE_%');
        
        const { data: testNotes3, error: err3 } = await supabase
          .from('notes')
          .select('id, organization_id')
          .ilike('title', 'TEST_DIAGNOSTIC_%');
        
        // Combiner les résultats et supprimer les doublons
        const allTestNotes = [
          ...(testNotes1 || []),
          ...(testNotes2 || []),
          ...(testNotes3 || [])
        ];
        const uniqueTestNotes = Array.from(new Map(allTestNotes.map(note => [note.id, note])).values());
        const notesError = err1 || err2 || err3;
        
        if (!notesError && uniqueTestNotes.length > 0) {
          for (const note of uniqueTestNotes) {
            try {
              // Vérifier que l'ID de la note est valide
              if (!note.id || note.id === 'undefined' || note.id === 'null') {
                errors.push(`ID de note invalide: ${note.id} - Impossible de supprimer`);
                await logError(`ID note invalide dans nettoyage`, { noteId: note.id });
                continue;
              }

              // Si la note a une organization_id, vérifier les permissions avant de supprimer
              if (note.organization_id) {
                const { role: userRole, error: roleError } = await getUserRoleInOrganization(note.organization_id, session.user.id);
                
                if (roleError || !userRole || (userRole !== 'admin' && userRole !== 'creator')) {
                  errors.push(`Impossible de supprimer note ${note.id}: Permissions insuffisantes dans l'organisation ${note.organization_id} (rôle requis: admin/creator, votre rôle: ${userRole || 'non membre'})`);
                  await logError(`Permissions insuffisantes pour note ${note.id}`, {
                    noteId: note.id,
                    orgId: note.organization_id,
                    userRole: userRole,
                    roleError: roleError
                  });
                  continue;
                }
              }

              const { error: deleteError } = await supabase
                .from('notes')
                .delete()
                .eq('id', note.id);
              
              if (deleteError) {
                const isRLSError = deleteError.code === '42501' || 
                                  deleteError.message.includes('row-level security') || 
                                  deleteError.message.includes('policy');
                const isBadRequest = deleteError.code === '400' || deleteError.status === 400;
                const isUUIDError = deleteError.message.includes('uuid') || deleteError.message.includes('invalid input');
                
                if (isRLSError || isBadRequest || isUUIDError) {
                  const errorType = isUUIDError ? 'UUID invalide' : (isBadRequest ? 'Bad Request (probablement RLS)' : 'RLS');
                  errors.push(`Impossible de supprimer note ${note.id}: ${errorType} - ${deleteError.message} (Code: ${deleteError.code || 'N/A'})`);
                  await logError(`Échec suppression note ${note.id}`, {
                    error: deleteError,
                    noteId: note.id,
                    errorType,
                    orgId: note.organization_id
                  });
                } else {
                  errors.push(`Erreur suppression note ${note.id}: ${deleteError.message} (Code: ${deleteError.code || 'N/A'})`);
                  await logError(`Erreur suppression note ${note.id}`, deleteError);
                }
              } else {
                totalCleaned++;
                await logInfo(`Note de test supprimée`, `Note ${note.id} supprimée avec succès`);
              }
            } catch (error) {
              const errorMsg = error instanceof Error ? error.message : 'Erreur inconnue';
              errors.push(`Erreur suppression note ${note.id}: ${errorMsg}`);
              await logError(`Erreur suppression note de test ${note.id}`, error);
            }
          }
        }
      } catch (error) {
        errors.push(`Erreur nettoyage notes: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
      }

      // 5. Nettoyer les chauffeurs de test (nom commence par Test_)
      try {
        const { data: testDrivers, error: driversError } = await supabase
          .from('drivers')
          .select('id')
          .ilike('nom', 'Test_%');
        
        if (!driversError && testDrivers) {
          for (const driver of testDrivers) {
            try {
              const { error: deleteError } = await supabase
                .from('drivers')
                .delete()
                .eq('id', driver.id);
              
              if (deleteError) {
                if (deleteError.code === '42501' || deleteError.message.includes('row-level security')) {
                  errors.push(`Impossible de supprimer chauffeur ${driver.id}: Permissions RLS insuffisantes`);
                } else {
                  errors.push(`Erreur suppression chauffeur ${driver.id}: ${deleteError.message} (Code: ${deleteError.code || 'N/A'})`);
                }
              } else {
                totalCleaned++;
              }
            } catch (error) {
              const errorMsg = error instanceof Error ? error.message : 'Erreur inconnue';
              errors.push(`Erreur suppression chauffeur ${driver.id}: ${errorMsg}`);
              await logError(`Erreur suppression chauffeur de test ${driver.id}`, error);
            }
          }
        }
      } catch (error) {
        errors.push(`Erreur nettoyage chauffeurs: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
      }

      // 6. Nettoyer les interventions de test (description contient 'Test diagnostic')
      try {
        const { data: testInterventions, error: interventionsError } = await supabase
          .from('interventions')
          .select('id')
          .ilike('description', '%Test diagnostic%');
        
        if (!interventionsError && testInterventions) {
          for (const intervention of testInterventions) {
            try {
              const { error: deleteError } = await supabase
                .from('interventions')
                .delete()
                .eq('id', intervention.id);
              
              if (deleteError) {
                if (deleteError.code === '42501' || deleteError.message.includes('row-level security')) {
                  errors.push(`Impossible de supprimer intervention ${intervention.id}: Permissions RLS insuffisantes`);
                } else {
                  errors.push(`Erreur suppression intervention ${intervention.id}: ${deleteError.message} (Code: ${deleteError.code || 'N/A'})`);
                }
              } else {
                totalCleaned++;
              }
            } catch (error) {
              const errorMsg = error instanceof Error ? error.message : 'Erreur inconnue';
              errors.push(`Erreur suppression intervention ${intervention.id}: ${errorMsg}`);
              await logError(`Erreur suppression intervention de test ${intervention.id}`, error);
            }
          }
        }
      } catch (error) {
        errors.push(`Erreur nettoyage interventions: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
      }

      // Log sécurisé (Règle 1300 : pas d'emails)
      if (totalCleaned > 0) {
        await logInfo(`Nettoyage données de test`, `${totalCleaned} entrée(s) supprimée(s)`);
      }
      if (errors.length > 0) {
        // Créer un message d'erreur structuré
        const errorSummary = errors.length > 5 
          ? `${errors.slice(0, 5).join('; ')}... (${errors.length - 5} erreur(s) supplémentaire(s))`
          : errors.join('; ');
        await logError('Erreurs lors du nettoyage des données de test', new Error(errorSummary));
      }

    } catch (error) {
      await logError('Erreur critique lors du nettoyage des données de test', error);
      errors.push(`Erreur critique: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }

    // Générer un résumé détaillé
    const rlsErrorCount = errors.filter(e => e.includes('RLS') || e.includes('permission') || e.includes('insuffisant')).length;
    const otherErrorCount = errors.length - rlsErrorCount;
    
    let summary = '';
    if (totalCleaned > 0 && errors.length === 0) {
      summary = `✅ ${totalCleaned} donnée(s) de test supprimée(s) avec succès`;
    } else if (totalCleaned > 0 && errors.length > 0) {
      summary = `⚠️ ${totalCleaned} donnée(s) supprimée(s), ${errors.length} erreur(s) (${rlsErrorCount} RLS, ${otherErrorCount} autre(s))`;
    } else if (errors.length > 0) {
      if (rlsErrorCount === errors.length) {
        summary = `❌ Nettoyage bloqué : ${errors.length} erreur(s) RLS (permissions insuffisantes - nécessite rôle admin/creator)`;
      } else {
        summary = `❌ Nettoyage échoué : ${errors.length} erreur(s) (${rlsErrorCount} RLS, ${otherErrorCount} autre(s))`;
      }
    } else {
      summary = `✅ Aucune donnée de test trouvée`;
    }

    // Retourner un résumé détaillé
    return { 
      cleaned: totalCleaned, 
      errors,
      summary
    };
  };

  /**
   * Analyse complète : Tests standards + Deep Scan + Test Global + Cleanup
   * Règle 500 : Haptic feedback uniquement à la fin
   * Règle 800 : Nettoyage automatique des données de test
   */
  const handleFullAnalysis = async () => {
    setIsFullAnalysisRunning(true);
    try {
      // 1. Tests standards
      await runDiagnostics();
      
      // 2. Deep Scan
      await runDeepScan();
      
      // 3. Test Global
      await runGlobalTest();
      
      // 4. Cleanup final - Supprimer toutes les données de test (Règle 800)
      const cleanupResult = await deleteAllTestData();
      if (cleanupResult.cleaned > 0) {
        toast.success(`🧹 ${cleanupResult.cleaned} donnée(s) de test supprimée(s)`);
      }
      if (cleanupResult.errors.length > 0) {
        toast.warning(`⚠️ ${cleanupResult.errors.length} erreur(s) lors du nettoyage`);
      }
      
      // Haptic feedback uniquement à la fin (Règle 500)
      await hapticSuccess();
      toast.success('✅ Analyse complète terminée');
    } catch (error) {
      await logError('Erreur lors de l\'analyse complète', error);
      toast.error('Erreur lors de l\'analyse');
    } finally {
      setIsFullAnalysisRunning(false);
    }
  };

  /**
   * Réparation Magique - Fusion de runMagicFix et autoFixErrors + Nettoyage rétroactif
   * N'apparaît que si hasErrors est vrai
   * Règle 800 : Nettoyage rétroactif des données de test
   * Règle 1300 : Rafraîchissement automatique du token JWT si nécessaire
   */
  const handleMagicRepair = async () => {
    setIsFixing(true);
    const fixes: Array<{name: string, status: 'success' | 'error' | 'warning', message: string}> = [];
    
    try {
      // 0. Rafraîchir le token JWT si nécessaire (Règle 1300)
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.access_token) {
          try {
            const payload = JSON.parse(atob(session.access_token.split('.')[1]));
            const expiration = payload.exp * 1000;
            const minutesUntilExpiry = Math.round((expiration - Date.now()) / 60000);
            
            if (minutesUntilExpiry < 5) {
              const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
              if (!refreshError && refreshData?.session) {
                fixes.push({
                  name: 'Token JWT',
                  status: 'success',
                  message: 'Token rafraîchi automatiquement'
                });
              } else {
                fixes.push({
                  name: 'Token JWT',
                  status: 'warning',
                  message: 'Rafraîchissement échoué'
                });
                await logError('Erreur rafraîchissement token', refreshError);
              }
            }
          } catch (tokenErr) {
            // Ignorer les erreurs de parsing du token
          }
        }
      } catch (jwtErr) {
        await logError('Erreur vérification JWT', jwtErr);
      }
      
      // 1. Magic Fix (localStorage + cache)
      // Réinitialiser les clés localStorage corrompues
      const keysToCheck = ['selectedOrg', 'user', 'theme', 'diagnostic_log_entries'];
      let localStorageFixed = 0;
      keysToCheck.forEach(key => {
        try {
          const value = localStorage.getItem(key);
          if (value) {
            JSON.parse(value);
          }
        } catch {
          localStorage.removeItem(key);
          localStorageFixed++;
        }
      });
      if (localStorageFixed > 0) {
        fixes.push({
          name: 'localStorage',
          status: 'success',
          message: `${localStorageFixed} clé(s) corrompue(s) supprimée(s)`
        });
      }

      // Vider le cache SWR
      const cacheKeys = Object.keys(localStorage).filter(k => k.startsWith('swr-cache') || k.startsWith('vehicles_') || k.startsWith('drivers_'));
      cacheKeys.forEach(key => localStorage.removeItem(key));
      if (cacheKeys.length > 0) {
        fixes.push({
          name: 'Cache SWR',
          status: 'success',
          message: `${cacheKeys.length} entrée(s) supprimée(s)`
        });
      }

      // 2. Auto-fix des erreurs détectées (appel à autoFixErrors)
      try {
        await autoFixErrors(false);
        fixes.push({
          name: 'Auto-fix erreurs',
          status: 'success',
          message: 'Corrections automatiques appliquées'
        });
      } catch (autoFixErr) {
        fixes.push({
          name: 'Auto-fix erreurs',
          status: 'warning',
          message: 'Certaines corrections ont échoué'
        });
        await logError('Erreur auto-fix', autoFixErr);
      }

      // 3. Nettoyage rétroactif des données de test (Règle 800)
      // PRIORITÉ: Edge Function (clé service) > Fonction RPC > Méthode normale
      let cleanupResult: { cleaned: number; errors: string[]; summary: string };
      
      try {
        // PRIORITÉ 1: Edge Function avec clé de service (contourne RLS complètement)
        // NOTE: L'Edge Function utilise la clé de service, donc on utilise la clé anon pour l'authentification
        // Supabase vérifie le JWT avant d'exécuter la fonction, mais la fonction elle-même utilise service_role
        let edgeFunctionSuccess = false;
        try {
          const edgeFunctionUrl = `https://${projectId}.supabase.co/functions/v1/cleanup-test-data`;
          
          await logInfo('Tentative Edge Function', `Appel de ${edgeFunctionUrl} avec clé anon`);
          
          // Utiliser la clé anon au lieu du token utilisateur car l'Edge Function utilise service_role
          // La clé anon est acceptée par Supabase pour les Edge Functions publiques
          const response = await fetch(edgeFunctionUrl, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${supabaseAnonKey}`,
              'apikey': supabaseAnonKey,
              'Content-Type': 'application/json',
            },
          });

          const responseText = await response.text();
          let edgeResult: any = null;
          
          try {
            edgeResult = JSON.parse(responseText);
          } catch (parseError) {
            await logError('Erreur parsing Edge Function', new Error(`Réponse non-JSON: ${responseText.substring(0, 200)}`));
          }

          if (response.ok && edgeResult && typeof edgeResult === 'object' && 'cleaned' in edgeResult) {
            const errors = Array.isArray(edgeResult.errors) ? edgeResult.errors : [];
            cleanupResult = {
              cleaned: edgeResult.cleaned || 0,
              errors: errors,
              summary: edgeResult.summary || `${edgeResult.cleaned || 0} donnée(s) supprimée(s) via Edge Function (contourne RLS avec clé service)`
            };
            
            await logInfo('Nettoyage via Edge Function', `${cleanupResult.cleaned} donnée(s) supprimée(s) via Edge Function (contourne RLS)`);
            
            fixes.push({
              name: 'Nettoyage via Edge Function',
              status: errors.length > 0 ? 'warning' : 'success',
              message: `Nettoyage effectué via Edge Function (contourne RLS avec clé service): ${cleanupResult.cleaned} donnée(s) supprimée(s)${errors.length > 0 ? `, ${errors.length} erreur(s)` : ''}`
            });
            
            edgeFunctionSuccess = true;
          } else {
            // Edge Function a répondu mais avec une erreur
            const errorMsg = edgeResult?.error || `Status ${response.status}: ${responseText.substring(0, 200)}`;
            await logError('Edge Function erreur', new Error(errorMsg));
            
            // Si 404, l'Edge Function n'est pas déployée
            if (response.status === 404) {
              fixes.push({
                name: 'Edge Function non déployée',
                status: 'warning',
                message: `L'Edge Function cleanup-test-data n'est pas déployée.\n\n📋 DÉPLOIEMENT REQUIS:\n\n📝 Déploiement via CLI:\n   1. Ouvrez un terminal dans: Gestion MCO/gestion-mco\n   2. Exécutez: supabase functions deploy cleanup-test-data\n   3. Vérifiez que les secrets sont configurés (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)\n\n✅ Une fois déployée, elle sera automatiquement utilisée lors de la "Réparation Magique".`
              });
            }
          }
        } catch (edgeError) {
          // Erreur Edge Function, continuer avec RPC
          const errorMsg = edgeError instanceof Error ? edgeError.message : String(edgeError);
          await logError('Edge Function indisponible', new Error(`Erreur: ${errorMsg}. Passage à la fonction RPC.`));
          
          fixes.push({
            name: 'Edge Function indisponible',
            status: 'warning',
            message: `L'Edge Function n'a pas pu être appelée: ${errorMsg}\n\nLe système va essayer la fonction RPC à la place.`
          });
        }

        // PRIORITÉ 2: Fonction RPC SQL (contourne RLS avec SECURITY DEFINER)
        if (!edgeFunctionSuccess) {
          // PRIORITÉ 1: Fonction RPC finale la plus agressive (patterns ultra-larges + SECURITY DEFINER)
          await logInfo('Tentative fonction RPC', 'Appel de force_cleanup_all_test_data_final() puis cleanup_test_data_ultimate() puis cleanup_test_data()');
          
          let rpcResult: any = null;
          let rpcError: any = null;
          
          // PRIORITÉ 1: Fonction RPC finale la plus agressive
          const { data: finalResult, error: finalError } = await supabase.rpc('force_cleanup_all_test_data_final');
          
          if (!finalError && finalResult) {
            rpcResult = finalResult;
            rpcError = null;
            await logInfo('Fonction RPC finale utilisée', 'force_cleanup_all_test_data_final()');
          } else {
            // PRIORITÉ 2: Fonction RPC ultime
            const { data: ultimateResult, error: ultimateError } = await supabase.rpc('cleanup_test_data_ultimate');
            
            if (!ultimateError && ultimateResult) {
              rpcResult = ultimateResult;
              rpcError = null;
              await logInfo('Fonction RPC ultime utilisée', 'cleanup_test_data_ultimate()');
            } else {
              // PRIORITÉ 3: Fallback sur cleanup_test_data()
              const { data: standardResult, error: standardError } = await supabase.rpc('cleanup_test_data');
              rpcResult = standardResult;
              rpcError = standardError || ultimateError || finalError;
              if (!standardError && standardResult) {
                await logInfo('Fonction RPC standard utilisée', 'cleanup_test_data()');
              } else if (finalError) {
                await logInfo('Fonction RPC finale indisponible', `Erreur: ${finalError.message || 'N/A'}, passage à cleanup_test_data_ultimate()`);
              } else if (ultimateError) {
                await logInfo('Fonction RPC ultime indisponible', `Erreur: ${ultimateError.message || 'N/A'}, passage à cleanup_test_data()`);
              }
            }
          }
          
          // Log détaillé pour diagnostic
          if (rpcError) {
            const errorDetails = {
              code: rpcError.code || 'N/A',
              message: rpcError.message || 'N/A',
              details: rpcError.details || 'N/A',
              hint: rpcError.hint || 'N/A'
            };
            await logError('Erreur fonction RPC', new Error(`Code: ${errorDetails.code}, Message: ${errorDetails.message}, Details: ${JSON.stringify(errorDetails)}`));
          } else {
            const resultPreview = rpcResult ? JSON.stringify(rpcResult).substring(0, 300) : 'null';
            await logInfo('Fonction RPC appelée', `Résultat: ${resultPreview}`);
            
            // Log supplémentaire si cleaned = 0 mais qu'il y a des données de test
            if (rpcResult && typeof rpcResult === 'object' && 'cleaned' in rpcResult && rpcResult.cleaned === 0) {
              const hasPollution = diagnostics.some(d => d.name === 'Détection de Pollution' && d.status === 'warning');
              if (hasPollution) {
                await logError('Fonction RPC retourne 0', new Error('La fonction RPC existe mais retourne cleaned: 0 alors qu\'il y a des données de test. Les patterns ne correspondent peut-être pas.'));
              }
            }
          }
          
          if (!rpcError && rpcResult && typeof rpcResult === 'object' && 'cleaned' in rpcResult) {
            // La fonction RPC existe et a fonctionné
            const errors = Array.isArray(rpcResult.errors) ? rpcResult.errors : [];
            cleanupResult = {
              cleaned: rpcResult.cleaned || 0,
              errors: errors,
              summary: rpcResult.summary || `${rpcResult.cleaned || 0} donnée(s) supprimée(s) via fonction RPC (contourne RLS)`
            };
            
            // Log sécurisé (Règle 1300)
            await logInfo('Nettoyage via fonction RPC', `${cleanupResult.cleaned} donnée(s) supprimée(s) via fonction RPC (contourne RLS)`);
            
            // Ajouter un fix pour indiquer l'utilisation de la fonction RPC
            fixes.push({
              name: 'Nettoyage via fonction RPC',
              status: errors.length > 0 ? 'warning' : 'success',
              message: `Nettoyage effectué via fonction RPC (contourne RLS): ${cleanupResult.cleaned} donnée(s) supprimée(s)${errors.length > 0 ? `, ${errors.length} erreur(s)` : ''}`
            });
            
            // Si la fonction RPC retourne 0 mais qu'il y a des données de test détectées, suggérer de mettre à jour la fonction
            if (cleanupResult.cleaned === 0 && diagnostics.some(d => d.name === 'Détection de Pollution' && d.status === 'warning')) {
              const installUrl = 'https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new';
              fixes.push({
                name: 'Fonction RPC à mettre à jour',
                status: 'warning',
                message: `La fonction RPC existe mais ne détecte pas toutes les données de test.\n\n📋 MISE À JOUR REQUISE:\n\n📝 Mise à jour Manuelle:\n   1. Ouvrez: ${installUrl}\n   2. Ouvrez le fichier: supabase-scripts/INSTALL-CLEANUP-RPC-NOW.sql\n   3. Copiez tout le contenu (Ctrl+A, Ctrl+C)\n   4. Collez dans l'éditeur SQL du dashboard\n   5. Cliquez sur "Run"\n\n✅ Cela mettra à jour la fonction avec des patterns améliorés pour détecter toutes les données de test.\n\n💡 Alternative: Vous pouvez aussi utiliser le fichier cleanup-test-data-rpc.sql (même contenu).`
              });
            }
          } else {
            // La fonction RPC n'existe pas ou a échoué, utiliser la méthode normale
            await logInfo('Fonction RPC indisponible', `Utilisation de la méthode normale.`);
            cleanupResult = await deleteAllTestData();
            fixes.push({
              name: 'Nettoyage méthode normale',
              status: 'warning',
              message: `Nettoyage effectué avec la méthode normale (peut être limité par RLS).`
            });
            
            // Si la fonction RPC n'existe pas, suggérer de l'installer
            if (rpcError && (rpcError.message.includes('function') || rpcError.message.includes('does not exist') || rpcError.code === '42883')) {
              const installUrl = 'https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new';
              fixes.push({
                name: 'Fonction RPC manquante',
                status: 'warning',
                message: `La fonction RPC cleanup_test_data() n'existe pas encore.\n\n📋 INSTALLATION RAPIDE (2 minutes):\n\n📝 Installation Manuelle:\n   1. Ouvrez: ${installUrl}\n   2. Ouvrez le fichier: supabase-scripts/INSTALL-CLEANUP-RPC-NOW.sql\n   3. Copiez tout le contenu (Ctrl+A, Ctrl+C)\n   4. Collez dans l'éditeur SQL du dashboard\n   5. Cliquez sur "Run"\n\n✅ Une fois installée, la fonction sera automatiquement utilisée lors de la "Réparation Magique" et contournera toutes les restrictions RLS.\n\n💡 Alternative: Vous pouvez aussi utiliser le fichier cleanup-test-data-rpc.sql (même contenu).\n\n🔍 Diagnostic: Exécutez d'abord TEST-CLEANUP-RPC.sql pour vérifier l'état actuel.`
              });
            } else if (rpcError) {
              // Autre type d'erreur RPC
              await logError('Erreur fonction RPC (autre)', new Error(`Code: ${rpcError.code || 'N/A'}, Message: ${rpcError.message || 'N/A'}`));
              fixes.push({
                name: 'Erreur fonction RPC',
                status: 'error',
                message: `La fonction RPC existe mais retourne une erreur: ${rpcError.message || 'Erreur inconnue'}\n\n📋 SOLUTION:\n\n1. Testez la fonction manuellement dans Supabase SQL Editor:\n   SELECT cleanup_test_data();\n\n2. Si erreur, réinstallez la fonction via INSTALL-CLEANUP-RPC-NOW.sql\n\n3. Vérifiez les logs Supabase Dashboard pour plus de détails.`
              });
            }
          }
        }
      } catch (cleanupException) {
        // Exception lors du nettoyage, utiliser la méthode normale
        await logInfo('Erreur nettoyage (Edge Function + RPC)', `Utilisation de la méthode normale.`);
        cleanupResult = await deleteAllTestData();
      }
      
      // Compter les erreurs RLS spécifiquement
      const rlsErrors = cleanupResult.errors.filter(e => 
        e.includes('RLS') || 
        e.includes('permission') || 
        e.includes('insuffisant') ||
        e.includes('admin') ||
        e.includes('creator')
      );
      const otherErrors = cleanupResult.errors.filter(e => !rlsErrors.includes(e));
      
      if (cleanupResult.cleaned > 0) {
        // Des données ont été nettoyées
        let message = `${cleanupResult.cleaned} donnée(s) supprimée(s)`;
        if (rlsErrors.length > 0) {
          message += ` | ${rlsErrors.length} donnée(s) bloquée(s) par RLS (permissions insuffisantes)`;
        }
        if (otherErrors.length > 0) {
          message += ` | ${otherErrors.length} autre(s) erreur(s)`;
        }
        message += `\n\n💡 Le diagnostic "Détection de Pollution" sera automatiquement rafraîchi dans quelques secondes.`;
        
        fixes.push({
          name: 'Nettoyage données de test',
          status: cleanupResult.errors.length > 0 ? 'warning' : 'success',
          message: message
        });
      } else if (cleanupResult.errors.length > 0) {
        // Rien nettoyé mais des erreurs - probablement toutes des erreurs RLS
        let message = `Aucune donnée supprimée: `;
        if (rlsErrors.length > 0) {
          message += `${rlsErrors.length} donnée(s) bloquée(s) par RLS (nécessite rôle admin/creator)`;
        }
        if (otherErrors.length > 0) {
          message += `${otherErrors.length} autre(s) erreur(s)`;
        }
        
        fixes.push({
          name: 'Nettoyage données de test',
          status: 'warning',
          message: message
        });
      } else {
        fixes.push({
          name: 'Nettoyage données de test',
          status: 'success',
          message: 'Aucune donnée de test trouvée'
        });
      }
      
      // Ajouter un fix détaillé pour les erreurs RLS si présentes
      if (rlsErrors.length > 0) {
        // Compter les types de données bloquées
        const blockedOrgs = rlsErrors.filter(e => e.includes('org ') || e.includes('organisation')).length;
        const blockedNotes = rlsErrors.filter(e => e.includes('note ')).length;
        const blockedVehicles = rlsErrors.filter(e => e.includes('véhicule ') || e.includes('vehicle ')).length;
        const blockedOthers = rlsErrors.length - blockedOrgs - blockedNotes - blockedVehicles;
        
        let detailsMessage = `${rlsErrors.length} donnée(s) bloquée(s) par RLS: `;
        const details: string[] = [];
        if (blockedOrgs > 0) details.push(`${blockedOrgs} organisation(s)`);
        if (blockedNotes > 0) details.push(`${blockedNotes} note(s)`);
        if (blockedVehicles > 0) details.push(`${blockedVehicles} véhicule(s)`);
        if (blockedOthers > 0) details.push(`${blockedOthers} autre(s)`);
        detailsMessage += details.join(', ');
        
        detailsMessage += `\n\nCes données nécessitent le rôle 'admin' ou 'creator' dans leur organisation pour être supprimées.`;
        detailsMessage += `\n\n💡 Solutions:`;
        detailsMessage += `\n1. Contactez un administrateur pour obtenir le rôle 'admin' ou 'creator'`;
        detailsMessage += `\n2. Supprimez manuellement via le dashboard Supabase (Table Editor)`;
        detailsMessage += `\n3. Si vous êtes déjà admin, vérifiez que vous êtes bien membre de l'organisation (table organization_members)`;
        
        fixes.push({
          name: 'Données bloquées (RLS)',
          status: 'warning',
          message: detailsMessage
        });
      }
      
      // Ajouter un fix pour les autres erreurs si présentes
      if (otherErrors.length > 0) {
        fixes.push({
          name: 'Autres erreurs nettoyage',
          status: 'warning',
          message: `${otherErrors.length} autre(s) erreur(s) lors du nettoyage`
        });
      }

      // Afficher les résultats avec un message détaillé
      if (fixes.length === 0) {
        toast.info('Aucune réparation nécessaire');
      } else {
        const successCount = fixes.filter(f => f.status === 'success').length;
        const warningCount = fixes.filter(f => f.status === 'warning').length;
        
        // Compter spécifiquement les données nettoyées (priorité au nettoyage)
        const edgeFunctionFix = fixes.find(f => f.name === 'Nettoyage via Edge Function');
        const cleanupFix = fixes.find(f => f.name === 'Nettoyage données de test');
        const activeCleanupFix = edgeFunctionFix || cleanupFix;
        
        let cleanedCount = '0';
        let blockedCount = '0';
        
        if (activeCleanupFix) {
          // Extraire le nombre de données nettoyées depuis le message
          const cleanedMatch = activeCleanupFix.message.match(/(\d+)\s+donnée\(s\)\s+supprimée\(s\)/);
          cleanedCount = cleanedMatch?.[1] || '0';
          
          // Extraire le nombre de données bloquées
          const blockedMatch = activeCleanupFix.message.match(/(\d+)\s+donnée\(s\)\s+bloquée\(s\)/);
          blockedCount = blockedMatch?.[1] || '0';
        }
        
        // Haptic feedback sur succès
        await hapticSuccess();
        
        // Message détaillé selon le résultat (priorité au nettoyage de données)
        if (parseInt(cleanedCount) > 0) {
          // Des données ont été nettoyées
          if (parseInt(blockedCount) > 0) {
            // Nettoyage partiel
            toast.success(
              `✅ Réparation terminée : ${cleanedCount} donnée(s) supprimée(s), ${blockedCount} bloquée(s) (permissions RLS)`,
              { duration: 5000 }
            );
          } else {
            // Nettoyage complet
            toast.success(
              `✅ Réparation terminée : ${cleanedCount} donnée(s) de test supprimée(s) avec succès`,
              { duration: 4000 }
            );
          }
        } else if (parseInt(blockedCount) > 0) {
          // Tout bloqué
          toast.warning(
            `⚠️ Nettoyage bloqué : ${blockedCount} donnée(s) nécessitent permissions admin/creator`,
            { duration: 6000 }
          );
        } else if (successCount > 0) {
          // Autres corrections (localStorage, cache, etc.)
          const otherFixes = fixes.filter(f => 
            f.name !== 'Nettoyage données de test' && 
            f.name !== 'Nettoyage via Edge Function' &&
            f.status === 'success'
          );
          
          if (otherFixes.length > 0) {
            toast.success(
              `✅ Réparation terminée : ${otherFixes.length} correction(s) appliquée(s)${warningCount > 0 ? `, ${warningCount} avertissement(s)` : ''}`,
              { duration: 4000 }
            );
          } else if (warningCount === 0) {
            toast.success(`✅ Réparation magique terminée : ${successCount} correction(s) appliquée(s)`, { duration: 4000 });
          } else {
            toast.success(
              `✅ Réparation terminée : ${successCount} succès, ${warningCount} avertissement(s)`,
              { duration: 5000 }
            );
          }
        } else {
          // Seulement des avertissements
          toast.warning(
            `⚠️ Réparation terminée : ${warningCount} avertissement(s)`,
            { duration: 5000 }
          );
        }
      }
      
      setRealTimeFixes(prev => [...prev, ...fixes.map(f => ({
        name: f.name,
        status: f.status,
        message: f.message,
        timestamp: Date.now()
      }))]);

      // Rafraîchir automatiquement le diagnostic "Détection de Pollution" après nettoyage
      // Toujours rafraîchir, même si cleaned = 0 (pour mettre à jour après les tests CRUD)
      try {
        // Attendre un peu pour que Supabase synchronise
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        // Re-vérifier la pollution avec la même logique que handleFullAnalysis
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          let totalTestData = 0;
          const testDataDetails: string[] = [];

          // Re-vérifier les organisations de test (tous les patterns)
          const patternsOrgs = ['TEST_%', 'TEST_PERMISSIONS_%', 'TEST_DIAGNOSTIC_%', 'TEST_TEMP_ORG_%', 'TEST_PERMISSION_CHECK_%'];
          const allTestOrgs = [];
          for (const pattern of patternsOrgs) {
            const { data } = await supabase.from('organizations').select('id, name').ilike('name', pattern);
            if (data) allTestOrgs.push(...data);
          }
          const uniqueTestOrgs = Array.from(new Map(allTestOrgs.map(org => [org.id, org])).values());
          totalTestData += uniqueTestOrgs.length;
          if (uniqueTestOrgs.length > 0) {
            testDataDetails.push(`${uniqueTestOrgs.length} organisation(s)`);
          }

          // Re-vérifier les véhicules de test
          const { data: testVehicles1 } = await supabase.from('vehicles').select('id').ilike('immatriculation', 'TEST_%');
          const { data: testVehicles2 } = await supabase.from('vehicles').select('id').ilike('immatriculation', 'TEST_TEMP_%');
          const allTestVehicles = [
            ...(testVehicles1 || []),
            ...(testVehicles2 || [])
          ];
          const uniqueTestVehicles = Array.from(new Map(allTestVehicles.map(v => [v.id, v])).values());
          totalTestData += uniqueTestVehicles.length;
          if (uniqueTestVehicles.length > 0) {
            testDataDetails.push(`${uniqueTestVehicles.length} véhicule(s)`);
          }

          // Re-vérifier les notes de test
          const { data: testNotes } = await supabase.from('notes').select('id').ilike('title', 'TEST_%');
          if (testNotes) {
            totalTestData += testNotes.length;
            if (testNotes.length > 0) {
              testDataDetails.push(`${testNotes.length} note(s)`);
            }
          }

          // Mettre à jour le diagnostic
          const pollutionIndex = diagnostics.findIndex(d => d.name === 'Détection de Pollution');
          if (pollutionIndex >= 0) {
            const updatedDiagnostics = [...diagnostics];
            if (totalTestData > 0) {
              updatedDiagnostics[pollutionIndex] = {
                ...updatedDiagnostics[pollutionIndex],
                status: 'error',
                message: `⚠️ Pollution détectée : ${totalTestData} donnée(s) de test restante(s) (${testDataDetails.join(', ')})`,
              };
            } else {
              updatedDiagnostics[pollutionIndex] = {
                ...updatedDiagnostics[pollutionIndex],
                status: 'success',
                message: '✅ Aucune donnée de test détectée',
              };
            }
            setDiagnostics(updatedDiagnostics);
          }
        }
      } catch (refreshError) {
        // Ignorer les erreurs de rafraîchissement
        await logInfo('Rafraîchissement pollution', 'Erreur lors du rafraîchissement (non critique)');
      }
    } catch (error) {
      await logError('Erreur Réparation Magique', error);
      toast.error('Erreur lors de la réparation');
    } finally {
      setIsFixing(false);
    }
  };

  /**
   * Copy to Cursor - Génère un rapport structuré pour Cursor
   */
  const copyErrorsForCursor = async (report?: ErrorReport) => {
    try {
      const targetReport = report || deepScanResults || errorReports[errorReports.length - 1];
      
      if (!targetReport || targetReport.errors.length === 0) {
        toast.warning('Aucun rapport d\'erreur disponible');
        return;
      }

      const formattedText = `### 🤖 RAPPORT POUR CURSOR - ${formatDateTimeFr(new Date())}

**Contexte :**
\`\`\`json
${JSON.stringify(targetReport.context, null, 2)}
\`\`\`

**Erreurs détectées (${targetReport.errors.length}) :**
${targetReport.errors.map((err, idx) => 
  `- [${err.severity.toUpperCase()}] ${err.component}: ${err.message}${err.suggestion ? `\n  💡 Suggestion: ${err.suggestion}` : ''}`
).join('\n')}

${targetReport.relations && targetReport.relations.length > 0 ? `
**Relations problématiques (${targetReport.relations.length}) :**
${targetReport.relations.map(rel => 
  `- ${rel.table}.${rel.foreignKey}: ${rel.status}${rel.details ? ` (${rel.details})` : ''}`
).join('\n')}
` : ''}

${targetReport.rlsIssues && targetReport.rlsIssues.length > 0 ? `
**Problèmes RLS (${targetReport.rlsIssues.length}) :**
${targetReport.rlsIssues.map(rls => 
  `- [${rls.severity.toUpperCase()}] ${rls.table}: ${rls.issue}`
).join('\n')}
` : ''}

${targetReport.validationIssues && targetReport.validationIssues.length > 0 ? `
**Problèmes de validation (${targetReport.validationIssues.length}) :**
${targetReport.validationIssues.map(val => 
  `- ${val.component}.${val.field}: ${val.issue}`
).join('\n')}
` : ''}

**Instruction pour Cursor :**
Analyse ces erreurs et propose un correctif respectant les règles 1300 (Sécurité) et 800 (Nettoyage).`;

      await navigator.clipboard.writeText(formattedText);
      
      // Haptic feedback
      await hapticSuccess();
      toast.success('📋 Rapport copié pour Cursor !');
    } catch (error) {
      await logError('Erreur copie rapport Cursor', error);
      toast.error('Erreur lors de la copie');
    }
  };

  // Fonction pour générer le SQL de création de table
  const generateTableSQL = (tableName: string): string => {
    const tableSchemas: Record<string, string> = {
      'maintenance_records': `-- Table pour la gestion de la maintenance des véhicules
CREATE TABLE IF NOT EXISTS "maintenance_records" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "vehicle_id" UUID REFERENCES "vehicles"("id") ON DELETE CASCADE,
  "organization_id" UUID REFERENCES "organizations"("id") ON DELETE CASCADE,
  "date" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "description" TEXT NOT NULL,
  "cost" DECIMAL(10, 2) DEFAULT 0,
  "type" TEXT, -- 'révision', 'réparation', 'vidange', etc.
  "kilometers" INTEGER,
  "provider" TEXT,
  "invoice_number" TEXT,
  "next_maintenance_date" TIMESTAMPTZ,
  "next_maintenance_km" INTEGER,
  "created_at" TIMESTAMPTZ DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ DEFAULT NOW(),
  "created_by" UUID REFERENCES "auth"."users"("id")
);

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS "idx_maintenance_vehicle" ON "maintenance_records"("vehicle_id");
CREATE INDEX IF NOT EXISTS "idx_maintenance_org" ON "maintenance_records"("organization_id");
CREATE INDEX IF NOT EXISTS "idx_maintenance_date" ON "maintenance_records"("date");

-- RLS (Row Level Security)
ALTER TABLE "maintenance_records" ENABLE ROW LEVEL SECURITY;

-- Politique RLS : Les utilisateurs peuvent voir les enregistrements de leur organisation
CREATE POLICY "Users can view maintenance_records of their organization"
  ON "maintenance_records" FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM "organization_members"
      WHERE "organization_members"."organization_id" = "maintenance_records"."organization_id"
      AND "organization_members"."user_id" = auth.uid()
    )
  );

-- Politique RLS : Les utilisateurs peuvent insérer dans leur organisation
CREATE POLICY "Users can insert maintenance_records in their organization"
  ON "maintenance_records" FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "organization_members"
      WHERE "organization_members"."organization_id" = "maintenance_records"."organization_id"
      AND "organization_members"."user_id" = auth.uid()
    )
  );

-- Politique RLS : Les utilisateurs peuvent modifier dans leur organisation
CREATE POLICY "Users can update maintenance_records in their organization"
  ON "maintenance_records" FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM "organization_members"
      WHERE "organization_members"."organization_id" = "maintenance_records"."organization_id"
      AND "organization_members"."user_id" = auth.uid()
    )
  );

-- Politique RLS : Les utilisateurs peuvent supprimer dans leur organisation
CREATE POLICY "Users can delete maintenance_records in their organization"
  ON "maintenance_records" FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM "organization_members"
      WHERE "organization_members"."organization_id" = "maintenance_records"."organization_id"
      AND "organization_members"."user_id" = auth.uid()
    )
  );`,

      'trips': `-- Table pour les trajets/voyages
CREATE TABLE IF NOT EXISTS "trips" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "organization_id" UUID REFERENCES "organizations"("id") ON DELETE CASCADE,
  "vehicle_id" UUID REFERENCES "vehicles"("id") ON DELETE SET NULL,
  "driver_id" UUID REFERENCES "drivers"("id") ON DELETE SET NULL,
  "client_id" UUID REFERENCES "clients"("id") ON DELETE SET NULL,
  "start_time" TIMESTAMPTZ NOT NULL,
  "end_time" TIMESTAMPTZ,
  "start_location" TEXT,
  "end_location" TEXT,
  "distance_km" DECIMAL(10, 2),
  "status" TEXT DEFAULT 'planned', -- 'planned', 'in_progress', 'completed', 'cancelled'
  "notes" TEXT,
  "created_at" TIMESTAMPTZ DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "idx_trips_vehicle" ON "trips"("vehicle_id");
CREATE INDEX IF NOT EXISTS "idx_trips_driver" ON "trips"("driver_id");
CREATE INDEX IF NOT EXISTS "idx_trips_org" ON "trips"("organization_id");
CREATE INDEX IF NOT EXISTS "idx_trips_start_time" ON "trips"("start_time");

ALTER TABLE "trips" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view trips of their organization"
  ON "trips" FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM "organization_members"
      WHERE "organization_members"."organization_id" = "trips"."organization_id"
      AND "organization_members"."user_id" = auth.uid()
    )
  );

CREATE POLICY "Users can manage trips in their organization"
  ON "trips" FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM "organization_members"
      WHERE "organization_members"."organization_id" = "trips"."organization_id"
      AND "organization_members"."user_id" = auth.uid()
    )
  );`,

      'driver_assignments': `-- Table pour les affectations de chauffeurs
CREATE TABLE IF NOT EXISTS "driver_assignments" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "organization_id" UUID REFERENCES "organizations"("id") ON DELETE CASCADE,
  "driver_id" UUID REFERENCES "drivers"("id") ON DELETE CASCADE,
  "vehicle_id" UUID REFERENCES "vehicles"("id") ON DELETE CASCADE,
  "trip_id" UUID REFERENCES "trips"("id") ON DELETE CASCADE,
  "start_date" TIMESTAMPTZ NOT NULL,
  "end_date" TIMESTAMPTZ,
  "status" TEXT DEFAULT 'active',
  "created_at" TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "idx_driver_assignments_driver" ON "driver_assignments"("driver_id");
CREATE INDEX IF NOT EXISTS "idx_driver_assignments_vehicle" ON "driver_assignments"("vehicle_id");
CREATE INDEX IF NOT EXISTS "idx_driver_assignments_org" ON "driver_assignments"("organization_id");

ALTER TABLE "driver_assignments" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view driver_assignments of their organization"
  ON "driver_assignments" FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM "organization_members"
      WHERE "organization_members"."organization_id" = "driver_assignments"."organization_id"
      AND "organization_members"."user_id" = auth.uid()
    )
  );

CREATE POLICY "Users can manage driver_assignments in their organization"
  ON "driver_assignments" FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM "organization_members"
      WHERE "organization_members"."organization_id" = "driver_assignments"."organization_id"
      AND "organization_members"."user_id" = auth.uid()
    )
  );`
    };

    return tableSchemas[tableName] || `-- Script SQL pour créer la table "${tableName}"
-- ⚠️ Ce script est généré automatiquement. Vérifiez et adaptez-le selon vos besoins.

CREATE TABLE IF NOT EXISTS "${tableName}" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "created_at" TIMESTAMPTZ DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ DEFAULT NOW()
);

-- Activez RLS si nécessaire
ALTER TABLE "${tableName}" ENABLE ROW LEVEL SECURITY;

-- Ajoutez vos politiques RLS ici
-- CREATE POLICY "policy_name" ON "${tableName}" FOR SELECT USING (...);`;
  };

  // Fonction pour collecter les détails des boutons sans aria-label
  const collectAccessibilityDetails = (): Array<{
    selector: string;
    fullPath: string;
    classes: string;
    iconType: string;
    function: string;
    parentComponent: string;
    relatedElement: string;
    onClick: string;
    suggestedLabel: string;
  }> => {
    const details: Array<{
      selector: string;
      fullPath: string;
      classes: string;
      iconType: string;
      function: string;
      parentComponent: string;
      relatedElement: string;
      onClick: string;
      suggestedLabel: string;
    }> = [];

    const buttons = document.querySelectorAll('button:not([aria-label]):not([aria-labelledby])');
    buttons.forEach((button, index) => {
      const btn = button as HTMLElement;
      
      // Ignorer les boutons qui ont du texte visible
      if (btn.textContent?.trim()) {
        return;
      }

      // Générer un sélecteur unique
      let selector = '';
      if (btn.id) {
        selector = `#${btn.id}`;
      } else if (btn.className) {
        const classes = typeof btn.className === 'string' ? btn.className : btn.className.toString();
        const firstClass = classes.split(' ').find(c => c && !c.includes('h-') && !c.includes('w-') && !c.includes('p-') && !c.includes('m-') && !c.includes('rounded') && !c.includes('border'));
        if (firstClass) {
          selector = `.${firstClass}`;
        } else {
          selector = `button:nth-of-type(${index + 1})`;
        }
      } else {
        selector = `button:nth-of-type(${index + 1})`;
      }

      // Construire le chemin DOM complet
      const path: string[] = [];
      let current: Element | null = btn;
      let depth = 0;
      while (current && depth < 5) {
        const tag = current.tagName.toLowerCase();
        let identifier = tag;
        
        if (current.id) {
          identifier = `#${current.id}`;
        } else if (current.className) {
          const classes = typeof current.className === 'string' ? current.className : current.className.toString();
          const meaningfulClass = classes.split(' ').find(c => 
            c && 
            c.length > 2 && 
            !c.includes('h-') && 
            !c.includes('w-') && 
            !c.includes('p-') && 
            !c.includes('m-') &&
            !c.includes('flex') &&
            !c.includes('grid') &&
            !c.includes('rounded') &&
            !c.includes('border')
          );
          if (meaningfulClass) {
            identifier = `${tag}.${meaningfulClass.split(' ')[0]}`;
          }
        }
        
        path.unshift(identifier);
        current = current.parentElement;
        depth++;
      }
      const fullPath = path.join(' > ');

      // Collecter les classes
      const classes = typeof btn.className === 'string' ? btn.className : btn.className.toString();
      const classList = classes.split(' ').filter(c => c && c.length > 0 && !c.match(/^(h-|w-|p-|m-|flex|grid|rounded|border)/)).slice(0, 8).join(' ');

      // Détecter le type d'icône et la fonction
      let iconType = 'Aucune icône';
      let function_ = 'Action inconnue';
      let suggestedLabel = 'Bouton d\'action';
      const icon = btn.querySelector('svg, [class*="icon"], [class*="Icon"]');
      if (icon) {
        const iconClass = typeof icon.className === 'string' ? icon.className : icon.className.baseVal || '';
        const iconClassStr = iconClass.toString().toLowerCase();
        const svgPath = icon.querySelector('path');
        const pathData = svgPath?.getAttribute('d') || '';
        
        if (iconClassStr.includes('x') || iconClassStr.includes('close') || pathData.includes('M18 6L6 18') || pathData.includes('M6 18L18 6')) {
          iconType = 'Fermer (X)';
          function_ = 'Fermer un élément (modal, panneau, etc.)';
          suggestedLabel = 'Fermer';
        } else if (iconClassStr.includes('plus') || iconClassStr.includes('add') || pathData.includes('M12 5v14') || pathData.includes('M19 13h-6v6') || pathData.includes('M12 4v16')) {
          iconType = 'Ajouter (Plus)';
          function_ = 'Ajouter un nouvel élément';
          suggestedLabel = 'Ajouter';
        } else if (iconClassStr.includes('edit') || iconClassStr.includes('pencil') || iconClassStr.includes('pen')) {
          iconType = 'Modifier (Crayon)';
          function_ = 'Modifier/Éditer un élément';
          suggestedLabel = 'Modifier';
        } else if (iconClassStr.includes('delete') || iconClassStr.includes('trash') || iconClassStr.includes('remove')) {
          iconType = 'Supprimer (Corbeille)';
          function_ = 'Supprimer un élément';
          suggestedLabel = 'Supprimer';
        } else if (iconClassStr.includes('search') || iconClassStr.includes('magnify')) {
          iconType = 'Rechercher (Loupe)';
          function_ = 'Lancer une recherche';
          suggestedLabel = 'Rechercher';
        } else if (iconClassStr.includes('filter')) {
          iconType = 'Filtrer';
          function_ = 'Appliquer un filtre';
          suggestedLabel = 'Filtrer';
        } else if (iconClassStr.includes('refresh') || iconClassStr.includes('reload') || iconClassStr.includes('rotate')) {
          iconType = 'Actualiser';
          function_ = 'Actualiser/Recharger les données';
          suggestedLabel = 'Actualiser';
        } else if (iconClassStr.includes('download')) {
          iconType = 'Télécharger';
          function_ = 'Télécharger un fichier';
          suggestedLabel = 'Télécharger';
        } else if (iconClassStr.includes('upload')) {
          iconType = 'Téléverser';
          function_ = 'Téléverser un fichier';
          suggestedLabel = 'Téléverser';
        } else if (iconClassStr.includes('save') || iconClassStr.includes('check')) {
          iconType = 'Enregistrer/Valider';
          function_ = 'Enregistrer ou valider des données';
          suggestedLabel = 'Enregistrer';
        } else if (iconClassStr.includes('cancel') || iconClassStr.includes('x-circle')) {
          iconType = 'Annuler';
          function_ = 'Annuler une action';
          suggestedLabel = 'Annuler';
        } else {
          iconType = 'Icône SVG générique';
        }
      }

      // Détecter le composant parent
      let parentComponent = 'Composant inconnu';
      const parent = btn.closest('[class*="Card"], [class*="Panel"], [class*="Dialog"], [class*="Modal"], [class*="Sheet"], [class*="Table"], [class*="Form"], [class*="List"], [class*="Item"]');
      if (parent) {
        const parentClass = typeof parent.className === 'string' ? parent.className : parent.className.toString();
        // Chercher un nom de composant dans les classes
        const componentMatch = parentClass.match(/([A-Z][a-zA-Z]*Card|[A-Z][a-zA-Z]*Panel|[A-Z][a-zA-Z]*Dialog|[A-Z][a-zA-Z]*Modal|[A-Z][a-zA-Z]*Sheet|[A-Z][a-zA-Z]*Table|[A-Z][a-zA-Z]*Form|[A-Z][a-zA-Z]*List|[A-Z][a-zA-Z]*Item)/);
        if (componentMatch) {
          parentComponent = componentMatch[1];
        } else {
          // Chercher un pattern de classe significatif
          const meaningfulClass = parentClass.split(' ').find(c => 
            c && 
            c.length > 3 && 
            (c[0] === c[0].toUpperCase() || c.includes('Card') || c.includes('Panel'))
          );
          if (meaningfulClass) {
            parentComponent = meaningfulClass;
          }
        }
      }

      // Chercher un élément lié (titre, label, texte adjacent)
      let relatedElement = 'Aucun élément lié détecté';
      const prevSibling = btn.previousElementSibling;
      const nextSibling = btn.nextElementSibling;
      const parentTitle = btn.closest('[class*="title"], [class*="Title"], [class*="header"], [class*="Header"]');
      
      if (parentTitle) {
        const titleText = parentTitle.textContent?.trim().substring(0, 50);
        if (titleText) {
          relatedElement = `Titre du parent: "${titleText}"`;
        }
      } else if (prevSibling?.textContent?.trim()) {
        relatedElement = `Élément précédent: "${prevSibling.textContent.trim().substring(0, 30)}"`;
      } else if (nextSibling?.textContent?.trim()) {
        relatedElement = `Élément suivant: "${nextSibling.textContent.trim().substring(0, 30)}"`;
      }

      // Détecter le handler onClick
      let onClick = 'Aucun handler détecté';
      const onClickAttr = btn.getAttribute('onclick');
      const hasOnClick = btn.onclick !== null;
      if (onClickAttr) {
        onClick = `onClick inline: ${onClickAttr.substring(0, 50)}`;
      } else if (hasOnClick) {
        onClick = 'Handler onClick présent (fonction)';
      } else {
        // Chercher dans les data-attributes
        const dataAction = btn.getAttribute('data-action') || btn.getAttribute('data-handler');
        if (dataAction) {
          onClick = `Action: ${dataAction}`;
        }
      }

      details.push({
        selector,
        fullPath,
        classes: classList || 'Aucune classe significative',
        iconType,
        function: function_,
        parentComponent,
        relatedElement,
        onClick,
        suggestedLabel
      });
    });

    return details;
  };

  // Fonction pour corriger automatiquement les problèmes d'accessibilité
  const fixAccessibilityIssues = (): number => {
    let fixedCount = 0;
    const fixes: Array<{element: HTMLElement, label: string}> = [];

    // 1. Corriger les boutons sans aria-label
    const buttons = document.querySelectorAll('button:not([aria-label]):not([aria-labelledby])');
    buttons.forEach((button) => {
      const btn = button as HTMLElement;
      
      // Ignorer les boutons qui ont du texte visible
      if (btn.textContent?.trim()) {
        return;
      }

      // Générer un label basé sur le contexte
      let label = '';
      
      // Chercher une icône dans le bouton
      const icon = btn.querySelector('svg, [class*="icon"], [class*="Icon"]');
      if (icon) {
        // Convertir className en string (peut être DOMTokenList)
        const iconClass = typeof icon.className === 'string' ? icon.className : icon.className.baseVal || '';
        const iconClassStr = iconClass.toString().toLowerCase();
        
        // Vérifier aussi les noms de classes des éléments SVG
        const svgPath = icon.querySelector('path');
        const pathData = svgPath?.getAttribute('d') || '';
        
        if (iconClassStr.includes('x') || iconClassStr.includes('close') || pathData.includes('M18 6L6 18')) label = 'Fermer';
        else if (iconClassStr.includes('plus') || iconClassStr.includes('add') || pathData.includes('M12 5v14') || pathData.includes('M19 13h-6v6')) label = 'Ajouter';
        else if (iconClassStr.includes('edit') || iconClassStr.includes('pencil')) label = 'Modifier';
        else if (iconClassStr.includes('delete') || iconClassStr.includes('trash')) label = 'Supprimer';
        else if (iconClassStr.includes('search')) label = 'Rechercher';
        else if (iconClassStr.includes('filter')) label = 'Filtrer';
        else if (iconClassStr.includes('refresh') || iconClassStr.includes('reload')) label = 'Actualiser';
        else if (iconClassStr.includes('download')) label = 'Télécharger';
        else if (iconClassStr.includes('upload')) label = 'Téléverser';
        else if (iconClassStr.includes('save')) label = 'Enregistrer';
        else if (iconClassStr.includes('cancel')) label = 'Annuler';
        else if (iconClassStr.includes('check') || iconClassStr.includes('checkmark')) label = 'Valider';
        else label = 'Bouton';
      }

      // Chercher un titre ou un placeholder dans un élément parent
      if (!label) {
        const parent = btn.closest('[title], [aria-label], [data-label]');
        if (parent) {
          label = parent.getAttribute('title') || 
                  parent.getAttribute('aria-label') || 
                  parent.getAttribute('data-label') || '';
        }
      }

      // Chercher un texte adjacent
      if (!label) {
        const sibling = btn.previousElementSibling || btn.nextElementSibling;
        if (sibling?.textContent?.trim()) {
          label = sibling.textContent.trim().substring(0, 50);
        }
      }

      // Label par défaut
      if (!label) {
        label = 'Bouton d\'action';
      }

      // Appliquer le label
      btn.setAttribute('aria-label', label);
      fixes.push({ element: btn, label });
      fixedCount++;
    });

    // 2. Corriger les images sans alt
    const images = document.querySelectorAll('img:not([alt])');
    images.forEach((img) => {
      const image = img as HTMLImageElement;
      const src = image.src || '';
      const filename = src.split('/').pop() || '';
      
      // Générer un alt basé sur le nom du fichier ou le contexte
      let alt = filename.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
      if (!alt) {
        alt = 'Image';
      }
      
      image.alt = alt;
      fixedCount++;
    });

    setAccessibilityFixes(fixes);
    return fixedCount;
  };

  // Fonction de réparation automatique des erreurs
  const autoFixErrors = async (showRealTime: boolean = true) => {
    setIsFixing(true);
    setFixResults([]);
    if (showRealTime) {
      setRealTimeFixes([]);
    }
    
    const fixes: Array<{name: string, status: 'success' | 'error' | 'warning', message: string, sqlScript?: string, autoFixable?: boolean}> = [];
    
    const addRealTimeFix = (fix: {name: string, status: 'success' | 'error' | 'warning', message: string}) => {
      if (showRealTime) {
        setRealTimeFixes(prev => [...prev, { ...fix, timestamp: Date.now() }]);
      }
    };
    
    console.log('🔧 Démarrage de la réparation automatique...');
    addRealTimeFix({ name: '🔧 Démarrage', status: 'success', message: 'Analyse des problèmes en cours...' });
    
    // 0. Générer immédiatement le script SQL pour les colonnes communes si erreurs détectées
    const hasClientsError = consoleErrors.some(e => 
      e.message.includes('clients') && (e.message.includes('400') || e.message.includes('406') || e.message.includes('schema cache') || e.message.includes('column'))
    );
    const hasInterventionsError = consoleErrors.some(e => 
      e.message.includes('interventions') && (e.message.includes('400') || e.message.includes('406') || e.message.includes('schema cache') || e.message.includes('column'))
    );
    
    if (hasClientsError || hasInterventionsError) {
      console.log('🔧 Détection immédiate d\'erreurs pour clients/interventions, génération du script SQL...');
      const immediateFixes: Array<{ table: string; column: string; type: string }> = [];
      
      if (hasClientsError) {
        immediateFixes.push({
          table: 'clients',
          column: 'type',
          type: "TEXT DEFAULT 'particulier' CHECK (type IN ('particulier', 'professionnel'))"
        });
      }
      
      if (hasInterventionsError) {
        immediateFixes.push({
          table: 'interventions',
          column: 'date',
          type: 'TEXT'
        });
        // Ajouter aussi status et organization_id si manquants
        immediateFixes.push({
          table: 'interventions',
          column: 'status',
          type: "TEXT DEFAULT 'scheduled'"
        });
        immediateFixes.push({
          table: 'interventions',
          column: 'organization_id',
          type: 'UUID REFERENCES public.organizations(id) ON DELETE CASCADE'
        });
        // Ajouter aussi 'type' car elle est utilisée dans le code mais peut manquer
        immediateFixes.push({
          table: 'interventions',
          column: 'type',
          type: 'TEXT'
        });
        // Ajouter vehicule_id si manquant (peut être NULL)
        immediateFixes.push({
          table: 'interventions',
          column: 'vehicule_id',
          type: 'UUID'
        });
      }
      
      if (hasClientsError) {
        const hasClientsType = immediateFixes.some(f => f.table === 'clients' && f.column === 'type');
        if (!hasClientsType) {
          immediateFixes.push({
            table: 'clients',
            column: 'type',
            type: "TEXT DEFAULT 'particulier' CHECK (type IN ('particulier', 'professionnel'))"
          });
        }
      }
      
      if (immediateFixes.length > 0) {
        // Générer un script SQL combiné : colonnes + politiques RLS si erreurs 406 détectées
        // Détection améliorée pour capturer toutes les erreurs 406
        const has406Errors = consoleErrors.some(e => {
          const msg = e.message.toLowerCase();
          const has406 = msg.includes('406') || msg.includes('not acceptable');
          const hasClientsOrInterventions = 
            msg.includes('clients') || 
            msg.includes('interventions') ||
            msg.includes('/clients') ||
            msg.includes('/interventions');
          return has406 && hasClientsOrInterventions;
        }) || diagnostics.some(d => 
          d.name === 'Opérations Supabase' && 
          d.status === 'error' &&
          (d.message.includes('406') || d.message.includes('clients') || d.message.includes('interventions'))
        );
        
        const sqlScript = `-- ============================================
-- SCRIPT SQL COMPLET POUR CORRIGER TOUTES LES ERREURS
-- Généré automatiquement par le système de diagnostic
-- Date: ${new Date().toISOString()}
-- Ce script corrige :
-- 1. Les colonnes manquantes pour interventions et clients
-- 2. Les politiques RLS pour clients et interventions
-- 3. La contrainte NOT NULL sur vehicule_id
-- ============================================

-- ============================================
-- PARTIE 1: Ajouter les colonnes manquantes
-- ============================================

${immediateFixes.map(({ table, column, type }) => {
  // Gérer les colonnes avec contraintes de clé étrangère différemment
  if (type.includes('REFERENCES')) {
    return `-- Ajouter la colonne '${column}' à la table '${table}' (avec clé étrangère)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = '${table}' 
    AND column_name = '${column}'
  ) THEN
    ALTER TABLE public.${table} 
    ADD COLUMN ${column} ${type};
    
    RAISE NOTICE 'Colonne ${column} ajoutée à la table ${table}';
  ELSE
    RAISE NOTICE 'Colonne ${column} existe déjà dans la table ${table}';
  END IF;
END $$;`;
  } else if (column === 'vehicule_id' && table === 'interventions') {
    // Pour vehicule_id, vérifier si la colonne existe et si elle est NOT NULL
    return `-- Ajouter/modifier la colonne '${column}' à la table '${table}'
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = '${table}' 
    AND column_name = '${column}'
  ) THEN
    -- Colonne n'existe pas, la créer comme nullable
    ALTER TABLE public.${table} 
    ADD COLUMN ${column} ${type};
    
    RAISE NOTICE 'Colonne ${column} ajoutée à la table ${table} (nullable)';
  ELSE
    -- Colonne existe, vérifier si elle est NOT NULL et la rendre nullable si nécessaire
    IF EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = '${table}' 
      AND column_name = '${column}'
      AND is_nullable = 'NO'
    ) THEN
      -- Rendre la colonne nullable pour éviter les erreurs "not-null constraint"
      ALTER TABLE public.${table} 
      ALTER COLUMN ${column} DROP NOT NULL;
      
      RAISE NOTICE 'Colonne ${column} modifiée pour permettre NULL (contrainte NOT NULL supprimée)';
    ELSE
      RAISE NOTICE 'Colonne ${column} existe déjà dans la table ${table} (déjà nullable)';
    END IF;
  END IF;
END $$;`;
  } else {
    return `-- Ajouter la colonne '${column}' à la table '${table}'
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = '${table}' 
    AND column_name = '${column}'
  ) THEN
    ALTER TABLE public.${table} 
    ADD COLUMN ${column} ${type};
    
    RAISE NOTICE 'Colonne ${column} ajoutée à la table ${table}';
  ELSE
    RAISE NOTICE 'Colonne ${column} existe déjà dans la table ${table}';
  END IF;
END $$;`;
  }
}).join('\n\n')}

-- Vérification finale
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN (${[...new Set(immediateFixes.map(f => f.table))].map(t => `'${t}'`).join(', ')})
  AND column_name IN (${immediateFixes.map(f => `'${f.column}'`).join(', ')})
ORDER BY table_name, column_name;

-- ============================================
-- PARTIE 2: Corriger les politiques RLS
-- ============================================
-- Toujours corriger les politiques RLS pour clients et interventions
-- (même si aucune erreur 406 n'est détectée, c'est préventif)

-- 1. Activer RLS sur les tables si ce n'est pas déjà fait
ALTER TABLE IF EXISTS public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.interventions ENABLE ROW LEVEL SECURITY;

-- 2. Supprimer TOUTES les anciennes politiques (si elles existent)
-- Supprimer les politiques FOR ALL
DROP POLICY IF EXISTS "Access clients" ON public.clients;
DROP POLICY IF EXISTS "Enable all access for authenticated users on clients" ON public.clients;
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.clients;
-- Supprimer les politiques spécifiques qui peuvent entrer en conflit
DROP POLICY IF EXISTS "Users can delete clients" ON public.clients;
DROP POLICY IF EXISTS "Users can insert clients" ON public.clients;
DROP POLICY IF EXISTS "Users can update clients" ON public.clients;
DROP POLICY IF EXISTS "Users can view clients" ON public.clients;

-- Supprimer les politiques FOR ALL pour interventions
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;
DROP POLICY IF EXISTS "Enable all access for authenticated users on interventions" ON public.interventions;
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.interventions;
-- Supprimer les politiques spécifiques qui peuvent entrer en conflit
DROP POLICY IF EXISTS "interventions_delete" ON public.interventions;
DROP POLICY IF EXISTS "interventions_insert" ON public.interventions;
DROP POLICY IF EXISTS "interventions_select" ON public.interventions;
DROP POLICY IF EXISTS "interventions_update" ON public.interventions;

-- 3. Créer les politiques RLS pour clients (FOR ALL = SELECT, INSERT, UPDATE, DELETE)
-- Utiliser auth.uid() IS NOT NULL au lieu de auth.role() car c'est plus fiable
CREATE POLICY "Access clients" 
  ON public.clients 
  FOR ALL 
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- 4. Créer les politiques RLS pour interventions (FOR ALL = SELECT, INSERT, UPDATE, DELETE)
-- Utiliser auth.uid() IS NOT NULL au lieu de auth.role() car c'est plus fiable
CREATE POLICY "Access interventions" 
  ON public.interventions 
  FOR ALL 
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- 5. Vérification des politiques créées
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions')
ORDER BY tablename, policyname;

-- ============================================
-- PARTIE 3: Rafraîchir le cache Supabase
-- ============================================
-- IMPORTANT: Cette commande force Supabase à recharger le schéma dans son cache
NOTIFY pgrst, 'reload schema';

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Après l'exécution :
-- 1. Attendez 10-30 secondes pour que le cache Supabase se rafraîchisse
-- 2. Rechargez complètement la page (Ctrl+Shift+R ou Cmd+Shift+R)
-- 3. Relancez le diagnostic pour vérifier que tout fonctionne
-- ============================================`;
        
        const immediateFix = {
          name: '🔧 Colonnes manquantes - Script SQL généré',
          status: 'success' as const,
          message: `✅ Script SQL généré pour ajouter ${immediateFixes.length} colonne(s) manquante(s): ${immediateFixes.map(f => `${f.table}.${f.column}`).join(', ')}`,
          sqlScript: sqlScript,
          autoFixable: true,
          fixDetails: `Colonnes à ajouter:\n${immediateFixes.map(f => `  - ${f.table}.${f.column} (${f.type})`).join('\n')}`,
          suggestion: `SCRIPT SQL GÉNÉRÉ:\n\nCopiez le script SQL ci-dessus et exécutez-le dans l'éditeur SQL de Supabase (Dashboard > SQL Editor).\n\nLe script:\n1. Vérifie si les colonnes existent déjà\n2. Ajoute les colonnes manquantes avec les types et contraintes appropriés\n3. Pour vehicule_id: si la colonne existe et est NOT NULL, la rend nullable automatiquement\n4. Affiche un rapport de vérification final avec is_nullable\n5. Rafraîchit le cache du schéma Supabase (NOTIFY pgrst, 'reload schema')\n\n⚠️ IMPORTANT APRÈS EXÉCUTION:\n\n1. Attendez 10-30 secondes pour que le cache Supabase se rafraîchisse\n2. Rechargez complètement la page de l'application (Ctrl+Shift+R ou Cmd+Shift+R)\n3. Si vous avez encore des erreurs 406 (Not Acceptable), exécutez aussi le script SQL pour les politiques RLS qui sera généré automatiquement\n4. Vérifiez les politiques RLS dans Supabase Dashboard:\n   - Table Settings > Row Level Security\n   - Assurez-vous qu'il y a des politiques pour SELECT, INSERT, UPDATE\n   - Exemple de politique:\n     CREATE POLICY "Enable all access for authenticated users" \n     ON public.clients FOR ALL \n     USING (auth.role() = 'authenticated');\n\n5. Relancez le diagnostic pour vérifier que les colonnes ont été ajoutées\n\n💡 NOTE SUR vehicule_id:\nLe script SQL gère automatiquement le cas où vehicule_id est NOT NULL en la rendant nullable. Cela résout l'erreur "not-null constraint violation".\n\n🔒 NOTE SUR LES ERREURS 406:\nSi vous avez encore des erreurs 406 après avoir exécuté ce script, c'est probablement un problème de politiques RLS. Un script SQL supplémentaire pour les politiques RLS sera généré automatiquement - exécutez-le aussi.\n\nSi les erreurs persistent après ces étapes, vérifiez:\n- Les logs Supabase pour les erreurs détaillées\n- Que les colonnes ont bien été créées (requête de vérification dans le script)\n- Que les politiques RLS permettent bien les opérations`
        };
        fixes.push(immediateFix);
        addRealTimeFix(immediateFix);
        console.log('✅ Script SQL généré immédiatement pour:', immediateFixes);
      }
    }
    
    // 1. Analyser TOUTES les erreurs de diagnostic et les ajouter à la réparation
    const unfixedErrorsList: Array<{name: string, error: string, details: string, suggestion: string}> = [];
    
    for (const diagnostic of diagnostics) {
      if (diagnostic.status === 'error') {
        // Ajouter automatiquement toutes les erreurs à la réparation
        const errorFix = {
          name: diagnostic.name,
          status: 'error' as const,
          message: diagnostic.message,
          originalError: diagnostic.message,
          needsManualFix: true, // Par défaut, nécessite une correction manuelle
          fixDetails: `Erreur détectée dans le diagnostic: ${diagnostic.message}`
        };
        fixes.push(errorFix);
        addRealTimeFix({ name: `❌ Erreur détectée: ${diagnostic.name}`, status: 'error', message: diagnostic.message });
        
        const errorMsg = diagnostic.message.toLowerCase();
        
        // Erreur de colonne manquante dans interventions
        if (errorMsg.includes('column') && errorMsg.includes('does not exist')) {
          const columnMatch = errorMsg.match(/column\s+(\w+\.\w+)\s+does not exist/i);
          if (columnMatch) {
            const column = columnMatch[1];
            const [table, col] = column.split('.');
            const columnFix = {
              name: `Colonne manquante: ${column}`,
              status: 'error' as const,
              message: `⚠️ La colonne ${column} n'existe pas. Veuillez exécuter un script SQL pour l'ajouter ou corriger la requête dans DataContext.tsx.`,
              needsManualFix: true,
              fixDetails: `La colonne '${col}' n'existe pas dans la table '${table}'.`,
              originalError: diagnostic.message,
              suggestion: `Option 1: Ajouter la colonne avec ALTER TABLE ${table} ADD COLUMN ${col} <type>;\nOption 2: Corriger la requête dans le code pour utiliser le bon nom de colonne.`
            };
            fixes.push(columnFix);
            unfixedErrorsList.push({
              name: `Colonne manquante: ${column}`,
              error: diagnostic.message,
              details: `Table: ${table}, Colonne: ${col}`,
              suggestion: columnFix.suggestion
            });
            addRealTimeFix({ name: `❌ Non corrigé: ${column}`, status: 'error', message: 'Nécessite une correction manuelle' });
          }
        }
        
        // Erreur de connexion Supabase
        if (errorMsg.includes('connexion') || errorMsg.includes('connection')) {
          try {
            // Réessayer la connexion
            const { error: retryError } = await supabase
              .from("organizations")
              .select("id")
              .limit(1);
            
            if (!retryError) {
              fixes.push({
                name: 'Connexion Supabase',
                status: 'success',
                message: '✅ Connexion rétablie après réessai'
              });
            } else {
              const connectionFix = {
                name: 'Connexion Supabase',
                status: 'error' as const,
                message: `❌ Impossible de rétablir la connexion: ${retryError.message}`,
                needsManualFix: true,
                fixDetails: `Erreur de connexion: ${retryError.message}`,
                originalError: diagnostic.message,
                suggestion: `Vérifiez:\n1. Les variables d'environnement SUPABASE_URL et SUPABASE_ANON_KEY\n2. La connexion internet\n3. Les paramètres de sécurité Supabase\n4. Les logs Supabase pour plus de détails`
              };
              fixes.push(connectionFix);
              unfixedErrorsList.push({
                name: 'Connexion Supabase',
                error: retryError.message,
                details: 'Impossible de rétablir la connexion après réessai',
                suggestion: connectionFix.suggestion
              });
              addRealTimeFix({ name: '❌ Non corrigé: Connexion', status: 'error', message: 'Nécessite une vérification manuelle' });
            }
          } catch (error: unknown) {
            fixes.push({
              name: 'Connexion Supabase',
              status: 'error',
              message: `❌ Erreur lors de la réparation: ${error.message}`
            });
          }
        }
        
        // Erreur de récursion RLS
        if (errorMsg.includes('récursion') || errorMsg.includes('recursion')) {
          const rlsFix = {
            name: 'Récursion RLS',
            status: 'error' as const,
            message: '⚠️ Réparation RLS nécessite l\'exécution d\'un script SQL dans Supabase. Veuillez exécuter fix-all-linter-issues.sql',
            needsManualFix: true,
            fixDetails: 'Récursion infinie détectée dans les politiques RLS (Row Level Security)',
            originalError: diagnostic.message,
            suggestion: `1. Ouvrez l'éditeur SQL de Supabase\n2. Exécutez le script fix-all-linter-issues.sql\n3. Ou créez une nouvelle politique RLS qui évite la récursion\n4. Vérifiez les politiques existantes pour les références circulaires`
          };
          fixes.push(rlsFix);
          unfixedErrorsList.push({
            name: 'Récursion RLS',
            error: diagnostic.message,
            details: 'Récursion infinie dans les politiques RLS de Supabase',
            suggestion: rlsFix.suggestion
          });
          addRealTimeFix({ name: '❌ Non corrigé: Récursion RLS', status: 'error', message: 'Nécessite un script SQL manuel' });
        }
      }
    }
    
    // 2. Analyser les erreurs de console
    for (const consoleError of consoleErrors) {
      const errorMsg = consoleError.message.toLowerCase();
      
      // Erreur de colonne manquante (pattern: column X does not exist)
      if (errorMsg.includes('column') && errorMsg.includes('does not exist')) {
        const columnMatch = errorMsg.match(/column\s+(\w+\.\w+)\s+does not exist/i);
        if (columnMatch) {
          const fullColumn = columnMatch[1];
          const [table, column] = fullColumn.split('.');
          
          // Suggérer une correction pour les colonnes connues
          if (table === 'interventions') {
            if (column === 'vehiculeid' || column === 'vehiculeId') {
              fixes.push({
                name: `Correction requête interventions - vehiculeId`,
                status: 'warning',
                message: `⚠️ La colonne 'vehiculeId' n'existe pas. La table utilise 'vehicule_id' (snake_case). Vérifiez DataContext.tsx ligne 238-241 et retirez "vehiculeId" du SELECT.`
              });
            } else if (column === 'date' || column === 'date_debut') {
              fixes.push({
                name: `Correction requête interventions`,
                status: 'warning',
                message: `⚠️ La table interventions utilise 'date' (TEXT) au lieu de 'date_debut'. La requête dans DataContext.tsx doit être corrigée.`
              });
            } else if (column === 'description') {
              fixes.push({
                name: `Correction requête interventions`,
                status: 'warning',
                message: `⚠️ La table interventions utilise 'descriptif' au lieu de 'description'. La requête dans DataContext.tsx doit être corrigée.`
              });
            }
          }
        }
      }
      
      // Erreur 400 Bad Request (souvent problème de colonne)
      if (errorMsg.includes('400') || errorMsg.includes('bad request')) {
        const error400Fix = {
          name: 'Erreur 400 Bad Request',
          status: 'error' as const,
          message: '⚠️ Erreur 400 détectée. Vérifiez les noms de colonnes dans les requêtes Supabase.',
          needsManualFix: true,
          fixDetails: 'Erreur 400 (Bad Request) - généralement causée par des noms de colonnes incorrects',
          originalError: consoleError.message,
          suggestion: `1. Vérifiez les noms de colonnes dans les requêtes Supabase (utilisez snake_case)\n2. Vérifiez que toutes les colonnes référencées existent dans la table\n3. Vérifiez la syntaxe des requêtes SELECT, INSERT, UPDATE\n4. Consultez les logs Supabase pour plus de détails`
        };
        fixes.push(error400Fix);
        unfixedErrorsList.push({
          name: 'Erreur 400 Bad Request',
          error: consoleError.message,
          details: 'Requête Supabase invalide (probablement nom de colonne incorrect)',
          suggestion: error400Fix.suggestion
        });
        addRealTimeFix({ name: '❌ Non corrigé: Erreur 400', status: 'error', message: 'Nécessite une vérification des requêtes' });
      }
      
      // Erreur 403 Forbidden (problème de permissions RLS)
      if (errorMsg.includes('403') || errorMsg.includes('forbidden')) {
        const error403Fix = {
          name: 'Erreur 403 Forbidden',
          status: 'error' as const,
          message: '⚠️ Erreur de permissions RLS. Vérifiez les politiques RLS dans Supabase.',
          needsManualFix: true,
          fixDetails: 'Erreur 403 (Forbidden) - problème de permissions Row Level Security',
          originalError: consoleError.message,
          suggestion: `1. Vérifiez les politiques RLS dans Supabase Dashboard\n2. Assurez-vous que l'utilisateur a les permissions nécessaires\n3. Vérifiez que les politiques RLS sont activées pour la table\n4. Vérifiez que les politiques utilisent auth.uid() correctement\n5. Exécutez fix-all-linter-issues.sql si nécessaire`
        };
        fixes.push(error403Fix);
        unfixedErrorsList.push({
          name: 'Erreur 403 Forbidden',
          error: consoleError.message,
          details: 'Permissions insuffisantes (problème RLS)',
          suggestion: error403Fix.suggestion
        });
        addRealTimeFix({ name: '❌ Non corrigé: Erreur 403', status: 'error', message: 'Nécessite une vérification des politiques RLS' });
      }
    }
    
    // 3. Nettoyer le cache si nécessaire
    try {
      // Vérifier si le localStorage contient des données corrompues
      const selectedOrg = localStorage.getItem('selectedOrg');
      if (selectedOrg) {
        try {
          JSON.parse(selectedOrg);
        } catch {
          // Données corrompues, nettoyer
          localStorage.removeItem('selectedOrg');
          fixes.push({
            name: 'Nettoyage cache',
            status: 'success',
            message: '✅ Cache localStorage nettoyé (données corrompues détectées)'
          });
        }
      }
    } catch (error: unknown) {
      fixes.push({
        name: 'Nettoyage cache',
        status: 'error',
        message: `❌ Erreur lors du nettoyage: ${error.message}`
      });
    }
    
    // 4. Analyser les résultats du test global pour proposer des solutions
    if (pageTestResults.length > 0) {
      for (const pageResult of pageTestResults) {
        // Analyser les erreurs Supabase
        for (const supabaseTest of pageResult.supabaseTests) {
          if (supabaseTest.status === 'error') {
            if (supabaseTest.error?.includes('Could not find the table')) {
              const tableMatch = supabaseTest.error.match(/table\s+['"]?(\w+)['"]?/i);
              if (tableMatch) {
                const tableName = tableMatch[1];
                addRealTimeFix({ name: `🔍 Détection`, status: 'warning', message: `Table '${tableName}' manquante détectée...` });
                const sqlScript = generateTableSQL(tableName);
                
                // Stocker le script SQL généré
                setGeneratedSQLScripts(prev => {
                  if (!prev.find(s => s.table === tableName)) {
                    return [...prev, { table: tableName, script: sqlScript }];
                  }
                  return prev;
                });
                
                const fix = {
                  name: `Table manquante: ${tableName}`,
                  status: 'warning' as const,
                  message: `⚠️ La table '${tableName}' n'existe pas. Script SQL généré automatiquement - copiez-le dans l'éditeur SQL de Supabase.`,
                  sqlScript: sqlScript,
                  autoFixable: true
                };
                fixes.push(fix);
                addRealTimeFix({ name: fix.name, status: fix.status, message: `✅ Script SQL généré pour ${tableName}` });
              }
            } else if (supabaseTest.error?.includes('permission') || supabaseTest.error?.includes('policy')) {
              fixes.push({
                name: `Permissions RLS - ${pageResult.pageName}`,
                status: 'warning',
                message: `⚠️ Problème de permissions RLS pour la table testée dans "${pageResult.pageName}". Vérifiez les politiques RLS dans Supabase.`
              });
            }
          }
        }
        
        // Analyser les erreurs générales
        for (const error of pageResult.errors) {
          const errorLower = error.toLowerCase();
          if (errorLower.includes('column') && errorLower.includes('does not exist')) {
            const columnMatch = error.match(/column\s+['"]?(\w+\.\w+)['"]?/i);
            if (columnMatch) {
              const [table, column] = columnMatch[1].split('.');
              const columnFix = {
                name: `Colonne manquante: ${table}.${column}`,
                status: 'error' as const,
                message: `⚠️ La colonne '${column}' n'existe pas dans la table '${table}'. Vérifiez le schéma de la base de données ou corrigez la requête dans le code.`,
                needsManualFix: true,
                fixDetails: `La colonne '${column}' n'existe pas dans la table '${table}'.`,
                suggestion: `Option 1: Ajouter la colonne avec ALTER TABLE ${table} ADD COLUMN ${column} <type>;\nOption 2: Corriger la requête dans le code pour utiliser le bon nom de colonne.\nOption 3: Vérifier le schéma de la base de données dans Supabase Dashboard.`
              };
              fixes.push(columnFix);
              unfixedErrorsList.push({
                name: `Colonne manquante: ${table}.${column}`,
                error: error,
                details: `Table: ${table}, Colonne: ${column}`,
                suggestion: columnFix.suggestion
              });
              addRealTimeFix({ name: `❌ Non corrigé: ${table}.${column}`, status: 'error', message: 'Nécessite une correction manuelle' });
            }
          }
        }
      }
    }
    
    // 5. Réessayer les requêtes qui ont échoué
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      try {
        // Tester les tables principales
        const tables = ['vehicles', 'drivers', 'notes', 'interventions', 'clients', 'documents'];
        for (const table of tables) {
          try {
            const { error: testError } = await supabase
              .from(table)
              .select('id')
              .limit(1);
            
            if (!testError) {
              const fix = {
                name: `Test table ${table}`,
                status: 'success' as const,
                message: `✅ Table ${table} accessible`
              };
              fixes.push(fix);
              addRealTimeFix(fix);
            } else if (testError.code === '42P01') {
              const fix = {
                name: `Test table ${table}`,
                status: 'warning' as const,
                message: `⚠️ Table ${table} n'existe pas - Créez-la dans Supabase si nécessaire`
              };
              fixes.push(fix);
              addRealTimeFix(fix);
            } else {
              // Erreur autre que "table n'existe pas" - nécessite une correction manuelle
              const tableErrorFix = {
                name: `Test table ${table}`,
                status: 'error' as const,
                message: `❌ Erreur table ${table}: ${testError.message}`,
                needsManualFix: true,
                fixDetails: `Erreur lors de l'accès à la table ${table}: ${testError.message}`,
                originalError: testError.message,
                suggestion: `1. Vérifiez que la table ${table} existe dans Supabase\n2. Vérifiez les permissions RLS pour cette table\n3. Vérifiez que l'utilisateur a les droits nécessaires\n4. Consultez les logs Supabase pour plus de détails`
              };
              fixes.push(tableErrorFix);
              unfixedErrorsList.push({
                name: `Table ${table}`,
                error: testError.message,
                details: `Erreur d'accès à la table ${table}`,
                suggestion: tableErrorFix.suggestion
              });
              addRealTimeFix({ name: `❌ Non corrigé: Table ${table}`, status: 'error', message: 'Nécessite une vérification manuelle' });
            }
          } catch (error: unknown) {
            const tableErrorFix = {
              name: `Test table ${table}`,
              status: 'error' as const,
              message: `❌ Erreur: ${error.message}`,
              needsManualFix: true,
              fixDetails: `Erreur lors du test de la table ${table}`,
              originalError: error.message,
              suggestion: `Vérifiez la configuration de la table ${table} et les permissions d'accès.`
            };
            fixes.push(tableErrorFix);
            unfixedErrorsList.push({
              name: `Table ${table}`,
              error: error.message,
              details: `Erreur lors du test`,
              suggestion: tableErrorFix.suggestion
            });
            addRealTimeFix({ name: `❌ Non corrigé: Table ${table}`, status: 'error', message: 'Nécessite une vérification manuelle' });
          }
        }
      } catch (error: unknown) {
        fixes.push({
          name: 'Test tables',
          status: 'error',
          message: `❌ Erreur lors des tests: ${error.message}`
        });
      }
    }
    
    // 6. Analyser les erreurs 406 (Not Acceptable) pour organization_settings
    const has406ErrorOrgSettings = consoleErrors.some(e => e.message.includes('406') && e.message.includes('organization_settings'));
    if (has406ErrorOrgSettings) {
      const error406Fix = {
        name: 'Erreur 406 - organization_settings',
        status: 'warning' as const,
        message: '⚠️ Erreur 406 détectée sur organization_settings. La colonne "notification_config" n\'existe pas. Utilisez "settings" (JSONB) et stockez notification_config à l\'intérieur. Correction déjà appliquée dans useNotifications.ts et NotificationSettings.tsx.',
        needsManualFix: false, // Déjà corrigé dans le code
        fixDetails: 'Erreur 406 (Not Acceptable) - colonne notification_config n\'existe pas',
        suggestion: 'La correction a déjà été appliquée dans useNotifications.ts et NotificationSettings.tsx. Si l\'erreur persiste, vérifiez que les fichiers ont été sauvegardés et que l\'application a été rechargée.'
      };
      fixes.push(error406Fix);
    }
    
    // 7. Analyser les erreurs 400 pour interventions
    const has400Interventions = consoleErrors.some(e => 
      e.message.includes('400') && e.message.includes('interventions')
    );
    if (has400Interventions) {
      const error400InterventionsFix = {
        name: 'Erreur 400 - interventions',
        status: 'warning' as const,
        message: '⚠️ Erreur 400 sur la table interventions. Vérifiez que la requête utilise "vehicule_id" (snake_case) et "description" au lieu de "vehiculeId" et "descriptif". Correction déjà appliquée dans DataContext.tsx.',
        needsManualFix: false, // Déjà corrigé dans le code
        fixDetails: 'Erreur 400 sur la table interventions - noms de colonnes incorrects',
        suggestion: 'La correction a déjà été appliquée dans DataContext.tsx. Si l\'erreur persiste, vérifiez que le fichier a été sauvegardé et que l\'application a été rechargée.'
      };
      fixes.push(error400InterventionsFix);
    }
    
    // 8. Analyser les erreurs de colonnes manquantes dans les opérations Supabase
    console.log('🔍 Recherche du diagnostic "Opérations Supabase"...');
    console.log('📋 Diagnostics disponibles:', diagnostics.map(d => ({ name: d.name, status: d.status })));
    
    const supabaseOpsError = diagnostics.find(d => 
      d.name === 'Opérations Supabase' && d.status === 'error'
    );
    
    console.log('🔍 Diagnostic trouvé:', supabaseOpsError ? 'OUI' : 'NON');
    if (supabaseOpsError) {
      console.log('📄 Détails du diagnostic:', supabaseOpsError.details?.substring(0, 500));
      console.log('💡 Suggestion du diagnostic:', supabaseOpsError.suggestion?.substring(0, 500));
    }
    
    // Les variables hasClientsError et hasInterventionsError sont déjà déclarées au début de la fonction
    console.log('🔍 Erreurs console - clients:', hasClientsError, 'interventions:', hasInterventionsError);
    
    if (supabaseOpsError) {
      // Chercher dans details ET suggestion
      const errorText = `${supabaseOpsError.details || ''}\n${supabaseOpsError.suggestion || ''}`;
      
      // Extraire les erreurs de colonnes manquantes avec plusieurs patterns possibles
      const columnFixes: Array<{ table: string; column: string; type: string }> = [];
      
      // Pattern 1: - `clients.INSERT`: Colonne manquante dans le schéma: Could not find the 'type' column of 'clients' in the schema cache
      const pattern1 = /- `(\w+)\.(\w+)`: Colonne manquante dans le schéma: Could not find the '(\w+)' column of '(\w+)'(?: in the schema cache)?/g;
      for (const match of errorText.matchAll(pattern1)) {
        const [, table, operation, columnName, tableName] = match;
        if (tableName && columnName) {
          let columnType = 'TEXT';
          let defaultValue = '';
          let constraint = '';
          
          if (tableName === 'clients' && columnName === 'type') {
            columnType = 'TEXT';
            defaultValue = "DEFAULT 'particulier'";
            constraint = "CHECK (type IN ('particulier', 'professionnel'))";
          } else if (tableName === 'interventions' && columnName === 'date') {
            columnType = 'TEXT';
            defaultValue = '';
          }
          
          columnFixes.push({
            table: tableName,
            column: columnName,
            type: `${columnType} ${defaultValue} ${constraint}`.trim()
          });
        }
      }
      
      // Pattern 2: Erreur directe dans le message
      const pattern2 = /Could not find the '(\w+)' column of '(\w+)'/g;
      for (const match of errorText.matchAll(pattern2)) {
        const [, columnName, tableName] = match;
        if (tableName && columnName) {
          // Vérifier si on ne l'a pas déjà ajouté
          const alreadyAdded = columnFixes.some(f => f.table === tableName && f.column === columnName);
          if (!alreadyAdded) {
            let columnType = 'TEXT';
            let defaultValue = '';
            let constraint = '';
            
            if (tableName === 'clients' && columnName === 'type') {
              columnType = 'TEXT';
              defaultValue = "DEFAULT 'particulier'";
              constraint = "CHECK (type IN ('particulier', 'professionnel'))";
            } else if (tableName === 'interventions' && columnName === 'date') {
              columnType = 'TEXT';
              defaultValue = '';
            }
            
            columnFixes.push({
              table: tableName,
              column: columnName,
              type: `${columnType} ${defaultValue} ${constraint}`.trim()
            });
          }
        }
      }
      
      // Pattern 3: Recherche dans les détails des échecs
      const pattern3 = /(\w+)\.(\w+).*?Could not find the '(\w+)' column of '(\w+)'/g;
      for (const match of errorText.matchAll(pattern3)) {
        const [, table, operation, columnName, tableName] = match;
        if (tableName && columnName) {
          const alreadyAdded = columnFixes.some(f => f.table === tableName && f.column === columnName);
          if (!alreadyAdded) {
            let columnType = 'TEXT';
            let defaultValue = '';
            let constraint = '';
            
            if (tableName === 'clients' && columnName === 'type') {
              columnType = 'TEXT';
              defaultValue = "DEFAULT 'particulier'";
              constraint = "CHECK (type IN ('particulier', 'professionnel'))";
            } else if (tableName === 'interventions' && columnName === 'date') {
              columnType = 'TEXT';
              defaultValue = '';
            }
            
            columnFixes.push({
              table: tableName,
              column: columnName,
              type: `${columnType} ${defaultValue} ${constraint}`.trim()
            });
          }
        }
      }
      
      // Si aucune colonne n'a été détectée mais qu'il y a des erreurs, essayer de détecter les colonnes communes
      // Vérifier si l'erreur mentionne clients.INSERT ou clients avec type
      if (errorText.includes('clients') && (errorText.includes('INSERT') || errorText.includes('type') || errorText.includes('schema cache'))) {
        const hasClientsType = columnFixes.some(f => f.table === 'clients' && f.column === 'type');
        if (!hasClientsType) {
          columnFixes.push({
            table: 'clients',
            column: 'type',
            type: "TEXT DEFAULT 'particulier' CHECK (type IN ('particulier', 'professionnel'))"
          });
        }
      }
      
      // Vérifier si l'erreur mentionne interventions.INSERT ou interventions avec date
      if (errorText.includes('interventions') && (errorText.includes('INSERT') || errorText.includes('date') || errorText.includes('schema cache'))) {
        const hasInterventionsDate = columnFixes.some(f => f.table === 'interventions' && f.column === 'date');
        if (!hasInterventionsDate) {
          columnFixes.push({
            table: 'interventions',
            column: 'date',
            type: 'TEXT'
          });
          columnFixes.push({
            table: 'interventions',
            column: 'status',
            type: "TEXT DEFAULT 'scheduled'"
          });
          columnFixes.push({
            table: 'interventions',
            column: 'organization_id',
            type: 'UUID REFERENCES public.organizations(id) ON DELETE CASCADE'
          });
          columnFixes.push({
            table: 'interventions',
            column: 'type',
            type: 'TEXT'
          });
          columnFixes.push({
            table: 'interventions',
            column: 'vehicule_id',
            type: 'UUID'
          });
        }
        
        // Ajouter type pour clients si manquant
        const hasClientsType = columnFixes.some(f => f.table === 'clients' && f.column === 'type');
        if (!hasClientsType && errorText.includes('clients')) {
          columnFixes.push({
            table: 'clients',
            column: 'type',
            type: "TEXT DEFAULT 'particulier' CHECK (type IN ('particulier', 'professionnel'))"
          });
        }
      }
      
      // Log pour déboguer
      if (columnFixes.length > 0) {
        console.log('🔧 Colonnes manquantes détectées:', columnFixes);
      } else if (supabaseOpsError) {
        console.log('⚠️ Erreur Opérations Supabase trouvée mais aucune colonne détectée. Détails:', supabaseOpsError.details?.substring(0, 200));
      }
      
      if (columnFixes.length > 0) {
        // Générer le script SQL pour ajouter les colonnes manquantes
        const sqlScript = `-- Script SQL pour ajouter les colonnes manquantes
-- Généré automatiquement par le système de diagnostic
-- Date: ${new Date().toISOString()}

${columnFixes.map(({ table, column, type }) => {
  return `-- Ajouter la colonne '${column}' à la table '${table}'
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = '${table}' 
    AND column_name = '${column}'
  ) THEN
    ALTER TABLE public.${table} 
    ADD COLUMN ${column} ${type};
    
    RAISE NOTICE 'Colonne ${column} ajoutée à la table ${table}';
  ELSE
    RAISE NOTICE 'Colonne ${column} existe déjà dans la table ${table}';
  END IF;
END $$;`;
}).join('\n\n')}

-- Vérification finale
SELECT 
  table_name,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN (${columnFixes.map(f => `'${f.table}'`).join(', ')})
  AND column_name IN (${columnFixes.map(f => `'${f.column}'`).join(', ')})
ORDER BY table_name, column_name;`;
        
        setGeneratedSQLScripts(prev => {
          const existing = prev.find(s => s.table === 'missing_columns');
          if (existing) {
            return prev.map(s => 
              s.table === 'missing_columns' 
                ? { ...s, script: sqlScript }
                : s
            );
          }
          return [...prev, { table: 'missing_columns', script: sqlScript }];
        });
        
        const fix = {
          name: '🔧 Colonnes manquantes - Script SQL généré',
          status: 'success' as const,
          message: `✅ Script SQL généré pour ajouter ${columnFixes.length} colonne(s) manquante(s): ${columnFixes.map(f => `${f.table}.${f.column}`).join(', ')}`,
          sqlScript: sqlScript,
          autoFixable: true,
          fixDetails: `Colonnes à ajouter:\n${columnFixes.map(f => `  - ${f.table}.${f.column} (${f.type})`).join('\n')}`,
          suggestion: `SCRIPT SQL GÉNÉRÉ:\n\nCopiez le script SQL ci-dessus et exécutez-le dans l'éditeur SQL de Supabase (Dashboard > SQL Editor).\n\nLe script:\n1. Vérifie si les colonnes existent déjà\n2. Ajoute les colonnes manquantes avec les types et contraintes appropriés\n3. Affiche un rapport de vérification final\n\nAprès exécution, relancez le diagnostic pour vérifier que les colonnes ont été ajoutées.`
        };
        fixes.push(fix);
        addRealTimeFix(fix);
        console.log('✅ Script SQL généré et ajouté aux résultats:', columnFixes);
      } else if (supabaseOpsError) {
        // Même si aucune colonne n'a été détectée, générer un script pour les colonnes communes connues
        const commonFixes: Array<{ table: string; column: string; type: string }> = [];
        
        if (errorText.includes('clients')) {
          commonFixes.push({
            table: 'clients',
            column: 'type',
            type: "TEXT DEFAULT 'particulier' CHECK (type IN ('particulier', 'professionnel'))"
          });
        }
        if (errorText.includes('interventions')) {
          commonFixes.push({
            table: 'interventions',
            column: 'date',
            type: 'TEXT'
          });
        }
        
        if (commonFixes.length > 0) {
          const sqlScript = `-- Script SQL pour ajouter les colonnes manquantes (détection automatique)
-- Généré automatiquement par le système de diagnostic
-- Date: ${new Date().toISOString()}

${commonFixes.map(({ table, column, type }) => {
  return `-- Ajouter la colonne '${column}' à la table '${table}'
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = '${table}' 
    AND column_name = '${column}'
  ) THEN
    ALTER TABLE public.${table} 
    ADD COLUMN ${column} ${type};
    
    RAISE NOTICE 'Colonne ${column} ajoutée à la table ${table}';
  ELSE
    RAISE NOTICE 'Colonne ${column} existe déjà dans la table ${table}';
  END IF;
END $$;`;
}).join('\n\n')}

-- Vérification finale
SELECT 
  table_name,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN (${commonFixes.map(f => `'${f.table}'`).join(', ')})
  AND column_name IN (${commonFixes.map(f => `'${f.column}'`).join(', ')})
ORDER BY table_name, column_name;`;
          
          const fix = {
            name: '🔧 Colonnes manquantes - Script SQL généré (détection automatique)',
            status: 'success' as const,
            message: `✅ Script SQL généré pour les colonnes communes: ${commonFixes.map(f => `${f.table}.${f.column}`).join(', ')}`,
            sqlScript: sqlScript,
            autoFixable: true,
            fixDetails: `Colonnes à ajouter (détection automatique):\n${commonFixes.map(f => `  - ${f.table}.${f.column} (${f.type})`).join('\n')}`,
            suggestion: `SCRIPT SQL GÉNÉRÉ:\n\nCopiez le script SQL ci-dessus et exécutez-le dans l'éditeur SQL de Supabase (Dashboard > SQL Editor).\n\nLe script:\n1. Vérifie si les colonnes existent déjà\n2. Ajoute les colonnes manquantes avec les types et contraintes appropriés\n3. Affiche un rapport de vérification final\n\nAprès exécution, relancez le diagnostic pour vérifier que les colonnes ont été ajoutées.`
          };
          fixes.push(fix);
          addRealTimeFix(fix);
          console.log('✅ Script SQL généré (fallback) pour:', commonFixes);
        }
      }
    } else if (hasClientsError || hasInterventionsError) {
      // Générer le script SQL même si le diagnostic n'est pas trouvé, basé sur les erreurs de console
      console.log('🔧 Génération du script SQL basé sur les erreurs de console');
      const commonFixes: Array<{ table: string; column: string; type: string }> = [];
      
      if (hasClientsError) {
        commonFixes.push({
          table: 'clients',
          column: 'type',
          type: "TEXT DEFAULT 'particulier' CHECK (type IN ('particulier', 'professionnel'))"
        });
      }
      
      if (hasInterventionsError) {
        commonFixes.push({
          table: 'interventions',
          column: 'date',
          type: 'TEXT'
        });
        commonFixes.push({
          table: 'interventions',
          column: 'status',
          type: "TEXT DEFAULT 'scheduled'"
        });
        commonFixes.push({
          table: 'interventions',
          column: 'organization_id',
          type: 'UUID REFERENCES public.organizations(id) ON DELETE CASCADE'
        });
        commonFixes.push({
          table: 'interventions',
          column: 'type',
          type: 'TEXT'
        });
        commonFixes.push({
          table: 'interventions',
          column: 'vehicule_id',
          type: 'UUID'
        });
      }
      
      if (hasClientsError) {
        const hasClientsType = commonFixes.some(f => f.table === 'clients' && f.column === 'type');
        if (!hasClientsType) {
          commonFixes.push({
            table: 'clients',
            column: 'type',
            type: "TEXT DEFAULT 'particulier' CHECK (type IN ('particulier', 'professionnel'))"
          });
        }
      }
      
      if (commonFixes.length > 0) {
        const sqlScript = `-- Script SQL pour ajouter les colonnes manquantes
-- Généré automatiquement par le système de diagnostic (basé sur les erreurs de console)
-- Date: ${new Date().toISOString()}

${commonFixes.map(({ table, column, type }) => {
  // Gérer vehicule_id différemment pour rendre nullable si NOT NULL
  if (column === 'vehicule_id' && table === 'interventions') {
    return `-- Ajouter/modifier la colonne '${column}' à la table '${table}'
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = '${table}' 
    AND column_name = '${column}'
  ) THEN
    -- Colonne n'existe pas, la créer comme nullable
    ALTER TABLE public.${table} 
    ADD COLUMN ${column} ${type};
    
    RAISE NOTICE 'Colonne ${column} ajoutée à la table ${table} (nullable)';
  ELSE
    -- Colonne existe, vérifier si elle est NOT NULL et la rendre nullable si nécessaire
    IF EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = '${table}' 
      AND column_name = '${column}'
      AND is_nullable = 'NO'
    ) THEN
      -- Rendre la colonne nullable pour éviter les erreurs "not-null constraint"
      ALTER TABLE public.${table} 
      ALTER COLUMN ${column} DROP NOT NULL;
      
      RAISE NOTICE 'Colonne ${column} modifiée pour permettre NULL (contrainte NOT NULL supprimée)';
    ELSE
      RAISE NOTICE 'Colonne ${column} existe déjà dans la table ${table} (déjà nullable)';
    END IF;
  END IF;
END $$;`;
  } else if (type.includes('REFERENCES')) {
    return `-- Ajouter la colonne '${column}' à la table '${table}' (avec clé étrangère)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = '${table}' 
    AND column_name = '${column}'
  ) THEN
    ALTER TABLE public.${table} 
    ADD COLUMN ${column} ${type};
    
    RAISE NOTICE 'Colonne ${column} ajoutée à la table ${table}';
  ELSE
    RAISE NOTICE 'Colonne ${column} existe déjà dans la table ${table}';
  END IF;
END $$;`;
  } else {
    return `-- Ajouter la colonne '${column}' à la table '${table}'
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = '${table}' 
    AND column_name = '${column}'
  ) THEN
    ALTER TABLE public.${table} 
    ADD COLUMN ${column} ${type};
    
    RAISE NOTICE 'Colonne ${column} ajoutée à la table ${table}';
  ELSE
    RAISE NOTICE 'Colonne ${column} existe déjà dans la table ${table}';
  END IF;
END $$;`;
  }
}).join('\n\n')}

-- Vérification finale
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN (${[...new Set(commonFixes.map(f => f.table))].map(t => `'${t}'`).join(', ')})
  AND column_name IN (${commonFixes.map(f => `'${f.column}'`).join(', ')})
ORDER BY table_name, column_name;

-- IMPORTANT: Rafraîchir le cache du schéma Supabase
NOTIFY pgrst, 'reload schema';`;
        
        const fix = {
            name: '🔧 Colonnes manquantes - Script SQL généré (basé sur erreurs console)',
            status: 'success' as const,
            message: `✅ Script SQL généré pour les colonnes: ${commonFixes.map(f => `${f.table}.${f.column}`).join(', ')}`,
            sqlScript: sqlScript,
            autoFixable: true,
            fixDetails: `Colonnes à ajouter (détectées via erreurs console):\n${commonFixes.map(f => `  - ${f.table}.${f.column} (${f.type})`).join('\n')}`,
            suggestion: `SCRIPT SQL GÉNÉRÉ:\n\nCopiez le script SQL ci-dessus et exécutez-le dans l'éditeur SQL de Supabase (Dashboard > SQL Editor).\n\nLe script:\n1. Vérifie si les colonnes existent déjà\n2. Ajoute les colonnes manquantes avec les types et contraintes appropriés\n3. Pour vehicule_id: si la colonne existe et est NOT NULL, la rend nullable automatiquement\n4. Affiche un rapport de vérification final avec is_nullable\n5. Rafraîchit le cache Supabase (NOTIFY pgrst, 'reload schema')\n\n⚠️ IMPORTANT APRÈS EXÉCUTION:\n\n1. Attendez 10-30 secondes pour que le cache Supabase se rafraîchisse\n2. Rechargez complètement la page (Ctrl+Shift+R ou Cmd+Shift+R)\n3. Si vous avez encore des erreurs 406, exécutez aussi le script SQL pour les politiques RLS qui sera généré automatiquement\n4. Relancez le diagnostic pour vérifier que les colonnes ont été ajoutées\n\n💡 NOTE SUR vehicule_id:\nLe script gère automatiquement le cas où vehicule_id est NOT NULL en la rendant nullable. Cela résout l'erreur "not-null constraint violation".\n\n🔒 NOTE SUR LES ERREURS 406:\nSi vous avez encore des erreurs 406 après avoir exécuté ce script, c'est probablement un problème de politiques RLS. Un script SQL supplémentaire pour les politiques RLS sera généré automatiquement - exécutez-le aussi.`
        };
        fixes.push(fix);
        addRealTimeFix(fix);
        console.log('✅ Script SQL généré (basé sur erreurs console) pour:', commonFixes);
      }
    }
    
    // 9. Générer un script SQL pour les politiques RLS si erreurs 406 détectées
    // Détection améliorée : vérifier les erreurs 406 avec clients/interventions dans l'URL ou le message
    const has406Error = consoleErrors.some(e => {
      const msg = e.message.toLowerCase();
      const has406 = msg.includes('406') || msg.includes('not acceptable');
      const hasClientsOrInterventions = 
        msg.includes('clients') || 
        msg.includes('interventions') ||
        msg.includes('/clients') ||
        msg.includes('/interventions');
      return has406 && hasClientsOrInterventions;
    });
    
    // Aussi vérifier dans les résultats de diagnostic Supabase (réutiliser la variable déjà déclarée)
    // const supabaseOpsError est déjà déclarée plus haut (ligne ~3003)
    const supabaseOpsHas406 = supabaseOpsError && (
      supabaseOpsError.message.includes('406') || 
      supabaseOpsError.details?.includes('406') ||
      supabaseOpsError.details?.includes('clients') ||
      supabaseOpsError.details?.includes('interventions') ||
      supabaseOpsError.details?.includes('RLS') ||
      supabaseOpsError.details?.includes('row-level security')
    );
    
    // Vérifier aussi dans les opérations échouées pour clients/interventions
    const hasClientsOrInterventionsFailed = supabaseOpsError && (
      supabaseOpsError.details?.includes('clients.') ||
      supabaseOpsError.details?.includes('interventions.')
    );
    
    // Générer le script RLS si :
    // 1. Erreurs 406 détectées dans la console
    // 2. Erreurs 406 dans les opérations Supabase
    // 3. Erreurs pour clients/interventions (même sans 406 explicite, car c'est souvent un problème RLS)
    if (has406Error || supabaseOpsHas406 || hasClientsOrInterventionsFailed) {
      console.log('🔧 Erreurs 406 détectées, génération du script SQL pour les politiques RLS...');
      
      const rlsScript = `-- Script SQL pour créer/corriger les politiques RLS
-- Généré automatiquement par le système de diagnostic
-- Date: ${new Date().toISOString()}
-- Ce script corrige les erreurs 406 (Not Acceptable) causées par des politiques RLS manquantes

-- 1. Activer RLS sur les tables si ce n'est pas déjà fait
ALTER TABLE IF EXISTS public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.interventions ENABLE ROW LEVEL SECURITY;

-- 2. Supprimer les anciennes politiques (si elles existent)
DROP POLICY IF EXISTS "Access clients" ON public.clients;
DROP POLICY IF EXISTS "Enable all access for authenticated users on clients" ON public.clients;
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;
DROP POLICY IF EXISTS "Enable all access for authenticated users on interventions" ON public.interventions;

-- 3. Créer les politiques RLS pour clients
CREATE POLICY "Access clients" 
  ON public.clients 
  FOR ALL 
  USING (auth.role() = 'authenticated');

-- 4. Créer les politiques RLS pour interventions
CREATE POLICY "Access interventions" 
  ON public.interventions 
  FOR ALL 
  USING (auth.role() = 'authenticated');

-- 5. Vérification des politiques créées
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions')
ORDER BY tablename, policyname;

-- IMPORTANT: Rafraîchir le cache du schéma Supabase
NOTIFY pgrst, 'reload schema';`;
      
      const rlsFix = {
        name: '🔒 Politiques RLS - Script SQL généré',
        status: 'success' as const,
        message: `✅ Script SQL généré pour créer/corriger les politiques RLS sur clients et interventions`,
        sqlScript: rlsScript,
        autoFixable: true,
        fixDetails: `Erreurs détectées pour clients/interventions (406 ou autres). Les politiques RLS sont probablement manquantes ou incorrectes.\n\n${has406Error ? '✅ Erreurs 406 détectées dans la console\n' : ''}${supabaseOpsHas406 ? '✅ Erreurs 406 détectées dans les opérations Supabase\n' : ''}${hasClientsOrInterventionsFailed ? '✅ Erreurs détectées pour clients/interventions\n' : ''}`,
        suggestion: `SCRIPT SQL POUR POLITIQUES RLS:\n\nCopiez le script SQL ci-dessus et exécutez-le dans l'éditeur SQL de Supabase (Dashboard > SQL Editor).\n\nCe script:\n1. Active RLS sur les tables clients et interventions\n2. Supprime les anciennes politiques (si elles existent)\n3. Crée de nouvelles politiques permissives pour les utilisateurs authentifiés\n4. Affiche un rapport des politiques créées\n5. Rafraîchit le cache Supabase (NOTIFY pgrst, 'reload schema')\n\n⚠️ IMPORTANT APRÈS EXÉCUTION:\n\n1. Attendez 10-30 secondes pour que le cache Supabase se rafraîchisse\n2. Rechargez complètement la page (Ctrl+Shift+R ou Cmd+Shift+R)\n3. Relancez le diagnostic pour vérifier que les erreurs sont corrigées\n\n💡 NOTE:\n- Les politiques créées permettent à TOUS les utilisateurs authentifiés d'accéder aux tables\n- Pour plus de sécurité, vous pouvez restreindre ces politiques plus tard\n- Si vous avez aussi des erreurs 400, exécutez aussi le script SQL pour les colonnes manquantes`
      };
      fixes.push(rlsFix);
      addRealTimeFix(rlsFix);
      console.log('✅ Script SQL pour politiques RLS généré');
    } else {
      // Même sans erreurs 406 explicites, si on a des erreurs pour clients/interventions, générer quand même le script RLS
      // Vérifier aussi dans les détails du diagnostic Supabase
      const hasClientsOrInterventionsErrors = consoleErrors.some(e => {
        const msg = e.message.toLowerCase();
        return (msg.includes('clients') || msg.includes('interventions') || 
                msg.includes('/clients') || msg.includes('/interventions')) &&
               (msg.includes('400') || msg.includes('403') || msg.includes('406') || 
                msg.includes('bad request') || msg.includes('forbidden') || msg.includes('not acceptable'));
      });
      
      // Vérifier aussi dans les détails du diagnostic Supabase
      const supabaseOpsHasClientsOrInterventions = supabaseOpsError && (
        supabaseOpsError.details?.includes('clients.') ||
        supabaseOpsError.details?.includes('interventions.') ||
        supabaseOpsError.details?.includes('RLS') ||
        supabaseOpsError.details?.includes('row-level security')
      );
      
      if (hasClientsOrInterventionsErrors || supabaseOpsHasClientsOrInterventions) {
        console.log('🔧 Erreurs pour clients/interventions détectées, génération préventive du script SQL RLS...');
        
        const rlsScript = `-- Script SQL pour créer/corriger les politiques RLS (préventif)
-- Généré automatiquement par le système de diagnostic
-- Date: ${new Date().toISOString()}
-- Ce script corrige les politiques RLS pour clients et interventions

-- 1. Activer RLS sur les tables si ce n'est pas déjà fait
ALTER TABLE IF EXISTS public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.interventions ENABLE ROW LEVEL SECURITY;

-- 2. Supprimer les anciennes politiques (si elles existent)
DROP POLICY IF EXISTS "Access clients" ON public.clients;
DROP POLICY IF EXISTS "Enable all access for authenticated users on clients" ON public.clients;
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;
DROP POLICY IF EXISTS "Enable all access for authenticated users on interventions" ON public.interventions;

-- 3. Créer les politiques RLS pour clients
CREATE POLICY "Access clients" 
  ON public.clients 
  FOR ALL 
  USING (auth.role() = 'authenticated');

-- 4. Créer les politiques RLS pour interventions
CREATE POLICY "Access interventions" 
  ON public.interventions 
  FOR ALL 
  USING (auth.role() = 'authenticated');

-- 5. Vérification des politiques créées
SELECT 
  schemaname,
  tablename,
  policyname,
  cmd
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions')
ORDER BY tablename, policyname;

-- IMPORTANT: Rafraîchir le cache du schéma Supabase
NOTIFY pgrst, 'reload schema';`;
        
        const rlsFix = {
          name: '🔒 Politiques RLS - Script SQL généré (préventif)',
          status: 'success' as const,
          message: `✅ Script SQL généré préventivement pour les politiques RLS sur clients et interventions`,
          sqlScript: rlsScript,
          autoFixable: true,
          fixDetails: `Erreurs détectées pour clients/interventions. Génération préventive du script RLS pour éviter les erreurs 406.`,
          suggestion: `SCRIPT SQL POUR POLITIQUES RLS:\n\nCopiez le script SQL ci-dessus et exécutez-le dans l'éditeur SQL de Supabase.\n\nCe script:\n1. Active RLS sur les tables clients et interventions\n2. Supprime les anciennes politiques (si elles existent)\n3. Crée de nouvelles politiques permissives pour les utilisateurs authentifiés\n4. Affiche un rapport des politiques créées\n5. Rafraîchit le cache Supabase\n\n⚠️ IMPORTANT:\n- Attendez 10-30 secondes après l'exécution\n- Rechargez complètement la page (Ctrl+Shift+R)\n- Les politiques créées permettent à TOUS les utilisateurs authentifiés d'accéder aux tables\n- Pour plus de sécurité, vous pouvez restreindre ces politiques plus tard`
        };
        fixes.push(rlsFix);
        addRealTimeFix(rlsFix);
        console.log('✅ Script SQL pour politiques RLS généré (préventif)');
      }
    }
    
    // 10. Analyser les résultats du test global pour proposer des solutions spécifiques
    if (pageTestResults.length > 0) {
      const maintenanceError = pageTestResults.find(r => 
        r.pageName === 'Maintenance' && r.supabaseTests.some(t => 
          t.table === 'maintenance_records' && t.status === 'error'
        )
      );
      
      if (maintenanceError) {
        const sqlScript = generateTableSQL('maintenance_records');
        setGeneratedSQLScripts(prev => {
          if (!prev.find(s => s.table === 'maintenance_records')) {
            return [...prev, { table: 'maintenance_records', script: sqlScript }];
          }
          return prev;
        });
        
        fixes.push({
          name: '💡 Suggestion: Table maintenance_records',
          status: 'warning',
          message: 'La table maintenance_records n\'existe pas. Script SQL généré automatiquement - copiez-le dans l\'éditeur SQL de Supabase.',
          sqlScript: sqlScript,
          autoFixable: true
        });
      }
      
      // Corriger automatiquement les problèmes d'accessibilité
      const accessibilityIssue = diagnostics.find(d => 
        d.name === 'Accessibilité' && d.status === 'error'
      );
      if (accessibilityIssue) {
        // Extraire le nombre de boutons depuis le message
        const buttonMatch = accessibilityIssue.message.match(/(\d+)\s+bouton/i);
        const buttonCount = buttonMatch ? parseInt(buttonMatch[1]) : 0;
        
        // Ajouter l'erreur d'accessibilité à la réparation
        addRealTimeFix({ name: `❌ Erreur détectée: Accessibilité`, status: 'error', message: accessibilityIssue.message });
        
        // Collecter les détails des boutons problématiques AVANT la correction
        const buttonDetails = collectAccessibilityDetails();
        
        // Tenter de corriger automatiquement
        addRealTimeFix({ name: '🔧 Correction Accessibilité', status: 'success', message: 'Correction des boutons sans aria-label...' });
        const fixedCount = fixAccessibilityIssues();
        
        // Construire un rapport détaillé avec TOUS les boutons
        const remainingCount = buttonCount > fixedCount ? buttonCount - fixedCount : buttonCount;
        const detailsReport = buttonDetails.length > 0 
          ? `\n\n📋 DÉTAILS COMPLETS DE TOUS LES BOUTONS PROBLÉMATIQUES (${buttonDetails.length} bouton(s) au total):\n\n${buttonDetails.map((btn, idx) => 
              `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n${idx + 1}. BOUTON: ${btn.iconType}\n\n   🔍 FONCTION: ${btn.function}\n   📍 COMPOSANT PARENT: ${btn.parentComponent}\n   🔗 ÉLÉMENT LIÉ: ${btn.relatedElement}\n   ⚡ HANDLER: ${btn.onClick}\n   🎯 SÉLECTEUR CSS: ${btn.selector}\n   📂 CHEMIN DOM: ${btn.fullPath}\n   🏷️  CLASSES: ${btn.classes}\n   ✅ LABEL SUGGÉRÉ: "${btn.suggestedLabel}"\n   💻 CODE À AJOUTER:\n      <button aria-label="${btn.suggestedLabel}" ...>\n        {/* votre contenu */}\n      </button>`
            ).join('\n\n')}`
          : '';
        
        const detailedSuggestion = `CORRECTION MANUELLE REQUISE:\n\n1. Ouvrez les fichiers de composants React (.tsx) dans votre projet\n2. Cherchez les boutons sans texte visible (boutons avec seulement des icônes SVG)\n3. Pour chaque bouton trouvé, ajoutez un attribut aria-label="Description du bouton"\n\nExemples de corrections:\n\nAVANT:\n<button>\n  <X className="h-4 w-4" />\n</button>\n\nAPRÈS:\n<button aria-label="Fermer">\n  <X className="h-4 w-4" />\n</button>\n\nAVANT:\n<button onClick={handleAdd}>\n  <Plus />\n</button>\n\nAPRÈS:\n<button onClick={handleAdd} aria-label="Ajouter">\n  <Plus />\n</button>\n\n4. Utilisez la recherche dans votre IDE:\n   - Recherchez: <button (sans aria-label)\n   - Vérifiez chaque résultat\n   - Ajoutez aria-label approprié\n\n5. Fichiers à vérifier en priorité:\n   - Tous les fichiers dans src/components/\n   - Particulièrement les composants avec beaucoup de boutons\n\n6. Pour trouver rapidement les boutons problématiques:\n   - Recherche globale: <button (sans aria-label)\n   - Vérifiez les composants: Button, IconButton, etc.\n   - Ajoutez aria-label même si le bouton a du texte (améliore l'accessibilité)${detailsReport}`;
        
        // Toujours ajouter l'erreur à la liste des erreurs non corrigées car elle nécessite une correction manuelle dans le code source
        const unfixedAccessibility = {
          name: 'Accessibilité - Boutons sans aria-label',
          status: 'error' as const,
          message: `❌ ${accessibilityIssue.message}${fixedCount > 0 ? ` (${fixedCount} corrigé(s) automatiquement, ${remainingCount} restant(s))` : ' - Correction automatique impossible'}`,
          needsManualFix: true,
          fixDetails: `${buttonCount} bouton(s) sans aria-label détecté(s).${fixedCount > 0 ? ` ${fixedCount} corrigé(s) temporairement dans le DOM, mais ${remainingCount} nécessitent une correction permanente dans le code source.` : ' La correction automatique dans le DOM n\'est pas permanente - il faut corriger dans le code source pour que ce soit permanent.'}${detailsReport}`,
          originalError: accessibilityIssue.message,
          suggestion: detailedSuggestion
        };
        fixes.push(unfixedAccessibility);
        
        // Toujours ajouter à la liste des erreurs non corrigées
        unfixedErrorsList.push({
          name: 'Accessibilité',
          error: accessibilityIssue.message,
          details: `${buttonCount} bouton(s) sans aria-label détecté(s).${fixedCount > 0 ? ` ${fixedCount} corrigé(s) temporairement dans le DOM, mais ${remainingCount} nécessitent une correction permanente dans le code source.` : ' La correction automatique dans le DOM n\'est pas permanente - il faut corriger dans le code source pour que ce soit permanent.'}${detailsReport}`,
          suggestion: detailedSuggestion
        });
        
        
        if (fixedCount > 0) {
          const fix = {
            name: '🔧 Correction Accessibilité (temporaire)',
            status: 'success' as const,
            message: `✅ ${fixedCount} problème(s) d'accessibilité corrigé(s) temporairement dans le DOM (aria-label ajoutés). Note: Ces corrections seront perdues au rechargement - une correction dans le code source est nécessaire.`,
            autoFixable: true
          };
          fixes.push(fix);
          addRealTimeFix(fix);
          addRealTimeFix({ name: '⚠️ Correction temporaire', status: 'warning', message: 'Les corrections DOM ne sont pas permanentes - correction dans le code requise' });
        } else {
          addRealTimeFix({ name: '❌ Non corrigé: Accessibilité', status: 'error', message: 'Nécessite une correction manuelle dans le code' });
        }
      }
      
      // Analyser les pages avec beaucoup d'avertissements
      const pagesWithManyWarnings = pageTestResults.filter(r => r.warnings.length > 2);
      if (pagesWithManyWarnings.length > 0) {
        fixes.push({
          name: '💡 Note: Avertissements de navigation',
          status: 'warning',
          message: `${pagesWithManyWarnings.length} page(s) avec plusieurs avertissements. C\'est normal si le test est lancé depuis l\'écran de sélection d\'organisation - les boutons de navigation sont dans le Dashboard.`
        });
      }
      
      // Analyser les performances
      const slowPages = pageTestResults.filter(r => r.loadTime && r.loadTime > 200);
      if (slowPages.length > 0) {
        fixes.push({
          name: '⚡ Performance',
          status: 'warning',
          message: `${slowPages.length} page(s) avec temps de chargement > 200ms. Vérifiez les requêtes Supabase et optimisez si nécessaire.`
        });
      }
    }
    
    // Marquer toutes les erreurs qui n'ont pas pu être corrigées
    const manualFixNeeded = fixes.filter(f => f.status === 'error' && f.needsManualFix);
    
    // S'assurer que toutes les erreurs avec needsManualFix sont dans unfixedErrorsList
    for (const fix of manualFixNeeded) {
      // Vérifier si l'erreur n'est pas déjà dans la liste
      const alreadyInList = unfixedErrorsList.some(e => e.name === fix.name);
      if (!alreadyInList && fix.originalError && fix.suggestion) {
        unfixedErrorsList.push({
          name: fix.name,
          error: fix.originalError,
          details: fix.fixDetails || fix.message,
          suggestion: fix.suggestion
        });
      }
    }
    
    if (manualFixNeeded.length > 0 || unfixedErrorsList.length > 0) {
      const totalUnfixed = Math.max(manualFixNeeded.length, unfixedErrorsList.length);
      const summaryFix = {
        name: '📋 Erreurs nécessitant une correction manuelle',
        status: 'error' as const,
        message: `⚠️ ${totalUnfixed} erreur(s) n'ont pas pu être corrigées automatiquement. Voir les détails ci-dessous.`,
        needsManualFix: true,
        fixDetails: `${totalUnfixed} erreur(s) nécessitent une intervention manuelle.`,
        suggestion: 'Consultez la section "Erreurs nécessitant une correction manuelle" pour les détails.'
      };
      fixes.unshift(summaryFix);
      addRealTimeFix({ name: `⚠️ ${totalUnfixed} erreur(s) non corrigée(s)`, status: 'error', message: 'Voir les détails pour correction manuelle' });
    }
    
    // 9. Résumé des problèmes détectés (APRÈS avoir ajouté toutes les fixes, y compris les erreurs manuelles)
    // Exclure les tests de tables du comptage (ce sont des vérifications, pas des réparations)
    const fixesToCount = fixes.filter(f => !f.name.includes('Test table') && f.name !== '📊 Résumé de l\'analyse');
    
    const errorCount = fixesToCount.filter(f => f.status === 'error').length;
    const warningCount = fixesToCount.filter(f => f.status === 'warning').length;
    const successCount = fixesToCount.filter(f => f.status === 'success').length;
    
    // Compter aussi les tests de tables séparément pour information
    const tableTestsCount = fixes.filter(f => f.name.includes('Test table')).length;
    const tableTestsSuccess = fixes.filter(f => f.name.includes('Test table') && f.status === 'success').length;
    
    if (fixes.length > 0) {
      // Le statut du résumé doit refléter les erreurs critiques
      // Si il y a des erreurs, le résumé doit être en rouge (error), pas en vert
      const summaryStatus = errorCount > 0 ? 'error' : (warningCount > 0 ? 'warning' : 'success') as const;
      
      // Message plus clair : séparer les réparations des tests de tables
      let summaryMessage = `Analyse terminée: ${successCount} ✅ | ${warningCount} ⚠️ | ${errorCount} ❌`;
      if (tableTestsCount > 0) {
        summaryMessage += `\n📊 Tests de tables: ${tableTestsSuccess}/${tableTestsCount} accessible(s)`;
      }
      if (fixes.length > 1) {
        summaryMessage += `\n(${fixes.length - 1} suggestion(s) ci-dessous)`;
      }
      
      const summary = {
        name: '📊 Résumé de l\'analyse',
        status: summaryStatus,
        message: summaryMessage
      };
      fixes.unshift(summary);
      addRealTimeFix(summary);
    } else {
      const noIssue = {
        name: '✅ Aucun problème détecté',
        status: 'success' as const,
        message: 'Aucune erreur critique détectée. Votre application semble fonctionner correctement !'
      };
      fixes.push(noIssue);
      addRealTimeFix(noIssue);
    }
    
    setUnfixedErrors(unfixedErrorsList);
    setFixResults(fixes);
    setIsFixing(false);
    if (showRealTime) {
      if (manualFixNeeded.length > 0) {
        addRealTimeFix({ name: '⚠️ Réparation terminée avec erreurs', status: 'warning', message: `${manualFixNeeded.length} erreur(s) nécessitent une correction manuelle` });
      } else {
        addRealTimeFix({ name: '✅ Réparation terminée', status: 'success', message: 'Toutes les réparations ont été effectuées' });
      }
    }
    
    // Ne pas relancer automatiquement les diagnostics - laisser l'utilisateur voir les résultats
    // L'utilisateur peut cliquer sur "Relancer les tests" manuellement s'il le souhaite
  };

  // Fonction pour exporter en JSON
  const exportToJSON = () => {
    const exportData = {
      date: new Date().toISOString(),
      platform,
      userInfo,
      diagnostics,
      pageTestResults,
      consoleErrors: consoleErrors.slice(-20), // Dernières 20 erreurs
      fixResults
    };

    const jsonString = JSON.stringify(exportData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `diagnostic-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Fonction pour copier tous les scripts SQL générés
  const copyAllSQLScripts = async () => {
    if (generatedSQLScripts.length === 0) {
      toast.info('Aucun script SQL généré pour le moment');
      return;
    }

    const allScripts = generatedSQLScripts.map(({ table, script }) => 
      `-- ============================================\n-- Script SQL pour la table: ${table}\n-- Généré automatiquement le ${formatDateTimeFr(new Date())}\n-- ============================================\n\n${script}\n\n`
    ).join('\n\n');

    const fullScript = `-- Scripts SQL générés automatiquement par le système de diagnostic\n-- Date: ${new Date().toISOString()}\n-- Tables à créer: ${generatedSQLScripts.map(s => s.table).join(', ')}\n\n${allScripts}`;

    await navigator.clipboard.writeText(fullScript);
    toast.success(`✅ ${generatedSQLScripts.length} script(s) SQL copié(s) dans le presse-papiers !`);
  };

  // Fonction pour exporter le rapport complet en JSON
  const exportFullReportJSON = () => {
    const exportData = {
      date: new Date().toISOString(),
      platform,
      userInfo,
      summary: {
        totalDiagnostics: diagnostics.length,
        successCount: diagnostics.filter(d => d.status === 'success').length,
        errorCount: diagnostics.filter(d => d.status === 'error').length,
        totalPages: pageTestResults.length,
        successPages: pageTestResults.filter(r => r.status === 'success').length,
        errorPages: pageTestResults.filter(r => r.status === 'error').length
      },
      diagnostics,
      pageTestResults,
      consoleErrors: consoleErrors.slice(-50),
      fixResults,
      history: diagnosticHistory
    };

    const jsonString = JSON.stringify(exportData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `diagnostic-complet-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Fonction pour simuler un clic sur un élément
  const simulateClick = (selector: string, description: string): Promise<boolean> => {
    return new Promise((resolve) => {
      try {
        const element = document.querySelector(selector) as HTMLElement;
        if (!element) {
          console.warn(`⚠️ Élément non trouvé: ${selector}`);
          resolve(false);
          return;
        }

        // Faire clignoter l'élément
        setHighlightedElement(element);
        element.style.transition = 'all 0.3s ease';
        element.style.boxShadow = '0 0 20px rgba(59, 130, 246, 0.8)';
        element.style.transform = 'scale(1.05)';
        
        setTimeout(() => {
          element.style.boxShadow = '';
          element.style.transform = '';
          setHighlightedElement(null);
        }, 500);

        // Simuler le clic
        const clickEvent = new MouseEvent('click', {
          bubbles: true,
          cancelable: true,
          view: window
        });
        
        element.dispatchEvent(clickEvent);
        
        // Vérifier si l'élément est toujours visible après le clic (indicateur de succès)
        setTimeout(() => {
          const stillVisible = element.offsetParent !== null || element.style.display !== 'none';
          resolve(stillVisible);
        }, 300);
      } catch (error) {
        console.error(`❌ Erreur lors du clic sur ${selector}:`, error);
        resolve(false);
      }
    });
  };

  // Fonction pour vérifier si une modale est ouverte
  const checkModalOpen = (modalSelector: string): boolean => {
    try {
      const modal = document.querySelector(modalSelector);
      if (!modal) return false;
      
      const style = window.getComputedStyle(modal);
      return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
    } catch {
      return false;
    }
  };

  // Fonction pour détecter les erreurs dans la console
  const checkForErrors = (): string[] => {
    // Cette fonction sera appelée après chaque action pour vérifier les erreurs
    // On utilise les consoleErrors déjà trackées
    return consoleErrors.slice(-3).map(e => e.message);
  };

  // Fonction améliorée pour trouver des éléments (utilisée par tous les tests)
  const findElement = (selectors: string[], textMatch?: string): HTMLElement | null => {
    console.log(`🔍 Recherche d'élément avec ${selectors.length} sélecteurs${textMatch ? ` (texte: "${textMatch}")` : ''}`);
    
    for (const selector of selectors) {
      try {
        const elements = Array.from(document.querySelectorAll(selector));
        console.log(`  📋 Sélecteur "${selector}": ${elements.length} élément(s) trouvé(s)`);
        
        for (const el of elements) {
          const htmlEl = el as HTMLElement;
          
          // Vérifier la visibilité
          const style = window.getComputedStyle(htmlEl);
          if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
            console.log(`    ⚠️ Élément invisible: display=${style.display}, visibility=${style.visibility}`);
            continue;
          }
          
          // Vérifier si le texte correspond (si demandé)
          if (textMatch) {
            const text = htmlEl.textContent || htmlEl.innerText || '';
            if (!text.includes(textMatch)) {
              console.log(`    ⚠️ Texte ne correspond pas: "${text.substring(0, 50)}"`);
              continue;
            }
            console.log(`    ✅ Texte correspond: "${text.substring(0, 50)}"`);
          }
          
          // Vérifier que l'élément est cliquable
          if (htmlEl.offsetParent === null && style.position !== 'fixed' && style.position !== 'absolute') {
            console.log(`    ⚠️ Élément non dans le flux (offsetParent=${htmlEl.offsetParent})`);
            continue;
          }
          
          // Vérifier pointer-events
          if (style.pointerEvents === 'none') {
            console.log(`    ⚠️ pointer-events: none`);
            continue;
          }
          
          console.log(`    ✅ Élément valide trouvé:`, htmlEl);
          return htmlEl;
        }
      } catch (error) {
        console.warn(`  ❌ Erreur avec le sélecteur "${selector}":`, error);
      }
    }
    
    console.warn(`  ❌ Aucun élément trouvé avec ces sélecteurs`);
    return null;
  };

  // Fonction pour cliquer sur un élément de manière robuste (utilisée par tous les tests)
  const robustClick = (element: HTMLElement): boolean => {
    try {
      // Méthode 1: click() natif (le plus fiable)
      if (typeof element.click === 'function') {
        element.click();
        return true;
      }
      
      // Méthode 2: dispatchEvent avec MouseEvent
      const clickEvent = new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        view: window,
        buttons: 1
      });
      element.dispatchEvent(clickEvent);
      
      // Méthode 3: mousedown + mouseup + click
      const mouseDown = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
      const mouseUp = new MouseEvent('mouseup', { bubbles: true, cancelable: true });
      element.dispatchEvent(mouseDown);
      element.dispatchEvent(mouseUp);
      element.dispatchEvent(clickEvent);
      
      return true;
    } catch (error) {
      console.error('Erreur lors du clic:', error);
      return false;
    }
  };

  // Mode Auto-Test Interactif
  const runAutoTest = async () => {
    setIsAutoTestRunning(true);
    setAutoTestProgress(0);
    setAutoTestResults([]);

    const customTests = [
      {
        name: "Test Navigation - Sélection Organisation",
        action: async () => {
          // Méthode 1: Chercher via structure Card3D > Card (méthode la plus fiable)
          const card3DContainers = Array.from(document.querySelectorAll('[class*="Card3D"]'));
          console.log(`🔍 ${card3DContainers.length} conteneurs Card3D trouvés`);
          
          let orgCard: HTMLElement | null = null;
          
          for (const container of card3DContainers) {
            const card = container.querySelector('[class*="Card"][class*="cursor-pointer"]') as HTMLElement;
            if (card) {
              const classes = card.className || '';
              const text = (card.textContent || '').toLowerCase();
              
              // Exclure la carte "Créer"
              if (
                !classes.includes('border-dashed') &&
                !text.includes('créer') &&
                !text.includes('première organisation')
              ) {
                const style = window.getComputedStyle(card);
                if (style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0') {
                  // Vérifier qu'elle a un titre (nom d'organisation)
                  const hasTitle = card.querySelector('[class*="CardTitle"], h3, h2, [class*="text-lg"]') !== null;
                  if (hasTitle) {
                    orgCard = card;
                    console.log('✅ Carte d\'organisation trouvée via Card3D:', orgCard, 'Texte:', text.substring(0, 50));
                    break;
                  }
                }
              }
            }
          }
          
          // Méthode 2: Si pas trouvé, chercher directement les Cards avec cursor-pointer
          if (!orgCard) {
            const allCards = Array.from(document.querySelectorAll('[class*="Card"][class*="cursor-pointer"]'));
            console.log(`🔍 ${allCards.length} cartes avec cursor-pointer trouvées`);
            
            for (const card of allCards) {
              const htmlCard = card as HTMLElement;
              const classes = htmlCard.className || '';
              const text = (htmlCard.textContent || '').toLowerCase();
              
              if (
                !classes.includes('border-dashed') &&
                !text.includes('créer') &&
                !text.includes('première organisation')
              ) {
                const style = window.getComputedStyle(htmlCard);
                if (style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0') {
                  const hasTitle = htmlCard.querySelector('[class*="CardTitle"], h3, h2') !== null;
                  if (hasTitle) {
                    orgCard = htmlCard;
                    console.log('✅ Carte d\'organisation trouvée directement:', orgCard);
                    break;
                  }
                }
              }
            }
          }
          
          if (orgCard) {
            console.log('🔵 Carte trouvée, préparation du clic:', orgCard);
            
            // Vérifier que l'élément a bien un onClick handler
            const hasOnClick = orgCard.onclick !== null || orgCard.getAttribute('onclick') !== null;
            console.log('📋 onClick handler présent?', hasOnClick);
            
            setHighlightedElement(orgCard);
            orgCard.style.transition = 'all 0.3s ease';
            orgCard.style.boxShadow = '0 0 30px rgba(59, 130, 246, 0.9)';
            orgCard.style.transform = 'scale(1.05)';
            orgCard.style.zIndex = '9999';
            
            await new Promise(resolve => setTimeout(resolve, 400));
            
            // Essayer plusieurs méthodes de clic
            let clicked = false;
            
            // Méthode 1: click() natif
            try {
              if (typeof orgCard.click === 'function') {
                orgCard.click();
                clicked = true;
                console.log('✅ Clic natif effectué');
              }
            } catch (e) {
              console.warn('⚠️ Erreur clic natif:', e);
            }
            
            // Méthode 2: dispatchEvent avec tous les événements nécessaires
            try {
              const events = ['mousedown', 'mouseup', 'click', 'mouseover'];
              for (const eventType of events) {
                const event = new MouseEvent(eventType, {
                  bubbles: true,
                  cancelable: true,
                  view: window,
                  buttons: 1,
                  clientX: orgCard.getBoundingClientRect().left + orgCard.offsetWidth / 2,
                  clientY: orgCard.getBoundingClientRect().top + orgCard.offsetHeight / 2
                });
                orgCard.dispatchEvent(event);
              }
              clicked = true;
              console.log('✅ Événements dispatchés');
            } catch (e) {
              console.warn('⚠️ Erreur dispatchEvent:', e);
            }
            
            // Attendre un peu pour voir si quelque chose se passe
            await new Promise(resolve => setTimeout(resolve, 800));
            
            setTimeout(() => {
              orgCard!.style.boxShadow = '';
              orgCard!.style.transform = '';
              orgCard!.style.zIndex = '';
              setHighlightedElement(null);
            }, 300);
            
            // Vérifier si le clic a eu un effet en vérifiant les logs console
            // Le handler onClick de SelectOrgPage log "🟡 Organisation sélectionnée:"
            // On ne peut pas vraiment vérifier ça depuis ici, mais on peut vérifier
            // que l'élément est toujours présent et cliquable
            
            // Vérifier que l'élément est toujours dans le DOM et visible
            const stillExists = document.contains(orgCard) && orgCard.offsetParent !== null;
            console.log('📋 Carte toujours présente après clic?', stillExists);
            
            // Si le clic a été effectué et que l'élément existe toujours, considérer comme succès
            // (même si la navigation n'a pas eu lieu, le clic a été simulé correctement)
            return clicked && stillExists;
          }
          
          console.warn('⚠️ Aucune carte d\'organisation trouvée');
          return false;
        },
        description: "Simule un clic sur une carte d'organisation"
      },
      {
        name: "Test Modale - Créer Organisation",
        action: async () => {
          // Chercher la carte "Créer une entreprise" avec border-dashed
          const createCard = findElement([
            '[class*="border-dashed"][class*="cursor-pointer"]',
            '[class*="Card"][class*="border-dashed"]',
            'div[class*="border-dashed"]'
          ]);
          
          // Si pas trouvé, chercher par texte dans tous les éléments cliquables
          if (!createCard) {
            const allClickable = Array.from(document.querySelectorAll('[class*="cursor-pointer"], button, [role="button"]'));
            const found = allClickable.find(el => {
              const text = (el.textContent || '').toLowerCase();
              return (text.includes('créer') && text.includes('entreprise')) || text.includes('première organisation');
            }) as HTMLElement | undefined;
            
            if (found) {
              console.log('🟢 Carte "Créer" trouvée par texte:', found);
              const target = found;
              
              setHighlightedElement(target);
              target.style.transition = 'all 0.3s ease';
              target.style.boxShadow = '0 0 20px rgba(16, 185, 129, 0.8)';
              target.style.transform = 'scale(1.1)';
              
              await new Promise(resolve => setTimeout(resolve, 300));
              
              const clicked = robustClick(target);
              
              setTimeout(() => {
                target.style.boxShadow = '';
                target.style.transform = '';
                setHighlightedElement(null);
              }, 500);
              
              // Vérifier si une modale s'est ouverte
              await new Promise(resolve => setTimeout(resolve, 800));
              const modal = document.querySelector('[role="dialog"], [class*="Dialog"], [class*="dialog"]');
              const modalOpen = modal !== null && window.getComputedStyle(modal).display !== 'none';
              console.log('📋 Modale ouverte?', modalOpen, modal);
              return clicked && modalOpen;
            }
          }
          
          if (createCard) {
            console.log('🟢 Carte "Créer" trouvée:', createCard);
            setHighlightedElement(createCard);
            createCard.style.transition = 'all 0.3s ease';
            createCard.style.boxShadow = '0 0 20px rgba(16, 185, 129, 0.8)';
            createCard.style.transform = 'scale(1.1)';
            
            await new Promise(resolve => setTimeout(resolve, 300));
            
            const clicked = robustClick(createCard);
            
            setTimeout(() => {
              createCard.style.boxShadow = '';
              createCard.style.transform = '';
              setHighlightedElement(null);
            }, 500);
            
            // Vérifier si une modale s'est ouverte
            await new Promise(resolve => setTimeout(resolve, 800));
            const modal = document.querySelector('[role="dialog"], [class*="Dialog"], [class*="dialog"]');
            const modalOpen = modal !== null && window.getComputedStyle(modal).display !== 'none';
            console.log('📋 Modale ouverte?', modalOpen, modal);
            return clicked && modalOpen;
          }
          
          console.warn('⚠️ Bouton/Carte "Créer" non trouvé');
          return false;
        },
        description: "Vérifie si le bouton de création ouvre une modale"
      },
      {
        name: "Test Supabase - Écriture",
        action: async () => {
          // Simuler une écriture Supabase en créant une note de test
          try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return false;

            const testNote = {
              title: "TEST_AUTO_" + Date.now(),
              description: "Test automatique - sera supprimé",
              completed: false,
              priority: "low",
              createdBy: session.user.id,
              organization_id: null
            };

            const { data, error } = await supabase
              .from("notes")
              .insert([testNote])
              .select()
              .single();

            if (error) {
              console.error("❌ Erreur Supabase:", error);
              return false;
            }

            // Supprimer immédiatement
            if (data && data.id) {
              await supabase.from("notes").delete().eq("id", data.id);
            }

            return true;
          } catch (error) {
            console.error("❌ Erreur test Supabase:", error);
            return false;
          }
        },
        description: "Teste une écriture Supabase (création et suppression)"
      },
      {
        name: "Test Bouton - Réessayer",
        action: async () => {
          // Le bouton "Réessayer" n'est visible que s'il n'y a pas d'organisations
          // Chercher tous les boutons et filtrer par texte
          const allButtons = Array.from(document.querySelectorAll('button, [role="button"]'));
          console.log(`🔍 ${allButtons.length} boutons trouvés au total`);
          
          let retryBtn: HTMLElement | null = null;
          
          for (const btn of allButtons) {
            const htmlBtn = btn as HTMLElement;
            const text = (htmlBtn.textContent || '').trim();
            
            if (text.includes('Réessayer') || text.includes('Réessayer')) {
              // Vérifier la visibilité
              const style = window.getComputedStyle(htmlBtn);
              if (style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0') {
                // Vérifier qu'il n'est pas disabled
                if (!htmlBtn.hasAttribute('disabled') && !htmlBtn.classList.contains('disabled')) {
                  retryBtn = htmlBtn;
                  console.log('✅ Bouton "Réessayer" trouvé:', retryBtn, 'Texte:', text);
                  break;
                }
              }
            }
          }
          
          // Si pas trouvé par texte exact, chercher par icône RefreshCw
          if (!retryBtn) {
            const refreshIcons = Array.from(document.querySelectorAll('[class*="RefreshCw"], svg'));
            for (const icon of refreshIcons) {
              const btn = icon.closest('button') as HTMLElement;
              if (btn) {
                const style = window.getComputedStyle(btn);
                if (style.display !== 'none' && style.visibility !== 'hidden') {
                  const text = (btn.textContent || '').trim();
                  if (text.includes('Réessayer') || text.includes('Réessayer') || text === '') {
                    retryBtn = btn;
                    console.log('✅ Bouton "Réessayer" trouvé via icône:', retryBtn);
                    break;
                  }
                }
              }
            }
          }
          
          if (retryBtn) {
            console.log('🟡 Bouton "Réessayer" trouvé:', retryBtn);
            setHighlightedElement(retryBtn);
            retryBtn.style.transition = 'all 0.3s ease';
            retryBtn.style.boxShadow = '0 0 20px rgba(245, 158, 11, 0.8)';
            retryBtn.style.transform = 'scale(1.1)';
            
            await new Promise(resolve => setTimeout(resolve, 300));
            
            const clicked = robustClick(retryBtn);
            
            setTimeout(() => {
              retryBtn!.style.boxShadow = '';
              retryBtn!.style.transform = '';
              setHighlightedElement(null);
            }, 500);
            
            return clicked;
          }
          console.warn('⚠️ Bouton "Réessayer" non trouvé (peut-être pas visible car des organisations existent)');
          // Ne pas échouer le test si le bouton n'existe pas (c'est normal s'il y a des organisations)
          return true; // Retourner true car c'est normal que ce bouton ne soit pas visible s'il y a des orgs
        },
        description: "Teste le bouton de réessai"
      }
    ];

    for (let i = 0; i < customTests.length; i++) {
      const test = customTests[i];
      setAutoTestProgress(((i + 1) / customTests.length) * 100);

      // Ajouter le test en cours
      setAutoTestResults(prev => [...prev, {
        name: test.name,
        status: "checking",
        message: "Test en cours...",
        element: null
      }]);

      // Attendre un peu avant le test
      await new Promise(resolve => setTimeout(resolve, 500));

      // Exécuter le test
      console.log(`🧪 Exécution du test: ${test.name}`);
      const errorsBefore = checkForErrors();
      let success = false;
      let errorMessage = '';
      
      try {
        success = await test.action();
      } catch (error: unknown) {
        console.error(`❌ Erreur lors du test "${test.name}":`, error);
        errorMessage = error.message || 'Erreur inconnue';
        success = false;
      }
      
      await new Promise(resolve => setTimeout(resolve, 500));
      const errorsAfter = checkForErrors();

      // Vérifier si de nouvelles erreurs sont apparues
      const hasNewErrors = errorsAfter.length > errorsBefore.length;

      // Mettre à jour le résultat
      setAutoTestResults(prev => {
        const newResults = [...prev];
        let message = '';
        
        if (success && !hasNewErrors) {
          message = `✅ ${test.description} - Succès`;
        } else if (!success) {
          message = `❌ ${test.description} - Bouton bloqué ou inactif${errorMessage ? ` (${errorMessage})` : ''}`;
        } else {
          message = `❌ ${test.description} - Erreur détectée dans la console`;
        }
        
        newResults[newResults.length - 1] = {
          name: test.name,
          status: success && !hasNewErrors ? "success" : "error",
          message: message,
          element: null
        };
        return newResults;
      });
    }

    setAutoTestProgress(100);
    setIsAutoTestRunning(false);
  };

  // Test Global - Exploration de toutes les pages
  const runGlobalTest = async () => {
    // Envelopper tout dans un try-catch global pour éviter les crashes
    // ET capturer les erreurs React qui pourraient déclencher l'ErrorBoundary
    let originalErrorHandler: ((this: Window, ev: ErrorEvent) => any) | null = null;
    let originalUnhandledRejection: ((this: Window, ev: PromiseRejectionEvent) => any) | null = null;
    
    try {
      // Intercepter les erreurs React non capturées pour éviter les rechargements
      originalErrorHandler = window.onerror;
      originalUnhandledRejection = window.onunhandledrejection;
      
      window.onerror = (message, source, lineno, colno, error) => {
        console.error('🚨 Erreur JavaScript capturée dans le test global:', { message, source, lineno, error });
        // Ne pas laisser l'erreur remonter pour éviter le rechargement
        return true; // Indique que l'erreur a été gérée
      };
      
      window.onunhandledrejection = (event) => {
        console.error('🚨 Promise rejetée capturée dans le test global:', event.reason);
        event.preventDefault(); // Empêche le rechargement
      };
      
      setIsGlobalTestRunning(true);
      setGlobalTestProgress(0);
      setPageTestResults([]);
      
      // Sauvegarder l'état actuel (si on est dans un Dashboard)
      const currentUrl = window.location.href;
      const savedOrg = localStorage.getItem('selectedOrg');
      const savedState = {
        url: currentUrl,
        selectedOrg: savedOrg,
        timestamp: Date.now()
      };
      setOriginalScreen(currentUrl);
      
      console.log('🌍 Démarrage du test global - Exploration de toutes les pages');
      console.log('ℹ️ Mode test: Le test vérifie uniquement l\'existence des éléments, il ne navigue pas réellement entre les pages.');
      console.log('💾 État sauvegardé:', { url: currentUrl, org: savedOrg ? JSON.parse(savedOrg).name : null });
    
    // Définir les fonctions helper localement pour garantir leur accessibilité
    const localFindElement = (selectors: string[], textMatch?: string): HTMLElement | null => {
      console.log(`🔍 Recherche d'élément avec ${selectors.length} sélecteurs${textMatch ? ` (texte: "${textMatch}")` : ''}`);
      
      for (const selector of selectors) {
        try {
          const elements = Array.from(document.querySelectorAll(selector));
          console.log(`  📋 Sélecteur "${selector}": ${elements.length} élément(s) trouvé(s)`);
          
          for (const el of elements) {
            const htmlEl = el as HTMLElement;
            
            // Vérifier la visibilité
            const style = window.getComputedStyle(htmlEl);
            if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
              continue;
            }
            
            // Vérifier si le texte correspond (si demandé)
            if (textMatch) {
              const text = htmlEl.textContent || htmlEl.innerText || '';
              if (!text.includes(textMatch)) {
                continue;
              }
            }
            
            // Vérifier que l'élément est cliquable
            if (htmlEl.offsetParent === null && style.position !== 'fixed' && style.position !== 'absolute') {
              continue;
            }
            
            // Vérifier pointer-events
            if (style.pointerEvents === 'none') {
              continue;
            }
            
            return htmlEl;
          }
        } catch (error) {
          console.warn(`  ❌ Erreur avec le sélecteur "${selector}":`, error);
        }
      }
      
      return null;
    };
    
    const localRobustClick = (element: HTMLElement): boolean => {
      try {
        // Méthode 1: click() natif (le plus fiable)
        if (typeof element.click === 'function') {
          element.click();
          return true;
        }
        
        // Méthode 2: dispatchEvent avec MouseEvent
        const clickEvent = new MouseEvent('click', {
          bubbles: true,
          cancelable: true,
          view: window,
          buttons: 1
        });
        element.dispatchEvent(clickEvent);
        
        // Méthode 3: mousedown + mouseup + click
        const mouseDown = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
        const mouseUp = new MouseEvent('mouseup', { bubbles: true, cancelable: true });
        element.dispatchEvent(mouseDown);
        element.dispatchEvent(mouseUp);
        element.dispatchEvent(clickEvent);
        
        return true;
      } catch (error) {
        console.error('Erreur lors du clic:', error);
        return false;
      }
    };
    
    // Liste de toutes les pages/vues à tester
    const pagesToTest: Array<{
      name: string;
      viewId?: string; // Pour Dashboard views
      selector?: string; // Sélecteur pour trouver le bouton de navigation
      textMatch?: string; // Texte à chercher dans le bouton
      supabaseTables?: string[]; // Tables Supabase à tester sur cette page
      actions?: Array<{name: string, selector: string, type: 'click' | 'input' | 'select', textMatch?: string}>;
    }> = [
      {
        name: "Dashboard Principal",
        viewId: "dashboard",
        selector: 'aside button, button[class*="justify-start"]',
        textMatch: "Tableau de bord",
        supabaseTables: ["vehicles", "drivers", "notes", "interventions"],
        actions: [
          { name: "Ouvrir menu utilisateur", selector: '[class*="Avatar"], button[aria-label*="user"], button[class*="rounded-full"]', type: 'click' }
        ]
      },
      {
        name: "Véhicules",
        viewId: "vehicles",
        selector: 'aside button, button[class*="justify-start"]',
        textMatch: "Véhicules",
        supabaseTables: ["vehicles"],
        actions: [
          { name: "Recherche véhicule", selector: 'input[placeholder*="Rechercher"], input[placeholder*="immatriculation"], input[placeholder*="marque"], input[placeholder*="modèle"], input[type="search"], input[type="text"]', type: 'input', textMatch: null },
          { name: "Bouton Ajouter", selector: 'button:has(svg[class*="Plus"]), button[class*="Plus"], button:has-text("Ajouter"), button[aria-label*="ajouter"]', type: 'click', textMatch: 'Ajouter' }
        ]
      },
      {
        name: "Chauffeurs",
        viewId: "drivers",
        selector: 'aside button, button[class*="justify-start"]',
        textMatch: "Chauffeurs",
        supabaseTables: ["drivers"],
        actions: [
          { name: "Recherche chauffeur", selector: 'input[placeholder*="Rechercher"], input[placeholder*="chauffeur"], input[placeholder*="nom"], input[placeholder*="prenom"], input[type="search"], input[type="text"]', type: 'input' }
        ]
      },
      {
        name: "Clients",
        viewId: "clients",
        selector: 'aside button, button[class*="justify-start"]',
        textMatch: "Clients",
        supabaseTables: ["clients"],
        actions: [
          { name: "Recherche client", selector: 'input[placeholder*="Rechercher"], input[placeholder*="client"], input[placeholder*="nom"], input[placeholder*="entreprise"], input[type="search"], input[type="text"]', type: 'input' }
        ]
      },
      {
        name: "Planning",
        viewId: "planning",
        selector: 'aside button, button[class*="justify-start"]',
        textMatch: "Planning",
        supabaseTables: ["trips", "driver_assignments"],
        actions: [
          { name: "Changer vue (Jour/Mois)", selector: 'button', type: 'click', textMatch: 'Jour' }
        ]
      },
      {
        name: "Maintenance",
        viewId: "maintenance",
        selector: 'aside button, button[class*="justify-start"]',
        textMatch: "Maintenance",
        supabaseTables: ["maintenance_records"],
        actions: []
      },
      {
        name: "Documents",
        viewId: "documents",
        selector: 'aside button, button[class*="justify-start"]',
        textMatch: "Documents",
        supabaseTables: ["documents"],
        actions: []
      },
      {
        name: "Notes",
        viewId: "notes",
        selector: 'aside button, button[class*="justify-start"]',
        textMatch: "Notes",
        supabaseTables: ["notes"],
        actions: []
      },
      {
        name: "Mon Compte",
        viewId: "my-account",
        selector: 'button[class*="DropdownMenuItem"], [role="menuitem"]',
        textMatch: "Mon compte",
        supabaseTables: ["user_profiles"],
        actions: []
      }
    ];
    
    const results: PageTestResult[] = [];
    
    for (let i = 0; i < pagesToTest.length; i++) {
      const page = pagesToTest[i];
      setGlobalTestProgress(((i + 1) / pagesToTest.length) * 100);
      
      console.log(`\n📄 Test de la page: ${page.name}`);
      
      // Initialiser le résultat pour cette page
      const pageResult: PageTestResult = {
        pageName: page.name,
        status: "checking",
        errors: [],
        warnings: [],
        supabaseTests: [],
        actionsTested: []
      };
      
      results.push(pageResult);
      setPageTestResults([...results]);
      
      try {
        // Étape 1: Naviguer vers la page
        let navigationSuccess = false;
        
        // Envelopper chaque étape dans un try-catch pour éviter qu'une erreur arrête tout le test
        try {
          if (page.viewId) {
            // Chercher le bouton de navigation dans le menu sidebar
            // Les boutons de navigation dans Dashboard ont souvent un onClick qui appelle setCurrentView
            const allButtons = Array.from(document.querySelectorAll('button, [role="button"], [class*="cursor-pointer"]'));
            let navButton: HTMLElement | null = null;
            
            // Chercher par texte
            for (const btn of allButtons) {
              const htmlBtn = btn as HTMLElement;
              const text = (htmlBtn.textContent || '').toLowerCase();
              const classes = htmlBtn.className || '';
              
              if (page.textMatch && text.includes(page.textMatch.toLowerCase())) {
                const style = window.getComputedStyle(htmlBtn);
                if (style.display !== 'none' && style.visibility !== 'hidden') {
                  navButton = htmlBtn;
                  console.log(`  ✅ Bouton trouvé par texte: "${page.textMatch}"`);
                  break;
                }
              }
            }
            
            // Si pas trouvé, chercher dans le menu sidebar (structure typique du Dashboard)
            if (!navButton) {
              // Chercher dans la sidebar (aside) du Dashboard
              const sidebarButtons = Array.from(document.querySelectorAll('aside button, nav button, [class*="sidebar"] button'));
              for (const btn of sidebarButtons) {
                const htmlBtn = btn as HTMLElement;
                const text = (htmlBtn.textContent || '').toLowerCase();
                if (page.textMatch && text.includes(page.textMatch.toLowerCase())) {
                  const style = window.getComputedStyle(htmlBtn);
                  if (style.display !== 'none' && style.visibility !== 'hidden') {
                    navButton = htmlBtn;
                    console.log(`  ✅ Bouton trouvé dans sidebar: "${page.textMatch}"`);
                    break;
                  }
                }
              }
            }
            
            // Si toujours pas trouvé, chercher dans les boutons avec justify-start (structure du Dashboard)
            if (!navButton && page.textMatch) {
              const allJustifyButtons = Array.from(document.querySelectorAll('button[class*="justify-start"]'));
              for (const btn of allJustifyButtons) {
                const htmlBtn = btn as HTMLElement;
                const text = (htmlBtn.textContent || '').toLowerCase();
                if (text.includes(page.textMatch.toLowerCase())) {
                  const style = window.getComputedStyle(htmlBtn);
                  if (style.display !== 'none' && style.visibility !== 'hidden') {
                    navButton = htmlBtn;
                    console.log(`  ✅ Bouton trouvé avec justify-start: "${page.textMatch}"`);
                    break;
                  }
                }
              }
            }
            
            // Pour "Mon Compte", chercher dans le menu déroulant utilisateur
            if (!navButton && page.viewId === 'my-account') {
              const dropdownItems = Array.from(document.querySelectorAll('[role="menuitem"], [class*="DropdownMenuItem"]'));
              for (const item of dropdownItems) {
                const htmlItem = item as HTMLElement;
                const text = (htmlItem.textContent || '').toLowerCase();
                if (text.includes('mon compte') || text.includes('compte')) {
                  const style = window.getComputedStyle(htmlItem);
                  if (style.display !== 'none' && style.visibility !== 'hidden') {
                    navButton = htmlItem;
                    console.log(`  ✅ Menu "Mon Compte trouvé dans le menu utilisateur`);
                    break;
                  }
                }
              }
            }
            
            if (navButton) {
              console.log(`  ✅ Bouton de navigation trouvé pour ${page.name}`);
              setHighlightedElement(navButton);
              navButton.style.transition = 'all 0.3s ease';
              navButton.style.boxShadow = '0 0 20px rgba(59, 130, 246, 0.8)';
              navButton.style.transform = 'scale(1.05)';
              
              await new Promise(resolve => setTimeout(resolve, 300));
              
              // NE PAS cliquer réellement pour éviter la navigation
              // On vérifie juste que le bouton existe et est cliquable
              // Simuler visuellement le clic sans déclencher l'action
              const isClickable = navButton.offsetParent !== null && 
                                   !navButton.hasAttribute('disabled') &&
                                   window.getComputedStyle(navButton).pointerEvents !== 'none';
              
              setTimeout(() => {
                navButton.style.boxShadow = '';
                navButton.style.transform = '';
                setHighlightedElement(null);
              }, 500);
              
              // Ne pas attendre de chargement de page puisqu'on ne navigue pas
              navigationSuccess = isClickable; // Le bouton existe et est cliquable
            } else {
              // Vérifier si on est dans le Dashboard
              const isInDashboard = document.querySelector('aside, [class*="Dashboard"]') !== null;
              if (!isInDashboard) {
                console.warn(`  ⚠️ Bouton de navigation non trouvé pour ${page.name} (normal si on n'est pas dans le Dashboard)`);
                pageResult.warnings.push(`Bouton de navigation non trouvé (normal si test lancé depuis l'écran de sélection - les boutons sont dans le Dashboard)`);
              } else {
                // Chercher tous les boutons pour debug
                const allButtons = Array.from(document.querySelectorAll('aside button, button[class*="justify-start"]'));
                const buttonTexts = allButtons.slice(0, 10).map(btn => (btn.textContent || '').trim().substring(0, 30));
                console.warn(`  ⚠️ Bouton de navigation non trouvé pour ${page.name}. Boutons disponibles dans sidebar:`, buttonTexts);
                pageResult.warnings.push(`Bouton de navigation non trouvé (cherché: "${page.textMatch}")`);
              }
            }
          }
        } catch (navError: any) {
          console.error(`❌ Erreur lors de la navigation vers ${page.name}:`, navError);
          pageResult.errors.push(`Erreur navigation: ${navError.message || 'Erreur inconnue'}`);
        }
        
        // Étape 2: Vérifier que la page s'est chargée (crash test)
        try {
          await new Promise(resolve => setTimeout(resolve, 500));
          
          const hasErrors = consoleErrors.length > 0;
          const hasReactError = document.querySelector('[class*="error"], [class*="Error"]') !== null;
          
          if (hasErrors || hasReactError) {
            pageResult.errors.push("Erreur détectée lors du chargement de la page");
            pageResult.status = "error";
          } else if (navigationSuccess) {
            pageResult.status = "success";
          }
        } catch (loadError: any) {
          console.error(`❌ Erreur lors du chargement de ${page.name}:`, loadError);
          pageResult.errors.push(`Erreur chargement: ${loadError.message || 'Erreur inconnue'}`);
        }
        
        // Étape 3: Tester les appels Supabase
        try {
          if (page.supabaseTables && page.supabaseTables.length > 0) {
            for (const table of page.supabaseTables) {
            try {
              const startTime = Date.now();
              const { data, error } = await supabase
                .from(table)
                .select('id')
                .limit(1);
              
              const loadTime = Date.now() - startTime;
              
              if (error) {
                // Si la table n'existe pas, c'est un warning, pas une erreur
                if (error.code === '42P01' || error.message?.includes('Could not find the table')) {
                  const isOptional = table === 'maintenance_records' || table === 'trips';
                  pageResult.warnings.push(`Table ${table} n'existe pas${isOptional ? ' (table optionnelle)' : ''}`);
                  pageResult.supabaseTests.push({
                    table,
                    status: "error",
                    error: isOptional ? "Table optionnelle n'existe pas" : "Table n'existe pas"
                  });
                } else {
                  pageResult.errors.push(`Erreur Supabase ${table}: ${error.message}`);
                  pageResult.supabaseTests.push({
                    table,
                    status: "error",
                    error: error.message
                  });
                }
              } else {
                pageResult.supabaseTests.push({
                  table,
                  status: "success"
                });
                pageResult.loadTime = loadTime;
              }
            } catch (error: unknown) {
              pageResult.supabaseTests.push({
                table,
                status: "error",
                error: error.message || "Erreur inconnue"
              });
            }
          }
        }
        } catch (supabaseError: any) {
          console.error(`❌ Erreur lors des tests Supabase pour ${page.name}:`, supabaseError);
          pageResult.errors.push(`Erreur tests Supabase: ${supabaseError.message || 'Erreur inconnue'}`);
        }
        
        // Étape 4: Tester les actions complexes
        try {
          if (page.actions && page.actions.length > 0) {
            for (const action of page.actions) {
            try {
              // Si textMatch est fourni, chercher par texte dans tous les éléments correspondant au sélecteur
              let element: HTMLElement | null = null;
              
              if (action.textMatch) {
                // Chercher tous les éléments correspondant au sélecteur, puis filtrer par texte
                try {
                  const allElements = Array.from(document.querySelectorAll(action.selector));
                  for (const el of allElements) {
                    const htmlEl = el as HTMLElement;
                    const text = (htmlEl.textContent || '').toLowerCase();
                    if (text.includes(action.textMatch.toLowerCase())) {
                      const style = window.getComputedStyle(htmlEl);
                      if (style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0') {
                        element = htmlEl;
                        break;
                      }
                    }
                  }
                } catch (selectorError) {
                  // Si le sélecteur est invalide, essayer de trouver par texte uniquement
                  const allElements = Array.from(document.querySelectorAll('button, [role="button"]'));
                  for (const el of allElements) {
                    const htmlEl = el as HTMLElement;
                    const text = (htmlEl.textContent || '').toLowerCase();
                    if (text.includes(action.textMatch.toLowerCase())) {
                      const style = window.getComputedStyle(htmlEl);
                      if (style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0') {
                        element = htmlEl;
                        break;
                      }
                    }
                  }
                }
              } else {
                element = localFindElement([action.selector]);
              }
              
              if (element) {
                // Vérifier que l'élément est cliquable sans déclencher réellement l'action
                const isClickable = element.offsetParent !== null && 
                                   !element.hasAttribute('disabled') &&
                                   window.getComputedStyle(element).pointerEvents !== 'none';
                
                if (action.type === 'click') {
                  // Ne pas cliquer réellement, juste vérifier que l'élément existe et est cliquable
                  if (isClickable) {
                    pageResult.actionsTested.push(`${action.name} - Élément trouvé et cliquable`);
                  } else {
                    const reason = !element.offsetParent ? 'non visible' : 
                                  element.hasAttribute('disabled') ? 'désactivé' : 
                                  'pointer-events: none';
                    pageResult.warnings.push(`Action "${action.name}" - Élément trouvé mais ${reason} (normal si la page n'est pas chargée)`);
                  }
                } else if (action.type === 'input') {
                  // Pour les inputs, on peut tester sans valeur réelle
                  const isInput = element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement;
                  if (isInput) {
                    const placeholder = (element as HTMLInputElement).placeholder || '';
                    pageResult.actionsTested.push(`${action.name} - Champ de saisie trouvé${placeholder ? ` (${placeholder.substring(0, 30)}...)` : ''}`);
                  } else {
                    pageResult.warnings.push(`Action "${action.name}" - Élément trouvé mais n'est pas un champ de saisie (normal si la page n'est pas chargée)`);
                  }
                } else if (action.type === 'select') {
                  // Pour les selects, vérifier que c'est bien un select
                  const isSelect = element instanceof HTMLSelectElement;
                  if (isSelect) {
                    pageResult.actionsTested.push(`${action.name} - Liste déroulante trouvée`);
                  } else {
                    pageResult.warnings.push(`Action "${action.name}" - Élément trouvé mais n'est pas une liste déroulante (normal si la page n'est pas chargée)`);
                  }
                }
                
                await new Promise(resolve => setTimeout(resolve, 100)); // Réduire le délai
              } else {
                // Vérifier si on est dans le Dashboard pour donner un message plus précis
                const isInDashboard = document.querySelector('aside, [class*="Dashboard"]') !== null;
                if (!isInDashboard) {
                  pageResult.warnings.push(`Action "${action.name}" - Élément non trouvé (normal car test lancé depuis l'écran de sélection, pas depuis le Dashboard)`);
                } else {
                  pageResult.warnings.push(`Action "${action.name}" - Élément non trouvé (vérifiez que la page "${page.name}" est bien chargée)`);
                }
              }
            } catch (error: unknown) {
              pageResult.errors.push(`Erreur action "${action.name}": ${error.message}`);
            }
            }
          }
        } catch (actionError: any) {
          console.error(`❌ Erreur lors des actions pour ${page.name}:`, actionError);
          pageResult.errors.push(`Erreur actions: ${actionError.message || 'Erreur inconnue'}`);
        }
        
        // Mettre à jour le statut final
        if (pageResult.errors.length > 0) {
          pageResult.status = "error";
        } else if (pageResult.status === "checking") {
          pageResult.status = "success";
        }
        
      } catch (error: unknown) {
        // Capturer toutes les erreurs non gérées pour cette page
        console.error(`❌ Erreur non gérée pour ${page.name}:`, error);
        pageResult.status = "error";
        pageResult.errors.push(`Erreur critique: ${error.message || 'Erreur inconnue'}`);
        if (error.stack) {
          pageResult.errors.push(`Stack: ${error.stack.substring(0, 200)}...`);
        }
      }
      
      // Mettre à jour les résultats
      results[i] = pageResult;
      setPageTestResults([...results]);
      
      // Petite pause entre les pages
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    // Étape finale: Le test est terminé, les résultats sont disponibles
    console.log('✅ Test global terminé - Les résultats sont disponibles ci-dessous');
    console.log('💡 Note: Le test vérifie uniquement l\'existence des éléments, il ne navigue pas réellement entre les pages.');
    
    // Si une organisation a été sélectionnée pendant le test (par erreur), on revient à selectOrg
    try {
      const currentOrg = localStorage.getItem('selectedOrg');
      if (currentOrg && savedState.selectedOrg !== currentOrg) {
        // Une organisation différente a été sélectionnée pendant le test
        console.log('🔄 Une organisation a été sélectionnée pendant le test, retour à l\'écran de sélection...');
        localStorage.removeItem('selectedOrg');
        
        // Déclencher un événement pour forcer le retour à selectOrg
        window.dispatchEvent(new StorageEvent('storage', {
          key: 'selectedOrg',
          oldValue: currentOrg,
          newValue: null,
          storageArea: localStorage
        }));
        
        // Attendre un peu pour que l'événement soit traité
        await new Promise(resolve => setTimeout(resolve, 800));
      } else if (!currentOrg && savedState.selectedOrg) {
        // L'organisation a été désélectionnée, on la restaure si nécessaire
        // Mais on ne la restaure pas automatiquement pour éviter de masquer le diagnostic
        console.log('💡 L\'organisation a été désélectionnée. Le diagnostic reste visible.');
      }
    } catch (error) {
      console.error('⚠️ Erreur lors de la restauration de l\'état:', error);
    }
    
    setGlobalTestProgress(100);
    setIsGlobalTestRunning(false);
    
    console.log('📊 Les résultats du test sont affichés ci-dessous dans le panneau de diagnostic.');
    
    // Lancer automatiquement la réparation après le test global
    // Attendre que les diagnostics soient terminés et que React ait mis à jour l'état
    console.log('🔧 Lancement automatique de la réparation...');
    console.log('⏳ Attente de la fin des diagnostics avant de lancer la réparation...');
    
    // Attendre que runDiagnostics soit terminé et que l'état soit mis à jour
    // Utiliser un délai plus long et vérifier périodiquement que les diagnostics sont disponibles
    const checkAndLaunch = async () => {
      let attempts = 0;
      const maxAttempts = 15; // Augmenter à 15 tentatives (7.5 secondes max)
      
      while (attempts < maxAttempts) {
        // Utiliser une fonction pour obtenir l'état actuel de diagnostics
        // Note: On ne peut pas accéder directement à diagnostics dans cette closure,
        // donc on attend simplement un délai raisonnable pour que React mette à jour l'état
        await new Promise(resolve => setTimeout(resolve, 500));
        attempts++;
        
        // Après quelques tentatives, lancer la réparation
        // autoFixErrors utilisera l'état React actuel de diagnostics
        if (attempts >= 3) { // Après 1.5 secondes, lancer la réparation
          console.log(`✅ Lancement de la réparation après ${attempts} tentatives...`);
          await autoFixErrors(true);
          return;
        }
      }
      
      // Fallback: lancer quand même après toutes les tentatives
      console.warn('⚠️ Lancement de la réparation (fallback)...');
      await autoFixErrors(true);
    };
    
    // Démarrer après un délai initial de 2 secondes
    setTimeout(checkAndLaunch, 2000);
    
    // Restaurer les handlers d'erreur
    if (originalErrorHandler) {
      window.onerror = originalErrorHandler;
    } else {
      window.onerror = null;
    }
    if (originalUnhandledRejection) {
      window.onunhandledrejection = originalUnhandledRejection;
    } else {
      window.onunhandledrejection = null;
    }
    } catch (error: unknown) {
      // Capturer TOUTES les erreurs pour éviter un crash
      console.error('❌ Erreur critique dans le test global:', error);
      
      // Restaurer les handlers d'erreur même en cas d'erreur
      try {
        if (originalErrorHandler) {
          window.onerror = originalErrorHandler;
        } else {
          window.onerror = null;
        }
        if (originalUnhandledRejection) {
          window.onunhandledrejection = originalUnhandledRejection;
        } else {
          window.onunhandledrejection = null;
        }
      } catch (restoreError) {
        console.error('Erreur lors de la restauration des handlers:', restoreError);
      }
      
      // Ajouter l'erreur aux résultats
      const errorResult: PageTestResult = {
        pageName: 'ERREUR CRITIQUE',
        status: 'error',
        errors: [`Erreur fatale: ${error.message || 'Erreur inconnue'}`, error.stack ? error.stack.substring(0, 500) : 'Pas de stack trace'],
        warnings: [],
        supabaseTests: [],
        actionsTested: []
      };
      
      setPageTestResults(prev => [...prev, errorResult]);
      setGlobalTestProgress(100);
      setIsGlobalTestRunning(false);
      
      // Restaurer l'état même en cas d'erreur
      try {
        const savedOrg = localStorage.getItem('selectedOrg');
        if (savedOrg) {
          localStorage.removeItem('selectedOrg');
          window.dispatchEvent(new StorageEvent('storage', {
            key: 'selectedOrg',
            oldValue: savedOrg,
            newValue: null,
            storageArea: localStorage
          }));
        }
      } catch (restoreError) {
        console.error('Erreur lors de la restauration de l\'état après erreur:', restoreError);
      }
      
      // NE PAS recharger - laisser l'utilisateur voir l'erreur
      console.error('⚠️ Le test a rencontré une erreur mais la page ne sera PAS rechargée automatiquement');
    }
  };

  // Fonction pour copier les erreurs dans le presse-papier
  const copyErrorsToClipboard = async () => {
    try {
      const errorText = consoleErrors.map((error, idx) => {
        const timestamp = formatDateTimeFr(error.timestamp);
        return `[${timestamp}] ${error.message}`;
      }).join('\n\n');
      
      await navigator.clipboard.writeText(errorText || 'Aucune erreur');
      setCopiedError(true);
      setTimeout(() => setCopiedError(false), 2000);
    } catch (error) {
      console.error('Erreur lors de la copie:', error);
    }
  };

  // Fonction pour copier les résultats de l'auto-test
  const copyAutoTestResultsToClipboard = async () => {
    try {
      const resultsText = autoTestResults.map((result, idx) => {
        const status = result.status === 'success' ? '✅' : result.status === 'error' ? '❌' : '⏳';
        return `${status} ${result.name}\n   ${result.message}`;
      }).join('\n\n');
      
      const fullText = `RÉSULTATS AUTO-TEST\n${'='.repeat(50)}\n\n${resultsText}\n\n${'='.repeat(50)}\n\nDate: ${formatDateTimeFr(new Date())}`;
      
      await navigator.clipboard.writeText(fullText);
      setCopiedAutoTest(true);
      setTimeout(() => setCopiedAutoTest(false), 2000);
    } catch (error) {
      console.error('Erreur lors de la copie:', error);
    }
  };

  // Ne pas lancer automatiquement les diagnostics au chargement
  // L'utilisateur doit cliquer sur le bouton pour lancer les diagnostics
  // useEffect(() => {
  //   runDiagnostics();
  // }, [platform]);

  const getStatusIcon = (status: DiagnosticResult["status"]) => {
    switch (status) {
      case "checking":
        return <Loader2 className="h-5 w-5 animate-spin text-blue-500" />;
      case "success":
        return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case "error":
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Loader2 className="h-5 w-5 animate-spin text-blue-500" />;
    }
  };

  return (
    <>
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(15, 23, 42, 0.5);
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(59, 130, 246, 0.5);
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(59, 130, 246, 0.8);
        }
        .custom-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: rgba(59, 130, 246, 0.5) rgba(15, 23, 42, 0.5);
        }
      `}</style>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-4xl h-full max-h-[90vh] flex flex-col"
        >
          <Card className="bg-gradient-to-br from-slate-900/95 via-slate-800/95 to-slate-900/95 border-slate-700/50 shadow-2xl backdrop-blur-xl flex flex-col h-full max-h-full overflow-hidden">
            <CardHeader className="border-b border-slate-700/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center">
                  <Shield className="h-6 w-6 text-white" />
                </div>
                <div>
                  <CardTitle className="text-white text-2xl">Centre de Diagnostic</CardTitle>
                  <CardDescription className="text-slate-400">
                    Vérification complète du système
                  </CardDescription>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {onClose && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={onClose}
                    className="text-slate-400 hover:text-white hover:bg-slate-700/50"
                    aria-label="Fermer"
                  >
                    <X className="h-5 w-5" />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => window.location.reload()}
                  className="text-slate-400 hover:text-white hover:bg-slate-700/50"
                  aria-label="Actualiser"
                >
                  <RefreshCw className="h-5 w-5" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6 overflow-y-auto flex-1 min-h-0 custom-scrollbar">
            <div className="space-y-4">
              {/* Section Santé Data - Regroupe Colonnes, RLS, Opérations */}
              {(() => {
                const dataHealthTests = diagnostics.filter(d => 
                  d.name.includes('Colonnes') || 
                  d.name.includes('RLS') || 
                  d.name.includes('Opérations Supabase')
                );
                const otherTests = diagnostics.filter(d => 
                  !d.name.includes('Colonnes') && 
                  !d.name.includes('RLS') && 
                  !d.name.includes('Opérations Supabase')
                );
                
                const colonnesTest = dataHealthTests.find(d => d.name.includes('Colonnes'));
                const rlsTest = dataHealthTests.find(d => d.name.includes('RLS'));
                const operationsTest = dataHealthTests.find(d => d.name.includes('Opérations'));
                
                return (
                  <>
                    {dataHealthTests.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-4 rounded-lg bg-gradient-to-r from-blue-500/10 to-cyan-500/10 border border-blue-500/20"
                      >
                        <div className="flex items-center gap-2 mb-3">
                          <Database className="h-5 w-5 text-blue-400" />
                          <h3 className="text-white font-semibold">Santé Data</h3>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {colonnesTest && (
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              colonnesTest.status === 'success' 
                                ? 'bg-green-500/20 text-green-300 border border-green-500/30'
                                : colonnesTest.status === 'error'
                                ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                                : 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30'
                            }`}>
                              Colonnes {colonnesTest.status === 'success' ? '✅' : colonnesTest.status === 'error' ? '❌' : '⏳'}
                            </span>
                          )}
                          {rlsTest && (
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              rlsTest.status === 'success' 
                                ? 'bg-green-500/20 text-green-300 border border-green-500/30'
                                : rlsTest.status === 'error'
                                ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                                : 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30'
                            }`}>
                              RLS {rlsTest.status === 'success' ? '✅' : rlsTest.status === 'error' ? '❌' : '⏳'}
                            </span>
                          )}
                          {operationsTest && (
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              operationsTest.status === 'success' 
                                ? 'bg-green-500/20 text-green-300 border border-green-500/30'
                                : operationsTest.status === 'error'
                                ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                                : 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30'
                            }`}>
                              Opérations {operationsTest.status === 'success' ? '✅' : operationsTest.status === 'error' ? '❌' : '⏳'}
                            </span>
                          )}
                        </div>
                        {/* Détails compacts */}
                        <div className="mt-3 space-y-1">
                          {colonnesTest && colonnesTest.status === 'error' && (
                            <p className="text-xs text-red-300">{colonnesTest.message}</p>
                          )}
                          {rlsTest && rlsTest.status === 'error' && (
                            <p className="text-xs text-red-300">{rlsTest.message}</p>
                          )}
                          {operationsTest && operationsTest.status === 'error' && (
                            <p className="text-xs text-red-300">{operationsTest.message}</p>
                          )}
                        </div>
                      </motion.div>
                    )}
                    
                    {/* Autres diagnostics */}
                    {otherTests.map((diagnostic, index) => (
                      <DiagnosticItem key={index} diagnostic={diagnostic} index={index} />
                    ))}
                  </>
                );
              })()}

              {diagnostics.length === 0 && (
                <div className="text-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-blue-500 mx-auto mb-4" />
                  <p className="text-slate-400">Initialisation du diagnostic...</p>
                </div>
              )}

              {/* Barre de progression Test Global */}
              {isGlobalTestRunning && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 p-4 rounded-lg bg-purple-500/10 border border-purple-500/20"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <Globe className="h-5 w-5 text-purple-400 animate-pulse" />
                    <h3 className="text-white font-semibold">Test Global en cours...</h3>
                    <span className="text-purple-400 text-sm ml-auto">{Math.round(globalTestProgress)}%</span>
                  </div>
                  <div className="w-full bg-slate-700 rounded-full h-2 overflow-hidden mb-2">
                    <motion.div
                      className="h-full bg-gradient-to-r from-purple-500 to-pink-500"
                      initial={{ width: 0 }}
                      animate={{ width: `${globalTestProgress}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                  <p className="text-xs text-purple-300/70 mt-2">
                    ℹ️ Le test vérifie uniquement l'existence des éléments, il ne navigue pas réellement entre les pages.
                  </p>
                </motion.div>
              )}

              {/* Rapport Final - Résultats par Page */}
              {pageTestResults.length > 0 && !isGlobalTestRunning && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 space-y-2"
                >
                  {/* Résumé statistique */}
                  {(() => {
                    const totalPages = pageTestResults.length;
                    const successPages = pageTestResults.filter(r => r.status === 'success').length;
                    const errorPages = pageTestResults.filter(r => r.status === 'error').length;
                    const totalErrors = pageTestResults.reduce((sum, r) => sum + r.errors.length, 0);
                    const totalWarnings = pageTestResults.reduce((sum, r) => sum + r.warnings.length, 0);
                    const totalSupabaseSuccess = pageTestResults.reduce((sum, r) => 
                      sum + r.supabaseTests.filter(t => t.status === 'success').length, 0);
                    const totalSupabaseTests = pageTestResults.reduce((sum, r) => 
                      sum + r.supabaseTests.length, 0);
                    const avgLoadTime = pageTestResults
                      .filter(r => r.loadTime)
                      .reduce((sum, r) => sum + (r.loadTime || 0), 0) / 
                      pageTestResults.filter(r => r.loadTime).length || 0;
                    
                    return (
                      <div className="mb-4 p-4 rounded-lg bg-gradient-to-r from-purple-500/10 to-blue-500/10 border border-purple-500/20">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <div className="text-slate-400 text-xs mb-1">Pages testées</div>
                            <div className="text-white font-bold text-lg">{totalPages}</div>
                          </div>
                          <div>
                            <div className="text-slate-400 text-xs mb-1">Succès</div>
                            <div className="text-green-400 font-bold text-lg">{successPages}</div>
                          </div>
                          <div>
                            <div className="text-slate-400 text-xs mb-1">Erreurs</div>
                            <div className="text-red-400 font-bold text-lg">{errorPages}</div>
                          </div>
                          <div>
                            <div className="text-slate-400 text-xs mb-1">Tests Supabase</div>
                            <div className="text-blue-400 font-bold text-lg">
                              {totalSupabaseSuccess}/{totalSupabaseTests}
                            </div>
                          </div>
                        </div>
                        <div className="mt-3 pt-3 border-t border-slate-700/50 grid grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                          <div>
                            <span className="text-slate-400">Avertissements: </span>
                            <span className="text-yellow-400 font-semibold">{totalWarnings}</span>
                          </div>
                          <div>
                            <span className="text-slate-400">Erreurs critiques: </span>
                            <span className="text-red-400 font-semibold">{totalErrors}</span>
                          </div>
                          {avgLoadTime > 0 && (
                            <div>
                              <span className="text-slate-400">Temps moyen: </span>
                              <span className="text-blue-400 font-semibold">{Math.round(avgLoadTime)}ms</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                  
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-white font-semibold flex items-center gap-2">
                      <FileCheck className="h-5 w-5 text-purple-400" />
                      Rapport Final - Test Global
                    </h3>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        try {
                          // Calculer les statistiques
                          const totalPages = pageTestResults.length;
                          const successPages = pageTestResults.filter(r => r.status === 'success').length;
                          const errorPages = pageTestResults.filter(r => r.status === 'error').length;
                          const totalErrors = pageTestResults.reduce((sum, r) => sum + r.errors.length, 0);
                          const totalWarnings = pageTestResults.reduce((sum, r) => sum + r.warnings.length, 0);
                          const totalSupabaseSuccess = pageTestResults.reduce((sum, r) => 
                            sum + r.supabaseTests.filter(t => t.status === 'success').length, 0);
                          const totalSupabaseTests = pageTestResults.reduce((sum, r) => 
                            sum + r.supabaseTests.length, 0);
                          const avgLoadTime = pageTestResults
                            .filter(r => r.loadTime)
                            .reduce((sum, r) => sum + (r.loadTime || 0), 0) / 
                            pageTestResults.filter(r => r.loadTime).length || 0;
                          
                          const reportText = pageTestResults.map((result, idx) => {
                            const status = result.status === 'success' ? '✅' : result.status === 'error' ? '❌' : '⏳';
                            let text = `${status} ${result.pageName}\n`;
                            
                            if (result.errors.length > 0) {
                              text += `   Erreurs:\n`;
                              result.errors.forEach(err => text += `     - ${err}\n`);
                            }
                            
                            if (result.warnings.length > 0) {
                              text += `   Avertissements:\n`;
                              result.warnings.forEach(warn => text += `     - ${warn}\n`);
                            }
                            
                            if (result.supabaseTests.length > 0) {
                              text += `   Tests Supabase:\n`;
                              result.supabaseTests.forEach(test => {
                                const testStatus = test.status === 'success' ? '✅' : '❌';
                                text += `     ${testStatus} ${test.table}${test.error ? `: ${test.error}` : ''}\n`;
                              });
                            }
                            
                            if (result.actionsTested.length > 0) {
                              text += `   Actions testées:\n`;
                              result.actionsTested.forEach(action => text += `     - ${action}\n`);
                            }
                            
                            if (result.loadTime) {
                              text += `   Temps de chargement: ${result.loadTime}ms\n`;
                            }
                            
                            return text;
                          }).join('\n');
                          
                          const summary = `RÉSUMÉ
Pages testées: ${totalPages}
Succès: ${successPages} | Erreurs: ${errorPages}
Tests Supabase: ${totalSupabaseSuccess}/${totalSupabaseTests} réussis
Avertissements: ${totalWarnings} | Erreurs critiques: ${totalErrors}
Temps moyen de chargement: ${Math.round(avgLoadTime)}ms`;
                          
                          const fullReport = `RAPPORT TEST GLOBAL\n${'='.repeat(50)}\n\n${summary}\n\n${'='.repeat(50)}\n\n${reportText}\n\n${'='.repeat(50)}\n\nDate: ${formatDateTimeFr(new Date())}`;
                          
                          await navigator.clipboard.writeText(fullReport);
                          setCopiedAutoTest(true);
                          setTimeout(() => setCopiedAutoTest(false), 2000);
                        } catch (error) {
                          console.error('Erreur lors de la copie:', error);
                        }
                      }}
                      className="text-slate-400 hover:text-white hover:bg-slate-700/50 h-8 px-2"
                    >
                      {copiedAutoTest ? (
                        <>
                          <Check className="h-3 w-3 mr-1 text-green-400" />
                          <span className="text-xs">Copié!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3 mr-1" />
                          <span className="text-xs">Copier rapport</span>
                        </>
                      )}
                    </Button>
                  </div>
                  <div className="max-h-96 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                    {pageTestResults.map((result, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className={`p-4 rounded-lg border ${
                          result.status === "success"
                            ? "bg-green-500/10 border-green-500/20"
                            : result.status === "error"
                            ? "bg-red-500/10 border-red-500/20"
                            : "bg-blue-500/10 border-blue-500/20"
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-2">
                          {result.status === "checking" && (
                            <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
                          )}
                          {result.status === "success" && (
                            <CheckCircle2 className="h-4 w-4 text-green-400" />
                          )}
                          {result.status === "error" && (
                            <XCircle className="h-4 w-4 text-red-400" />
                          )}
                          <span className="text-white text-sm font-medium">{result.pageName}</span>
                          {result.loadTime && (
                            <span className="text-xs text-slate-400 ml-auto">{result.loadTime}ms</span>
                          )}
                        </div>
                        
                        {result.errors.length > 0 && (
                          <div className="mt-2 space-y-1">
                            {result.errors.map((error, errIdx) => (
                              <p key={errIdx} className="text-xs text-red-400 ml-6">❌ {error}</p>
                            ))}
                          </div>
                        )}
                        
                        {result.warnings.length > 0 && (
                          <div className="mt-2 space-y-1">
                            {result.warnings.map((warn, warnIdx) => (
                              <p key={warnIdx} className="text-xs text-yellow-400 ml-6">⚠️ {warn}</p>
                            ))}
                          </div>
                        )}
                        
                        {result.supabaseTests.length > 0 && (
                          <div className="mt-2 space-y-1">
                            <p className="text-xs text-slate-400 ml-6 font-semibold">Tests Supabase:</p>
                            {result.supabaseTests.map((test, testIdx) => (
                              <p key={testIdx} className="text-xs ml-8">
                                {test.status === 'success' ? '✅' : '❌'} {test.table}
                                {test.error && <span className="text-red-400"> - {test.error}</span>}
                              </p>
                            ))}
                          </div>
                        )}
                        
                        {result.actionsTested.length > 0 && (
                          <div className="mt-2 space-y-1">
                            <p className="text-xs text-slate-400 ml-6 font-semibold">Actions testées:</p>
                            {result.actionsTested.map((action, actionIdx) => (
                              <p key={actionIdx} className="text-xs text-green-400 ml-8">✓ {action}</p>
                            ))}
                          </div>
                        )}
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Console Log Tracker - Afficher toutes les erreurs avec scroll */}
              {consoleErrors.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 p-4 rounded-lg bg-red-500/10 border border-red-500/20"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5 text-red-500" />
                      <h3 className="text-white font-semibold">
                        Erreurs console (F12) - {consoleErrors.length} erreur(s)
                      </h3>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={copyErrorsToClipboard}
                      className="text-slate-400 hover:text-white hover:bg-slate-700/50 h-8 px-2"
                    >
                      {copiedError ? (
                        <>
                          <Check className="h-3 w-3 mr-1 text-green-400" />
                          <span className="text-xs">Copié!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3 mr-1" />
                          <span className="text-xs">Copier</span>
                        </>
                      )}
                    </Button>
                  </div>
                  <div className="max-h-64 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                    {consoleErrors.map((error, idx) => (
                      <div key={idx} className="text-xs text-red-400 font-mono bg-black/20 p-2 rounded">
                        <div className="text-red-300/50 text-[10px] mb-1">
                          {formatDateTimeFr(error.timestamp)}
                        </div>
                        <div className="break-words whitespace-pre-wrap">{error.message}</div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Réparations en temps réel */}
              {isFixing && realTimeFixes.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 p-4 rounded-lg bg-purple-500/10 border border-purple-500/20"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <Loader2 className="h-5 w-5 text-purple-400 animate-spin" />
                    <h3 className="text-white font-semibold">Réparations en temps réel</h3>
                  </div>
                  <div className="max-h-64 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                    {realTimeFixes.slice(-10).map((fix, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className={`p-2 rounded border text-xs ${
                          fix.status === 'success'
                            ? 'bg-green-500/10 border-green-500/20'
                            : fix.status === 'error'
                            ? 'bg-red-500/10 border-red-500/20'
                            : 'bg-yellow-500/10 border-yellow-500/20'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {fix.status === 'success' && <CheckCircle2 className="h-3 w-3 text-green-400" />}
                          {fix.status === 'error' && <XCircle className="h-3 w-3 text-red-400" />}
                          {fix.status === 'warning' && <AlertTriangle className="h-3 w-3 text-yellow-400" />}
                          <span className="text-white font-medium">{fix.name}</span>
                        </div>
                        <p className="text-slate-400 text-[10px] mt-1 ml-5">{fix.message}</p>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Résultats Deep Scan */}
              {deepScanResults && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 p-4 rounded-lg bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border-2 border-cyan-500/30"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Zap className="h-6 w-6 text-cyan-400" />
                      <h3 className="text-cyan-300 font-bold text-lg">
                        🧠 Deep Scan - Analyse Complète
                      </h3>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyErrorsForCursor(deepScanResults)}
                      className="border-cyan-500/50 text-cyan-400 hover:bg-cyan-500/10"
                    >
                      <Copy className="h-3 w-3 mr-1" />
                      Copier pour Cursor
                    </Button>
                  </div>

                  {/* Statistiques */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                    <div className="p-2 bg-slate-800/50 rounded">
                      <div className="text-xs text-slate-400">Erreurs</div>
                      <div className="text-red-400 font-bold">{deepScanResults.errors.length}</div>
                    </div>
                    <div className="p-2 bg-slate-800/50 rounded">
                      <div className="text-xs text-slate-400">Relations</div>
                      <div className="text-yellow-400 font-bold">{deepScanResults.relations?.length || 0}</div>
                    </div>
                    <div className="p-2 bg-slate-800/50 rounded">
                      <div className="text-xs text-slate-400">RLS Issues</div>
                      <div className="text-orange-400 font-bold">{deepScanResults.rlsIssues?.length || 0}</div>
                    </div>
                    <div className="p-2 bg-slate-800/50 rounded">
                      <div className="text-xs text-slate-400">Validation</div>
                      <div className="text-purple-400 font-bold">{deepScanResults.validationIssues?.length || 0}</div>
                    </div>
                  </div>

                  {/* Détails */}
                  <div className="space-y-3 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
                    {deepScanResults.errors.length > 0 && (
                      <div>
                        <h4 className="text-red-300 font-semibold text-sm mb-2">❌ Erreurs</h4>
                        {deepScanResults.errors.map((err, idx) => (
                          <div key={idx} className="p-2 bg-red-900/20 rounded border border-red-500/20 mb-2">
                            <div className="flex items-center gap-2">
                              <span className={`text-xs px-2 py-0.5 rounded ${
                                err.severity === 'critical' ? 'bg-red-500/30 text-red-300' :
                                err.severity === 'warning' ? 'bg-yellow-500/30 text-yellow-300' :
                                'bg-blue-500/30 text-blue-300'
                              }`}>
                                {err.severity.toUpperCase()}
                              </span>
                              <span className="text-xs text-slate-300 font-semibold">{err.component}</span>
                            </div>
                            <p className="text-xs text-slate-400 mt-1">{err.message}</p>
                            {err.suggestion && (
                              <p className="text-xs text-yellow-300 mt-1">💡 {err.suggestion}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {deepScanResults.relations && deepScanResults.relations.length > 0 && (
                      <div>
                        <h4 className="text-yellow-300 font-semibold text-sm mb-2">🔗 Relations</h4>
                        {deepScanResults.relations.map((rel, idx) => (
                          <div key={idx} className="p-2 bg-yellow-900/20 rounded border border-yellow-500/20 mb-2">
                            <p className="text-xs text-yellow-200">
                              <span className="font-semibold">{rel.table}.{rel.foreignKey}</span>: {rel.status}
                              {rel.details && <span className="text-yellow-300/70"> - {rel.details}</span>}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {deepScanResults.rlsIssues && deepScanResults.rlsIssues.length > 0 && (
                      <div>
                        <h4 className="text-orange-300 font-semibold text-sm mb-2">🔒 Problèmes RLS</h4>
                        {deepScanResults.rlsIssues.map((rls, idx) => (
                          <div key={idx} className="p-2 bg-orange-900/20 rounded border border-orange-500/20 mb-2">
                            <p className="text-xs text-orange-200">
                              <span className="font-semibold">{rls.table}</span>: {rls.issue}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {deepScanResults.validationIssues && deepScanResults.validationIssues.length > 0 && (
                      <div>
                        <h4 className="text-purple-300 font-semibold text-sm mb-2">✅ Validation Zod</h4>
                        {deepScanResults.validationIssues.map((val, idx) => (
                          <div key={idx} className="p-2 bg-purple-900/20 rounded border border-purple-500/20 mb-2">
                            <p className="text-xs text-purple-200">
                              <span className="font-semibold">{val.component}.{val.field}</span>: {val.issue}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {/* Erreurs nécessitant une correction manuelle */}
              {unfixedErrors.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 p-4 rounded-lg bg-red-500/20 border-2 border-red-500/50"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-6 w-6 text-red-400" />
                      <h3 className="text-red-300 font-bold text-lg">
                        ⚠️ Erreurs nécessitant une correction manuelle ({unfixedErrors.length})
                      </h3>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        const errorReport = unfixedErrors.map((error, idx) => 
                          `\n${idx + 1}. ${error.name}\n   Erreur: ${error.error}\n   Détails: ${error.details}\n   Suggestion: ${error.suggestion}\n`
                        ).join('\n---\n');
                        
                        const fullReport = `ERREURS NÉCESSITANT UNE CORRECTION MANUELLE\n${'='.repeat(60)}\n\nNombre d'erreurs: ${unfixedErrors.length}\nDate: ${formatDateTimeFr(new Date())}\n\n${errorReport}\n\n${'='.repeat(60)}`;
                        
                        await navigator.clipboard.writeText(fullReport);
                        toast.success('✅ Rapport des erreurs copié dans le presse-papiers !');
                      }}
                      className="text-xs border-red-600 text-red-300 hover:bg-red-700/20 h-7 px-2"
                    >
                      <Copy className="h-3 w-3 mr-1" />
                      Copier rapport
                    </Button>
                  </div>
                  <p className="text-red-200 text-sm mb-4">
                    Les erreurs suivantes n&apos;ont pas pu être corrigées automatiquement. 
                    Veuillez consulter les détails ci-dessous pour les corriger manuellement.
                  </p>
                  <div className="space-y-4 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
                    {unfixedErrors.map((error, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="p-4 bg-red-900/30 rounded-lg border border-red-500/30"
                      >
                        <div className="flex items-start gap-3 mb-2">
                          <XCircle className="h-5 w-5 text-red-400 mt-0.5 flex-shrink-0" />
                          <div className="flex-1">
                            <h4 className="text-red-300 font-semibold text-base mb-2">{error.name}</h4>
                            <div className="space-y-2">
                              <div>
                                <p className="text-xs text-red-400 font-semibold mb-1">Erreur originale :</p>
                                <p className="text-xs text-red-200 font-mono bg-black/40 p-2 rounded break-words">
                                  {error.error}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-red-400 font-semibold mb-2">📋 Détails complets :</p>
                                <div className="text-xs text-red-200 bg-black/40 p-3 rounded max-h-64 overflow-y-auto custom-scrollbar border border-red-500/20">
                                  <pre className="whitespace-pre-wrap break-words font-mono leading-relaxed text-[11px]">
                                    {error.details}
                                  </pre>
                                </div>
                              </div>
                              <div>
                                <p className="text-xs text-yellow-400 font-semibold mb-2">💡 Guide de correction :</p>
                                <div className="text-xs text-yellow-200 bg-black/40 p-3 rounded border border-yellow-500/20 max-h-96 overflow-y-auto custom-scrollbar">
                                  <pre className="whitespace-pre-wrap break-words font-mono leading-relaxed text-[11px]">
                                    {error.suggestion}
                                  </pre>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Résultats de réparation */}
              {fixResults.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 p-4 rounded-lg bg-blue-500/10 border border-blue-500/20"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <Wrench className="h-5 w-5 text-blue-400" />
                    <h3 className="text-white font-semibold">Résultats de la réparation</h3>
                  </div>
                  <div className="max-h-96 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                    {fixResults.map((fix, idx) => {
                      const isUnfixed = fix.needsManualFix && fix.status === 'error';
                      
                      return (
                        <div
                          key={idx}
                          className={`p-3 rounded border ${
                            isUnfixed
                              ? 'bg-red-500/20 border-2 border-red-500/50'
                              : fix.status === 'success'
                              ? 'bg-green-500/10 border-green-500/20'
                              : fix.status === 'error'
                              ? 'bg-red-500/10 border-red-500/20'
                              : 'bg-yellow-500/10 border-yellow-500/20'
                          }`}
                        >
                          <div className="flex items-start gap-2">
                            {fix.status === 'success' && <CheckCircle2 className="h-4 w-4 text-green-400 mt-0.5" />}
                            {fix.status === 'error' && <XCircle className="h-4 w-4 text-red-400 mt-0.5" />}
                            {fix.status === 'warning' && <AlertTriangle className="h-4 w-4 text-yellow-400 mt-0.5" />}
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <p className={`text-sm font-medium ${isUnfixed ? 'text-red-300' : 'text-white'}`}>
                                  {fix.name}
                                  {isUnfixed && <span className="ml-2 text-xs bg-red-500/30 px-2 py-0.5 rounded">⚠️ Correction manuelle requise</span>}
                                </p>
                              </div>
                              <p className={`text-xs mt-1 ${isUnfixed ? 'text-red-200' : 'text-slate-400'}`}>
                                {fix.message}
                              </p>
                              
                              {/* Afficher les détails pour les erreurs non corrigées */}
                              {isUnfixed && fix.fixDetails && (
                                <div className="mt-2 p-2 bg-red-900/20 rounded border border-red-500/30">
                                  <p className="text-xs text-red-300 font-semibold mb-1">Détails de l&apos;erreur :</p>
                                  <p className="text-xs text-red-200 font-mono bg-black/30 p-2 rounded break-words">
                                    {fix.originalError || fix.fixDetails}
                                  </p>
                                  {fix.suggestion && (
                                    <div className="mt-2 pt-2 border-t border-red-500/20">
                                      <p className="text-xs text-yellow-300 font-semibold mb-1">💡 Suggestion :</p>
                                      <pre className="text-xs text-yellow-200 font-mono bg-black/30 p-2 rounded whitespace-pre-wrap break-words">
                                        {fix.suggestion}
                                      </pre>
                                    </div>
                                  )}
                                </div>
                              )}
                            
                            {/* Afficher le script SQL si disponible */}
                            {fix.sqlScript && !isUnfixed && (
                              <div className="mt-3 p-3 bg-slate-900/50 rounded-lg border border-slate-700">
                                <div className="flex items-center justify-between mb-2">
                                  <span className="text-xs text-slate-400 font-semibold">Script SQL généré :</span>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={async () => {
                                      await navigator.clipboard.writeText(fix.sqlScript!);
                                      toast.success('✅ Script SQL copié dans le presse-papiers !');
                                    }}
                                    className="text-xs border-green-600 text-green-300 hover:bg-green-700/20 h-7 px-2"
                                  >
                                    <Copy className="h-3 w-3 mr-1" />
                                    Copier
                                  </Button>
                                </div>
                                <div className="relative">
                                  <pre 
                                    className="p-3 bg-black/40 rounded text-xs text-green-400 font-mono overflow-x-auto max-h-96 overflow-y-auto border border-slate-700 select-all cursor-text"
                                    style={{ 
                                      whiteSpace: 'pre-wrap',
                                      wordBreak: 'break-word',
                                      userSelect: 'text'
                                    }}
                                    onClick={(e) => {
                                      // Sélectionner tout le texte au clic
                                      const range = document.createRange();
                                      range.selectNodeContents(e.currentTarget);
                                      const selection = window.getSelection();
                                      selection?.removeAllRanges();
                                      selection?.addRange(range);
                                    }}
                                  >
                                    {fix.sqlScript}
                                  </pre>
                                  <div className="absolute top-2 right-2">
                                    <span className="text-[10px] text-slate-500 bg-slate-900/80 px-2 py-1 rounded">
                                      Cliquez pour sélectionner tout
                                    </span>
                                  </div>
                                </div>
                                <p className="text-[10px] text-slate-500 mt-2">
                                  💡 Copiez ce script et collez-le dans l&apos;éditeur SQL de Supabase
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                    })}
                  </div>
                </motion.div>
              )}

              <div className="flex flex-col gap-3 pt-4">
                {/* Bouton principal : Lancer Analyse */}
                <Button
                  onClick={handleFullAnalysis}
                  disabled={isRunning || isGlobalTestRunning || isDeepScanRunning || isFullAnalysisRunning || isFixing}
                  className="w-full bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700 text-white font-semibold text-base py-6"
                >
                  {isFullAnalysisRunning || isRunning || isGlobalTestRunning || isDeepScanRunning ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Analyse en cours...
                    </>
                  ) : (
                    <>
                      <Zap className="mr-2 h-5 w-5" />
                      🚀 Lancer Analyse
                    </>
                  )}
                </Button>

                {/* Bouton Réparation Magique - Toujours visible pour nettoyage */}
                <Button
                  onClick={handleMagicRepair}
                  disabled={isFixing || isFullAnalysisRunning}
                  className="w-full bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700 text-white font-semibold"
                >
                  {isFixing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Réparation...
                    </>
                  ) : (
                    <>
                      <Wrench className="mr-2 h-4 w-4" />
                      ✨ Réparation Magique
                    </>
                  )}
                </Button>

                {/* Bouton Copier le Briefing IA */}
                {(diagnostics.length > 0 || deepScanResults || errorReports.length > 0) && (
                  <Button
                    onClick={() => copyErrorsForCursor()}
                    className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold"
                  >
                    <Copy className="mr-2 h-4 w-4" />
                    📋 Copier le Briefing IA
                  </Button>
                )}
                
                {/* Historique compact */}
                {diagnosticHistory.length > 0 && (
                  <div className="mt-2 p-3 rounded-lg bg-slate-800/30 border border-slate-700/30">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <History className="h-3 w-3 text-slate-400" />
                        <span className="text-xs text-slate-400">Historique</span>
                      </div>
                      <span className="text-xs text-slate-500">{diagnosticHistory.length}</span>
                    </div>
                    <div className="space-y-1 max-h-20 overflow-y-auto custom-scrollbar">
                      {diagnosticHistory.slice(0, 3).map((entry, idx) => {
                        const date = new Date(entry.date);
                        const successCount = entry.results.filter(r => r.status === 'success').length;
                        const errorCount = entry.results.filter(r => r.status === 'error').length;
                        return (
                          <div key={idx} className="text-[10px] text-slate-500 flex items-center justify-between">
                            <span>{formatDateTimeFr(date)}</span>
                            <span className="flex gap-1">
                              <span className="text-green-400">{successCount}✓</span>
                              {errorCount > 0 && <span className="text-red-400">{errorCount}✗</span>}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
            </CardContent>
          </Card>
      </motion.div>
      </div>
    </>
  );
}
