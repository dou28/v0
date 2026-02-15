import { useState } from "react";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { supabase } from "../lib/supabase";
import { robustSignOut } from "../utils/auth";
import { LogOut, LogIn, AlertCircle, CheckCircle2 } from "lucide-react";
import { motion } from "motion/react";

export function ForceReauth() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error' | 'info', text: string } | null>(null);

  const forceSignOut = async () => {
    setLoading(true);
    setMessage(null);
    
    try {
      console.log("🔓 Forcing complete sign out...");
      
      // 1. Supprimer la session Supabase (résilient au 403)
      const { error } = await robustSignOut();
      
      if (error) {
        console.error("❌ Error signing out:", error);
        setMessage({ type: 'error', text: `Erreur lors de la déconnexion: ${error.message}` });
      } else {
        console.log("✅ Signed out successfully");
        
        // 2. Nettoyer le localStorage
        localStorage.clear();
        
        // 3. Nettoyer le sessionStorage
        sessionStorage.clear();
        
        console.log("✅ Storage cleared");
        
        setMessage({ 
          type: 'success', 
          text: '✅ Déconnexion complète réussie ! Rechargez la page et reconnectez-vous.' 
        });
        
        // 4. Recharger la page après 2 secondes
        setTimeout(() => {
          window.location.reload();
        }, 2000);
      }
    } catch (error: any) {
      console.error("❌ Exception during sign out:", error);
      setMessage({ type: 'error', text: `Exception: ${error.message}` });
    } finally {
      setLoading(false);
    }
  };

  const checkCurrentSession = async () => {
    setLoading(true);
    setMessage(null);
    
    try {
      console.log("🔍 Checking current session...");
      const { data: { session }, error } = await supabase.auth.getSession();
      
      if (error) {
        console.error("❌ Error getting session:", error);
        setMessage({ type: 'error', text: `Erreur: ${error.message}` });
        return;
      }
      
      if (!session) {
        setMessage({ type: 'info', text: '❌ Aucune session active. Vous devez vous reconnecter.' });
        return;
      }
      
      console.log("✅ Session found:", {
        user_id: session.user.id,
        email: session.user.email,
        role: session.user.user_metadata?.role,
        token_length: session.access_token.length,
        expires_at: new Date((session.expires_at || 0) * 1000).toISOString(),
      });
      
      const role = session.user.user_metadata?.role;
      
      if (role === 'admin') {
        setMessage({ 
          type: 'success', 
          text: `✅ Session active avec rôle ADMIN pour ${session.user.email}` 
        });
      } else {
        setMessage({ 
          type: 'info', 
          text: `⚠️ Session active pour ${session.user.email} mais rôle actuel: ${role || 'aucun'}. Vous devez ajouter le rôle "admin" dans Supabase, puis vous déconnecter et reconnecter.` 
        });
      }
    } catch (error: any) {
      console.error("❌ Exception:", error);
      setMessage({ type: 'error', text: `Exception: ${error.message}` });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <LogOut className="w-5 h-5" />
          Forcer la Ré-authentification
        </CardTitle>
        <CardDescription>
          Si vous avez modifié votre rôle dans Supabase, vous devez vous déconnecter complètement et vous reconnecter pour obtenir un nouveau token JWT avec les nouvelles permissions.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Button 
            onClick={checkCurrentSession} 
            disabled={loading}
            variant="outline"
          >
            <LogIn className="w-4 h-4 mr-2" />
            {loading ? "Vérification..." : "Vérifier la session"}
          </Button>
          
          <Button 
            onClick={forceSignOut} 
            disabled={loading}
            variant="destructive"
          >
            <LogOut className="w-4 h-4 mr-2" />
            {loading ? "Déconnexion..." : "Déconnexion complète"}
          </Button>
        </div>

        {message && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`p-4 rounded-lg flex items-start gap-2 ${
              message.type === 'success' 
                ? 'bg-green-500/10 border border-green-500/20' 
                : message.type === 'error'
                ? 'bg-red-500/10 border border-red-500/20'
                : 'bg-blue-500/10 border border-blue-500/20'
            }`}
          >
            {message.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                message.type === 'error' ? 'text-red-500' : 'text-blue-500'
              }`} />
            )}
            <div className={`text-sm ${
              message.type === 'success' 
                ? 'text-green-500' 
                : message.type === 'error'
                ? 'text-red-500'
                : 'text-blue-500'
            }`}>
              {message.text}
            </div>
          </motion.div>
        )}

        <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
          <h3 className="font-semibold text-sm mb-2 text-blue-500">📝 Instructions</h3>
          <ol className="text-sm text-blue-500/80 space-y-1 list-decimal list-inside">
            <li>Allez dans Supabase Dashboard → Authentication → Users</li>
            <li>Cliquez sur votre utilisateur</li>
            <li>Dans "User Metadata", ajoutez: <code className="bg-blue-500/20 px-1 rounded">{"{ \"role\": \"admin\" }"}</code></li>
            <li>Cliquez sur "Save"</li>
            <li>Revenez ici et cliquez sur "Déconnexion complète"</li>
            <li>Reconnectez-vous avec vos identifiants</li>
            <li>Le nouveau token JWT contiendra maintenant le rôle "admin"</li>
          </ol>
        </div>
      </CardContent>
    </Card>
  );
}
