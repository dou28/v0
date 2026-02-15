import { ReactNode } from "react";
import { Card } from "./ui/card";
import { Card3D } from "./Card3D";
import { Button } from "./ui/button";
import { Shield, Lock, AlertTriangle, ArrowLeft } from "lucide-react";
import { motion } from "motion/react";
import { usePermissions, Permission, UserRole } from "../hooks/usePermissions";

interface ProtectedRouteProps {
  children: ReactNode;
  requiredPermission?: Permission;
  requiredPermissions?: Permission[];
  requireAll?: boolean; // Si true, toutes les permissions sont requises. Sinon, au moins une suffit
  userRole?: UserRole;
  fallback?: ReactNode;
  onAccessDenied?: () => void;
}

export function ProtectedRoute({
  children,
  requiredPermission,
  requiredPermissions,
  requireAll = false,
  userRole,
  fallback,
  onAccessDenied,
}: ProtectedRouteProps) {
  const { hasPermission, hasAllPermissions, hasAnyPermission, isAdmin } =
    usePermissions(userRole);

  // Vérifier les permissions
  let hasAccess = false;

  if (requiredPermission) {
    hasAccess = hasPermission(requiredPermission);
  } else if (requiredPermissions) {
    if (requireAll) {
      hasAccess = hasAllPermissions(requiredPermissions);
    } else {
      hasAccess = hasAnyPermission(requiredPermissions);
    }
  } else {
    // Aucune permission requise = accès autorisé
    hasAccess = true;
  }

  // Les admins ont toujours accès
  if (isAdmin()) {
    hasAccess = true;
  }

  // Si l'accès est refusé
  if (!hasAccess) {
    if (onAccessDenied) {
      onAccessDenied();
    }

    // Afficher le fallback personnalisé
    if (fallback) {
      return <>{fallback}</>;
    }

    // Afficher le message d'accès refusé par défaut
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-center min-h-[500px]"
      >
        <Card3D>
          <Card className="p-8 max-w-md glass-card border-red-500/30">
            <div className="text-center space-y-6">
              {/* Icône */}
              <div className="flex justify-center">
                <div className="p-4 rounded-full bg-red-500/10 border-2 border-red-500/20">
                  <Lock className="h-12 w-12 text-red-500" />
                </div>
              </div>

              {/* Titre */}
              <div className="space-y-2">
                <h2 className="text-2xl font-bold">Accès refusé</h2>
                <p className="text-muted-foreground">
                  Vous n'avez pas les permissions nécessaires pour accéder à cette
                  section.
                </p>
              </div>

              {/* Détails */}
              <Card className="p-4 bg-red-500/5 border-red-500/20">
                <div className="flex items-start gap-3 text-sm">
                  <AlertTriangle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                  <div className="text-left space-y-1">
                    <p className="font-medium">Permissions requises :</p>
                    {requiredPermission && (
                      <p className="text-muted-foreground">• {requiredPermission}</p>
                    )}
                    {requiredPermissions &&
                      requiredPermissions.map((perm) => (
                        <p key={perm} className="text-muted-foreground">
                          • {perm}
                        </p>
                      ))}
                    {requireAll && requiredPermissions && (
                      <p className="text-xs text-yellow-500 mt-2">
                        Toutes les permissions ci-dessus sont requises
                      </p>
                    )}
                  </div>
                </div>
              </Card>

              {/* Informations utilisateur */}
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Shield className="h-4 w-4" />
                <span>
                  Votre rôle actuel :{" "}
                  <strong className="text-foreground">
                    {userRole || "Non défini"}
                  </strong>
                </span>
              </div>

              {/* Action */}
              <Button
                variant="outline"
                className="w-full"
                onClick={() => window.history.back()}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Retour
              </Button>

              {/* Contact admin */}
              <p className="text-xs text-muted-foreground">
                Pour obtenir un accès, contactez votre administrateur système.
              </p>
            </div>
          </Card>
        </Card3D>
      </motion.div>
    );
  }

  // L'accès est autorisé, afficher le contenu
  return <>{children}</>;
}
