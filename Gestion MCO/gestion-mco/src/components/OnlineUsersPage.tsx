import { motion } from "motion/react";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Wifi, Clock, MapPin, Monitor, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "../utils/supabase/client";

interface OnlineUser {
  id: string;
  name: string;
  email: string;
  last_seen: string | null;
  created_at: string;
}

export function OnlineUsersPage() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [users, setUsers] = useState<OnlineUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    loadOnlineUsers();
    // Rafraîchir toutes les 30 secondes
    const interval = setInterval(loadOnlineUsers, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadOnlineUsers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .order('last_seen', { ascending: false, nullsFirst: false });

      if (error) throw error;
      setUsers(data || []);
      console.log(`✅ ${data?.length || 0} utilisateurs chargés`);
    } catch (error) {
      console.error("❌ Erreur chargement utilisateurs en ligne:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatus = (lastSeen: string | null) => {
    if (!lastSeen) return "idle";
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
    const lastSeenDate = new Date(lastSeen);
    
    if (lastSeenDate > twoMinutesAgo) return "active";
    if (lastSeenDate > fiveMinutesAgo) return "away";
    return "idle";
  };

  const getLastActiveText = (lastSeen: string | null) => {
    if (!lastSeen) return "Jamais connecté";
    const diff = Date.now() - new Date(lastSeen).getTime();
    const minutes = Math.floor(diff / 60000);
    
    if (minutes < 2) return "Maintenant";
    if (minutes < 5) return `Il y a ${minutes} min`;
    if (minutes < 60) return `Il y a ${minutes} min`;
    if (minutes < 1440) return `Il y a ${Math.floor(minutes / 60)}h`;
    return `Il y a ${Math.floor(minutes / 1440)} jours`;
  };

  const onlineCount = users.filter(u => getStatus(u.last_seen) === "active").length;
  const awayCount = users.filter(u => getStatus(u.last_seen) === "away").length;
  const idleCount = users.filter(u => getStatus(u.last_seen) === "idle").length;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return (
          <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
            <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-green-400 animate-pulse" />
            En ligne
          </Badge>
        );
      case "away":
        return (
          <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30">
            <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-amber-400" />
            Absent
          </Badge>
        );
      case "idle":
        return (
          <Badge className="bg-gray-500/20 text-gray-300 border-gray-500/30">
            <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-gray-400" />
            Inactif
          </Badge>
        );
      default:
        return <Badge>Hors ligne</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h2 className="text-3xl font-bold tracking-tight">Utilisateurs en ligne</h2>
          <p className="text-muted-foreground">Activité en temps réel</p>
        </motion.div>
        <Card className="p-12 bg-white/10 backdrop-blur-xl border-white/10 shadow-2xl flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
          <span className="ml-3 text-muted-foreground">Chargement...</span>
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
        className="flex items-center justify-between flex-wrap gap-4"
      >
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl relative">
            <Wifi className="h-6 w-6 text-white" />
            <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-green-400 animate-pulse" />
          </div>
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Utilisateurs en ligne</h2>
            <p className="text-muted-foreground">Activité en temps réel</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="h-4 w-4" />
          <span>{currentTime.toLocaleTimeString("fr-FR")}</span>
        </div>
      </motion.div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="p-4 bg-white/10 backdrop-blur-xl border-white/10 shadow-lg">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-500/20 rounded-lg">
                <Wifi className="h-5 w-5 text-green-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">En ligne</p>
                <p className="text-2xl font-bold text-green-400">{onlineCount}</p>
              </div>
            </div>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <Card className="p-4 bg-white/10 backdrop-blur-xl border-white/10 shadow-lg">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-500/20 rounded-lg">
                <Clock className="h-5 w-5 text-amber-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Absent</p>
                <p className="text-2xl font-bold text-amber-400">{awayCount}</p>
              </div>
            </div>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="p-4 bg-white/10 backdrop-blur-xl border-white/10 shadow-lg">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-500/20 rounded-lg">
                <Monitor className="h-5 w-5 text-gray-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Inactif</p>
                <p className="text-2xl font-bold text-gray-400">{idleCount}</p>
              </div>
            </div>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <Card className="p-4 bg-white/10 backdrop-blur-xl border-white/10 shadow-lg">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-500/20 rounded-lg">
                <Wifi className="h-5 w-5 text-indigo-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total</p>
                <p className="text-2xl font-bold">{users.length}</p>
              </div>
            </div>
          </Card>
        </motion.div>
      </div>

      {/* Online Users List */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <Card className="overflow-hidden bg-white/10 backdrop-blur-xl border-white/10 shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-800/50 border-b border-white/10">
                <tr>
                  <th className="text-left p-4 text-sm font-semibold text-muted-foreground">Utilisateur</th>
                  <th className="text-left p-4 text-sm font-semibold text-muted-foreground">Statut</th>
                  <th className="text-left p-4 text-sm font-semibold text-muted-foreground">Dernière activité</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user, index) => (
                  <motion.tr
                    key={user.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.35 + index * 0.05 }}
                    className="border-b border-white/5 hover:bg-white/5 transition-colors"
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-500 via-emerald-500 to-teal-500 flex items-center justify-center text-white font-bold text-sm">
                            {user.name?.split(" ").map(n => n[0]).join("") || "?"}
                          </div>
                          {getStatus(user.last_seen) === "active" && (
                            <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-green-400 border-2 border-slate-900 animate-pulse" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium">{user.name}</p>
                          <p className="text-xs text-muted-foreground">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">{getStatusBadge(getStatus(user.last_seen))}</td>
                    <td className="p-4 text-sm text-muted-foreground">{getLastActiveText(user.last_seen)}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </motion.div>
    </div>
  );
}
