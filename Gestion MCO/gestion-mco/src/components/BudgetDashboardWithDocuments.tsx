import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Button } from "./ui/button";
import { BudgetDashboard } from "./BudgetDashboard";
import { DocumentManager } from "./DocumentManager";
import { MyAccount } from "./MyAccount";
import { EditMode } from "./EditMode";
import { UserManagement } from "./UserManagement";
import { HistoryManager } from "./HistoryManager";
import { Settings } from "./Settings";
import { AccessManager } from "./AccessManager";
import { OnlineUsers } from "./OnlineUsers";
import { TrendingUp, FileText } from "lucide-react";
import { UserMenu } from "./UserMenu";

interface BudgetDashboardWithDocumentsProps {
  organizationName: string;
  userEmail: string;
  onLogout: () => void;
  onBackToOrgs?: () => void;
}

export function BudgetDashboardWithDocuments({
  organizationName,
  userEmail,
  onLogout,
  onBackToOrgs,
}: BudgetDashboardWithDocumentsProps) {
  const [currentView, setCurrentView] = useState<"dashboard" | "documents" | "my-account" | "edit-mode" | "user-management" | "settings" | "history" | "access" | "online-users">("dashboard");

  return (
    <div className="space-y-6">
      {/* Navigation Tabs */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button
            variant={currentView === "dashboard" ? "default" : "outline"}
            onClick={() => setCurrentView("dashboard")}
            className="shadow-3d-strong"
          >
            <TrendingUp className="mr-2 h-4 w-4" />
            Tableau de bord
          </Button>
          <Button
            variant={currentView === "documents" ? "default" : "outline"}
            onClick={() => setCurrentView("documents")}
            className="shadow-3d-strong"
          >
            <FileText className="mr-2 h-4 w-4" />
            Documents
          </Button>
        </div>
        
        {/* User Menu */}
        <UserMenu 
          notificationCount={3}
          userName="Duncan Cordier"
          userEmail={userEmail}
          userRole="admin"
          onMyAccount={() => setCurrentView("my-account")}
          onEditMode={() => setCurrentView("edit-mode")}
          onUserManagement={() => setCurrentView("user-management")}
          onSettings={() => setCurrentView("settings")}
          onHistory={() => setCurrentView("history")}
          onAccess={() => setCurrentView("access")}
          onOnlineUsers={() => setCurrentView("online-users")}
          onChangeCompany={onBackToOrgs}
          onLogout={onLogout}
        />
      </div>

      {/* Content */}
      <AnimatePresence mode="wait">
        {currentView === "dashboard" ? (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <BudgetDashboard 
              organizationName={organizationName}
              userEmail={userEmail}
              onLogout={onLogout}
              onBackToOrgs={onBackToOrgs}
            />
          </motion.div>
        ) : currentView === "documents" ? (
          <motion.div
            key="documents"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <DocumentManager organizationType="budget" />
          </motion.div>
        ) : currentView === "my-account" ? (
          <motion.div
            key="my-account"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <MyAccount userName="Duncan Cordier" userEmail={userEmail} />
          </motion.div>
        ) : currentView === "edit-mode" ? (
          <motion.div
            key="edit-mode"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <EditMode />
          </motion.div>
        ) : currentView === "user-management" ? (
          <motion.div
            key="user-management"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <UserManagement />
          </motion.div>
        ) : currentView === "history" ? (
          <motion.div
            key="history"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <HistoryManager />
          </motion.div>
        ) : currentView === "settings" ? (
          <motion.div
            key="settings"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <Settings />
          </motion.div>
        ) : currentView === "access" ? (
          <motion.div
            key="access"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <AccessManager />
          </motion.div>
        ) : currentView === "online-users" ? (
          <motion.div
            key="online-users"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <OnlineUsers userRole="admin" />
          </motion.div>
        ) : (
          <motion.div
            key="placeholder"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex items-center justify-center min-h-[400px]"
          >
            <div className="text-center">
              <h3 className="text-xl mb-2">Fonctionnalité en cours de développement</h3>
              <p className="text-muted-foreground">Cette section sera bientôt disponible</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}