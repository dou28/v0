/**
 * SmartAssistantSelector - Page de sélection multiple pour véhicules et chauffeurs
 * Règle 200 : UI moderne avec glassmorphism
 * Règle 400 : Pagination et performance
 */

import { useState, useEffect, useMemo } from 'react';
import { useDataCache } from '@/hooks/useDataCache';
import * as dataService from '@/services/dataService';
import type { Database } from '@/types/database.types';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Checkbox } from './ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { ScrollArea } from './ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Car, Users, Search, X, Check } from 'lucide-react';
import { motion } from 'motion/react';

type VehicleRow = Database['public']['Tables']['vehicles']['Row'];
type DriverRow = Database['public']['Tables']['drivers']['Row'];

interface SmartAssistantSelectorProps {
  open: boolean;
  onClose: () => void;
  organizationId: string;
  onSelectVehicles?: (vehicles: VehicleRow[]) => void;
  onSelectDrivers?: (drivers: DriverRow[]) => void;
  mode?: 'vehicles' | 'drivers' | 'both';
  allowMultiple?: boolean;
}

export function SmartAssistantSelector({
  open,
  onClose,
  organizationId,
  onSelectVehicles,
  onSelectDrivers,
  mode = 'both',
  allowMultiple = true,
}: SmartAssistantSelectorProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVehicles, setSelectedVehicles] = useState<Set<string>>(new Set());
  const [selectedDrivers, setSelectedDrivers] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<'vehicles' | 'drivers'>('vehicles');

  // Charger tous les véhicules
  const { data: vehicles, isLoading: isLoadingVehicles } = useDataCache<VehicleRow[]>({
    cacheKey: `vehicles_all_${organizationId}`,
    fetchFn: async () => {
      let allVehicles: VehicleRow[] = [];
      let page = 0;
      const limit = 50;
      let hasMore = true;

      while (hasMore) {
        const result = await dataService.getVehiclesByOrganization(organizationId, page, limit);
        if (result.error) {
          return { data: allVehicles, error: result.error };
        }
        const pageVehicles = result.data || [];
        allVehicles = [...allVehicles, ...pageVehicles];
        hasMore = pageVehicles.length === limit;
        page++;
      }

      return { data: allVehicles, error: null };
    },
    enabled: !!organizationId && open && (mode === 'vehicles' || mode === 'both'),
  });

  // Charger tous les chauffeurs
  const { data: drivers, isLoading: isLoadingDrivers } = useDataCache<DriverRow[]>({
    cacheKey: `drivers_all_${organizationId}`,
    fetchFn: async () => {
      let allDrivers: DriverRow[] = [];
      let page = 0;
      const limit = 50;
      let hasMore = true;

      while (hasMore) {
        const result = await dataService.getDriversByOrganization(organizationId, page, limit);
        if (result.error) {
          return { data: allDrivers, error: result.error };
        }
        const pageDrivers = result.data || [];
        allDrivers = [...allDrivers, ...pageDrivers];
        hasMore = pageDrivers.length === limit;
        page++;
      }

      return { data: allDrivers, error: null };
    },
    enabled: !!organizationId && open && (mode === 'drivers' || mode === 'both'),
  });

  // Filtrer les véhicules selon la recherche
  const filteredVehicles = useMemo(() => {
    if (!vehicles) return [];
    if (!searchQuery.trim()) return vehicles;

    const query = searchQuery.toLowerCase();
    return vehicles.filter(v => {
      const plate = (v.plate_number || v.immatriculation || '').toLowerCase();
      const brand = (v.marque || '').toLowerCase();
      const model = (v.modele || '').toLowerCase();
      return plate.includes(query) || brand.includes(query) || model.includes(query);
    });
  }, [vehicles, searchQuery]);

  // Filtrer les chauffeurs selon la recherche
  const filteredDrivers = useMemo(() => {
    if (!drivers) return [];
    if (!searchQuery.trim()) return drivers;

    const query = searchQuery.toLowerCase();
    return drivers.filter(d => {
      const nom = (d.nom || '').toLowerCase();
      const prenom = (d.prenom || '').toLowerCase();
      const email = (d.email || '').toLowerCase();
      const tel = (d.tel || '').toLowerCase();
      return nom.includes(query) || prenom.includes(query) || email.includes(query) || tel.includes(query);
    });
  }, [drivers, searchQuery]);

  // Gérer la sélection d'un véhicule
  const toggleVehicle = (vehicleId: string) => {
    const newSet = new Set(selectedVehicles);
    if (newSet.has(vehicleId)) {
      newSet.delete(vehicleId);
    } else {
      if (!allowMultiple) {
        newSet.clear();
      }
      newSet.add(vehicleId);
    }
    setSelectedVehicles(newSet);
  };

  // Gérer la sélection d'un chauffeur
  const toggleDriver = (driverId: string) => {
    const newSet = new Set(selectedDrivers);
    if (newSet.has(driverId)) {
      newSet.delete(driverId);
    } else {
      if (!allowMultiple) {
        newSet.clear();
      }
      newSet.add(driverId);
    }
    setSelectedDrivers(newSet);
  };

  // Valider la sélection
  const handleConfirm = () => {
    if (mode === 'vehicles' || mode === 'both') {
      const selected = vehicles?.filter(v => selectedVehicles.has(v.id)) || [];
      onSelectVehicles?.(selected);
    }
    if (mode === 'drivers' || mode === 'both') {
      const selected = drivers?.filter(d => selectedDrivers.has(d.id)) || [];
      onSelectDrivers?.(selected);
    }
    handleClose();
  };

  // Réinitialiser à la fermeture
  const handleClose = () => {
    setSearchQuery('');
    setSelectedVehicles(new Set());
    setSelectedDrivers(new Set());
    onClose();
  };

  // Sélectionner/désélectionner tout
  const toggleSelectAllVehicles = () => {
    if (!vehicles) return;
    if (selectedVehicles.size === filteredVehicles.length) {
      setSelectedVehicles(new Set());
    } else {
      setSelectedVehicles(new Set(filteredVehicles.map(v => v.id)));
    }
  };

  const toggleSelectAllDrivers = () => {
    if (!drivers) return;
    if (selectedDrivers.size === filteredDrivers.length) {
      setSelectedDrivers(new Set());
    } else {
      setSelectedDrivers(new Set(filteredDrivers.map(d => d.id)));
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && handleClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] p-0 overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-white text-2xl font-bold">
                Sélection {allowMultiple ? 'multiple' : ''}
              </DialogTitle>
              <DialogDescription className="text-slate-400">
                {mode === 'both' ? 'Véhicules et Chauffeurs' : mode === 'vehicles' ? 'Véhicules' : 'Chauffeurs'}
              </DialogDescription>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleClose}
              className="text-slate-400 hover:text-white hover:bg-slate-700"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </DialogHeader>

        <div className="flex flex-col h-[calc(90vh-120px)]">
          {/* Barre de recherche */}
          <div className="px-6 py-4 border-b border-slate-700">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher par immatriculation, marque, modèle, nom, email..."
                className="pl-10 backdrop-blur-md bg-white/10 border border-white/20 text-white placeholder:text-gray-400"
              />
            </div>
          </div>

          {/* Onglets et contenu */}
          {mode === 'both' ? (
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'vehicles' | 'drivers')} className="flex-1 flex flex-col overflow-hidden">
              <TabsList className="mx-6 mt-4 bg-slate-800/50">
                <TabsTrigger value="vehicles" className="data-[state=active]:bg-purple-500/30">
                  <Car className="h-4 w-4 mr-2" />
                  Véhicules ({filteredVehicles.length})
                </TabsTrigger>
                <TabsTrigger value="drivers" className="data-[state=active]:bg-purple-500/30">
                  <Users className="h-4 w-4 mr-2" />
                  Chauffeurs ({filteredDrivers.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="vehicles" className="flex-1 overflow-hidden mt-0">
                <VehicleList
                  vehicles={filteredVehicles}
                  selectedVehicles={selectedVehicles}
                  onToggle={toggleVehicle}
                  onSelectAll={toggleSelectAllVehicles}
                  allowMultiple={allowMultiple}
                  isLoading={isLoadingVehicles}
                />
              </TabsContent>

              <TabsContent value="drivers" className="flex-1 overflow-hidden mt-0">
                <DriverList
                  drivers={filteredDrivers}
                  selectedDrivers={selectedDrivers}
                  onToggle={toggleDriver}
                  onSelectAll={toggleSelectAllDrivers}
                  allowMultiple={allowMultiple}
                  isLoading={isLoadingDrivers}
                />
              </TabsContent>
            </Tabs>
          ) : mode === 'vehicles' ? (
            <VehicleList
              vehicles={filteredVehicles}
              selectedVehicles={selectedVehicles}
              onToggle={toggleVehicle}
              onSelectAll={toggleSelectAllVehicles}
              allowMultiple={allowMultiple}
              isLoading={isLoadingVehicles}
            />
          ) : (
            <DriverList
              drivers={filteredDrivers}
              selectedDrivers={selectedDrivers}
              onToggle={toggleDriver}
              onSelectAll={toggleSelectAllDrivers}
              allowMultiple={allowMultiple}
              isLoading={isLoadingDrivers}
            />
          )}

          {/* Footer avec actions */}
          <div className="px-6 py-4 border-t border-slate-700 flex items-center justify-between">
            <div className="text-sm text-slate-400">
              {mode === 'both' ? (
                <>
                  {selectedVehicles.size} véhicule{selectedVehicles.size > 1 ? 's' : ''} sélectionné{selectedVehicles.size > 1 ? 's' : ''}
                  {selectedDrivers.size > 0 && (
                    <> • {selectedDrivers.size} chauffeur{selectedDrivers.size > 1 ? 's' : ''} sélectionné{selectedDrivers.size > 1 ? 's' : ''}</>
                  )}
                </>
              ) : mode === 'vehicles' ? (
                <>{selectedVehicles.size} véhicule{selectedVehicles.size > 1 ? 's' : ''} sélectionné{selectedVehicles.size > 1 ? 's' : ''}</>
              ) : (
                <>{selectedDrivers.size} chauffeur{selectedDrivers.size > 1 ? 's' : ''} sélectionné{selectedDrivers.size > 1 ? 's' : ''}</>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleClose} className="border-slate-600 text-slate-300 hover:bg-slate-700">
                Annuler
              </Button>
              <Button
                onClick={handleConfirm}
                disabled={
                  (mode === 'vehicles' || mode === 'both') && selectedVehicles.size === 0 &&
                  (mode === 'drivers' || mode === 'both') && selectedDrivers.size === 0
                }
                className="bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white"
              >
                <Check className="h-4 w-4 mr-2" />
                Valider ({mode === 'both' ? selectedVehicles.size + selectedDrivers.size : mode === 'vehicles' ? selectedVehicles.size : selectedDrivers.size})
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Composant liste de véhicules
function VehicleList({
  vehicles,
  selectedVehicles,
  onToggle,
  onSelectAll,
  allowMultiple,
  isLoading,
}: {
  vehicles: VehicleRow[];
  selectedVehicles: Set<string>;
  onToggle: (id: string) => void;
  onSelectAll: () => void;
  allowMultiple: boolean;
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-slate-400">Chargement...</div>
      </div>
    );
  }

  if (vehicles.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-slate-400">Aucun véhicule trouvé</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {allowMultiple && vehicles.length > 0 && (
        <div className="px-6 py-2 border-b border-slate-700">
          <div className="flex items-center gap-2">
            <Checkbox
              checked={selectedVehicles.size === vehicles.length && vehicles.length > 0}
              onCheckedChange={onSelectAll}
            />
            <Button
              variant="ghost"
              size="sm"
              onClick={onSelectAll}
              className="text-slate-300 hover:text-white hover:bg-slate-700"
            >
              {selectedVehicles.size === vehicles.length ? 'Tout désélectionner' : 'Tout sélectionner'}
            </Button>
          </div>
        </div>
      )}
      <ScrollArea className="flex-1 px-6 py-4">
        <div className="space-y-2">
          {vehicles.map((vehicle) => {
            const plateNumber = vehicle.plate_number || vehicle.immatriculation || '';
            const isSelected = selectedVehicles.has(vehicle.id);
            return (
              <motion.div
                key={vehicle.id}
                onClick={() => onToggle(vehicle.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onToggle(vehicle.id);
                  }
                }}
                className={`w-full text-left p-4 rounded-lg border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-purple-500/20 border-purple-400/50'
                    : 'bg-slate-800/50 border-slate-700 hover:bg-slate-700/50'
                }`}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
              >
                <div className="flex items-center gap-3">
                  {allowMultiple && (
                    <div onClick={(e) => e.stopPropagation()}>
                      <Checkbox 
                        checked={isSelected}
                        onCheckedChange={() => onToggle(vehicle.id)}
                      />
                    </div>
                  )}
                  <div className="flex-1">
                    <div className="font-semibold text-white text-lg">{plateNumber}</div>
                    <div className="text-sm text-slate-400">
                      {vehicle.marque} {vehicle.modele}
                      {vehicle.annee_mise_circulation && ` • ${vehicle.annee_mise_circulation}`}
                    </div>
                    {vehicle.statut && (
                      <div className="text-xs text-slate-500 mt-1">Statut: {vehicle.statut}</div>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}

// Composant liste de chauffeurs
function DriverList({
  drivers,
  selectedDrivers,
  onToggle,
  onSelectAll,
  allowMultiple,
  isLoading,
}: {
  drivers: DriverRow[];
  selectedDrivers: Set<string>;
  onToggle: (id: string) => void;
  onSelectAll: () => void;
  allowMultiple: boolean;
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-slate-400">Chargement...</div>
      </div>
    );
  }

  if (drivers.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-slate-400">Aucun chauffeur trouvé</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {allowMultiple && drivers.length > 0 && (
        <div className="px-6 py-2 border-b border-slate-700">
          <div className="flex items-center gap-2">
            <Checkbox
              checked={selectedDrivers.size === drivers.length && drivers.length > 0}
              onCheckedChange={onSelectAll}
            />
            <Button
              variant="ghost"
              size="sm"
              onClick={onSelectAll}
              className="text-slate-300 hover:text-white hover:bg-slate-700"
            >
              {selectedDrivers.size === drivers.length ? 'Tout désélectionner' : 'Tout sélectionner'}
            </Button>
          </div>
        </div>
      )}
      <ScrollArea className="flex-1 px-6 py-4">
        <div className="space-y-2">
          {drivers.map((driver) => {
            const isSelected = selectedDrivers.has(driver.id);
            const fullName = `${driver.prenom || ''} ${driver.nom || ''}`.trim() || 'Sans nom';
            return (
              <motion.div
                key={driver.id}
                onClick={() => onToggle(driver.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onToggle(driver.id);
                  }
                }}
                className={`w-full text-left p-4 rounded-lg border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-purple-500/20 border-purple-400/50'
                    : 'bg-slate-800/50 border-slate-700 hover:bg-slate-700/50'
                }`}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
              >
                <div className="flex items-center gap-3">
                  {allowMultiple && (
                    <div onClick={(e) => e.stopPropagation()}>
                      <Checkbox 
                        checked={isSelected}
                        onCheckedChange={() => onToggle(driver.id)}
                      />
                    </div>
                  )}
                  <div className="flex-1">
                    <div className="font-semibold text-white text-lg">{fullName}</div>
                    {driver.email && (
                      <div className="text-sm text-slate-400">{driver.email}</div>
                    )}
                    {driver.tel && (
                      <div className="text-xs text-slate-500 mt-1">Tél: {driver.tel}</div>
                    )}
                    {driver.statut && (
                      <div className="text-xs text-slate-500 mt-1">Statut: {driver.statut}</div>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
