import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Button } from "./ui/button";
import { TaxiFleetDashboard } from "./TaxiFleetDashboard";
import { DocumentManager } from "./DocumentManager";
import { Car, FileText } from "lucide-react";

interface TaxiFleetDashboardWithDocumentsProps {
  organizationName: string;
  userEmail: string;
  onLogout: () => void;
  onBackToOrgs?: () => void;
}

export function TaxiFleetDashboardWithDocuments({
  organizationName,
  userEmail,
  onLogout,
  onBackToOrgs,
}: TaxiFleetDashboardWithDocumentsProps) {
  const [currentView, setCurrentView] = useState<"dashboard" | "documents">("dashboard");

  return (
    <div className="space-y-6">
      {/* Navigation Tabs */}
      <div className="flex items-center gap-4">
        <Button
          variant={currentView === "dashboard" ? "default" : "outline"}
          onClick={() => setCurrentView("dashboard")}
          className="shadow-3d-strong"
        >
          <Car className="mr-2 h-4 w-4" />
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

      {/* Content */}
      <AnimatePresence mode="wait">
        {currentView === "dashboard" ? (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <TaxiFleetDashboard 
              organizationName={organizationName}
              userEmail={userEmail}
              onLogout={onLogout}
              onBackToOrgs={onBackToOrgs}
            />
          </motion.div>
        ) : (
          <motion.div
            key="documents"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <DocumentManager organizationType="taxi-fleet" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}