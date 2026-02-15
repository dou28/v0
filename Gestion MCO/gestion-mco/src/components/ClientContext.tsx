import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { supabase } from "@/utils/supabase/client";
import { toast } from "sonner";

export interface Vehicle {
  id: string;
  immatriculation: string;
  marque: string;
  modele: string;
  annee: string;
  vin?: string;
  dateAjout: string;
  client_id?: string;
}

export interface Client {
  id: string;
  organization_id?: string;
  type: "particulier" | "professionnel";
  nom: string;
  prenom?: string;
  tel: string;
  email: string;
  adresse: string;
  codePostal: string;
  ville: string;
  raisonSociale?: string;
  siret?: string;
  numeroTVA?: string;
  notes?: string;
  dateCreation: string;
  vehicules: Vehicle[];
}

interface ClientContextType {
  clients: Client[];
  loading: boolean;
  addClient: (client: Omit<Client, "id" | "dateCreation" | "vehicules">) => Promise<void>;
  updateClient: (id: string, client: Partial<Client>) => Promise<void>;
  deleteClient: (id: string) => Promise<void>;
  getClientDisplayName: (client: Client) => string;
  addVehicleToClient: (clientId: string, vehicle: Omit<Vehicle, "id" | "dateAjout">) => Promise<void>;
  updateClientVehicle: (clientId: string, vehicleId: string, vehicle: Partial<Vehicle>) => Promise<void>;
  deleteClientVehicle: (clientId: string, vehicleId: string) => Promise<void>;
  getClientVehicles: (clientId: string) => Vehicle[];
  getAllVehicles: () => { vehicle: Vehicle; client: Client }[];
  refreshClients: () => Promise<void>;
}

const ClientContext = createContext<ClientContextType | undefined>(undefined);

export function useClients() {
  const context = useContext(ClientContext);
  if (!context) {
    throw new Error("useClients must be used within a ClientProvider");
  }
  return context;
}

interface ClientProviderProps {
  children: ReactNode;
  organizationId: string | null;
}

export function ClientProvider({ children, organizationId }: ClientProviderProps) {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchClients = async () => {
    if (!organizationId) return;
    
    try {
      setLoading(true);
      
      // 1. Fetch clients - Utiliser fetch directement pour éviter les erreurs 406
      const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBxZmF0ZGNyem12cWxvbG5teGtiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczNzM2OTcsImV4cCI6MjA4Mjk0OTY5N30.IE2tKnJ9PJLXY60BuRL59uuMwyaesY2SQbE_2oGC2gg';
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token || SUPABASE_ANON_KEY;
      
      // Format PostgREST correct : select=*&organization_id=eq.{value}
      const clientsResponse = await fetch(
        `https://pqfatdcrzmvqlolnmxkb.supabase.co/rest/v1/clients?select=*&organization_id=eq.${encodeURIComponent(organizationId)}`,
        {
          method: 'GET',
          headers: {
            'apikey': SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json',
            'Content-Type': 'application/json',
            'Prefer': 'return=representation'
          }
        }
      );
      
      if (!clientsResponse.ok) {
        const errorText = await clientsResponse.text();
        // Erreur fetch clients (log sécurisé)
        throw new Error(`HTTP ${clientsResponse.status}: ${errorText}`);
      }
      
      const clientsData = await clientsResponse.json();
      const clientsError = null;

      // 2. Fetch client vehicles
      const { data: vehiclesData, error: vehiclesError } = await supabase
        .from('client_vehicles')
        .select('*');

      if (vehiclesError) throw vehiclesError;

      // 3. Map data
      const mappedClients: Client[] = (clientsData || []).map(c => ({
        id: c.id,
        organization_id: c.organization_id,
        type: c.type,
        nom: c.nom,
        prenom: c.prenom,
        tel: c.tel,
        email: c.email,
        adresse: c.adresse,
        codePostal: c.code_postal, // Note: DB column is snake_case
        ville: c.ville,
        raisonSociale: c.raison_sociale,
        siret: c.siret,
        numeroTVA: c.numero_tva,
        notes: c.notes,
        dateCreation: c.created_at,
        vehicules: (vehiclesData || [])
          .filter((v: any) => v.client_id === c.id)
          .map((v: any) => ({
            id: v.id,
            immatriculation: v.immatriculation,
            marque: v.marque,
            modele: v.modele,
            annee: v.annee,
            vin: v.vin,
            dateAjout: v.created_at,
            client_id: v.client_id
          }))
      }));

      setClients(mappedClients);
    } catch (error) {
      // Erreur fetch clients (log sécurisé)
      toast.error("Erreur lors du chargement des clients");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, [organizationId]);

  const addClient = async (clientData: Omit<Client, "id" | "dateCreation" | "vehicules">) => {
    if (!organizationId) {
      toast.error("Aucune organisation sélectionnée");
      return;
    }

    try {
      const { data, error } = await supabase
        .from('clients')
        .insert([{
          organization_id: organizationId,
          type: clientData.type,
          nom: clientData.nom,
          prenom: clientData.prenom,
          tel: clientData.tel,
          email: clientData.email,
          adresse: clientData.adresse,
          code_postal: clientData.codePostal,
          ville: clientData.ville,
          raison_sociale: clientData.raisonSociale,
          siret: clientData.siret,
          numero_tva: clientData.numeroTVA,
          notes: clientData.notes
        }])
        .select()
        .single();

      if (error) throw error;

      const newClient: Client = {
        ...clientData,
        id: data.id,
        organization_id: organizationId,
        dateCreation: data.created_at,
        vehicules: []
      };

      setClients([...clients, newClient]);
      toast.success("Client ajouté avec succès");
    } catch (error) {
      // Erreur ajout client (log sécurisé)
      toast.error("Erreur lors de l'ajout du client");
    }
  };

  const updateClient = async (id: string, updatedClient: Partial<Client>) => {
    try {
      const updateData: any = {};
      if (updatedClient.nom) updateData.nom = updatedClient.nom;
      if (updatedClient.prenom) updateData.prenom = updatedClient.prenom;
      if (updatedClient.tel) updateData.tel = updatedClient.tel;
      if (updatedClient.email) updateData.email = updatedClient.email;
      if (updatedClient.adresse) updateData.adresse = updatedClient.adresse;
      if (updatedClient.codePostal) updateData.code_postal = updatedClient.codePostal;
      if (updatedClient.ville) updateData.ville = updatedClient.ville;
      if (updatedClient.raisonSociale) updateData.raison_sociale = updatedClient.raisonSociale;
      if (updatedClient.siret) updateData.siret = updatedClient.siret;
      if (updatedClient.numeroTVA) updateData.numero_tva = updatedClient.numeroTVA;
      if (updatedClient.notes) updateData.notes = updatedClient.notes;
      if (updatedClient.type) updateData.type = updatedClient.type;

      const { error } = await supabase
        .from('clients')
        .update(updateData)
        .eq('id', id);

      if (error) throw error;

      setClients(clients.map((c) => (c.id === id ? { ...c, ...updatedClient } : c)));
      toast.success("Client mis à jour");
    } catch (error) {
      // Erreur mise à jour client (log sécurisé)
      toast.error("Erreur lors de la mise à jour");
    }
  };

  const deleteClient = async (id: string) => {
    try {
      const { error } = await supabase
        .from('clients')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setClients(clients.filter((c) => c.id !== id));
      toast.success("Client supprimé");
    } catch (error) {
      // Erreur suppression client (log sécurisé)
      toast.error("Erreur lors de la suppression");
    }
  };

  const getClientDisplayName = (client: Client) => {
    if (client.type === "professionnel" && client.raisonSociale) {
      return client.raisonSociale;
    }
    return `${client.prenom || ""} ${client.nom}`.trim();
  };

  const addVehicleToClient = async (clientId: string, vehicleData: Omit<Vehicle, "id" | "dateAjout">) => {
    try {
      const { data, error } = await supabase
        .from('client_vehicles')
        .insert([{
          client_id: clientId,
          immatriculation: vehicleData.immatriculation,
          marque: vehicleData.marque,
          modele: vehicleData.modele,
          annee: vehicleData.annee,
          vin: vehicleData.vin
        }])
        .select()
        .single();

      if (error) throw error;

      const newVehicle: Vehicle = {
        id: data.id,
        immatriculation: data.immatriculation,
        marque: data.marque,
        modele: data.modele,
        annee: data.annee,
        vin: data.vin,
        dateAjout: data.created_at,
        client_id: clientId
      };

      setClients(clients.map((c) => (c.id === clientId ? { ...c, vehicules: [...c.vehicules, newVehicle] } : c)));
      toast.success("Véhicule ajouté au client");
    } catch (error) {
      console.error("Error adding vehicle to client:", error);
      toast.error("Erreur lors de l'ajout du véhicule");
    }
  };

  const updateClientVehicle = async (clientId: string, vehicleId: string, vehicle: Partial<Vehicle>) => {
    try {
      const { error } = await supabase
        .from('client_vehicles')
        .update({
          immatriculation: vehicle.immatriculation,
          marque: vehicle.marque,
          modele: vehicle.modele,
          annee: vehicle.annee,
          vin: vehicle.vin
        })
        .eq('id', vehicleId);

      if (error) throw error;

      setClients(clients.map((c) => (
        c.id === clientId 
          ? { ...c, vehicules: c.vehicules.map((v) => (v.id === vehicleId ? { ...v, ...vehicle } : v)) } 
          : c
      )));
      toast.success("Véhicule mis à jour");
    } catch (error) {
      // Erreur mise à jour véhicule client (log sécurisé)
      toast.error("Erreur lors de la mise à jour du véhicule");
    }
  };

  const deleteClientVehicle = async (clientId: string, vehicleId: string) => {
    try {
      const { error } = await supabase
        .from('client_vehicles')
        .delete()
        .eq('id', vehicleId);

      if (error) throw error;

      setClients(clients.map((c) => (
        c.id === clientId 
          ? { ...c, vehicules: c.vehicules.filter((v) => v.id !== vehicleId) } 
          : c
      )));
      toast.success("Véhicule supprimé");
    } catch (error) {
      // Erreur suppression véhicule client (log sécurisé)
      toast.error("Erreur lors de la suppression du véhicule");
    }
  };

  const getClientVehicles = (clientId: string) => {
    const client = clients.find((c) => c.id === clientId);
    return client ? client.vehicules : [];
  };

  const getAllVehicles = () => {
    return clients.flatMap((client) => client.vehicules.map((vehicle) => ({ vehicle, client })));
  };

  return (
    <ClientContext.Provider
      value={{
        clients,
        loading,
        addClient,
        updateClient,
        deleteClient,
        getClientDisplayName,
        addVehicleToClient,
        updateClientVehicle,
        deleteClientVehicle,
        getClientVehicles,
        getAllVehicles,
        refreshClients: fetchClients
      }}
    >
      {children}
    </ClientContext.Provider>
  );
}