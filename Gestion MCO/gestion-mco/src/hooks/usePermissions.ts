import { useState, useEffect } from "react";

export type Permission =
  | "view_dashboard"
  | "view_vehicles"
  | "edit_vehicles"
  | "delete_vehicles"
  | "view_drivers"
  | "edit_drivers"
  | "delete_drivers"
  | "view_documents"
  | "edit_documents"
  | "delete_documents"
  | "view_statistics"
  | "view_planning"
  | "edit_planning"
  | "view_maintenance"
  | "edit_maintenance"
  | "view_invoicing"
  | "edit_invoicing"
  | "view_users"
  | "edit_users"
  | "delete_users"
  | "view_organizations"
  | "edit_organizations"
  | "delete_organizations"
  | "view_history"
  | "manage_access";

export type UserRole = "admin" | "manager" | "user" | "reader";

interface RolePermissions {
  role: UserRole;
  permissions: Permission[];
}

// Permissions par défaut
const DEFAULT_ROLE_PERMISSIONS: RolePermissions[] = [
  {
    role: "admin",
    permissions: [
      "view_dashboard",
      "view_vehicles",
      "edit_vehicles",
      "delete_vehicles",
      "view_drivers",
      "edit_drivers",
      "delete_drivers",
      "view_documents",
      "edit_documents",
      "delete_documents",
      "view_statistics",
      "view_planning",
      "edit_planning",
      "view_maintenance",
      "edit_maintenance",
      "view_invoicing",
      "edit_invoicing",
      "view_users",
      "edit_users",
      "delete_users",
      "view_organizations",
      "edit_organizations",
      "delete_organizations",
      "view_history",
      "manage_access",
    ],
  },
  {
    role: "manager",
    permissions: [
      "view_dashboard",
      "view_vehicles",
      "edit_vehicles",
      "view_drivers",
      "edit_drivers",
      "view_documents",
      "edit_documents",
      "view_statistics",
      "view_planning",
      "edit_planning",
      "view_maintenance",
      "edit_maintenance",
      "view_invoicing",
      "edit_invoicing",
      "view_users",
    ],
  },
  {
    role: "user",
    permissions: [
      "view_dashboard",
      "view_vehicles",
      "view_drivers",
      "view_documents",
      "view_statistics",
      "view_planning",
    ],
  },
  {
    role: "reader",
    permissions: [
      "view_dashboard",
      "view_vehicles",
      "view_drivers",
      "view_documents",
      "view_statistics",
      "view_planning",
      "view_maintenance",
      "view_invoicing",
      "view_history",
    ],
  },
];

/**
 * Hook pour gérer les permissions utilisateur
 * @param userRole - Le rôle de l'utilisateur actuel
 */
export function usePermissions(userRole?: UserRole) {
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [rolePermissions, setRolePermissions] = useState<RolePermissions[]>(
    DEFAULT_ROLE_PERMISSIONS
  );

  // Charger les permissions depuis le localStorage au démarrage
  useEffect(() => {
    const saved = localStorage.getItem("role_permissions");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setRolePermissions(parsed);
      } catch (error) {
        console.error("Erreur chargement permissions:", error);
        setRolePermissions(DEFAULT_ROLE_PERMISSIONS);
      }
    }
  }, []);

  // Mettre à jour les permissions quand le rôle change
  useEffect(() => {
    if (!userRole) {
      setPermissions([]);
      return;
    }

    const role = rolePermissions.find((r) => r.role === userRole);
    if (role) {
      setPermissions(role.permissions);
    } else {
      console.warn(`Rôle inconnu: ${userRole}`);
      setPermissions([]);
    }
  }, [userRole, rolePermissions]);

  /**
   * Vérifie si l'utilisateur a une permission spécifique
   * @param permission - La permission à vérifier
   * @returns true si l'utilisateur a la permission
   */
  const hasPermission = (permission: Permission): boolean => {
    return permissions.includes(permission);
  };

  /**
   * Vérifie si l'utilisateur a TOUTES les permissions données
   * @param requiredPermissions - Liste des permissions requises
   * @returns true si l'utilisateur a toutes les permissions
   */
  const hasAllPermissions = (requiredPermissions: Permission[]): boolean => {
    return requiredPermissions.every((perm) => permissions.includes(perm));
  };

  /**
   * Vérifie si l'utilisateur a AU MOINS UNE des permissions données
   * @param requiredPermissions - Liste des permissions requises
   * @returns true si l'utilisateur a au moins une permission
   */
  const hasAnyPermission = (requiredPermissions: Permission[]): boolean => {
    return requiredPermissions.some((perm) => permissions.includes(perm));
  };

  /**
   * Vérifie si l'utilisateur est admin
   * @returns true si l'utilisateur est admin
   */
  const isAdmin = (): boolean => {
    return userRole === "admin";
  };

  /**
   * Vérifie si l'utilisateur est manager ou admin
   * @returns true si l'utilisateur est manager ou admin
   */
  const isManager = (): boolean => {
    return userRole === "manager" || userRole === "admin";
  };

  /**
   * Vérifie si l'utilisateur est en lecture seule (reader)
   * @returns true si l'utilisateur est en lecture seule
   */
  const isReader = (): boolean => {
    return userRole === "reader";
  };

  /**
   * Vérifie si l'utilisateur peut modifier des données
   * @returns true si l'utilisateur peut modifier
   */
  const canEdit = (): boolean => {
    return userRole !== "reader" && userRole !== undefined;
  };

  return {
    permissions,
    hasPermission,
    hasAllPermissions,
    hasAnyPermission,
    isAdmin,
    isManager,
    isReader,
    canEdit,
    userRole,
  };
}

/**
 * Hook pour restreindre l'accès à une route
 * Redirige ou affiche un message si l'utilisateur n'a pas la permission
 */
export function useRequirePermission(
  userRole: UserRole | undefined,
  requiredPermission: Permission
) {
  const { hasPermission } = usePermissions(userRole);
  const [hasAccess, setHasAccess] = useState(false);

  useEffect(() => {
    setHasAccess(hasPermission(requiredPermission));
  }, [hasPermission, requiredPermission]);

  return hasAccess;
}
