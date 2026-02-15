import { createContext, useContext, useState, ReactNode, useEffect, useRef, useMemo } from 'react';
import { toast } from 'sonner';
import * as dataService from '@/services/dataService';
import { logError } from '@/utils/secureLogger';
import { hapticSuccess } from '@/utils/haptics';
import { useVehiclesQuery } from '@/hooks/useVehiclesQuery';
import { useDriversQuery } from '@/hooks/useDriversQuery';
import { useQueryClient } from '@tanstack/react-query';

export interface Vehicle {
  id: string;
  immatriculation: string;
  marque: string;
  modele: string;
  finition?: string;
  couleur?: string;
  type: string;
  statut: "En service" | "Maintenance" | "Disponible" | "Hors service";
  chauffeur?: string;
  km: string;
  kmActuel: number;
  date_releve_km?: string;
  annee_mise_circulation: string;
  nombre_places: number;
  derniere_revision_km: number;
  derniere_distribution_km: number;
  derniere_courroie_km: number;
  derniere_vidange_km?: number;
  intervalle_revision_km: number;
  intervalle_distribution_km: number;
  intervalle_courroie_km: number;
  intervalle_vidange_km: number;
  prochaine_vidange_km: number;
  controle_technique: string;
  photo?: string;
  isTaxi: boolean;
  date_vp?: string;
  isTpmr: boolean;
  attelage: boolean;
  frontTireSize?: string;
  history_sheet_url?: string; // URL du Google Sheet pour l'historique des interventions
  rearTireSize?: string;
  engineOilType?: string;
  engineOilCapacity?: string;
  coolantType?: string;
  ads_commune?: string;
  ads_postal_code?: string;
  departure_city?: string;
  departure_city_postal_code?: string;
  departure_lat?: number;
  departure_lng?: number;
  custom_fields?: Array<{ id: string; label: string; value: string }>;
  // Crédit
  hasCredit?: boolean;
  creditType?: "Crédit Classique" | "Crédit-bail";
  creditAmount?: number;
  /** Montant hors taxes (€) */
  creditAmountHT?: number;
  /** TVA récupérable (€) - Crédit-bail uniquement, 20 % par défaut */
  creditTVA?: number;
  creditMonthlyPayment?: number;
  creditStartDate?: string;
  creditEndDate?: string;
  creditBank?: string;
  /** Numéro VIN (17 caractères, majuscules) */
  vin?: string;
}

export interface Driver {
  id: string;
  nom: string;
  prenom: string;
  tel: string;
  email: string;
  statut: "Disponible" | "En route" | "En congé" | "Indisponible";
  vehicule?: string;
  dateEntree: string;
  visite_medicale: string;
  visite_sistel: string;
  isTaxi: boolean;
  fco_date?: string;
  carte_pro_numero?: string;
  carte_pro_validite?: string;
  technical_json?: Record<string, any>; // Données techniques (FCO - Date de validité, Numéros Carte PRO, etc.)
  custom_fields?: Array<{ id: string; label: string; value: string }>;
}

export interface Note {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  priority: "low" | "medium" | "high" | "urgent";
  createdBy: string;
  createdAt: string;
  completedAt?: string;
  completedBy?: string;
  vehicleId?: string;
  vehiclePlate?: string;
  driverId?: string;
  driverName?: string;
}

export interface Intervention {
  id: string;
  date: string;
  lieu: string;
  type: string;
  description: string;
  remarques?: string; // Ce qui a été remarqué
  cout: number;
  kilometrage?: number; // Kilométrage au moment de l'intervention
  vehiculeId: string;
  factures: any[];
  /** Immatriculation du véhicule au moment de l'intervention (liaison factures) */
  vehicle_immatriculation?: string;
  /** VIN du véhicule au moment de l'intervention (liaison factures) */
  vehicle_vin?: string;
  /** Catégorie : entretien, mecanique, freinage, liaison_au_sol, electronique, carrosserie, reparation, pneus, controle_technique, autre */
  category?: string;
  /** Nom du garage (extrait facture) */
  garage_name?: string;
  /** Montant HT (€) pour rapport TVA */
  amount_ht?: number;
  /** Montant TVA (€) pour rapport TVA */
  tva_amount?: number;
  /** Chemin Storage du document facture lié */
  facture_document_path?: string;
}

export interface DriverAssignment {
  id: string;
  organization_id: string;
  vehicle_id: string;
  driver_id: string;
  vehicle_immatriculation: string;
  driver_name: string;
  assignment_date: string;
  unassignment_date?: string;
  status: 'assigned' | 'unassigned';
  notes?: string;
  created_at: string;
  updated_at: string;
}

interface DataContextType {
  vehicles: Vehicle[];
  drivers: Driver[];
  notes: Note[];
  interventions: Intervention[];
  driverAssignments: DriverAssignment[];
  loading: boolean;
  organizationId: string | null;
  addVehicle: (vehicle: Omit<Vehicle, 'id'>) => Promise<void>;
  updateVehicle: (id: string, vehicle: Partial<Vehicle>) => Promise<void>;
  deleteVehicle: (id: string) => Promise<void>;
  addDriver: (driver: Omit<Driver, 'id'>) => Promise<void>;
  updateDriver: (id: string, driver: Partial<Driver>) => Promise<void>;
  deleteDriver: (id: string) => Promise<void>;
  addNote: (note: Omit<Note, 'id'>) => Promise<void>;
  updateNote: (id: string, note: Partial<Note>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  addIntervention: (intervention: Omit<Intervention, 'id'>) => Promise<string | null>;
  updateIntervention: (id: string, intervention: Partial<Intervention>) => Promise<void>;
  deleteIntervention: (id: string) => Promise<void>;
  refreshInterventions?: () => Promise<void>;
  refreshData: () => Promise<void>;
  getVehicleById: (id: string) => Vehicle | undefined;
  getDriverById: (id: string) => Driver | undefined;
  getNoteById: (id: string) => Note | undefined;
  getVehicleAssignmentHistory: (vehicleId: string) => DriverAssignment[];
}

const DataContext = createContext<DataContextType | undefined>(undefined);

function mapVehicleFromDb(vehicle: Record<string, unknown>): Vehicle {
  return {
    ...vehicle,
    kmActuel: (vehicle.kmActuel ?? vehicle.km_actuel ?? 0) as number,
    date_releve_km: (vehicle.date_releve_km ?? vehicle.date_releve_km) as string | undefined,
    derniere_revision_km: (vehicle.derniere_revision_km ?? 0) as number,
    derniere_distribution_km: (vehicle.derniere_distribution_km ?? 0) as number,
    derniere_courroie_km: (vehicle.derniere_courroie_km ?? 0) as number,
    derniere_vidange_km: (vehicle.derniere_vidange_km ?? undefined) as number | undefined,
    intervalle_revision_km: (vehicle.intervalle_revision_km ?? 0) as number,
    intervalle_distribution_km: (vehicle.intervalle_distribution_km ?? 0) as number,
    intervalle_courroie_km: (vehicle.intervalle_courroie_km ?? 0) as number,
    intervalle_vidange_km: (vehicle.intervalle_vidange_km ?? 0) as number,
    hasCredit: vehicle.has_credit as boolean | undefined,
    creditType: vehicle.credit_type as Vehicle['creditType'],
    creditAmount: vehicle.credit_amount as number | undefined,
    creditAmountHT: vehicle.credit_amount_ht as number | undefined,
    creditTVA: vehicle.credit_tva as number | undefined,
    creditMonthlyPayment: vehicle.credit_monthly_payment as number | undefined,
    creditStartDate: vehicle.credit_start_date as string | undefined,
    creditEndDate: vehicle.credit_end_date as string | undefined,
    creditBank: vehicle.credit_bank as string | undefined,
    coolantType: vehicle.coolant_type as string | undefined,
    vin: (vehicle.vin as string | undefined) ?? undefined,
  } as Vehicle;
}

function mapVehicleToDb(vehicle: Record<string, unknown>): Record<string, unknown> {
  const mapped: Record<string, unknown> = { ...vehicle };
  if (vehicle.kmActuel !== undefined) {
    mapped.km_actuel = vehicle.kmActuel;
    delete mapped.kmActuel;
  }
  // Conserver derniere_vidange_km, derniere_revision_km, etc. (déjà en snake_case)
  if (vehicle.derniere_vidange_km !== undefined) mapped.derniere_vidange_km = vehicle.derniere_vidange_km;
  if (vehicle.derniere_revision_km !== undefined) mapped.derniere_revision_km = vehicle.derniere_revision_km;
  if (vehicle.derniere_distribution_km !== undefined) mapped.derniere_distribution_km = vehicle.derniere_distribution_km;
  if (vehicle.derniere_courroie_km !== undefined) mapped.derniere_courroie_km = vehicle.derniere_courroie_km;
  if (vehicle.hasCredit !== undefined) {
    mapped.has_credit = vehicle.hasCredit;
    delete mapped.hasCredit;
  }
  if (vehicle.creditType !== undefined) {
    mapped.credit_type = vehicle.creditType;
    delete mapped.creditType;
  }
  if (vehicle.creditAmount !== undefined) {
    mapped.credit_amount = vehicle.creditAmount;
    delete mapped.creditAmount;
  }
  if (vehicle.creditAmountHT !== undefined) {
    mapped.credit_amount_ht = vehicle.creditAmountHT;
    delete mapped.creditAmountHT;
  }
  if (vehicle.creditTVA !== undefined) {
    mapped.credit_tva = vehicle.creditTVA;
    delete mapped.creditTVA;
  }
  if (vehicle.creditMonthlyPayment !== undefined) {
    mapped.credit_monthly_payment = vehicle.creditMonthlyPayment;
    delete mapped.creditMonthlyPayment;
  }
  if (vehicle.creditStartDate !== undefined) {
    const v = vehicle.creditStartDate as string;
    if (v?.trim()) {
      try {
        const date = new Date(v);
        mapped.credit_start_date = !isNaN(date.getTime()) ? date.toISOString() : null;
      } catch {
        mapped.credit_start_date = null;
      }
    } else mapped.credit_start_date = null;
    delete mapped.creditStartDate;
  }
  if (vehicle.creditEndDate !== undefined) {
    const v = vehicle.creditEndDate as string;
    if (v?.trim()) {
      try {
        const date = new Date(v);
        mapped.credit_end_date = !isNaN(date.getTime()) ? date.toISOString() : null;
      } catch {
        mapped.credit_end_date = null;
      }
    } else mapped.credit_end_date = null;
    delete mapped.creditEndDate;
  }
  if (vehicle.creditBank !== undefined) {
    mapped.credit_bank = vehicle.creditBank;
    delete mapped.creditBank;
  }
  if (vehicle.coolantType !== undefined) {
    mapped.coolant_type = vehicle.coolantType;
    delete mapped.coolantType;
  }
  if (vehicle.vin !== undefined) {
    mapped.vin = vehicle.vin ? String(vehicle.vin).toUpperCase() : null;
  }
  return mapped;
}

export function DataProvider({
  children,
  organizationIdProp,
}: {
  children: ReactNode;
  /** Quand fourni (ex. dashboard), prioritaire sur localStorage pour éviter "je n'ai plus rien". */
  organizationIdProp?: string | null;
}) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [interventions, setInterventions] = useState<Intervention[]>([]);
  const [driverAssignments, setDriverAssignments] = useState<DriverAssignment[]>([]);
  const [loadingRest, setLoadingRest] = useState(true);
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const useProp = organizationIdProp !== undefined;

  // Local-First : véhicules et chauffeurs via React Query (cache 2 min)
  const effectiveOrgId = useProp ? (organizationIdProp ?? null) : organizationId;
  const vehiclesQuery = useVehiclesQuery({ organizationId: effectiveOrgId, enabled: !!effectiveOrgId });
  const driversQuery = useDriversQuery({ organizationId: effectiveOrgId, enabled: !!effectiveOrgId });

  const vehicles = useMemo(
    () => (vehiclesQuery.data ?? []).map((row) => mapVehicleFromDb(row as Record<string, unknown>)),
    [vehiclesQuery.data]
  );
  const drivers = useMemo(() => driversQuery.data ?? [], [driversQuery.data]);
  const loading = vehiclesQuery.isLoading || driversQuery.isLoading || loadingRest;

  // Cache 30 s pour notes, interventions, assignments (hors React Query)
  const restCacheRef = useRef<{
    orgId: string | null;
    timestamp: number;
    data: { notes: Note[]; interventions: Intervention[]; assignments: DriverAssignment[] } | null;
  }>({ orgId: null, timestamp: 0, data: null });

  const fetchData = async (orgId: string | null) => {
    try {
      if (!orgId) {
        setNotes([]);
        setInterventions([]);
        setDriverAssignments([]);
        setLoadingRest(false);
        return;
      }

      const now = Date.now();
      const cache = restCacheRef.current;
      if (cache.orgId === orgId && cache.data && (now - cache.timestamp) < 30000) {
        setNotes(cache.data.notes);
        setInterventions(cache.data.interventions);
        setDriverAssignments(cache.data.assignments);
        setLoadingRest(false);
        return;
      }

      setLoadingRest(true);

      const [notesRes, interventionsRes, assignmentsRes] = await Promise.all([
        dataService.getNotesByOrganization(orgId),
        dataService.getInterventionsByOrganization(orgId),
        dataService.getDriverAssignmentsByOrganization(orgId)
      ]);

      const mappedNotes = (notesRes.data || []).map((note: Record<string, unknown>) => ({
        ...note,
        vehicleId: note.vehicleId ?? note.vehicle_id,
        driverId: note.driverId ?? note.driver_id,
        createdAt: note.createdAt ?? note.created_at
      }));
      const mappedInterventions = (interventionsRes.data || []).map((intervention: Record<string, unknown>) => {
        const raw = intervention.factures;
        let factures: unknown[] = [];
        if (Array.isArray(raw)) factures = raw;
        else if (typeof raw === 'string' && raw.trim()) {
          try { factures = JSON.parse(raw) as unknown[]; } catch { /* ignore */ }
        }
        if (!Array.isArray(factures)) factures = [];
        return {
          ...intervention,
          vehiculeId: intervention.vehiculeId ?? intervention.vehicule_id ?? intervention.vehicle_id,
          description: intervention.description ?? intervention.descriptif,
          factures,
          vehicle_immatriculation: (intervention.vehicle_immatriculation as string | undefined) ?? undefined,
          vehicle_vin: (intervention.vehicle_vin as string | undefined) ?? undefined,
        };
      });

      setNotes(mappedNotes);
      setInterventions(mappedInterventions);
      setDriverAssignments(assignmentsRes.data || []);

      restCacheRef.current = {
        orgId,
        timestamp: now,
        data: { notes: mappedNotes, interventions: mappedInterventions, assignments: assignmentsRes.data || [] }
      };
    } catch (error) {
      await logError("Erreur critique chargement données DataContext", error);
      setNotes([]);
      setInterventions([]);
      setDriverAssignments([]);
    } finally {
      setLoadingRest(false);
    }
  };

  // Prop prioritaire (dashboard) : fetch données pour l'org passée par l'app
  useEffect(() => {
    if (!useProp) return;
    const id = organizationIdProp ?? null;
    fetchData(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fetchData stable, deps useProp org
  }, [useProp, organizationIdProp]);

  // Sinon localStorage + events (sélection d'org, etc.)
  useEffect(() => {
    if (useProp) return;
    const updateOrganization = () => {
      const storedOrg = localStorage.getItem('selectedOrg');
      let orgId: string | null = null;
      if (storedOrg) {
        try {
          const org = JSON.parse(storedOrg);
          orgId = org.id || null;
        } catch (e) {
          logError("Erreur parsing selectedOrg", e);
        }
      }
      setOrganizationId(orgId);
      fetchData(orgId);
    };
    updateOrganization();
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'selectedOrg') updateOrganization();
    };
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('organizationChanged', updateOrganization);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('organizationChanged', updateOrganization);
    };
  }, [useProp]);

  const addVehicle = async (vehicle: Omit<Vehicle, 'id'>) => {
    try {
      if (!effectiveOrgId) {
        throw new Error("Organisation non définie");
      }
      
      const mappedVehicle = mapVehicleToDb({ ...vehicle, organization_id: effectiveOrgId });
      
      // Validation Zod avant envoi (Règle 100) - double vérification (déjà fait dans dataService)
      const { validateVehicleInsert } = await import('@/utils/validation');
      const validation = validateVehicleInsert(mappedVehicle);
      if (!validation.success) {
        throw new Error(`Erreur de validation: ${validation.error}`);
      }
      
      const { data, error } = await dataService.createVehicle(validation.data || mappedVehicle, effectiveOrgId);

      if (error || !data) throw error || new Error("Erreur création véhicule");

      queryClient.invalidateQueries({ queryKey: ['vehicles', effectiveOrgId] });
      await hapticSuccess();
      toast.success("Véhicule ajouté");
    } catch (error) {
      await logError("Erreur ajout véhicule", error);
      toast.error("Erreur lors de l'ajout du véhicule");
    }
  };

  const updateVehicle = async (id: string, vehicle: Partial<Vehicle>) => {
    try {
      const mappedVehicle = mapVehicleToDb(vehicle);
      
      // Validation Zod avant envoi (Règle 100)
      const { validateVehicleUpdate } = await import('@/utils/validation');
      const validation = validateVehicleUpdate(mappedVehicle);
      if (!validation.success) {
        throw new Error(`Erreur de validation: ${validation.error}`);
      }
      
      const { error } = await dataService.updateVehicle(id, validation.data || mappedVehicle);

      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ['vehicles', effectiveOrgId] });
      await hapticSuccess();
      toast.success("Véhicule mis à jour");
    } catch (error) {
      await logError("Erreur modification véhicule", error);
      toast.error("Erreur lors de la modification du véhicule");
    }
  };

  const deleteVehicle = async (id: string) => {
    try {
      const { error } = await dataService.deleteVehicleById(id);

      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ['vehicles', effectiveOrgId] });
      toast.success("Véhicule supprimé");
    } catch (error) {
      await logError("Erreur suppression véhicule", error);
      toast.error("Erreur lors de la suppression du véhicule");
    }
  };

  const addDriver = async (driver: Omit<Driver, 'id'>) => {
    try {
      if (!effectiveOrgId) {
        throw new Error("Organisation non définie");
      }
      
      const { data, error } = await dataService.createDriver(driver, effectiveOrgId);

      if (error || !data) throw error || new Error("Erreur création chauffeur");
      queryClient.invalidateQueries({ queryKey: ['drivers', effectiveOrgId] });
      await hapticSuccess();
      toast.success("Chauffeur ajouté");
    } catch (error) {
      await logError("Erreur ajout chauffeur", error);
      toast.error("Erreur lors de l'ajout du chauffeur");
    }
  };

  const updateDriver = async (id: string, driver: Partial<Driver>) => {
    try {
      const { error } = await dataService.updateDriver(id, driver);

      if (error) throw new Error(error.message || 'Erreur lors de la mise à jour du chauffeur');

      queryClient.invalidateQueries({ queryKey: ['drivers', effectiveOrgId] });
      await hapticSuccess();
      toast.success("Chauffeur mis à jour");
    } catch (error: unknown) {
      await logError("Erreur modification chauffeur", error);
      const err = error as { message?: string; error?: { message?: string } };
      toast.error(err?.message ?? err?.error?.message ?? "Erreur lors de la modification du chauffeur");
      throw error;
    }
  };

  const deleteDriver = async (id: string) => {
    try {
      const { error } = await dataService.deleteDriverById(id);

      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ['drivers', effectiveOrgId] });
      toast.success("Chauffeur supprimé");
    } catch (error) {
      await logError("Erreur suppression chauffeur", error);
      toast.error("Erreur lors de la suppression du chauffeur");
    }
  };

  const addNote = async (note: Omit<Note, 'id'>) => {
    try {
      if (!effectiveOrgId) {
        const error = new Error("Organisation non définie");
        throw error;
      }

      const payload = { ...note, organization_id: effectiveOrgId };
      
      const { data, error } = await dataService.createNote(payload);

      if (error || !data) {
        await logError('Erreur Supabase ajout note', error);
        throw error || new Error("Erreur création note");
      }
      
      // Note ajoutée avec succès
      setNotes(prev => [...prev, data]);
      toast.success("Note ajoutée");
    } catch (error: any) {
      await logError("Erreur ajout note", error);
      toast.error("Erreur lors de l'ajout de la note: " + (error.message || "Erreur inconnue"));
      throw error; // Re-throw pour que le composant puisse gérer l'erreur
    }
  };

  const updateNote = async (id: string, note: Partial<Note>) => {
    try {
      const { error } = await dataService.updateNote(id, note);

      if (error) throw error;
      setNotes(prev => prev.map(n => n.id === id ? { ...n, ...note } : n));
      toast.success("Note mise à jour");
    } catch (error: any) {
      await logError("Erreur modification note", error);
      toast.error("Erreur lors de la modification de la note");
    }
  };

  const deleteNote = async (id: string) => {
    try {
      const { error } = await dataService.deleteNote(id);

      if (error) throw error;
      setNotes(prev => prev.filter(n => n.id !== id));
      toast.success("Note supprimée");
    } catch (error: any) {
      await logError("Erreur suppression note", error);
      toast.error("Erreur lors de la suppression de la note");
    }
  };

  const addIntervention = async (intervention: Omit<Intervention, 'id'>): Promise<string | null> => {
    try {
      // Mapper vehiculeId (camelCase) vers vehicule_id (snake_case) pour la base de données
      const mappedIntervention: any = { ...intervention };
      if (mappedIntervention.vehiculeId !== undefined) {
        mappedIntervention.vehicule_id = mappedIntervention.vehiculeId;
        delete mappedIntervention.vehiculeId;
      }
      
      if (!effectiveOrgId) {
        throw new Error("Organisation non définie");
      }
      
      const { data, error } = await dataService.createIntervention(mappedIntervention, effectiveOrgId);

      if (error || !data) throw error || new Error("Erreur création intervention");
      
      // Mapper les données retournées pour correspondre à l'interface
      const rawFactures = data.factures;
      const factures = Array.isArray(rawFactures) ? rawFactures : [];
      const mappedData = {
        ...data,
        vehiculeId: data.vehicule_id || data.vehiculeId,
        factures,
      };
      
      setInterventions(prev => [...prev, mappedData]);
      return mappedData.id; // Retourner l'ID de l'intervention créée
    } catch (error) {
      await logError("Erreur ajout intervention", error);
      toast.error("Erreur ajout intervention");
      return null;
    }
  };

  const updateIntervention = async (id: string, intervention: Partial<Intervention>) => {
    try {
      const mappedUpdate: any = { ...intervention };
      if (mappedUpdate.vehiculeId !== undefined) {
        mappedUpdate.vehicule_id = mappedUpdate.vehiculeId;
        delete mappedUpdate.vehiculeId;
      }
      
      const { data, error } = await dataService.updateIntervention(id, mappedUpdate);
      if (error) throw error;
      
      if (data) {
        const rawFactures = data.factures;
        const factures = Array.isArray(rawFactures) ? rawFactures : [];
        const mappedData = {
          ...data,
          vehiculeId: data.vehicule_id || data.vehiculeId,
          factures,
        };
        setInterventions(prev => prev.map(i => i.id === id ? mappedData : i));
      }
      
      await hapticSuccess();
      toast.success("Intervention mise à jour");
    } catch (error) {
      await logError("Erreur modification intervention", error);
      toast.error("Erreur modification intervention");
    }
  };

  const deleteIntervention = async (id: string) => {
    try {
      const { error } = await dataService.deleteInterventionById(id);

      if (error) throw error;
      setInterventions(prev => prev.filter(i => i.id !== id));
    } catch (error: any) {
      await logError("Erreur suppression intervention", error);
      toast.error("Erreur suppression intervention");
    }
  };

  const getVehicleById = (id: string) => vehicles.find(v => v.id === id);
  const getDriverById = (id: string) => drivers.find(d => d.id === id);
  const getNoteById = (id: string) => notes.find(n => n.id === id);

  const getVehicleAssignmentHistory = (vehicleId: string): DriverAssignment[] => {
    return driverAssignments.filter(assignment => assignment.vehicle_id === vehicleId);
  };

  const refreshInterventions = async () => {
    if (!effectiveOrgId) return;
    const { data, error } = await dataService.getInterventionsByOrganization(effectiveOrgId);
    if (!error && data) {
      const mappedData = data.map((intervention: Record<string, unknown>) => {
        const raw = intervention.factures;
        const factures = Array.isArray(raw) ? raw : [];
        return {
          ...intervention,
          vehiculeId: intervention.vehicule_id ?? intervention.vehiculeId,
          factures,
        };
      });
      setInterventions(mappedData);
    }
  };

  const refreshData = async () => {
    if (!effectiveOrgId) return;
    restCacheRef.current = { orgId: null, timestamp: 0, data: null };
    queryClient.invalidateQueries({ queryKey: ['vehicles', effectiveOrgId] });
    queryClient.invalidateQueries({ queryKey: ['drivers', effectiveOrgId] });
    await fetchData(effectiveOrgId);
  };

  return (
    <DataContext.Provider
      value={{
        vehicles,
        drivers,
        notes,
        interventions,
        driverAssignments,
        loading,
        organizationId: effectiveOrgId,
        addVehicle,
        updateVehicle,
        deleteVehicle,
        addDriver,
        updateDriver,
        deleteDriver,
        addNote,
        updateNote,
        deleteNote,
        addIntervention,
        updateIntervention,
        deleteIntervention,
        refreshInterventions,
        refreshData,
        getVehicleById,
        getDriverById,
        getNoteById,
        getVehicleAssignmentHistory,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

/** Valeur par défaut pour éviter crash si appelé hors Provider (race condition React 18) */
const DEFAULT_DATA_CONTEXT: DataContextType = {
  vehicles: [],
  drivers: [],
  notes: [],
  interventions: [],
  driverAssignments: [],
  loading: true,
  organizationId: null,
  addVehicle: async () => {},
  updateVehicle: async () => {},
  deleteVehicle: async () => {},
  addDriver: async () => {},
  updateDriver: async () => {},
  deleteDriver: async () => {},
  addNote: async () => {},
  updateNote: async () => {},
  deleteNote: async () => {},
  addIntervention: async () => null,
  updateIntervention: async () => {},
  deleteIntervention: async () => {},
  refreshData: async () => {},
  getVehicleById: () => undefined,
  getDriverById: () => undefined,
  getNoteById: () => undefined,
  getVehicleAssignmentHistory: () => [],
};

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    console.warn('[DataContext] useData appelé hors DataProvider - utilisation valeur par défaut');
    return DEFAULT_DATA_CONTEXT;
  }
  return context;
}