import { useState } from "react";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { supabase } from "../lib/supabase";
import { projectId } from "../utils/supabase/info";
import { getValidAccessToken } from "../utils/auth";
import { Code, RefreshCw, AlertCircle, CheckCircle2 } from "lucide-react";
import { motion } from "motion/react";

export function TokenDiagnostic() {
  const [diagnosticInfo, setDiagnosticInfo] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const runDiagnostic = async () => {
    setLoading(true);
    const info: any = {
      timestamp: new Date().toISOString(),
      checks: {},
    };

    try {
      // 1. Récupérer la session actuelle
      console.log("🔍 Getting current session...");
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();

      info.checks.session = {
        exists: !!session,
        error: sessionError?.message || null,
      };

      if (!session) {
        info.error = "Aucune session active. Veuillez vous reconnecter.";
        setDiagnosticInfo(info);
        setLoading(false);
        return;
      }

      // 2. Vérifier le token
      const token = session.access_token;
      info.checks.token = {
        exists: !!token,
        length: token?.length || 0,
        isJWT: token?.split('.').length === 3,
        first50: token?.substring(0, 50),
      };

      // 3. Décoder le payload du JWT
      if (token && token.split('.').length === 3) {
        try {
          let payload = token.split('.')[1];
          // Ajouter le padding si nécessaire
          while (payload.length % 4 !== 0) {
            payload += '=';
          }
          const decodedPayload = JSON.parse(atob(payload));

          info.checks.payload = {
            sub: decodedPayload.sub,
            email: decodedPayload.email,
            role: decodedPayload.role,
            user_metadata: decodedPayload.user_metadata,
            exp: decodedPayload.exp,
            exp_date: new Date(decodedPayload.exp * 1000).toISOString(),
            is_expired: decodedPayload.exp < Math.floor(Date.now() / 1000),
          };
        } catch (e: any) {
          info.checks.payload = {
            error: e.message,
          };
        }
      }

      // 4. Vérifier les données utilisateur
      info.checks.user = {
        id: session.user.id,
        email: session.user.email,
        user_metadata: session.user.user_metadata,
        role: session.user.user_metadata?.role,
      };

      // 5. Tester l'API de diagnostic JWT du serveur
      try {
        console.log("🔍 Testing server JWT validation...");
        const token = await getValidAccessToken();
        
        if (!token) {
          info.checks.serverValidation = {
            error: "No valid token available",
          };
        } else {
          const response = await fetch(
            `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/diagnostic/test-jwt`,
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
            }
          );

          const serverDiagnostic = await response.json();
          info.checks.serverValidation = {
            status: response.status,
            ok: response.ok,
            ...serverDiagnostic,
          };
        }
      } catch (e: any) {
        info.checks.serverValidation = {
          error: e.message,
        };
      }

      setDiagnosticInfo(info);
    } catch (error: any) {
      info.error = error.message;
      info.stack = error.stack;
      setDiagnosticInfo(info);
    } finally {
      setLoading(false);
    }
  };

  const forceRefreshToken = async () => {
    setLoading(true);
    try {
      console.log("🔄 Forcing token refresh...");
      const { data, error } = await supabase.auth.refreshSession();

      if (error) {
        console.error("❌ Error refreshing session:", error);
        alert(`Erreur lors du rafraîchissement: ${error.message}`);
      } else {
        console.log("✅ Session refreshed successfully");
        alert("Session rafraîchie avec succès ! Relancez le diagnostic.");
        setDiagnosticInfo(null);
      }
    } catch (error: any) {
      console.error("❌ Exception during refresh:", error);
      alert(`Exception: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Code className="w-5 h-5" />
          Diagnostic du Token JWT
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Button onClick={runDiagnostic} disabled={loading}>
            {loading ? "Diagnostic en cours..." : "Lancer le diagnostic"}
          </Button>
          <Button onClick={forceRefreshToken} disabled={loading} variant="outline">
            <RefreshCw className="w-4 h-4 mr-2" />
            Rafraîchir le token
          </Button>
        </div>

        {diagnosticInfo && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            {diagnosticInfo.error && (
              <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex items-start gap-2">
                <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-red-500">{diagnosticInfo.error}</div>
              </div>
            )}

            <div className="space-y-2">
              <h3 className="font-semibold text-sm">Résultats du diagnostic :</h3>
              <pre className="p-4 bg-muted rounded-lg text-xs overflow-auto max-h-96">
                {JSON.stringify(diagnosticInfo, null, 2)}
              </pre>
            </div>

            {diagnosticInfo.checks?.user?.role === "admin" ? (
              <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg flex items-start gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-green-500">
                  ✅ Rôle admin détecté dans user_metadata !
                </div>
              </div>
            ) : (
              <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg flex items-start gap-2">
                <AlertCircle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-yellow-500">
                  ⚠️ Rôle admin non détecté. Role actuel: {diagnosticInfo.checks?.user?.role || "aucun"}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </CardContent>
    </Card>
  );
}