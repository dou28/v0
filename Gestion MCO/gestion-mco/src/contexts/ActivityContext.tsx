import { createContext, useContext, useState, ReactNode, useEffect } from 'react';

export interface Activity {
  id: string;
  type: 'vehicle' | 'driver' | 'maintenance' | 'document' | 'other';
  action: 'created' | 'updated' | 'deleted';
  entityId: string; // ID de l'entité concernée (véhicule, chauffeur, etc.)
  entityName: string; // Nom de l'entité (ex: "ABC-123-FR", "Jean Dupont")
  description: string;
  timestamp: Date;
  details?: Record<string, any>;
}

interface ActivityContextType {
  activities: Activity[];
  addActivity: (activity: Omit<Activity, 'id' | 'timestamp'>) => void;
  removeActivitiesByEntity: (entityId: string) => void;
  clearActivities: () => void;
  getRecentActivities: (limit?: number) => Activity[];
}

const ActivityContext = createContext<ActivityContextType | undefined>(undefined);

export function ActivityProvider({ children }: { children: ReactNode }) {
  const [activities, setActivities] = useState<Activity[]>(() => {
    // Charger depuis localStorage
    const saved = localStorage.getItem('recentActivities');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Convertir les timestamps string en Date
        return parsed.map((a: any) => ({
          ...a,
          timestamp: new Date(a.timestamp)
        }));
      } catch (e) {
        console.error('Erreur lors du chargement des activités', e);
        return [];
      }
    }
    return [];
  });

  // Sauvegarder dans localStorage à chaque changement
  useEffect(() => {
    localStorage.setItem('recentActivities', JSON.stringify(activities));
  }, [activities]);

  const addActivity = (activity: Omit<Activity, 'id' | 'timestamp'>) => {
    const newActivity: Activity = {
      ...activity,
      id: `activity-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
    };

    setActivities(prev => {
      // Garder uniquement les 100 dernières activités
      const updated = [newActivity, ...prev].slice(0, 100);
      return updated;
    });
  };

  const removeActivitiesByEntity = (entityId: string) => {
    setActivities(prev => prev.filter(a => a.entityId !== entityId));
  };

  const clearActivities = () => {
    setActivities([]);
    localStorage.removeItem('recentActivities');
  };

  const getRecentActivities = (limit: number = 10) => {
    return activities.slice(0, limit);
  };

  return (
    <ActivityContext.Provider
      value={{
        activities,
        addActivity,
        removeActivitiesByEntity,
        clearActivities,
        getRecentActivities,
      }}
    >
      {children}
    </ActivityContext.Provider>
  );
}

export function useActivity() {
  const context = useContext(ActivityContext);
  if (!context) {
    throw new Error('useActivity doit être utilisé dans un ActivityProvider');
  }
  return context;
}
