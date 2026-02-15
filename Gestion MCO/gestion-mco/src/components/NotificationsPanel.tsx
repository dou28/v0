import { motion, AnimatePresence } from "motion/react";
import { Bell, X, AlertTriangle, Clock, Car, User, Settings } from "lucide-react";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { ScrollArea } from "./ui/scroll-area";
import { useNotifications, Notification } from "@/hooks/useNotifications";
import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./ui/sheet";

interface NotificationsPanelProps {
  organizationId?: string;
  userRole?: string;
}

export function NotificationsPanel({ organizationId, userRole }: NotificationsPanelProps) {
  const { notifications, loading, urgentCount, highCount, refresh } = useNotifications(organizationId);
  const [isOpen, setIsOpen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const isAdmin = userRole === 'admin' || userRole === 'creator';

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'high':
        return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
      case 'medium':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      default:
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    }
  };

  const getPriorityLabel = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return 'URGENT';
      case 'high':
        return 'Prioritaire';
      case 'medium':
        return 'Moyen';
      default:
        return 'Info';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'ct':
      case 'vidange':
      case 'distribution':
      case 'courroie':
      case 'revision':
        return <Car className="h-4 w-4" />;
      default:
        return <User className="h-4 w-4" />;
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" className="relative shadow-3d">
          <Bell className="h-5 w-5" />
          {notifications.length > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
            >
              {notifications.length}
            </motion.span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Notifications et Alertes
            {notifications.length > 0 && (
              <Badge variant="outline" className="ml-auto">
                {notifications.length}
              </Badge>
            )}
            {isAdmin && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowSettings(!showSettings)}
                className="ml-2"
                title="Paramètres des alertes"
              >
                <Settings className="h-4 w-4" />
              </Button>
            )}
          </SheetTitle>
          <SheetDescription>
            Alertes automatiques basées sur les dates et kilométrages
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-4">
          {/* Résumé */}
          <div className="grid grid-cols-2 gap-2">
            <Card className="p-3 bg-red-500/10 border-red-500/20">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-500" />
                <div>
                  <p className="text-xs text-muted-foreground">Urgent</p>
                  <p className="text-lg font-bold text-red-500">{urgentCount}</p>
                </div>
              </div>
            </Card>
            <Card className="p-3 bg-orange-500/10 border-orange-500/20">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-orange-500" />
                <div>
                  <p className="text-xs text-muted-foreground">Prioritaire</p>
                  <p className="text-lg font-bold text-orange-500">{highCount}</p>
                </div>
              </div>
            </Card>
          </div>

          {/* Paramètres Admin */}
          {isAdmin && showSettings && (
            <Card className="p-4 bg-blue-500/10 border-blue-500/20">
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Settings className="h-4 w-4" />
                Paramètres des alertes
              </h3>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center">
                  <span>Vidange (km avant échéance)</span>
                  <span className="font-mono">5 000 km</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Distribution (km avant échéance)</span>
                  <span className="font-mono">40 000 km</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Courroie accessoires (km avant)</span>
                  <span className="font-mono">20 000 km</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>CT / Visites / FCO (jours avant)</span>
                  <span className="font-mono">30 jours</span>
                </div>
                <p className="text-muted-foreground italic mt-2">
                  💡 Configuration avancée disponible prochainement
                </p>
              </div>
            </Card>
          )}

          {/* Liste des notifications */}
          <ScrollArea className="h-[calc(100vh-280px)]">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : notifications.length === 0 ? (
              <Card className="p-8 text-center">
                <Bell className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground">Aucune notification</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Toutes vos alertes sont à jour ! 🎉
                </p>
              </Card>
            ) : (
              <div className="space-y-3">
                <AnimatePresence>
                  {notifications.map((notif, index) => (
                    <motion.div
                      key={notif.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <Card className={`p-4 hover:shadow-lg transition-shadow border-l-4 ${
                        notif.priority === 'urgent' ? 'border-l-red-500' : 
                        notif.priority === 'high' ? 'border-l-orange-500' :
                        notif.priority === 'medium' ? 'border-l-yellow-500' :
                        'border-l-blue-500'
                      }`}>
                        <div className="space-y-2">
                          {/* Header */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 flex-1">
                              {getCategoryIcon(notif.category)}
                              <h4 className="font-semibold text-sm leading-tight">
                                {notif.title}
                              </h4>
                            </div>
                            <Badge className={`text-[10px] ${getPriorityColor(notif.priority)}`}>
                              {getPriorityLabel(notif.priority)}
                            </Badge>
                          </div>

                          {/* Message */}
                          <p className="text-sm text-muted-foreground">
                            {notif.message}
                          </p>

                          {/* Type Badge */}
                          <div className="flex items-center gap-2 pt-2">
                            <Badge variant="outline" className="text-xs">
                              {notif.type === 'vehicle' ? '🚗 Véhicule' : '👤 Chauffeur'}
                            </Badge>
                            {notif.daysRemaining !== 0 && (
                              <span className="text-xs text-muted-foreground flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {notif.daysRemaining > 0 
                                  ? `Dans ${notif.daysRemaining} jour${notif.daysRemaining > 1 ? 's' : ''}`
                                  : `En retard de ${Math.abs(notif.daysRemaining)} jour${Math.abs(notif.daysRemaining) > 1 ? 's' : ''}`
                                }
                              </span>
                            )}
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </ScrollArea>

          {/* Actions */}
          {notifications.length > 0 && (
            <div className="border-t pt-4 space-y-2">
              <Button
                variant="outline"
                className="w-full"
                onClick={refresh}
                disabled={loading}
              >
                🔄 Actualiser
              </Button>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
