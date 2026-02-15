"use client";

import { useState } from "react";
import { CheckCircle2, XCircle, Database, User, Car, FileText, X, Link2, Cloud, Shield, Wrench, Copy } from "lucide-react";
import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Progress } from "../ui/progress";
import { supabase } from "@/utils/supabase/client";
import { toast } from "sonner";
import { motion } from "motion/react";
import { formatDateTimeFr } from "@/utils/formatters";
import { buildCursorReport, type FailedTestInfo } from "@/utils/diagnosticReport";
import { runVehicleSchemaAudit } from "@/utils/vehicleSchemaAudit";

export type DiagnosticPhase = "Cloud" | "Data" | "Build" | "Security";

export interface TestResult {
  key: string;
  name: string;
  phase: DiagnosticPhase;
  status: "checking" | "success" | "error";
  message: string;
  errorCode?: string;
  icon: React.ReactNode;
}

interface DiagnosticCenterSimpleProps {
  onClose?: () => void;
}

const PHASE_ORDER: DiagnosticPhase[] = ["Cloud", "Data", "Build", "Security"];

export function DiagnosticCenterSimple({ onClose }: DiagnosticCenterSimpleProps) {
  const [results, setResults] = useState<TestResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [criticalLogs, setCriticalLogs] = useState<string[]>([]);
  const [repairingKey, setRepairingKey] = useState<string | null>(null);
  const [lastRepairError, setLastRepairError] = useState<{ test: FailedTestInfo; error: unknown } | null>(null);

  const extractErrorCode = (error: unknown): string | undefined => {
    if (!error) return undefined;
    const errorStr = typeof error === "string" ? error : JSON.stringify(error);
    if (errorStr.includes("401")) return "401";
    if (errorStr.includes("403")) return "403";
    if (errorStr.includes("500")) return "500";
    if (errorStr.includes("42501")) return "42501";
    if (errorStr.includes("42P01")) return "42P01";
    if (errorStr.includes("PGRST")) return "PGRST";
    if (errorStr.includes("Invalid JWT")) return "JWT_INVALID";
    if (errorStr.includes("JWT")) return "JWT_ERROR";
    return undefined;
  };

  const testSupabase = async (): Promise<TestResult> => {
    try {
      const { error } = await supabase.from("vehicles").select("id").limit(1);
      if (error) {
        return {
          key: "supabase",
          name: "Réseau & Supabase",
          phase: "Data",
          status: "error",
          message: error.message || "Erreur Supabase",
          errorCode: extractErrorCode(error),
          icon: <Database className="h-5 w-5" />,
        };
      }
      return { key: "supabase", name: "Réseau & Supabase", phase: "Data", status: "success", message: "Connexion OK", icon: <Database className="h-5 w-5" /> };
    } catch (error: unknown) {
      const err = error as Error;
      return { key: "supabase", name: "Réseau & Supabase", phase: "Data", status: "error", message: err?.message || "Erreur inconnue", errorCode: extractErrorCode(error), icon: <Database className="h-5 w-5" /> };
    }
  };

  const testSession = async (): Promise<TestResult> => {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        return { key: "session", name: "Session & Permissions", phase: "Security", status: "error", message: userError?.message || "Pas d'utilisateur", errorCode: extractErrorCode(userError) || "NO_USER", icon: <User className="h-5 w-5" /> };
      }
      const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY ?? "";
      const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? "";
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token ?? SUPABASE_ANON_KEY;
      const profileResponse = await fetch(`${SUPABASE_URL}/rest/v1/user_profiles?select=role&id=eq.${encodeURIComponent(user.id)}`, {
        method: "GET",
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}`, Accept: "application/json", "Content-Type": "application/json" },
      });
      if (!profileResponse.ok) {
        const { data: profile, error: profileError } = await supabase.from("user_profiles").select("role").eq("id", user.id).maybeSingle();
        if (profileError || !profile) return { key: "session", name: "Session & Permissions", phase: "Security", status: "error", message: `Profil: ${profileError?.message || "erreur"}`, errorCode: extractErrorCode(profileError), icon: <User className="h-5 w-5" /> };
        const role = profile?.role ?? "user";
        const isAdmin = role === "admin" || role === "creator";
        return { key: "session", name: "Session & Permissions", phase: "Security", status: isAdmin ? "success" : "error", message: isAdmin ? `Rôle: ${role} ✅` : `Rôle: ${role} (admin requis)`, errorCode: isAdmin ? undefined : "NOT_ADMIN", icon: <User className="h-5 w-5" /> };
      }
      const profiles = await profileResponse.json();
      const profile = Array.isArray(profiles) && profiles.length > 0 ? profiles[0] : null;
      const role = profile?.role ?? "user";
      const isAdmin = role === "admin" || role === "creator";
      return { key: "session", name: "Session & Permissions", phase: "Security", status: isAdmin ? "success" : "error", message: isAdmin ? `Rôle: ${role} ✅` : `Rôle: ${role} (admin requis)`, errorCode: isAdmin ? undefined : "NOT_ADMIN", icon: <User className="h-5 w-5" /> };
    } catch (error: unknown) {
      const err = error as Error;
      return { key: "session", name: "Session & Permissions", phase: "Security", status: "error", message: err?.message ?? "Erreur session", errorCode: extractErrorCode(error), icon: <User className="h-5 w-5" /> };
    }
  };

  const testVehicleCRUD = async (): Promise<TestResult> => {
    try {
      const { data: vehicles, error: selectError } = await supabase.from("vehicles").select("id, couleur").limit(1);
      if (selectError) return { key: "crud", name: "CRUD Véhicules", phase: "Data", status: "error", message: `SELECT: ${selectError.message}`, errorCode: extractErrorCode(selectError), icon: <Car className="h-5 w-5" /> };
      if (!vehicles?.length) return { key: "crud", name: "CRUD Véhicules", phase: "Data", status: "error", message: "Aucun véhicule pour tester", errorCode: "NO_VEHICLE", icon: <Car className="h-5 w-5" /> };
      const vehicleId = vehicles[0].id;
      const oldColor = vehicles[0].couleur ?? "TEST_COLOR";
      const testColor = oldColor === "TEST_COLOR" ? "TEST_COLOR_2" : "TEST_COLOR";
      const { error: updateError } = await supabase.from("vehicles").update({ couleur: testColor }).eq("id", vehicleId);
      if (updateError) return { key: "crud", name: "CRUD Véhicules", phase: "Data", status: "error", message: `UPDATE: ${updateError.message}`, errorCode: extractErrorCode(updateError), icon: <Car className="h-5 w-5" /> };
      await supabase.from("vehicles").update({ couleur: oldColor === "TEST_COLOR" ? null : oldColor }).eq("id", vehicleId);
      return { key: "crud", name: "CRUD Véhicules", phase: "Data", status: "success", message: "Modification OK", icon: <Car className="h-5 w-5" /> };
    } catch (error: unknown) {
      const err = error as Error;
      return { key: "crud", name: "CRUD Véhicules", phase: "Data", status: "error", message: err?.message ?? "Erreur CRUD", errorCode: extractErrorCode(error), icon: <Car className="h-5 w-5" /> };
    }
  };

  const testTablesAndRelations = async (): Promise<TestResult> => {
    const tables = ["organizations", "vehicles", "drivers", "user_profiles", "driver_assignments"];
    for (const name of tables) {
      const { error } = await supabase.from(name).select("id").limit(1);
      if (error) return { key: "tables", name: "Tables & relations", phase: "Data", status: "error", message: `Table "${name}": ${error.message}`, errorCode: extractErrorCode(error), icon: <Link2 className="h-5 w-5" /> };
    }
    return { key: "tables", name: "Tables & relations", phase: "Data", status: "success", message: "Toutes les tables OK", icon: <Link2 className="h-5 w-5" /> };
  };

  /** Audit schéma: champs formulaire véhicule vs colonnes BDD + validation types (integer, boolean). */
  const testSchemaFormVsDb = async (): Promise<TestResult> => {
    try {
      const audit = await runVehicleSchemaAudit(supabase);
      if (audit.ok) {
        return { key: "schema-form", name: "Schema formulaire vs BDD", phase: "Data", status: "success", message: "Tous les champs formulaire ont leur colonne en BDD (types OK).", icon: <Database className="h-5 w-5" /> };
      }
      const message = audit.errors.length > 0
        ? audit.errors.slice(0, 5).join(" · ") + (audit.errors.length > 5 ? ` (+${audit.errors.length - 5} autres)` : "")
        : "Incohérence formulaire / table vehicles.";
      return {
        key: "schema-form",
        name: "Schema formulaire vs BDD",
        phase: "Data",
        status: "error",
        message,
        errorCode: audit.missingColumns?.length ? "COLUMN_MISSING" : "TYPE_MISMATCH",
        icon: <Database className="h-5 w-5" />,
      };
    } catch (error: unknown) {
      const err = error as Error;
      return {
        key: "schema-form",
        name: "Schema formulaire vs BDD",
        phase: "Data",
        status: "error",
        message: err?.message ?? "Erreur audit schéma",
        errorCode: "AUDIT_ERROR",
        icon: <Database className="h-5 w-5" />,
      };
    }
  };

  const loadCriticalLogs = async (): Promise<TestResult> => {
    try {
      const storedLogs = localStorage.getItem("diagnostic_log_entries");
      if (!storedLogs) return { key: "logs", name: "Logs Critiques", phase: "Data", status: "success", message: "Aucun log critique", icon: <FileText className="h-5 w-5" /> };
      const logs = JSON.parse(storedLogs) as { type?: string; message?: string; timestamp?: string; date?: string }[];
      const errors = logs
        .filter((l) => l.type?.toLowerCase().includes("error") || l.message?.toUpperCase().includes("ERROR") || /401|403|500/.test(l.message ?? ""))
        .slice(-5)
        .map((l) => `[${formatDateTimeFr(l.timestamp ?? l.date ?? "")}] ${l.message ?? l.type ?? "Erreur"}`);
      setCriticalLogs(errors);
      if (errors.length === 0) return { key: "logs", name: "Logs Critiques", phase: "Data", status: "success", message: "Aucun log critique", icon: <FileText className="h-5 w-5" /> };
      return { key: "logs", name: "Logs Critiques", phase: "Data", status: "error", message: `${errors.length} erreur(s) détectée(s)`, icon: <FileText className="h-5 w-5" /> };
    } catch (error: unknown) {
      const err = error as Error;
      return { key: "logs", name: "Logs Critiques", phase: "Data", status: "error", message: `Chargement logs: ${err?.message}`, icon: <FileText className="h-5 w-5" /> };
    }
  };

  const testCloud = async (): Promise<TestResult> => {
    const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID ?? (import.meta.env.VITE_SUPABASE_URL ?? "").replace("https://", "").split(".")[0];
    const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY ?? "";
    if (!projectId || !anonKey) return { key: "cloud", name: "Tests Cloud (Drive + Sheets)", phase: "Cloud", status: "error", message: "Config Supabase manquante", errorCode: "CONFIG", icon: <Cloud className="h-5 w-5" /> };
    try {
      const res = await fetch(`https://${projectId}.supabase.co/functions/v1/vehicle-history-sheet/diagnostic-cloud`, { method: "POST", headers: { "Content-Type": "application/json", apikey: anonKey, Authorization: `Bearer ${anonKey}` }, body: JSON.stringify({}) });
      const data = (await res.json().catch(() => ({}))) as { drive?: string; sheets?: string; error?: string; message?: string };
      if (res.ok && data.drive === "ok" && data.sheets === "ok") return { key: "cloud", name: "Tests Cloud (Drive + Sheets)", phase: "Cloud", status: "success", message: "Drive & Sheets OK", icon: <Cloud className="h-5 w-5" /> };
      const msg = data.error ?? data.message ?? (res.ok ? "Drive ou Sheets en échec" : `HTTP ${res.status}`);
      return { key: "cloud", name: "Tests Cloud (Drive + Sheets)", phase: "Cloud", status: "error", message: msg, errorCode: String(res.status), icon: <Cloud className="h-5 w-5" /> };
    } catch (error: unknown) {
      const err = error as Error;
      return { key: "cloud", name: "Tests Cloud (Drive + Sheets)", phase: "Cloud", status: "error", message: err?.message ?? "Erreur réseau", errorCode: "NETWORK", icon: <Cloud className="h-5 w-5" /> };
    }
  };

  const testBuildReady = async (): Promise<TestResult> => {
    try {
      const res = await fetch("/build-ready.json", { cache: "no-store" }).catch(() => null);
      if (res?.ok) {
        const data = (await res.json()) as { capacitorOk?: boolean; electronOk?: boolean };
        const ok = data.capacitorOk !== false && data.electronOk !== false;
        return { key: "build", name: "Build-Ready (APK + EXE)", phase: "Build", status: ok ? "success" : "error", message: ok ? "Config APK & EXE OK" : "Config manquante ou invalide", icon: <Wrench className="h-5 w-5" /> };
      }
      return { key: "build", name: "Build-Ready (APK + EXE)", phase: "Build", status: "success", message: "Non vérifié (fichier absent)", icon: <Wrench className="h-5 w-5" /> };
    } catch {
      return { key: "build", name: "Build-Ready (APK + EXE)", phase: "Build", status: "success", message: "Non vérifié", icon: <Wrench className="h-5 w-5" /> };
    }
  };

  const runTests = async () => {
    setLastRepairError(null);
    setIsRunning(true);
    setResults([]);
    setCriticalLogs([]);

    const keys: { key: string; phase: DiagnosticPhase; fn: () => Promise<TestResult> }[] = [
      { key: "cloud", phase: "Cloud", fn: testCloud },
      { key: "supabase", phase: "Data", fn: testSupabase },
      { key: "tables", phase: "Data", fn: testTablesAndRelations },
      { key: "schema-form", phase: "Data", fn: testSchemaFormVsDb },
      { key: "logs", phase: "Data", fn: loadCriticalLogs },
      { key: "crud", phase: "Data", fn: testVehicleCRUD },
      { key: "build", phase: "Build", fn: testBuildReady },
      { key: "session", phase: "Security", fn: testSession },
    ];

    const out: TestResult[] = [];
    for (const { key, phase, fn } of keys) {
      setResults((prev) => [...prev, { key, name: "", phase, status: "checking", message: "Vérification...", icon: <Database className="h-5 w-5" /> }]);
      const r = await fn();
      out.push(r);
      setResults([...out]);
    }

    setIsRunning(false);
    toast.success("Diagnostic terminé");
  };

  const handleRepair = async (result: TestResult) => {
    setRepairingKey(result.key);
    setLastRepairError(null);
    try {
      if (result.key === "tables" || result.key === "supabase" || result.key === "crud" || result.key === "schema-form") {
        await runTests();
        toast.success("Tests relancés");
      } else if (result.key === "session") {
        await supabase.auth.refreshSession();
        const r = await testSession();
        setResults((prev) => prev.map((x) => (x.key === "session" ? r : x)));
        toast.success(r.status === "success" ? "Session rafraîchie" : "Reconnexion requise");
      } else {
        await runTests();
        toast.info("Diagnostic relancé");
      }
    } catch (error) {
      setLastRepairError({
        test: { name: result.name, message: result.message, errorCode: result.errorCode, phase: result.phase },
        error,
      });
      toast.error("Réparation échouée");
    } finally {
      setRepairingKey(null);
    }
  };

  const handleCopyForCursor = (result: TestResult, repairAttempted?: { action: string; error?: unknown }) => {
    const report = buildCursorReport(
      { name: result.name, message: result.message, errorCode: result.errorCode, phase: result.phase },
      repairAttempted,
      `src/components/admin/DiagnosticCenter-Simple.tsx`,
      undefined
    );
    navigator.clipboard.writeText(report).then(() => toast.success("Rapport copié. Colle dans Cursor pour réparation.")).catch(() => toast.error("Copie échouée"));
  };

  const resultsByPhase = PHASE_ORDER.map((phase) => ({ phase, tests: results.filter((r) => r.phase === phase) }));
  const totalOk = results.filter((r) => r.status === "success").length;
  const totalTests = results.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-4xl max-h-[90vh] flex flex-col">
        <Card className="bg-gradient-to-br from-slate-900/95 via-slate-800/95 to-slate-900/95 border-slate-700/50 shadow-2xl backdrop-blur-xl flex flex-col h-full max-h-full overflow-hidden">
          <CardHeader className="border-b border-slate-700/50 shrink-0">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-white text-2xl">Diagnostic Center — 4 phases</CardTitle>
                <p className="text-slate-400 text-sm mt-1">
                  {totalTests > 0 ? `${totalOk} / ${totalTests} tests OK` : "Cloud · Data · Build · Security"}
                </p>
              </div>
              {onClose && (
                <Button variant="ghost" size="icon" onClick={onClose} className="text-slate-400 hover:text-white hover:bg-slate-700/50" aria-label="Fermer">
                  <X className="h-5 w-5" />
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-6 overflow-y-auto flex-1 min-h-0 space-y-6">
            <Button onClick={runTests} disabled={isRunning} className="w-full">
              {isRunning ? "En cours..." : "Lancer les tests"}
            </Button>

            {resultsByPhase.map(({ phase, tests }) => {
              if (tests.length === 0) return null;
              const okCount = tests.filter((t) => t.status === "success").length;
              const progress = (okCount / tests.length) * 100;
              const phaseLabel = { Cloud: "Cloud", Data: "Data", Build: "Build", Security: "Security" }[phase];
              const PhaseIcon = phase === "Cloud" ? Cloud : phase === "Security" ? Shield : phase === "Build" ? Wrench : Database;
              return (
                <motion.div key={phase} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-white font-semibold flex items-center gap-2">
                      <PhaseIcon className="h-4 w-4 text-slate-400" />
                      {phaseLabel}
                    </span>
                    <span className="text-slate-400 text-sm">{okCount} / {tests.length} OK</span>
                  </div>
                  <Progress value={progress} className="h-2 bg-slate-700 [&_[data-slot=progress-indicator]]:bg-emerald-500" />
                  <div className="space-y-2">
                    {tests.map((result, index) => (
                      <div
                        key={`${result.key}-${index}`}
                        className={`flex items-center gap-4 p-4 rounded-lg border-2 ${
                          result.status === "error" ? "bg-red-500/10 border-red-500/50" : result.status === "success" ? "bg-green-500/10 border-green-500/20" : "bg-slate-800/50 border-slate-700/50"
                        }`}
                      >
                        <div className="mt-0.5">
                          {result.status === "checking" && <div className="h-5 w-5 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />}
                          {result.status === "success" && <CheckCircle2 className="h-5 w-5 text-green-500" />}
                          {result.status === "error" && <XCircle className="h-5 w-5 text-red-500" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <h3 className={`font-semibold ${result.status === "error" ? "text-red-300" : "text-white"}`}>{result.name}</h3>
                            {result.errorCode && <span className="text-xs font-mono bg-red-900/50 px-2 py-1 rounded text-red-300">{result.errorCode}</span>}
                          </div>
                          <p className={`text-sm ${result.status === "error" ? "text-red-200" : "text-slate-400"}`}>{result.message}</p>
                          {result.status === "error" && (
                            <div className="flex gap-2 mt-2">
                              <Button size="sm" variant="outline" className="text-xs" onClick={() => handleRepair(result)} disabled={repairingKey !== null}>
                                {repairingKey === result.key ? "..." : "Réparer"}
                              </Button>
                              <Button size="sm" variant="outline" className="text-xs flex items-center gap-1" onClick={() => handleCopyForCursor(result)}>
                                <Copy className="h-3 w-3" /> Copier pour Cursor
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              );
            })}

            {lastRepairError && (
              <div className="p-4 bg-red-900/20 rounded-lg border border-red-500/30 space-y-2">
                <p className="text-red-200 text-sm">Réparation échouée : {lastRepairError.test.name}</p>
                <Button size="sm" variant="outline" className="flex items-center gap-1" onClick={() => handleCopyForCursor(
                  { key: "repair", name: lastRepairError.test.name, phase: lastRepairError.test.phase, status: "error", message: lastRepairError.test.message, errorCode: lastRepairError.test.errorCode, icon: <XCircle className="h-5 w-5" /> },
                  { action: "Réparer automatiquement", error: lastRepairError.error }
                )}>
                  <Copy className="h-3 w-3" /> Copier pour Cursor
                </Button>
              </div>
            )}

            {criticalLogs.length > 0 && (
              <div className="mt-4 p-4 bg-red-900/20 rounded border border-red-500/30">
                <h4 className="text-sm font-semibold text-red-300 mb-2">5 Dernières Erreurs</h4>
                <div className="space-y-1">
                  {criticalLogs.map((log, index) => (
                    <p key={index} className="text-xs text-red-200 font-mono bg-black/40 p-2 rounded">{log}</p>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
