import { motion } from "motion/react";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { History, FileEdit, Trash2, Plus, User } from "lucide-react";

const mockHistory = [
  { id: 1, user: "Duncan Cordier", action: "Création d'un budget", target: "Budget mensuel 2024", date: "2024-01-11 14:30", type: "create" },
  { id: 2, user: "Marie Dupont", action: "Modification utilisateur", target: "Jean Martin", date: "2024-01-11 12:15", type: "update" },
  { id: 3, user: "Duncan Cordier", action: "Suppression catégorie", target: "Transport", date: "2024-01-10 16:45", type: "delete" },
  { id: 4, user: "Pierre Lefebvre", action: "Ajout transaction", target: "Fournitures bureau - 150€", date: "2024-01-10 09:20", type: "create" },
  { id: 5, user: "Sophie Bernard", action: "Modification budget", target: "Budget annuel 2024", date: "2024-01-09 11:00", type: "update" },
  { id: 6, user: "Duncan Cordier", action: "Création utilisateur", target: "Nouveau membre", date: "2024-01-08 13:30", type: "create" },
  { id: 7, user: "Marie Dupont", action: "Suppression transaction", target: "Achat matériel", date: "2024-01-08 10:15", type: "delete" },
  { id: 8, user: "Jean Martin", action: "Modification profil", target: "Photo de profil", date: "2024-01-07 15:45", type: "update" },
];

export function HistoryPage() {
  const getActionIcon = (type: string) => {
    switch (type) {
      case "create":
        return <Plus className="h-4 w-4 text-green-400" />;
      case "update":
        return <FileEdit className="h-4 w-4 text-blue-400" />;
      case "delete":
        return <Trash2 className="h-4 w-4 text-red-400" />;
      default:
        return <User className="h-4 w-4" />;
    }
  };

  const getActionBadge = (type: string) => {
    switch (type) {
      case "create":
        return <Badge className="bg-green-500/20 text-green-300 border-green-500/30">Création</Badge>;
      case "update":
        return <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30">Modification</Badge>;
      case "delete":
        return <Badge className="bg-red-500/20 text-red-300 border-red-500/30">Suppression</Badge>;
      default:
        return <Badge>Action</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3"
      >
        <div className="p-3 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl">
          <History className="h-6 w-6 text-white" />
        </div>
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Historique des actions</h2>
          <p className="text-muted-foreground">Suivez toutes les modifications effectuées</p>
        </div>
      </motion.div>

      {/* Timeline */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card className="p-6 bg-white/10 backdrop-blur-xl border-white/10 shadow-2xl">
          <div className="space-y-4">
            {mockHistory.map((entry, index) => (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 + index * 0.05 }}
                className="flex items-start gap-4 p-4 rounded-lg hover:bg-white/5 transition-colors border-l-2 border-white/10"
              >
                <div className="p-2 bg-slate-800/50 rounded-lg mt-1">
                  {getActionIcon(entry.type)}
                </div>

                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold">{entry.user}</span>
                    {getActionBadge(entry.type)}
                  </div>
                  <p className="text-sm text-muted-foreground">{entry.action}</p>
                  <p className="text-sm font-medium text-indigo-300">{entry.target}</p>
                </div>

                <div className="text-sm text-muted-foreground text-right whitespace-nowrap">
                  {entry.date}
                </div>
              </motion.div>
            ))}
          </div>
        </Card>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card className="p-4 bg-white/10 backdrop-blur-xl border-white/10 shadow-lg">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-500/20 rounded-lg">
                <Plus className="h-5 w-5 text-green-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Créations</p>
                <p className="text-2xl font-bold">{mockHistory.filter(h => h.type === "create").length}</p>
              </div>
            </div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55 }}
        >
          <Card className="p-4 bg-white/10 backdrop-blur-xl border-white/10 shadow-lg">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <FileEdit className="h-5 w-5 text-blue-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Modifications</p>
                <p className="text-2xl font-bold">{mockHistory.filter(h => h.type === "update").length}</p>
              </div>
            </div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <Card className="p-4 bg-white/10 backdrop-blur-xl border-white/10 shadow-lg">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-500/20 rounded-lg">
                <Trash2 className="h-5 w-5 text-red-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Suppressions</p>
                <p className="text-2xl font-bold">{mockHistory.filter(h => h.type === "delete").length}</p>
              </div>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
