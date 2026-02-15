import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';

interface Client {
  id: string;
  nom: string;
  prenom?: string;
  entreprise?: string;
  siret?: string;
  num_tva?: string;
  telephone?: string;
  email?: string;
  adresse?: string;
  organization_id: string;
}

interface Vehicle {
  id: string;
  immatriculation: string;
  marque: string;
  modele: string;
  annee?: number;
  vin?: string;
  proprietaire_id: string;
  organization_id: string;
}

interface Intervention {
  id: string;
  type: 'mecanique' | 'carrosserie';
  client_id: string;
  vehicule_id: string;
  descriptif: string;
  pieces?: string;
  prix_pieces: number;
  temps_heures: number;
  taux_horaire: number;
  total: number;
  technicien?: string;
  statut: 'en_cours' | 'fini';
  organization_id: string;
  created_at: string;
}

interface Note {
  id: string;
  contenu: string;
  couleur: string;
  important: boolean;
  date: string;
  organization_id: string;
}

interface Depense {
  id: string;
  organization_id: string;
  produit: string;
  entreprise?: string;
  prix_unite: number;
  quantite: number;
  tva_taux: number;
  type: 'mecanique' | 'carrosserie';
  date: string;
  created_at: string;
  updated_at: string;
}

interface Technicien {
  id: string;
  organization_id: string;
  nom: string;
  prenom?: string;
  date_debut: string;
  type: 'mecanique' | 'carrosserie';
  created_at: string;
  updated_at: string;
}

interface SCIContextType {
  clients: Client[];
  vehicles: Vehicle[];
  interventions: Intervention[];
  notes: Note[];
  depenses: Depense[];
  techniciens: Technicien[];
  loading: boolean;
  organizationId: string | null;
  setOrganizationId: (id: string | null) => void;
  refreshClients: () => Promise<void>;
  refreshVehicles: () => Promise<void>;
  refreshInterventions: () => Promise<void>;
  refreshNotes: () => Promise<void>;
  refreshDepenses: () => Promise<void>;
  refreshTechniciens: () => Promise<void>;
  refreshAll: () => Promise<void>;
}

const SCIContext = createContext<SCIContextType | undefined>(undefined);

export const SCIProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [clients, setClients] = useState<Client[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [interventions, setInterventions] = useState<Intervention[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [depenses, setDepenses] = useState<Depense[]>([]);
  const [techniciens, setTechniciens] = useState<Technicien[]>([]);
  const [loading, setLoading] = useState(false);
  const [organizationId, setOrganizationId] = useState<string | null>(null);

  const refreshClients = async () => {
    if (!organizationId) return;
    
    try {
      const { data, error } = await supabase
        .from('clients_sci')
        .select('*')
        .eq('organization_id', organizationId)
        .order('nom');

      if (error) throw error;
      setClients(data || []);
    } catch (error) {
      console.error('Erreur chargement clients:', error);
      toast.error('Erreur lors du chargement des clients');
    }
  };

  const refreshVehicles = async () => {
    if (!organizationId) return;
    
    try {
      const { data, error } = await supabase
        .from('vehicles_sci')
        .select('*')
        .eq('organization_id', organizationId)
        .order('immatriculation');

      if (error) throw error;
      setVehicles(data || []);
    } catch (error) {
      console.error('Erreur chargement véhicules:', error);
      toast.error('Erreur lors du chargement des véhicules');
    }
  };

  const refreshInterventions = async () => {
    if (!organizationId) return;
    
    try {
      const { data, error } = await supabase
        .from('interventions_sci')
        .select('*')
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setInterventions(data || []);
    } catch (error) {
      console.error('Erreur chargement interventions:', error);
      toast.error('Erreur lors du chargement des interventions');
    }
  };

  const refreshNotes = async () => {
    if (!organizationId) return;
    
    try {
      const { data, error } = await supabase
        .from('notes_sci')
        .select('*')
        .eq('organization_id', organizationId)
        .order('date', { ascending: false });

      if (error) throw error;
      setNotes(data || []);
    } catch (error) {
      console.error('Erreur chargement notes:', error);
      toast.error('Erreur lors du chargement des notes');
    }
  };

  const refreshDepenses = async () => {
    if (!organizationId) return;
    
    try {
      const { data, error } = await supabase
        .from('depenses_sci')
        .select('*')
        .eq('organization_id', organizationId)
        .order('date', { ascending: false });

      if (error) throw error;
      setDepenses(data || []);
    } catch (error) {
      console.error('Erreur chargement dépenses:', error);
      toast.error('Erreur lors du chargement des dépenses');
    }
  };

  const refreshTechniciens = async () => {
    if (!organizationId) return;
    
    try {
      const { data, error } = await supabase
        .from('techniciens_sci')
        .select('*')
        .eq('organization_id', organizationId)
        .order('nom');

      if (error) throw error;
      setTechniciens(data || []);
    } catch (error) {
      console.error('Erreur chargement techniciens:', error);
      toast.error('Erreur lors du chargement des techniciens');
    }
  };

  const refreshAll = async () => {
    setLoading(true);
    await Promise.all([
      refreshClients(),
      refreshVehicles(),
      refreshInterventions(),
      refreshNotes(),
      refreshDepenses(),
      refreshTechniciens()
    ]);
    setLoading(false);
  };

  useEffect(() => {
    if (organizationId) {
      refreshAll();
    }
  }, [organizationId]);

  return (
    <SCIContext.Provider
      value={{
        clients,
        vehicles,
        interventions,
        notes,
        depenses,
        techniciens,
        loading,
        organizationId,
        setOrganizationId,
        refreshClients,
        refreshVehicles,
        refreshInterventions,
        refreshNotes,
        refreshDepenses,
        refreshTechniciens,
        refreshAll
      }}
    >
      {children}
    </SCIContext.Provider>
  );
};

export const useSCI = () => {
  const context = useContext(SCIContext);
  if (!context) {
    throw new Error('useSCI doit être utilisé dans un SCIProvider');
  }
  return context;
};
