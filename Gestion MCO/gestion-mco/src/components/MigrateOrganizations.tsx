import { useState } from "react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Database, Download, CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { projectId } from "../utils/supabase/info";
import { authenticatedFetch } from "../utils/auth";
import { motion } from "motion/react";

export function MigrateOrganizations() {
  const [migrating, setMigrating] = useState(false);
  const [migrationResult, setMigrationResult] = useState<any>(null);

  const handleMigrate = async () => {
    try {
      setMigrating(true);
      setMigrationResult(null);

      console.log("🔄 Starting migration from Supabase to KV store...");
      
      // Log du token pour diagnostique
      console.log("🔍 Checking authentication token...");
      
      const response = await authenticatedFetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/organizations/migrate-from-supabase`,
        {
          method: "POST",
        }
      );

      console.log("📡 Response status:", response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("❌ Error response:", errorText);
        
        let error;
        try {
          error = JSON.parse(errorText);
        } catch {
          error = { error: errorText };
        }
        
        throw new Error(error.error || error.message || "Erreur lors de la migration");
      }

      const result = await response.json();
      console.log("✅ Migration successful:", result);

      setMigrationResult(result);
      toast.success(
        `🎉 Migration réussie !\n${result.migratedCount} organisations importées`
      );
    } catch (error) {
      console.error("❌ Migration error:", error);
      toast.error(
        error instanceof Error ? error.message : "Erreur lors de la migration"
      );
    } finally {
      setMigrating(false);
    }
  };

  return (
    <Card className="p-6 glass-card border-2 border-blue-500/30">
      <div className="flex items-start gap-4">
        <div className="p-3 bg-blue-500/20 rounded-xl">
          <Database className="h-6 w-6 text-blue-500" />
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-lg mb-2">
            Migration des Organisations
          </h3>
          <p className="text-sm text-muted-foreground mb-4">
            Importez vos organisations existantes depuis Supabase vers le système KV store.
            Cette opération est sûre et ne supprimera pas vos données Supabase.
          </p>

          {migrationResult ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-3"
            >
              <div className="flex items-center gap-2 text-green-500">
                <CheckCircle2 className="h-5 w-5" />
                <span className="font-medium">{migrationResult.message}</span>
              </div>

              {migrationResult.organizations && migrationResult.organizations.length > 0 && (
                <div className="space-y-2 p-4 bg-accent/50 rounded-lg">
                  <p className="text-sm font-medium">Organisations migrées :</p>
                  <ul className="space-y-1">
                    {migrationResult.organizations.map((org: any) => (
                      <li key={org.id} className="text-sm text-muted-foreground flex items-center gap-2">
                        <CheckCircle2 className="h-3 w-3 text-green-500" />
                        {org.name} ({org.type})
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <Button
                onClick={() => setMigrationResult(null)}
                variant="outline"
                size="sm"
              >
                Fermer
              </Button>
            </motion.div>
          ) : (
            <Button
              onClick={handleMigrate}
              disabled={migrating}
              className="shadow-3d"
            >
              {migrating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Migration en cours...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Migrer depuis Supabase
                </>
              )}
            </Button>
          )}

          <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-yellow-500 mt-0.5" />
              <p className="text-xs text-yellow-600 dark:text-yellow-400">
                <strong>Note :</strong> Cette migration est recommandée si vous ne voyez pas vos organisations existantes.
                Elle copie les données de Supabase vers le KV store et lie automatiquement le créateur de chaque organisation.
              </p>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}