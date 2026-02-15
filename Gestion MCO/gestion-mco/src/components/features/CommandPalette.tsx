import { useEffect, useState, useCallback } from 'react';
import { Command } from 'cmdk';
import { Search, Car, User, AlertTriangle, Plus, FileText, Settings } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface Vehicle {
  id: string;
  marque: string;
  modele: string;
  couleur: string | null;
  annee: string | null;
  immatriculation: string;
}

interface Driver {
  id: string;
  nom: string;
  prenom: string;
}

interface Alert {
  vehicle_id: string;
  immatriculation: string;
  marque: string;
  modele: string;
  alert_type: string;
  message: string;
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(false);

  // Raccourci clavier Cmd+K / Ctrl+K
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  // Charger les données quand la palette s'ouvre
  useEffect(() => {
    if (open) {
      loadData();
    }
  }, [open]);

  const loadData = async () => {
    setLoading(true);
    try {
      // Récupérer véhicules
      const { data: vehiclesData } = await supabase
        .from('vehicles')
        .select('id, marque, modele, couleur, annee, immatriculation')
        .order('marque', { ascending: true })
        .limit(50);

      // Récupérer chauffeurs
      const { data: driversData } = await supabase
        .from('drivers')
        .select('id, nom, prenom')
        .eq('is_deleted', false)
        .order('nom', { ascending: true })
        .limit(50);

      // Récupérer alertes maintenance
      const { data: alertsData } = await supabase
        .rpc('get_maintenance_alerts')
        .limit(20);

      setVehicles(vehiclesData || []);
      setDrivers(driversData || []);
      setAlerts(alertsData || []);
    } catch (error) {
      console.error('Erreur chargement données:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVehicleSelect = (vehicleId: string) => {
    window.location.href = `/vehicles/${vehicleId}`;
    setOpen(false);
  };

  const handleDriverSelect = (driverId: string) => {
    window.location.href = `/drivers/${driverId}`;
    setOpen(false);
  };

  const handleAlertSelect = (vehicleId: string) => {
    window.location.href = `/vehicles/${vehicleId}?tab=maintenance`;
    setOpen(false);
  };

  const handleQuickAction = (action: string) => {
    switch (action) {
      case 'add-vehicle':
        window.location.href = '/vehicles/new';
        break;
      case 'add-driver':
        window.location.href = '/drivers/new';
        break;
      case 'view-alerts':
        window.location.href = '/maintenance/alerts';
        break;
      case 'settings':
        window.location.href = '/settings';
        break;
    }
    setOpen(false);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm animate-in fade-in-0">
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl">
        <Command className="rounded-lg border border-zinc-800 bg-zinc-950 shadow-2xl">
          <div className="flex items-center border-b border-zinc-800 px-3">
            <Search className="mr-2 h-4 w-4 shrink-0 text-zinc-500" />
            <Command.Input
              value={search}
              onValueChange={setSearch}
              placeholder="Rechercher un véhicule, chauffeur, alerte..."
              className="flex h-12 w-full bg-transparent py-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none disabled:cursor-not-allowed disabled:opacity-50"
            />
            <kbd className="pointer-events-none hidden h-5 select-none items-center gap-1 rounded border border-zinc-800 bg-zinc-900 px-1.5 font-mono text-[10px] font-medium text-zinc-500 opacity-100 sm:flex">
              <span className="text-xs">ESC</span>
            </kbd>
          </div>

          <Command.List className="max-h-[400px] overflow-y-auto p-2">
            {loading ? (
              <Command.Loading>
                <div className="py-6 text-center text-sm text-zinc-500">
                  Chargement...
                </div>
              </Command.Loading>
            ) : (
              <>
                {/* Actions rapides */}
                <Command.Group heading="Actions rapides" className="text-xs font-medium text-zinc-500 px-2 py-1.5">
                  <Command.Item
                    onSelect={() => handleQuickAction('add-vehicle')}
                    className="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-zinc-300 cursor-pointer hover:bg-zinc-800 data-[selected=true]:bg-zinc-800"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Ajouter un véhicule</span>
                  </Command.Item>
                  <Command.Item
                    onSelect={() => handleQuickAction('add-driver')}
                    className="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-zinc-300 cursor-pointer hover:bg-zinc-800 data-[selected=true]:bg-zinc-800"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Ajouter un chauffeur</span>
                  </Command.Item>
                  <Command.Item
                    onSelect={() => handleQuickAction('view-alerts')}
                    className="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-zinc-300 cursor-pointer hover:bg-zinc-800 data-[selected=true]:bg-zinc-800"
                  >
                    <FileText className="h-4 w-4" />
                    <span>Voir toutes les alertes</span>
                  </Command.Item>
                  <Command.Item
                    onSelect={() => handleQuickAction('settings')}
                    className="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-zinc-300 cursor-pointer hover:bg-zinc-800 data-[selected=true]:bg-zinc-800"
                  >
                    <Settings className="h-4 w-4" />
                    <span>Paramètres</span>
                  </Command.Item>
                </Command.Group>

                {/* Véhicules */}
                {vehicles.length > 0 && (
                  <Command.Group heading="Véhicules" className="text-xs font-medium text-zinc-500 px-2 py-1.5 mt-2">
                    {vehicles.slice(0, 5).map((vehicle) => (
                      <Command.Item
                        key={vehicle.id}
                        value={`${vehicle.marque} ${vehicle.modele} ${vehicle.couleur} ${vehicle.annee} ${vehicle.immatriculation}`}
                        onSelect={() => handleVehicleSelect(vehicle.id)}
                        className="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-zinc-300 cursor-pointer hover:bg-zinc-800 data-[selected=true]:bg-zinc-800"
                      >
                        <Car className="h-4 w-4 text-blue-500" />
                        <div className="flex flex-col">
                          <span className="font-medium">
                            {vehicle.marque} {vehicle.modele}
                          </span>
                          <span className="text-xs text-zinc-500">
                            {vehicle.couleur && vehicle.annee
                              ? `${vehicle.couleur} • ${vehicle.annee} • ${vehicle.immatriculation}`
                              : vehicle.immatriculation}
                          </span>
                        </div>
                      </Command.Item>
                    ))}
                  </Command.Group>
                )}

                {/* Chauffeurs */}
                {drivers.length > 0 && (
                  <Command.Group heading="Chauffeurs" className="text-xs font-medium text-zinc-500 px-2 py-1.5 mt-2">
                    {drivers.slice(0, 5).map((driver) => (
                      <Command.Item
                        key={driver.id}
                        value={`${driver.prenom} ${driver.nom}`}
                        onSelect={() => handleDriverSelect(driver.id)}
                        className="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-zinc-300 cursor-pointer hover:bg-zinc-800 data-[selected=true]:bg-zinc-800"
                      >
                        <User className="h-4 w-4 text-green-500" />
                        <span>
                          {driver.prenom} {driver.nom}
                        </span>
                      </Command.Item>
                    ))}
                  </Command.Group>
                )}

                {/* Alertes */}
                {alerts.length > 0 && (
                  <Command.Group heading="Alertes maintenance" className="text-xs font-medium text-zinc-500 px-2 py-1.5 mt-2">
                    {alerts.slice(0, 5).map((alert, index) => (
                      <Command.Item
                        key={`${alert.vehicle_id}-${index}`}
                        value={`${alert.marque} ${alert.modele} ${alert.immatriculation} ${alert.message}`}
                        onSelect={() => handleAlertSelect(alert.vehicle_id)}
                        className="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-zinc-300 cursor-pointer hover:bg-zinc-800 data-[selected=true]:bg-zinc-800"
                      >
                        <AlertTriangle className="h-4 w-4 text-yellow-500" />
                        <div className="flex flex-col">
                          <span className="font-medium">
                            {alert.marque} {alert.modele}
                          </span>
                          <span className="text-xs text-zinc-500">
                            {alert.message}
                          </span>
                        </div>
                      </Command.Item>
                    ))}
                  </Command.Group>
                )}

                <Command.Empty className="py-6 text-center text-sm text-zinc-500">
                  Aucun résultat trouvé.
                </Command.Empty>
              </>
            )}
          </Command.List>

          <div className="border-t border-zinc-800 px-3 py-2 text-xs text-zinc-500">
            <div className="flex items-center justify-between">
              <span>Navigation : ↑↓</span>
              <span>Sélection : ↵</span>
              <span>Fermer : ESC</span>
            </div>
          </div>
        </Command>
      </div>

      {/* Overlay clickable pour fermer */}
      <div
        className="absolute inset-0 -z-10"
        onClick={() => setOpen(false)}
      />
    </div>
  );
}
