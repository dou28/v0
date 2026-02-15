import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Badge } from "./ui/badge";
import { User, Mail, Lock, Camera, Save, X, Loader2, CloudIcon, LinkIcon, ExternalLinkIcon, TrashIcon } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "../utils/supabase/client";
import { projectId } from "../utils/supabase/info";
import { useGoogleLogin } from '@react-oauth/google';
import { DrivePicker } from './DrivePicker';
import { formatDateFr } from "@/utils/formatters";

interface MyAccountProps {
  userName?: string;
  userEmail?: string;
  userRole?: "admin" | "manager" | "user";
}

interface DriveDocument {
  id: string;
  file_id: string;
  file_name: string;
  file_link: string;
  created_at: string;
}

export function MyAccount({ userName = "Duncan Cordier", userEmail = "duncan.cordier1@gmail.com", userRole = "admin" }: MyAccountProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [actualUserRole, setActualUserRole] = useState<"admin" | "manager" | "user">(userRole);
  const [formData, setFormData] = useState({
    name: userName,
    email: userEmail,
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  // États pour Google Drive
  const [googleAccessToken, setGoogleAccessToken] = useState<string | null>(null);
  const [showDrivePicker, setShowDrivePicker] = useState(false);
  const [linkedDocuments, setLinkedDocuments] = useState<DriveDocument[]>([]);

  useEffect(() => {
    loadUserData();
    loadLinkedDocuments();
    restoreGoogleToken();
  }, []);

  // Vérifier si Google Drive est lié (token en base ou localStorage pour compat)
  const restoreGoogleToken = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const storageKey = `google_drive_token_${user.id}`;
      const saved = localStorage.getItem(storageKey);
      if (saved === 'stored' || saved) {
        setGoogleAccessToken(saved);
      }
    } catch (error) {
      console.error('❌ Erreur restauration token Google:', error);
    }
  };

  // Sauvegarder le token dans localStorage
  const saveGoogleToken = async (token: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const storageKey = `google_drive_token_${user.id}`;
        localStorage.setItem(storageKey, token);
        console.log('✅ Token Google sauvegardé dans localStorage');
      }
    } catch (error) {
      console.error('❌ Erreur sauvegarde token:', error);
    }
  };

  // Déconnecter Google Drive
  const disconnectGoogleDrive = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const storageKey = `google_drive_token_${user.id}`;
        localStorage.removeItem(storageKey);
        setGoogleAccessToken(null);
        setShowDrivePicker(false);
        toast.success('Google Drive déconnecté');
      }
    } catch (error) {
      console.error('❌ Erreur déconnexion:', error);
      toast.error('Erreur lors de la déconnexion');
    }
  };

  // Login Google avec accès Drive (auth-code pour refresh_token = liaison permanente)
  const googleLogin = useGoogleLogin({
    flow: 'auth-code',
    onSuccess: async (tokenResponse: { code?: string }) => {
      const code = tokenResponse.code;
      if (!code) return;
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          toast.error('Session expirée, reconnectez-vous');
          return;
        }
        const res = await fetch(`https://${projectId}.supabase.co/functions/v1/google-drive-connect`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ code, redirect_uri: window.location.origin }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.success) {
          setGoogleAccessToken('stored');
          await saveGoogleToken('stored');
          const tokenRes = await fetch(`https://${projectId}.supabase.co/functions/v1/vehicle-history-sheet/get-drive-token`, {
            headers: { Authorization: `Bearer ${session.access_token}` },
          });
          if (tokenRes.ok) {
            const { access_token } = await tokenRes.json();
            setGoogleAccessToken(access_token);
          }
          setShowDrivePicker(true);
          toast.success('Google Drive lié de façon permanente ! Une seule connexion suffit.');
        } else {
          toast.error(data?.error || 'Erreur lors de la liaison');
        }
      } catch (e) {
        console.error(e);
        toast.error('Erreur lors de la connexion à Google Drive');
      }
    },
    onError: (error) => {
      console.error('❌ Erreur Google Auth:', error);
      const errorMessage = error.error || error.error_description || 'Erreur inconnue';
      
      if (errorMessage.includes('redirect_uri_mismatch') || errorMessage.includes('redirect_uri')) {
        const currentOrigin = window.location.origin;
        toast.error(
          `Erreur OAuth: L'URL "${currentOrigin}" doit être ajoutée dans Google Cloud Console. Consultez FIX-GOOGLE-DRIVE-REDIRECT-URI.md`,
          { duration: 8000 }
        );
      } else {
        toast.error(`Erreur de connexion à Google: ${errorMessage}`);
      }
    },
    scope: 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive',
    prompt: 'consent', // Force le consentement pour obtenir un refresh_token
  });

  const loadLinkedDocuments = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('drive_documents')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setLinkedDocuments(data || []);
    } catch (error) {
      console.error('❌ Erreur chargement documents:', error);
    }
  };

  const loadUserData = async () => {
    try {
      setLoading(true);
      
      // Récupérer l'utilisateur authentifié
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        console.error("❌ Erreur auth:", authError);
        toast.error("Erreur de connexion");
        return;
      }
      
      setUserId(user.id);
      console.log("👤 Chargement profil pour:", user.id);
      
      // Récupérer le profil complet depuis user_profiles
      const { data: profile, error: profileError } = await supabase
        .from('user_profiles')
        .select('name, role')
        .eq('id', user.id)
        .single();
      
      if (profileError) {
        console.error("❌ Erreur profil:", profileError);
      }
      
      console.log("✅ Profil chargé:", profile);
      
      // Mettre à jour les données affichées
      setFormData({
        name: profile?.name || user.user_metadata?.name || userName,
        email: user.email || userEmail,
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      
      setActualUserRole(profile?.role || userRole);
      
    } catch (error) {
      console.error("❌ Erreur chargement données:", error);
      toast.error("Erreur lors du chargement du profil");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (formData.newPassword && formData.newPassword !== formData.confirmPassword) {
      toast.error("Les mots de passe ne correspondent pas");
      return;
    }

    if (!userId) {
      toast.error("Utilisateur non connecté");
      return;
    }

    try {
      setLoading(true);
      console.log("💾 Mise à jour profil:", formData);

      // Mettre à jour le nom dans user_profiles
      const { error: profileError } = await supabase
        .from('user_profiles')
        .update({ name: formData.name })
        .eq('id', userId);

      if (profileError) throw profileError;

      // Si un nouveau mot de passe est fourni, le changer
      if (formData.newPassword) {
        const { error: pwdError } = await supabase.auth.updateUser({
          password: formData.newPassword,
        });

        if (pwdError) throw pwdError;
        toast.success("Mot de passe changé avec succès !");
      }

      toast.success("Profil mis à jour avec succès !");
      setIsEditing(false);
      setFormData({ ...formData, currentPassword: "", newPassword: "", confirmPassword: "" });
      
      // Recharger les données pour afficher les changements
      await loadUserData();
    } catch (error: any) {
      console.error("❌ Erreur mise à jour profil:", error);
      toast.error(error.message || "Erreur lors de la mise à jour");
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    // Restaurer les données originales depuis le profil chargé
    loadUserData();
    setIsEditing(false);
  };

  const handleFileSelected = async (file: any) => {
    try {
      if (!userId) {
        toast.error('Utilisateur non connecté');
        return;
      }

      // Enregistrer le fichier dans Supabase
      const { error } = await supabase
        .from('drive_documents')
        .insert({
          user_id: userId,
          file_id: file.id,
          file_name: file.name,
          file_link: file.webViewLink || file.webContentLink || '',
        });

      if (error) throw error;

      toast.success(`Fichier "${file.name}" lié avec succès !`);
      setShowDrivePicker(false);
      loadLinkedDocuments();
    } catch (error: any) {
      console.error('❌ Erreur liaison fichier:', error);
      toast.error('Erreur lors de la liaison du fichier');
    }
  };

  const handleDeleteDocument = async (docId: string) => {
    try {
      const { error } = await supabase
        .from('drive_documents')
        .delete()
        .eq('id', docId);

      if (error) throw error;

      toast.success('Fichier délié avec succès');
      loadLinkedDocuments();
    } catch (error) {
      console.error('❌ Erreur suppression document:', error);
      toast.error('Erreur lors de la suppression');
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h2 className="text-3xl font-bold tracking-tight">Mon Compte</h2>
          <p className="text-muted-foreground">Gérez vos informations personnelles</p>
        </motion.div>
        <Card className="p-12 bg-white/10 backdrop-blur-xl border-white/10 shadow-2xl flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
          <span className="ml-3 text-muted-foreground">Chargement du profil...</span>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Mon Compte</h2>
          <p className="text-muted-foreground">Gérez vos informations personnelles</p>
        </div>
        {!isEditing && (
          <Button onClick={() => setIsEditing(true)} className="shadow-lg">
            Modifier le profil
          </Button>
        )}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Avatar Card */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="p-6 bg-white/10 backdrop-blur-xl border-white/10 shadow-2xl">
            <div className="flex flex-col items-center space-y-4">
              <div className="relative group">
                <div className="w-32 h-32 rounded-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-4xl shadow-lg ring-4 ring-white/10">
                  {formData.name.split(" ").map(n => n[0]).join("").toUpperCase()}
                </div>
                <div className="absolute bottom-0 right-0 h-8 w-8 rounded-full bg-green-500 border-4 border-slate-900" />
                
                {isEditing && (
                  <button className="absolute inset-0 bg-white/20 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Camera className="h-6 w-6 text-white" />
                  </button>
                )}
              </div>

              <div className="text-center space-y-1">
                <h3 className="text-xl font-semibold">{formData.name}</h3>
                <p className="text-sm text-muted-foreground">{formData.email}</p>
              </div>

              <Badge className="bg-gradient-to-r from-indigo-500/20 to-purple-500/20 text-indigo-300 border-indigo-500/30">
                {actualUserRole === "admin" ? "Administrateur" : actualUserRole === "manager" ? "Manager" : "Utilisateur"}
              </Badge>
            </div>
          </Card>
        </motion.div>

        {/* Profile Information */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="lg:col-span-2"
        >
          <Card className="p-6 bg-white/10 backdrop-blur-xl border-white/10 shadow-2xl space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <User className="h-5 w-5 text-indigo-400" />
                Informations personnelles
              </h3>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Nom complet</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    disabled={!isEditing}
                    className="bg-slate-800/50 border-white/10 mt-2"
                  />
                </div>

                <div>
                  <Label htmlFor="email" className="flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    Email
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    disabled={!isEditing}
                    className="bg-slate-800/50 border-white/10 mt-2"
                  />
                </div>
              </div>
            </div>

            {isEditing && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="border-t border-white/10 pt-6 space-y-4"
              >
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <Lock className="h-5 w-5 text-amber-400" />
                  Changer le mot de passe
                </h3>

                <div>
                  <Label htmlFor="currentPassword">Mot de passe actuel</Label>
                  <Input
                    id="currentPassword"
                    type="password"
                    value={formData.currentPassword}
                    onChange={(e) => setFormData({ ...formData, currentPassword: e.target.value })}
                    className="bg-slate-800/50 border-white/10 mt-2"
                  />
                </div>

                <div>
                  <Label htmlFor="newPassword">Nouveau mot de passe</Label>
                  <Input
                    id="newPassword"
                    type="password"
                    value={formData.newPassword}
                    onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
                    className="bg-slate-800/50 border-white/10 mt-2"
                  />
                </div>

                <div>
                  <Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    className="bg-slate-800/50 border-white/10 mt-2"
                  />
                </div>
              </motion.div>
            )}

            {isEditing && (
              <div className="flex gap-3 pt-4">
                <Button onClick={handleSave} disabled={loading} className="flex-1 bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600">
                  {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                  Enregistrer
                </Button>
                <Button onClick={handleCancel} variant="outline" className="flex-1 border-white/10" disabled={loading}>
                  <X className="h-4 w-4 mr-2" />
                  Annuler
                </Button>
              </div>
            )}
          </Card>
        </motion.div>
      </div>

      {/* Google Drive Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <Card className="p-6 bg-white/10 backdrop-blur-xl border-white/10 shadow-2xl">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-r from-blue-500 to-cyan-500 p-3 rounded-lg">
                <CloudIcon className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-semibold">Google Drive</h3>
                <p className="text-sm text-muted-foreground">Liez vos fichiers Drive à votre compte</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {googleAccessToken ? (
                <>
                  <Badge variant="default" className="bg-green-500/20 text-green-400 border-green-500/30">
                    ✓ Connecté
                  </Badge>
                  <Button
                    onClick={async () => {
                      if (googleAccessToken === 'stored') {
                        try {
                          const { data: { session } } = await supabase.auth.getSession();
                          if (!session) return;
                          const res = await fetch(`https://${projectId}.supabase.co/functions/v1/vehicle-history-sheet/get-drive-token`, {
                            headers: { Authorization: `Bearer ${session.access_token}` },
                          });
                          if (res.ok) {
                            const { access_token } = await res.json();
                            setGoogleAccessToken(access_token);
                          }
                        } catch (e) {
                          toast.error('Impossible de récupérer l\'accès Drive');
                          return;
                        }
                      }
                      setShowDrivePicker(true);
                    }}
                    className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
                  >
                    <LinkIcon className="h-4 w-4 mr-2" />
                    Lier un fichier
                  </Button>
                  <Button
                    onClick={disconnectGoogleDrive}
                    variant="outline"
                    className="border-red-500/30 text-red-400 hover:bg-red-500/10"
                  >
                    Déconnecter
                  </Button>
                </>
              ) : (
                <Button
                  onClick={() => googleLogin()}
                  className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
                >
                  <LinkIcon className="h-4 w-4 mr-2" />
                  Se connecter à Google Drive
                </Button>
              )}
            </div>
          </div>

          {!googleAccessToken ? (
            <div className="text-center py-12 border-2 border-dashed border-white/10 rounded-lg">
              <CloudIcon className="h-16 w-16 text-muted-foreground mx-auto mb-4 opacity-50" />
              <p className="text-muted-foreground mb-2">Google Drive non connecté</p>
              <p className="text-sm text-muted-foreground/70">
                Connectez-vous à Google Drive pour lier vos fichiers
              </p>
            </div>
          ) : linkedDocuments.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed border-white/10 rounded-lg">
              <CloudIcon className="h-16 w-16 text-muted-foreground mx-auto mb-4 opacity-50" />
              <p className="text-muted-foreground mb-2">Aucun fichier Drive lié</p>
              <p className="text-sm text-muted-foreground/70">
                Cliquez sur "Lier un fichier Drive" pour commencer
              </p>
              {googleAccessToken && (
                <Button
                  onClick={async () => {
                    if (googleAccessToken === 'stored') {
                      try {
                        const { data: { session } } = await supabase.auth.getSession();
                        if (!session) return;
                        const res = await fetch(`https://${projectId}.supabase.co/functions/v1/vehicle-history-sheet/get-drive-token`, {
                          headers: { Authorization: `Bearer ${session.access_token}` },
                        });
                        if (res.ok) {
                          const { access_token } = await res.json();
                          setGoogleAccessToken(access_token);
                        }
                      } catch (e) {
                        toast.error('Impossible de récupérer l\'accès Drive');
                        return;
                      }
                    }
                    setShowDrivePicker(true);
                  }}
                  className="mt-4 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
                >
                  <LinkIcon className="h-4 w-4 mr-2" />
                  Lier un fichier Drive
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {linkedDocuments.map((doc) => (
                <motion.div
                  key={doc.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="group relative bg-slate-800/50 rounded-lg p-4 border border-white/10 hover:border-blue-500/50 transition-all"
                >
                  <div className="flex items-start gap-3">
                    <div className="bg-blue-500/20 p-2 rounded">
                      <CloudIcon className="h-5 w-5 text-blue-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-white truncate mb-1">
                        {doc.file_name}
                      </h4>
                      <p className="text-xs text-muted-foreground">
                        Lié le {formatDateFr(doc.created_at)}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex gap-2 mt-3">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 border-white/10 hover:bg-blue-500/20"
                      onClick={() => window.open(doc.file_link, '_blank')}
                    >
                      <ExternalLinkIcon className="h-3 w-3 mr-1" />
                      Ouvrir
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-white/10 hover:bg-red-500/20 hover:text-red-400"
                      onClick={() => handleDeleteDocument(doc.id)}
                    >
                      <TrashIcon className="h-3 w-3" />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </Card>
      </motion.div>

      {/* Drive Picker Modal */}
      <AnimatePresence>
        {showDrivePicker && googleAccessToken && googleAccessToken !== 'stored' && (
          <DrivePicker
            accessToken={googleAccessToken}
            onFileSelected={handleFileSelected}
            onClose={() => setShowDrivePicker(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
