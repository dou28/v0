import { useEffect, useState } from 'react';
import { supabase } from '@/utils/supabase/client';
import { toast } from 'sonner';
import { formatDateFr } from '@/utils/formatters';

export interface Notification {
  id: string;
  type: 'vehicle' | 'driver';
  category: 'ct' | 'vidange' | 'distribution' | 'courroie' | 'revision' | 'birthday' | 'medical' | 'fco' | 'card';
  title: string;
  message: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  entityId: string;
  entityName: string;
  dueDate: Date;
  daysRemaining: number;
  metadata?: any;
  createdAt: Date;
}

interface Vehicle {
  id: string;
  immatriculation: string;
  controle_technique?: string; // Date du prochain CT
  date_vp?: string; // Date de visite périodique
  kmActuel?: number; // Kilométrage actuel
  // Révision
  derniere_revision_km?: number;
  intervalle_revision_km?: number;
  // Vidange
  dernier_vidange_km?: number;
  intervalle_vidange_km?: number;
  // Distribution
  derniere_distribution_km?: number;
  intervalle_distribution_km?: number;
  // Courroie
  derniere_courroie_km?: number;
  intervalle_courroie_km?: number;
}

interface Driver {
  id: string;
  nom: string;
  prenom: string;
  date_naissance?: string;
  visite_medicale_date?: string;
  sistel_date?: string;
  fco_date?: string;
  carte_pro_date?: string;
  carte_pro_numero?: string;
}

/**
 * Hook pour gérer les notifications automatiques basées sur les dates et kilométrages
 */
// Configuration par défaut des alertes (peut être remplacée par les paramètres de l'organisation)
const DEFAULT_ALERT_CONFIG = {
  vidange_km_before: 5000,
  distribution_km_before: 40000,
  courroie_km_before: 20000,
  revision_km_before: 5000,
  ct_days_before: 30,
  email_enabled: false,
  email_recipients: [] as string[],
};

export function useNotifications(organizationId?: string) {
  console.log(`[NOTIF DEBUG] 🎬 useNotifications initialisé avec organizationId: ${organizationId}`);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [alertConfig, setAlertConfig] = useState(DEFAULT_ALERT_CONFIG);

  const checkVehicleNotifications = async (organizationId: string): Promise<Notification[]> => {
    console.log(`[NOTIF DEBUG] 🚀 checkVehicleNotifications appelé pour organizationId: ${organizationId}`);
    const notifs: Notification[] = [];
    
    try {
      console.log(`[NOTIF DEBUG] 📡 Récupération des véhicules depuis Supabase...`);
      const { data: vehicles, error } = await supabase
        .from('vehicles')
        .select('*')
        .eq('organization_id', organizationId);

      if (error) {
        console.error(`[NOTIF DEBUG] ❌ Erreur Supabase:`, error);
        throw error;
      }
      
      console.log(`[NOTIF DEBUG] ✅ ${vehicles?.length || 0} véhicules récupérés`);

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      console.log(`[NOTIF DEBUG] Nombre de véhicules récupérés: ${vehicles?.length || 0}`);
      
      vehicles?.forEach((vehicle: any) => {
        try {
          const v = vehicle as Vehicle;
          const vehicleName = v.immatriculation || `Véhicule ${v.id.slice(0, 8)}`;
          
          // Extraire les valeurs brutes depuis Supabase (support camelCase et snake_case)
          const kmActuel = Number(vehicle.kmActuel ?? vehicle.km_actuel ?? 0);
          const derniereRevision = Number(vehicle.derniere_revision_km ?? 0);
          const intervalleRevision = Number(vehicle.intervalle_revision_km ?? 0);
          const intervalleVidange = Number(vehicle.intervalle_vidange_km ?? 0);
          const prochaineVidangeKmRaw = Number(vehicle.prochaine_vidange_km ?? 0);
          const derniereDistribution = Number(vehicle.derniere_distribution_km ?? 0);
          const intervalleDistribution = Number(vehicle.intervalle_distribution_km ?? 0);
          const derniereCourroie = Number(vehicle.derniere_courroie_km ?? 0);
          const intervalleCourroie = Number(vehicle.intervalle_courroie_km ?? 0);
          const dernierVidangeKm = Number(vehicle.dernier_vidange_km ?? vehicle.derniere_vidange_km ?? 0);
          
          // Debug: Afficher les données du véhicule
          console.log(`[NOTIF DEBUG] ========================================`);
          console.log(`[NOTIF DEBUG] Véhicule: ${vehicleName} (ID: ${v.id})`);
          console.log(`[NOTIF DEBUG] Données brutes depuis Supabase:`, {
            'kmActuel (raw)': vehicle.kmActuel,
            'km_actuel (raw)': vehicle.km_actuel,
            'derniere_revision_km (raw)': vehicle.derniere_revision_km,
            'intervalle_revision_km (raw)': vehicle.intervalle_revision_km,
            'derniere_distribution_km (raw)': vehicle.derniere_distribution_km,
            'intervalle_distribution_km (raw)': vehicle.intervalle_distribution_km,
            'derniere_courroie_km (raw)': vehicle.derniere_courroie_km,
            'intervalle_courroie_km (raw)': vehicle.intervalle_courroie_km,
            'intervalle_vidange_km (raw)': vehicle.intervalle_vidange_km,
            'prochaine_vidange_km (raw)': vehicle.prochaine_vidange_km,
            'dernier_vidange_km (raw)': vehicle.dernier_vidange_km,
            'derniere_vidange_km (raw)': vehicle.derniere_vidange_km,
          });
          console.log(`[NOTIF DEBUG] Valeurs calculées:`, {
            kmActuel,
            derniereRevision,
            intervalleRevision,
            dernierVidangeKm,
            intervalleVidange,
            prochaineVidangeKmRaw,
            derniereDistribution,
            intervalleDistribution,
            derniereCourroie,
            intervalleCourroie,
          });
          console.log(`[NOTIF DEBUG] ========================================`);

        // 1. CONTRÔLE TECHNIQUE - Alerte 30 jours avant
        if (v.controle_technique) {
          const ctDate = new Date(v.controle_technique);
          const daysRemaining = Math.ceil((ctDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          
          if (daysRemaining <= 30 && daysRemaining >= 0) {
            notifs.push({
              id: `ct-${v.id}`,
              type: 'vehicle',
              category: 'ct',
              title: '⚠️ Contrôle Technique à prévoir',
              message: `Le CT du véhicule ${vehicleName} expire dans ${daysRemaining} jours (${formatDateFr(ctDate)})`,
              priority: daysRemaining <= 7 ? 'urgent' : daysRemaining <= 15 ? 'high' : 'medium',
              entityId: v.id,
              entityName: vehicleName,
              dueDate: ctDate,
              daysRemaining,
              metadata: { controle_technique: v.controle_technique },
              createdAt: new Date(),
            });
          } else if (daysRemaining < 0) {
            notifs.push({
              id: `ct-expired-${v.id}`,
              type: 'vehicle',
              category: 'ct',
              title: '🚨 Contrôle Technique EXPIRÉ',
              message: `Le CT du véhicule ${vehicleName} est expiré depuis ${Math.abs(daysRemaining)} jours !`,
              priority: 'urgent',
              entityId: v.id,
              entityName: vehicleName,
              dueDate: ctDate,
              daysRemaining,
              metadata: { controle_technique: v.controle_technique },
              createdAt: new Date(),
            });
          }
        }

        // 2. VISITE PÉRIODIQUE (TAXI) - Alerte 30 jours avant
        if (v.date_vp) {
          const vpDate = new Date(v.date_vp);
          const daysRemaining = Math.ceil((vpDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          
          if (daysRemaining <= 30 && daysRemaining >= 0) {
            notifs.push({
              id: `vp-${v.id}`,
              type: 'vehicle',
              category: 'ct',
              title: '🚕 Visite Périodique à prévoir',
              message: `La VP du taxi ${vehicleName} expire dans ${daysRemaining} jours (${formatDateFr(vpDate)})`,
              priority: daysRemaining <= 7 ? 'urgent' : daysRemaining <= 15 ? 'high' : 'medium',
              entityId: v.id,
              entityName: vehicleName,
              dueDate: vpDate,
              daysRemaining,
              metadata: { date_vp: v.date_vp },
              createdAt: new Date(),
            });
          }
        }

        // 3. RÉVISION - Alerte selon paramètres
        // Pour calculer : derniere_revision_km + intervalle_revision_km = prochaine révision
        if (intervalleRevision === 0) {
          console.log(`[NOTIF DEBUG] ⚠️ Révision ${vehicleName}: intervalle_revision_km = 0, notification ignorée`);
        }
        if (kmActuel > 0 && derniereRevision > 0 && intervalleRevision > 0) {
          const kmCibleRevision = derniereRevision + intervalleRevision;
          const kmRestantsRevision = kmCibleRevision - kmActuel;
          
          console.log(`[NOTIF DEBUG] Calcul révision ${vehicleName}:`, {
            kmActuel,
            derniereRevision,
            intervalleRevision,
            kmCibleRevision,
            kmRestantsRevision,
            seuil: alertConfig.revision_km_before,
            shouldAlert: kmRestantsRevision <= alertConfig.revision_km_before && kmRestantsRevision >= 0
          });
          
          if (kmRestantsRevision <= alertConfig.revision_km_before && kmRestantsRevision >= 0) {
            notifs.push({
              id: `revision-${v.id}`,
              type: 'vehicle',
              category: 'revision',
              title: '🔧 Révision à prévoir',
              message: `Révision du véhicule ${vehicleName} dans ${kmRestantsRevision.toLocaleString('fr-FR')} km (Kilométrage actuel: ${kmActuel.toLocaleString('fr-FR')} km)`,
              priority: kmRestantsRevision <= 1000 ? 'urgent' : kmRestantsRevision <= 2500 ? 'high' : 'medium',
              entityId: v.id,
              entityName: vehicleName,
              dueDate: new Date(),
              daysRemaining: 0,
              metadata: { 
                km_restants: kmRestantsRevision,
                km_actuel: kmActuel,
                prochain_revision_km: kmCibleRevision
              },
              createdAt: new Date(),
            });
          } else if (kmRestantsRevision < 0) {
            notifs.push({
              id: `revision-overdue-${v.id}`,
              type: 'vehicle',
              category: 'revision',
              title: '🚨 Révision EN RETARD',
              message: `Révision du véhicule ${vehicleName} dépassée de ${Math.abs(kmRestantsRevision).toLocaleString('fr-FR')} km !`,
              priority: 'urgent',
              entityId: v.id,
              entityName: vehicleName,
              dueDate: new Date(),
              daysRemaining: 0,
              metadata: { 
                km_retard: Math.abs(kmRestantsRevision),
                km_actuel: kmActuel
              },
              createdAt: new Date(),
            });
          }
        }

        // 4. VIDANGE - Alerte selon paramètres
        // Utiliser uniquement prochaine_vidange_km (pas de calcul avec intervalle)
        const kmCibleVidange = prochaineVidangeKmRaw > 0 ? prochaineVidangeKmRaw : 0;
        
        if (kmCibleVidange === 0) {
          console.log(`[NOTIF DEBUG] ⚠️ Vidange ${vehicleName}: prochaine_vidange_km = 0, notification ignorée`);
        }
        
        if (kmActuel > 0 && kmCibleVidange > 0) {
          const kmAvantVidange = kmCibleVidange - kmActuel;
          
          console.log(`[NOTIF DEBUG] ✅ Calcul vidange ${vehicleName}:`, {
            kmActuel,
            prochaineVidangeKmRaw,
            kmCibleVidange,
            kmAvantVidange,
            seuil: alertConfig.vidange_km_before,
            shouldAlert: kmAvantVidange <= alertConfig.vidange_km_before && kmAvantVidange >= 0
          });
          
          if (kmAvantVidange <= alertConfig.vidange_km_before && kmAvantVidange >= 0) {
            notifs.push({
              id: `vidange-${v.id}`,
              type: 'vehicle',
              category: 'vidange',
              title: '🛢️ Vidange à prévoir',
              message: `Vidange du véhicule ${vehicleName} dans ${kmAvantVidange.toLocaleString('fr-FR')} km (Kilométrage actuel: ${kmActuel.toLocaleString('fr-FR')} km)`,
              priority: kmAvantVidange <= 1000 ? 'urgent' : kmAvantVidange <= 2500 ? 'high' : 'medium',
              entityId: v.id,
              entityName: vehicleName,
              dueDate: new Date(), // Pas de date précise pour le kilométrage
              daysRemaining: 0,
              metadata: { 
                km_restants: kmAvantVidange,
                km_actuel: kmActuel,
                prochain_vidange_km: kmCibleVidange
              },
              createdAt: new Date(),
            });
          } else if (kmAvantVidange < 0) {
            notifs.push({
              id: `vidange-overdue-${v.id}`,
              type: 'vehicle',
              category: 'vidange',
              title: '🚨 Vidange EN RETARD',
              message: `Vidange du véhicule ${vehicleName} dépassée de ${Math.abs(kmAvantVidange).toLocaleString('fr-FR')} km !`,
              priority: 'urgent',
              entityId: v.id,
              entityName: vehicleName,
              dueDate: new Date(),
              daysRemaining: 0,
              metadata: { 
                km_retard: Math.abs(kmAvantVidange),
                km_actuel: v.kmActuel
              },
              createdAt: new Date(),
            });
          }
        }

        // 5. DISTRIBUTION - Alerte selon paramètres
        // Utiliser prochaine_distribution_km si disponible, sinon calculer depuis derniere_distribution_km + intervalle
        // Si derniere_distribution_km = 0, utiliser kmActuel comme point de départ
        const prochaineDistributionKmRaw = Number(vehicle.prochaine_distribution_km ?? 0);
        const kmCibleDistribution = prochaineDistributionKmRaw > 0 
          ? prochaineDistributionKmRaw 
          : (intervalleDistribution > 0 
              ? (derniereDistribution > 0 ? derniereDistribution : kmActuel) + intervalleDistribution 
              : 0);
        
        if (kmCibleDistribution === 0) {
          console.log(`[NOTIF DEBUG] ⚠️ Distribution ${vehicleName}: prochaine_distribution_km = 0 ET intervalle_distribution_km = 0, notification ignorée`);
        }
        
        if (kmActuel > 0 && kmCibleDistribution > 0) {
          const kmAvantDistribution = kmCibleDistribution - kmActuel;
          
          console.log(`[NOTIF DEBUG] ✅ Calcul distribution ${vehicleName}:`, {
            prochaineDistributionKmRaw,
            derniereDistribution,
            intervalleDistribution,
            kmCibleDistribution,
            kmAvantDistribution,
            seuil: alertConfig.distribution_km_before,
            shouldAlert: kmAvantDistribution <= alertConfig.distribution_km_before && kmAvantDistribution >= 0
          });
          
          if (kmAvantDistribution <= alertConfig.distribution_km_before && kmAvantDistribution >= 0) {
            notifs.push({
              id: `distribution-${v.id}`,
              type: 'vehicle',
              category: 'distribution',
              title: '⚙️ Distribution à prévoir',
              message: `Distribution du véhicule ${vehicleName} dans ${kmAvantDistribution.toLocaleString('fr-FR')} km (Kilométrage actuel: ${kmActuel.toLocaleString('fr-FR')} km)`,
              priority: kmAvantDistribution <= 1000 ? 'urgent' : kmAvantDistribution <= 2500 ? 'high' : 'medium',
              entityId: v.id,
              entityName: vehicleName,
              dueDate: new Date(),
              daysRemaining: 0,
              metadata: { 
                km_restants: kmAvantDistribution,
                km_actuel: kmActuel,
                prochain_distribution_km: kmCibleDistribution
              },
              createdAt: new Date(),
            });
          } else if (kmAvantDistribution < 0) {
            notifs.push({
              id: `distribution-overdue-${v.id}`,
              type: 'vehicle',
              category: 'distribution',
              title: '🚨 Distribution EN RETARD',
              message: `Distribution du véhicule ${vehicleName} dépassée de ${Math.abs(kmAvantDistribution).toLocaleString('fr-FR')} km !`,
              priority: 'urgent',
              entityId: v.id,
              entityName: vehicleName,
              dueDate: new Date(),
              daysRemaining: 0,
              metadata: { 
                km_retard: Math.abs(kmAvantDistribution),
                km_actuel: v.kmActuel
              },
              createdAt: new Date(),
            });
          }
        }

        // 6. COURROIE - Alerte selon paramètres
        // Utiliser prochaine_courroie_km si disponible, sinon calculer depuis derniere_courroie_km + intervalle
        // Si derniere_courroie_km = 0, utiliser kmActuel comme point de départ
        const prochaineCourroieKmRaw = Number(vehicle.prochaine_courroie_km ?? 0);
        const kmCibleCourroie = prochaineCourroieKmRaw > 0 
          ? prochaineCourroieKmRaw 
          : (intervalleCourroie > 0 
              ? (derniereCourroie > 0 ? derniereCourroie : kmActuel) + intervalleCourroie 
              : 0);
        
        if (kmCibleCourroie === 0) {
          console.log(`[NOTIF DEBUG] ⚠️ Courroie ${vehicleName}: prochaine_courroie_km = 0 ET intervalle_courroie_km = 0, notification ignorée`);
        }
        
        if (kmActuel > 0 && kmCibleCourroie > 0) {
          const kmAvantCourroie = kmCibleCourroie - kmActuel;
          
          console.log(`[NOTIF DEBUG] ✅ Calcul courroie ${vehicleName}:`, {
            prochaineCourroieKmRaw,
            derniereCourroie,
            intervalleCourroie,
            kmCibleCourroie,
            kmAvantCourroie,
            seuil: alertConfig.courroie_km_before,
            shouldAlert: kmAvantCourroie <= alertConfig.courroie_km_before && kmAvantCourroie >= 0
          });
          
          if (kmAvantCourroie <= alertConfig.courroie_km_before && kmAvantCourroie >= 0) {
            notifs.push({
              id: `courroie-${v.id}`,
              type: 'vehicle',
              category: 'courroie',
              title: '🔧 Courroie à prévoir',
              message: `Courroie du véhicule ${vehicleName} dans ${kmAvantCourroie.toLocaleString('fr-FR')} km (Kilométrage actuel: ${kmActuel.toLocaleString('fr-FR')} km)`,
              priority: kmAvantCourroie <= 1000 ? 'urgent' : kmAvantCourroie <= 2500 ? 'high' : 'medium',
              entityId: v.id,
              entityName: vehicleName,
              dueDate: new Date(),
              daysRemaining: 0,
              metadata: { 
                km_restants: kmAvantCourroie,
                km_actuel: kmActuel,
                prochain_courroie_km: kmCibleCourroie
              },
              createdAt: new Date(),
            });
          } else if (kmAvantCourroie < 0) {
            notifs.push({
              id: `courroie-overdue-${v.id}`,
              type: 'vehicle',
              category: 'courroie',
              title: '🚨 Courroie EN RETARD',
              message: `Courroie du véhicule ${vehicleName} dépassée de ${Math.abs(kmAvantCourroie).toLocaleString('fr-FR')} km !`,
              priority: 'urgent',
              entityId: v.id,
              entityName: vehicleName,
              dueDate: new Date(),
              daysRemaining: 0,
              metadata: { 
                km_retard: Math.abs(kmAvantCourroie),
                km_actuel: v.kmActuel
              },
              createdAt: new Date(),
            });
          }
        }
        } catch (vehicleError) {
          console.error(`[NOTIF DEBUG] Erreur traitement véhicule ${vehicle?.immatriculation || 'inconnu'}:`, vehicleError);
          // Continuer avec le véhicule suivant
        }
      });
      
      console.log(`[NOTIF DEBUG] ========================================`);
      console.log(`[NOTIF DEBUG] Total notifications créées: ${notifs.length}`);
      if (notifs.length > 0) {
        console.log(`[NOTIF DEBUG] ✅ Liste des notifications:`);
        notifs.forEach((n, index) => {
          console.log(`[NOTIF DEBUG] ${index + 1}. [${n.priority.toUpperCase()}] ${n.title}`);
          console.log(`[NOTIF DEBUG]    Message: ${n.message}`);
          console.log(`[NOTIF DEBUG]    Catégorie: ${n.category}`);
          console.log(`[NOTIF DEBUG]    Métadonnées:`, n.metadata);
        });
      } else {
        console.log(`[NOTIF DEBUG] ⚠️ Aucune notification créée.`);
        console.log(`[NOTIF DEBUG] Vérifiez que les véhicules ont:`);
        console.log(`[NOTIF DEBUG] - kmActuel > 0`);
        console.log(`[NOTIF DEBUG] - derniere_revision_km > 0 ET intervalle_revision_km > 0`);
        console.log(`[NOTIF DEBUG] - derniere_distribution_km > 0 ET intervalle_distribution_km > 0`);
        console.log(`[NOTIF DEBUG] - derniere_courroie_km > 0 ET intervalle_courroie_km > 0`);
        console.log(`[NOTIF DEBUG] - prochaine_vidange_km > 0 OU (dernier_vidange_km > 0 ET intervalle_vidange_km > 0)`);
        console.log(`[NOTIF DEBUG] Configuration des seuils:`, alertConfig);
      }
      console.log(`[NOTIF DEBUG] ========================================`);
    } catch (error) {
      console.error('Erreur checkVehicleNotifications:', error);
    }

    return notifs;
  };

  const checkDriverNotifications = async (organizationId: string): Promise<Notification[]> => {
    const notifs: Notification[] = [];
    
    try {
      const { data: drivers, error } = await supabase
        .from('drivers')
        .select('*')
        .eq('organization_id', organizationId);

      if (error) throw error;

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      drivers?.forEach((driver: any) => {
        const d = driver as Driver;
        const driverName = `${d.prenom || ''} ${d.nom || ''}`.trim() || `Chauffeur ${d.id.slice(0, 8)}`;

        // 1. ANNIVERSAIRES - Notification le jour J
        if (d.date_naissance) {
          const birthDate = new Date(d.date_naissance);
          const thisYearBirthday = new Date(today.getFullYear(), birthDate.getMonth(), birthDate.getDate());
          const daysUntilBirthday = Math.ceil((thisYearBirthday.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          
          if (daysUntilBirthday === 0) {
            notifs.push({
              id: `birthday-${d.id}`,
              type: 'driver',
              category: 'birthday',
              title: '🎂 Anniversaire aujourd\'hui !',
              message: `C'est l'anniversaire de ${driverName} aujourd'hui !`,
              priority: 'low',
              entityId: d.id,
              entityName: driverName,
              dueDate: thisYearBirthday,
              daysRemaining: 0,
              metadata: { date_naissance: d.date_naissance },
              createdAt: new Date(),
            });
          } else if (daysUntilBirthday > 0 && daysUntilBirthday <= 7) {
            notifs.push({
              id: `birthday-upcoming-${d.id}`,
              type: 'driver',
              category: 'birthday',
              title: '🎂 Anniversaire à venir',
              message: `L'anniversaire de ${driverName} est dans ${daysUntilBirthday} jour${daysUntilBirthday > 1 ? 's' : ''}`,
              priority: 'low',
              entityId: d.id,
              entityName: driverName,
              dueDate: thisYearBirthday,
              daysRemaining: daysUntilBirthday,
              metadata: { date_naissance: d.date_naissance },
              createdAt: new Date(),
            });
          }
        }

        // 2. VISITE MÉDICALE - Alerte 30 jours avant
        if (d.visite_medicale_date) {
          const vmDate = new Date(d.visite_medicale_date);
          const daysRemaining = Math.ceil((vmDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          
          if (daysRemaining <= 30 && daysRemaining >= 0) {
            notifs.push({
              id: `medical-${d.id}`,
              type: 'driver',
              category: 'medical',
              title: '🏥 Visite médicale à prévoir',
              message: `Visite médicale de ${driverName} expire dans ${daysRemaining} jours (${formatDateFr(vmDate)})`,
              priority: daysRemaining <= 7 ? 'urgent' : daysRemaining <= 15 ? 'high' : 'medium',
              entityId: d.id,
              entityName: driverName,
              dueDate: vmDate,
              daysRemaining,
              metadata: { visite_medicale_date: d.visite_medicale_date },
              createdAt: new Date(),
            });
          }
        }

        // 3. SISTEL (TAXI) - Alerte 30 jours avant
        if (d.sistel_date) {
          const sistelDate = new Date(d.sistel_date);
          const daysRemaining = Math.ceil((sistelDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          
          if (daysRemaining <= 30 && daysRemaining >= 0) {
            notifs.push({
              id: `sistel-${d.id}`,
              type: 'driver',
              category: 'medical',
              title: '🚕 SISTEL à renouveler',
              message: `SISTEL de ${driverName} expire dans ${daysRemaining} jours (${formatDateFr(sistelDate)})`,
              priority: daysRemaining <= 7 ? 'urgent' : daysRemaining <= 15 ? 'high' : 'medium',
              entityId: d.id,
              entityName: driverName,
              dueDate: sistelDate,
              daysRemaining,
              metadata: { sistel_date: d.sistel_date },
              createdAt: new Date(),
            });
          }
        }

        // 4. FCO - Alerte 30 jours avant avec numéro carte pro
        if (d.fco_date) {
          const fcoDate = new Date(d.fco_date);
          const daysRemaining = Math.ceil((fcoDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          
          if (daysRemaining <= 30 && daysRemaining >= 0) {
            const carteProInfo = d.carte_pro_numero ? ` (Carte pro: ${d.carte_pro_numero})` : '';
            notifs.push({
              id: `fco-${d.id}`,
              type: 'driver',
              category: 'fco',
              title: '📋 FCO à renouveler',
              message: `FCO de ${driverName} expire dans ${daysRemaining} jours (${formatDateFr(fcoDate)})${carteProInfo}`,
              priority: daysRemaining <= 7 ? 'urgent' : daysRemaining <= 15 ? 'high' : 'medium',
              entityId: d.id,
              entityName: driverName,
              dueDate: fcoDate,
              daysRemaining,
              metadata: { 
                fco_date: d.fco_date,
                carte_pro_numero: d.carte_pro_numero
              },
              createdAt: new Date(),
            });
          }
        }

        // 5. CARTE PRO - Alerte 30 jours avant avec numéro
        if (d.carte_pro_date) {
          const carteDate = new Date(d.carte_pro_date);
          const daysRemaining = Math.ceil((carteDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          
          if (daysRemaining <= 30 && daysRemaining >= 0) {
            const carteProInfo = d.carte_pro_numero ? ` (N° ${d.carte_pro_numero})` : '';
            notifs.push({
              id: `card-${d.id}`,
              type: 'driver',
              category: 'card',
              title: '🪪 Carte professionnelle à renouveler',
              message: `Carte pro de ${driverName} expire dans ${daysRemaining} jours (${formatDateFr(carteDate)})${carteProInfo}`,
              priority: daysRemaining <= 7 ? 'urgent' : daysRemaining <= 15 ? 'high' : 'medium',
              entityId: d.id,
              entityName: driverName,
              dueDate: carteDate,
              daysRemaining,
              metadata: { 
                carte_pro_date: d.carte_pro_date,
                carte_pro_numero: d.carte_pro_numero
              },
              createdAt: new Date(),
            });
          }
        }
      });
    } catch (error) {
      console.error('Erreur checkDriverNotifications:', error);
    }

    return notifs;
  };

  const loadNotifications = async () => {
    console.log(`[NOTIF DEBUG] 🔄 loadNotifications appelé - organizationId: ${organizationId}`);
    if (!organizationId) {
      console.log('[NOTIF DEBUG] ⏭️ Pas d\'organizationId, notifications vides');
      setNotifications([]);
      setLoading(false);
      return;
    }

    console.log(`[NOTIF DEBUG] 🔄 Chargement des notifications pour l'organisation: ${organizationId}`);
    setLoading(true);
    try {
      const [vehicleNotifs, driverNotifs] = await Promise.all([
        checkVehicleNotifications(organizationId),
        checkDriverNotifications(organizationId),
      ]);

      console.log(`[NOTIF DEBUG] 📊 Résultats: ${vehicleNotifs.length} notifications véhicules, ${driverNotifs.length} notifications chauffeurs`);

      const allNotifs = [...vehicleNotifs, ...driverNotifs];
      
      // Trier par priorité et jours restants
      const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };
      allNotifs.sort((a, b) => {
        const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
        if (priorityDiff !== 0) return priorityDiff;
        return a.daysRemaining - b.daysRemaining;
      });

      console.log(`[NOTIF DEBUG] ✅ ${allNotifs.length} notifications totales après tri`);
      setNotifications(allNotifs);
    } catch (error) {
      console.error('[NOTIF DEBUG] ❌ Erreur loadNotifications:', error);
      toast.error('Erreur lors du chargement des notifications');
    } finally {
      setLoading(false);
    }
  };

  // Charger la configuration des alertes depuis Supabase
  useEffect(() => {
    const loadAlertConfig = async () => {
      if (!organizationId) return;

      try {
        const { data, error } = await supabase
          .from('organization_settings')
          .select('settings')
          .eq('organization_id', organizationId)
          .single();

        if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
          console.error('Erreur chargement config alertes:', error);
          return;
        }

        // La colonne 'settings' est un JSONB qui peut contenir 'notification_config'
        const notificationConfig = data?.settings?.notification_config;
        if (notificationConfig) {
          const config = notificationConfig;
          setAlertConfig({
            vidange_km_before: config.vidange_km_before ?? DEFAULT_ALERT_CONFIG.vidange_km_before,
            distribution_km_before: config.distribution_km_before ?? DEFAULT_ALERT_CONFIG.distribution_km_before,
            courroie_km_before: config.courroie_km_before ?? DEFAULT_ALERT_CONFIG.courroie_km_before,
            revision_km_before: config.revision_km_before ?? DEFAULT_ALERT_CONFIG.revision_km_before,
            ct_days_before: config.ct_days_before ?? DEFAULT_ALERT_CONFIG.ct_days_before,
            email_enabled: config.email_enabled ?? DEFAULT_ALERT_CONFIG.email_enabled,
            email_recipients: config.email_recipients ?? DEFAULT_ALERT_CONFIG.email_recipients,
          });
        }
      } catch (error) {
        console.error('Erreur chargement config alertes:', error);
      }
    };

    loadAlertConfig();
  }, [organizationId]);

  // Fonction pour envoyer les notifications par email
  const sendEmailNotifications = async (notifs: Notification[]) => {
    if (!alertConfig.email_enabled || alertConfig.email_recipients.length === 0 || notifs.length === 0) {
      return;
    }

    try {
      // Grouper les notifications par priorité
      const urgentNotifs = notifs.filter(n => n.priority === 'urgent');
      const highNotifs = notifs.filter(n => n.priority === 'high');
      
      if (urgentNotifs.length === 0 && highNotifs.length === 0) {
        return; // Ne pas envoyer d'email s'il n'y a que des notifications de priorité moyenne ou faible
      }

      const emailBody = `
        <h2>Alertes de maintenance - ${formatDateFr(new Date())}</h2>
        
        ${urgentNotifs.length > 0 ? `
          <h3 style="color: red;">🚨 URGENT (${urgentNotifs.length})</h3>
          <ul>
            ${urgentNotifs.map(n => `<li><strong>${n.title}</strong><br/>${n.message}</li>`).join('')}
          </ul>
        ` : ''}
        
        ${highNotifs.length > 0 ? `
          <h3 style="color: orange;">⚠️ Prioritaire (${highNotifs.length})</h3>
          <ul>
            ${highNotifs.map(n => `<li><strong>${n.title}</strong><br/>${n.message}</li>`).join('')}
          </ul>
        ` : ''}
        
        <p><small>Cet email a été envoyé automatiquement par le système de gestion de flotte.</small></p>
      `;

      // Appeler une fonction Supabase Edge Function pour envoyer l'email
      // Note: Vous devrez créer cette fonction dans Supabase
      const { error } = await supabase.functions.invoke('send-notification-email', {
        body: {
          recipients: alertConfig.email_recipients,
          subject: `Alertes de maintenance - ${urgentNotifs.length} urgent${urgentNotifs.length > 1 ? 's' : ''}, ${highNotifs.length} prioritaire${highNotifs.length > 1 ? 's' : ''}`,
          html: emailBody,
        },
      });

      if (error) {
        console.error('Erreur envoi email notifications:', error);
        // Ne pas afficher d'erreur à l'utilisateur pour ne pas perturber l'expérience
      } else {
        console.log(`[NOTIF EMAIL] Email envoyé à ${alertConfig.email_recipients.length} destinataire(s)`);
      }
    } catch (error) {
      console.error('Erreur envoi email notifications:', error);
    }
  };

  useEffect(() => {
    console.log(`[NOTIF DEBUG] ⚡ useEffect déclenché - organizationId: ${organizationId}, alertConfig:`, alertConfig);
    loadNotifications();
    
    // Rafraîchir toutes les 5 minutes
    const interval = setInterval(() => {
      console.log(`[NOTIF DEBUG] 🔄 Rafraîchissement automatique des notifications`);
      loadNotifications();
    }, 5 * 60 * 1000);
    
    return () => {
      console.log(`[NOTIF DEBUG] 🧹 Nettoyage de l'intervalle`);
      clearInterval(interval);
    };
  }, [organizationId, alertConfig]);

  // Envoyer les emails lorsque de nouvelles notifications urgentes/prioritaires apparaissent
  useEffect(() => {
    if (notifications.length > 0 && alertConfig.email_enabled) {
      sendEmailNotifications(notifications);
    }
  }, [notifications.length]); // Seulement quand le nombre de notifications change

  return {
    notifications,
    loading,
    refresh: loadNotifications,
    urgentCount: notifications.filter(n => n.priority === 'urgent').length,
    highCount: notifications.filter(n => n.priority === 'high').length,
  };
}
