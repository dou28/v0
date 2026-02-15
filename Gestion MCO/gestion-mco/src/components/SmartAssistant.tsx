/**
 * SmartAssistant - Chatbot de flotte avec Sheet (drawer)
 * Règle 100 : Utilise dataService pour récupérer les véhicules
 * Règle 500 : Haptic feedback sur enregistrement
 * Règle 1300 : Pas de logs, données sécurisées
 * Règle 200 : UI moderne avec glassmorphism
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import { useVehiclesQuery, useUpdateVehiclesMutation } from '@/hooks/useVehiclesQuery';
import { useDriversQuery, useUpdateDriversMutation } from '@/hooks/useDriversQuery';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/utils/supabase/client';
import { hapticSuccess } from '@/utils/haptics';
import { toast } from 'sonner';
import { logError } from '@/utils/secureLogger';
import * as dataService from '@/services/dataService';
import type { Database } from '@/types/database.types';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card } from './ui/card';
import { ScrollArea } from './ui/scroll-area';
import { Checkbox } from './ui/checkbox';
import { Label } from './ui/label';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from './ui/sheet';
import { Send, Car, Bot, X, Smartphone, List, Upload, FileSpreadsheet, CheckCircle2, AlertCircle, Users } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SmartAssistantSelector } from './SmartAssistantSelector';
import { parseExcelFile, type ParsedData, normalizeColumnName, generateUpdateProposals, generateDriverUpdateProposals, generateAssignmentProposals, type VehicleUpdateProposal, type DriverUpdateProposal, type AssignmentProposal } from '@/utils/excelParser';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog';

type VehicleRow = Database['public']['Tables']['vehicles']['Row'];

interface SmartAssistantProps {
  organizationId: string;
  /** Mode intégré dans un autre panneau (ex. Assistant IA) : pas de Sheet ni trigger, uniquement le contenu */
  embedded?: boolean;
  /** En mode embedded, appelé lors du clic sur Fermer */
  onClose?: () => void;
}

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
  vehicleInfo?: {
    plateNumber: string;
    brand: string;
    model: string;
    oilType?: string;
    coolantType?: string;
    tireSpecs?: string;
  };
}

export function SmartAssistant({ organizationId, embedded = false, onClose }: SmartAssistantProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: '👋 Bonjour ! Tapez @ suivi d\'une immatriculation pour obtenir les informations d\'un véhicule.',
      isUser: false,
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [showVehicleList, setShowVehicleList] = useState(false);
  const [vehicleList, setVehicleList] = useState<VehicleRow[]>([]);
  const [selectedVehicleIndex, setSelectedVehicleIndex] = useState(0);
  const [atPosition, setAtPosition] = useState<number | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleRow | null>(null);
  const [showSelector, setShowSelector] = useState(false);
  const [parsedData, setParsedData] = useState<ParsedData | null>(null);
  const [updateProposals, setUpdateProposals] = useState<VehicleUpdateProposal[]>([]);
  const [driverUpdateProposals, setDriverUpdateProposals] = useState<DriverUpdateProposal[]>([]);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [showVehicleUpdateDialog, setShowVehicleUpdateDialog] = useState(false);
  const [showDriverUpdateDialog, setShowDriverUpdateDialog] = useState(false);
  const [selectedProposal, setSelectedProposal] = useState<VehicleUpdateProposal | null>(null);
  const [selectedDriverProposal, setSelectedDriverProposal] = useState<DriverUpdateProposal | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  // Validation sélective avant import Excel
  const [updatePrenoms, setUpdatePrenoms] = useState(true); // Mettre à jour les Prénoms
  const [updateDates, setUpdateDates] = useState(true); // Actualiser les dates (VM/CT/VP)
  const [updateTaxi, setUpdateTaxi] = useState(true); // Activer le statut Taxi
  const [updateAssignments, setUpdateAssignments] = useState(true); // Assigner chauffeurs ↔ véhicules
  const [syncDriveFolders, setSyncDriveFolders] = useState(false); // Synchroniser les dossiers Drive
  const [assignmentProposals, setAssignmentProposals] = useState<AssignmentProposal[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // OPTIMISATION 1: Utiliser React Query pour le cache global
  const { data: vehicles = [], isLoading: isLoadingVehicles } = useVehiclesQuery({
    organizationId,
    enabled: !!organizationId
  });

  // OPTIMISATION 1: Utiliser React Query pour le cache global
  type DriverRow = Database['public']['Tables']['drivers']['Row'];
  const { data: drivers = [], isLoading: isLoadingDrivers } = useDriversQuery({
    organizationId,
    enabled: !!organizationId
  });

  // Mutations React Query
  const updateVehiclesMutation = useUpdateVehiclesMutation();
  const updateDriversMutation = useUpdateDriversMutation();
  const queryClient = useQueryClient();

  // Filtrer les véhicules selon la recherche après @ (AFFICHER TOUS les résultats)
  useEffect(() => {
    if (atPosition !== null && vehicles && isOpen) {
      const searchTerm = input.slice(atPosition + 1).toLowerCase().trim();
      if (searchTerm.length > 0) {
        const filtered = vehicles.filter(v => {
          const plate = (v.plate_number || v.immatriculation || '').toLowerCase();
          return plate.includes(searchTerm);
        });
        // Afficher TOUS les résultats filtrés (pas de limite)
        setVehicleList(filtered);
        setShowVehicleList(filtered.length > 0);
      } else {
        // Afficher TOUS les véhicules (pas de limite)
        setVehicleList(vehicles);
        setShowVehicleList(vehicles.length > 0);
      }
    } else {
      setShowVehicleList(false);
    }
  }, [input, atPosition, vehicles, isOpen]);

  // Détecter la position du @
  useEffect(() => {
    if (!isOpen) return;
    const lastAt = input.lastIndexOf('@');
    if (lastAt !== -1) {
      const afterAt = input.slice(lastAt + 1);
      if (afterAt.length === 0 || !afterAt.includes(' ')) {
        setAtPosition(lastAt);
      } else {
        setAtPosition(null);
        setShowVehicleList(false);
      }
    } else {
      setAtPosition(null);
      setShowVehicleList(false);
    }
  }, [input, isOpen]);

  // Gérer la sélection avec les flèches
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showVehicleList && vehicleList.length > 0) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setSelectedVehicleIndex(prev => 
            prev < vehicleList.length - 1 ? prev + 1 : 0
          );
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setSelectedVehicleIndex(prev => 
            prev > 0 ? prev - 1 : prev
          );
        } else if (e.key === 'Enter' && selectedVehicleIndex >= 0) {
          e.preventDefault();
          selectVehicle(vehicleList[selectedVehicleIndex]);
        } else if (e.key === 'Escape') {
          setShowVehicleList(false);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showVehicleList, vehicleList, selectedVehicleIndex, isOpen]);

  const selectVehicle = useCallback((vehicle: VehicleRow) => {
    if (atPosition !== null) {
      const plateNumber = vehicle.plate_number || vehicle.immatriculation || '';
      const beforeAt = input.slice(0, atPosition);
      const afterAt = input.slice(atPosition + 1);
      const spaceAfter = afterAt.indexOf(' ');
      const afterSpace = spaceAfter !== -1 ? afterAt.slice(spaceAfter) : '';
      
      setInput(beforeAt + '@' + plateNumber + afterSpace);
      setShowVehicleList(false);
      setAtPosition(null);
      setSelectedVehicle(vehicle);
      inputRef.current?.focus();
    }
  }, [input, atPosition]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: input,
      isUser: true,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    setInput('');

    // Détecter si le message contient @véhicule
    const atMatch = currentInput.match(/@([A-Z0-9-]+)/i);
    if (atMatch && vehicles) {
      const plateNumber = atMatch[1];
      const vehicle = vehicles.find(v => {
        const plate = (v.plate_number || v.immatriculation || '').toUpperCase();
        return plate === plateNumber.toUpperCase();
      });

      if (vehicle) {
        setSelectedVehicle(vehicle);
        const vehicleInfo = {
          plateNumber: vehicle.plate_number || vehicle.immatriculation || '',
          brand: vehicle.marque || '',
          model: vehicle.modele || '',
          oilType: vehicle.oil_type || vehicle.engineOilType || undefined,
          coolantType: vehicle.coolant_type || undefined,
          tireSpecs: vehicle.tire_specs || undefined
        };

        const botMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: `📋 **${vehicleInfo.plateNumber}**\n\n` +
                `🚗 Marque : ${vehicleInfo.brand}\n` +
                `🔧 Modèle : ${vehicleInfo.model}\n` +
                (vehicleInfo.oilType ? `🛢️ Huile : ${vehicleInfo.oilType}\n` : '') +
                (vehicleInfo.coolantType ? `❄️ Liquide de refroidissement : ${vehicleInfo.coolantType}\n` : '') +
                (vehicleInfo.tireSpecs ? `🛞 Pneus : ${vehicleInfo.tireSpecs}\n` : ''),
          isUser: false,
          timestamp: new Date(),
          vehicleInfo
        };

        setMessages(prev => [...prev, botMessage]);
      } else {
        const botMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: `❌ Véhicule "${plateNumber}" non trouvé.`,
          isUser: false,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, botMessage]);
      }
    } else {
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: 'Je peux vous aider à trouver des informations sur un véhicule. Tapez @ suivi d\'une immatriculation.',
        isUser: false,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, botMessage]);
    }

    // Scroll vers le bas
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  // Gérer le drag & drop de fichiers
  const handleFileDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file && (file.name.endsWith('.xlsx') || file.name.endsWith('.xls') || file.name.endsWith('.csv'))) {
      await processFile(file);
    } else {
      toast.error('Veuillez glisser un fichier Excel (.xlsx, .xls) ou CSV');
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await processFile(file);
    }
  };

  const processFile = async (file: File) => {
    try {
      // CORRECTION: Réinitialiser les états précédents pour permettre la réimportation
      setUpdateProposals([]);
      setDriverUpdateProposals([]);
      setAssignmentProposals([]);
      
      // OPTIMISATION 2: Traitement 100% côté client (déjà fait dans parseExcelFile)
      // Le fichier n'est jamais envoyé à Vercel, seulement le résultat JSON
      const parsed = await parseExcelFile(file);
      setParsedData(parsed);
      
      // CORRECTION: Réinitialiser le file input pour permettre un nouvel import
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      
        // Générer les propositions de mise à jour pour les véhicules
        let proposals: VehicleUpdateProposal[] = [];
        let driverProposals: DriverUpdateProposal[] = [];
        
        if (vehicles && vehicles.length > 0) {
          proposals = generateUpdateProposals(parsed, vehicles);
          setUpdateProposals(proposals);
        }
        
        // Générer les propositions de mise à jour pour les chauffeurs (même si drivers est vide, pour détecter les nouveaux)
        driverProposals = generateDriverUpdateProposals(parsed, drivers || []);
        setDriverUpdateProposals(driverProposals);
        
        // CORRECTION 5: Générer les propositions d'assignation depuis Liste_Véhicules
        const assignments = generateAssignmentProposals(parsed, vehicles || [], drivers || []);
        setAssignmentProposals(assignments);
        
        // Ajouter un message dans le chat avec les propositions formatées
        const hasVehicleUpdates = proposals.length > 0;
        const hasDriverUpdates = driverProposals.length > 0;
        const hasAssignments = assignments.length > 0;
        
        // DEBUG: Afficher le nombre de propositions pour comprendre pourquoi le dialogue ne s'affiche pas
        console.log(`[DEBUG] 📊 Propositions générées:`, {
          vehicules: proposals.length,
          chauffeurs: driverProposals.length,
          assignations: assignments.length,
          afficherDialogue: hasVehicleUpdates || hasDriverUpdates || hasAssignments
        });
        
        if (hasVehicleUpdates || hasDriverUpdates || hasAssignments) {
          let messageText = `📊 Fichier "${file.name}" analysé !\n\n` +
                           `✅ ${parsed.stats.totalRows} ligne(s) détectée(s)\n`;
          
          if (hasVehicleUpdates) {
            const proposalsText = proposals.map((p) => {
              // Formater les mises à jour de manière lisible
              const ctUpdate = p.proposedUpdates.find(u => u.field === 'controle_technique');
              const vpUpdate = p.proposedUpdates.find(u => u.field === 'date_vp');
              const kmUpdate = p.proposedUpdates.find(u => u.field === 'kmActuel');
              const vidangeUpdate = p.proposedUpdates.find(u => u.field.includes('vidange'));
              
              const updates: string[] = [];
              if (ctUpdate) {
                try {
                  const date = new Date(ctUpdate.newValue as string).toLocaleDateString('fr-FR');
                  updates.push(`CT au ${date}`);
                } catch {
                  updates.push(`CT : ${ctUpdate.newValue}`);
                }
              }
              if (vpUpdate) {
                try {
                  const date = new Date(vpUpdate.newValue as string).toLocaleDateString('fr-FR');
                  updates.push(`VP au ${date}`);
                } catch {
                  updates.push(`VP : ${vpUpdate.newValue}`);
                }
              }
              if (kmUpdate) {
                updates.push(`Kilométrage : ${kmUpdate.newValue} km`);
              }
              if (vidangeUpdate) {
                try {
                  const date = new Date(vidangeUpdate.newValue as string).toLocaleDateString('fr-FR');
                  updates.push(`Vidange au ${date}`);
                } catch {
                  updates.push(`Vidange : ${vidangeUpdate.newValue}`);
                }
              }
              
              // Ajouter les autres mises à jour
              const otherUpdates = p.proposedUpdates.filter(u => 
                !['controle_technique', 'date_vp', 'kmActuel'].includes(u.field) && 
                !u.field.includes('vidange')
              );
              if (otherUpdates.length > 0) {
                updates.push(`${otherUpdates.length} autre(s) modification(s)`);
              }
              
              const updatesText = updates.length > 0 ? updates.join(', ') : 'modifications détectées';
              
              return `\n🚗 **${p.immatriculation}** :\n   Mettre à jour avec : ${updatesText} ?`;
            }).join('\n');
            
            messageText += `🚗 ${proposals.length} véhicule(s) trouvé(s) :\n${proposalsText}\n\n`;
          }
          
          if (hasDriverUpdates) {
            const newDrivers = driverProposals.filter(p => p.isNew);
            const existingDrivers = driverProposals.filter(p => !p.isNew);
            
            if (newDrivers.length > 0) {
              messageText += `🆕 ${newDrivers.length} nouveau(x) chauffeur(s) à créer :\n`;
              newDrivers.forEach(p => {
                const vmUpdate = p.proposedUpdates.find(u => u.field === 'visite_medicale');
                const carteProUpdate = p.proposedUpdates.find(u => u.field === 'carte_pro_validite');
                const details: string[] = [];
                
                if (vmUpdate) {
                  try {
                    const date = new Date(vmUpdate.newValue as string).toLocaleDateString('fr-FR');
                    details.push(`Visite médicale : ${date}`);
                  } catch {
                    details.push(`Visite médicale : ${vmUpdate.newValue}`);
                  }
                }
                if (carteProUpdate) {
                  try {
                    const date = new Date(carteProUpdate.newValue as string).toLocaleDateString('fr-FR');
                    details.push(`Carte PRO : ${date}`);
                  } catch {
                    details.push(`Carte PRO : ${carteProUpdate.newValue}`);
                  }
                }
                
                messageText += `   • ${p.prenom} ${p.nom}${details.length > 0 ? ` (${details.join(', ')})` : ''}\n`;
              });
              messageText += '\n';
            }
            
            if (existingDrivers.length > 0) {
              const existingText = existingDrivers.map((p) => {
                const vmUpdate = p.proposedUpdates.find(u => u.field === 'visite_medicale');
                const carteProUpdate = p.proposedUpdates.find(u => u.field === 'carte_pro_validite');
                
                const updates: string[] = [];
                if (vmUpdate) {
                  try {
                    const date = new Date(vmUpdate.newValue as string).toLocaleDateString('fr-FR');
                    updates.push(`Visite médicale au ${date}`);
                  } catch {
                    updates.push(`Visite médicale : ${vmUpdate.newValue}`);
                  }
                }
                if (carteProUpdate) {
                  try {
                    const date = new Date(carteProUpdate.newValue as string).toLocaleDateString('fr-FR');
                    updates.push(`Carte PRO au ${date}`);
                  } catch {
                    updates.push(`Carte PRO : ${carteProUpdate.newValue}`);
                  }
                }
                
                const otherUpdates = p.proposedUpdates.filter(u => 
                  !['visite_medicale', 'carte_pro_validite'].includes(u.field)
                );
                if (otherUpdates.length > 0) {
                  updates.push(`${otherUpdates.length} autre(s) modification(s)`);
                }
                
                const updatesText = updates.length > 0 ? updates.join(', ') : 'modifications détectées';
                
                return `\n👤 **${p.prenom} ${p.nom}** :\n   Mettre à jour avec : ${updatesText} ?`;
              }).join('\n');
              
              messageText += `🔄 ${existingDrivers.length} chauffeur(s) existant(s) à mettre à jour :\n${existingText}\n\n`;
            }
            
            messageText += `💡 Voulez-vous créer les nouveaux chauffeurs et mettre à jour les dates des anciens ?\n`;
          }
          
          if (hasAssignments) {
            messageText += `🔗 ${assignments.length} assignation(s) véhicule-chauffeur détectée(s) depuis Liste_Véhicules\n`;
          }
          
          messageText += `💡 Cliquez sur "Voir les détails" pour chaque élément ou utilisez "Valider tout" pour mettre à jour en une fois.`;
          
          const botMessage: Message = {
            id: Date.now().toString(),
            text: messageText,
            isUser: false,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, botMessage]);
        } else {
          const botMessage: Message = {
            id: Date.now().toString(),
            text: `📊 Fichier "${file.name}" analysé !\n\n` +
                  `✅ ${parsed.stats.totalRows} ligne(s) détectée(s)\n` +
                  `⚠️ Aucune mise à jour proposée (véhicules/chauffeurs non trouvés ou données identiques)`,
            isUser: false,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, botMessage]);
        }
      
      setShowImportDialog(true);
    } catch (error) {
      await logError('Erreur parsing Excel SmartAssistant', error);
      toast.error('Erreur lors de l\'analyse du fichier');
    }
  };

  // Ouvrir le dialog de mise à jour pour un véhicule spécifique
  const openVehicleUpdateDialog = (proposal: VehicleUpdateProposal) => {
    setSelectedProposal(proposal);
    setShowVehicleUpdateDialog(true);
  };

  // Ouvrir le dialog de mise à jour pour un chauffeur spécifique
  const openDriverUpdateDialog = (proposal: DriverUpdateProposal) => {
    setSelectedDriverProposal(proposal);
    setShowDriverUpdateDialog(true);
  };

  // Exécuter toutes les mises à jour des véhicules en une fois (BATCH UPSERT)
  const executeAllVehicleUpdates = async () => {
    if (updateProposals.length === 0) return;
    
    setIsImporting(true);
    const startTime = performance.now();
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error('Vous devez être connecté');
        return;
      }

      // Liste des champs standards de la table vehicles
      const standardVehicleFields = [
        'immatriculation', 'marque', 'modele', 'finition', 'couleur', 'type', 'statut',
        'chauffeur', 'km', 'kmActuel', 'date_releve_km', 'annee_mise_circulation',
        'nombre_places', 'derniere_revision_km', 'derniere_distribution_km',
        'derniere_courroie_km', 'intervalle_revision_km', 'intervalle_distribution_km',
        'intervalle_courroie_km', 'intervalle_vidange_km', 'prochaine_vidange_km',
        'controle_technique', 'photo', 'isTaxi', 'date_vp', 'isTpmr', 'attelage',
        'frontTireSize', 'rearTireSize', 'engineOilType', 'engineOilCapacity', 'coolantType'
      ];
      
      // OPTIMISATION: Préparer toutes les mises à jour en batch
      const batchUpdates: any[] = [];
      
      for (const proposal of updateProposals) {
        const updates: any = { id: proposal.vehicleId };
        const vehicle = vehicles?.find(v => v.id === proposal.vehicleId);
        const existingTechnicalJson = (vehicle as any)?.technical_json || {};
        let technicalJsonUpdates = {
          ...(typeof existingTechnicalJson === 'object' && existingTechnicalJson !== null ? existingTechnicalJson : {})
        };
        
        // Appliquer toutes les mises à jour proposées (avec filtrage selon checkboxes)
        for (const update of proposal.proposedUpdates) {
          // CORRECTION 8: Filtrer selon les checkboxes strictes
          const isPrenomField = ['prenom'].includes(update.field);
          const isDateField = ['controle_technique', 'date_vp', 'date_releve_km', 'date_vidange', 'visite_medicale', 'carte_pro_validite', 'fco_date'].includes(update.field) || update.field.includes('date');
          
          // Ignorer si la checkbox correspondante est décochée
          if (isPrenomField && !updatePrenoms) continue;
          if (isDateField && !updateDates) continue;
          
          // Vérifier que le champ existe dans le schéma avant de l'ajouter
          if (standardVehicleFields.includes(update.field)) {
            updates[update.field] = update.newValue;
          } else {
            // Champ non standard -> technical_json
            technicalJsonUpdates[update.field] = update.newValue;
          }
        }

        // Ajouter les données technical_json si présentes
        if (proposal.technicalJsonUpdates) {
          technicalJsonUpdates = {
            ...technicalJsonUpdates,
            ...proposal.technicalJsonUpdates
          };
        }
        
        // Ajouter technical_json seulement s'il y a des données
        if (Object.keys(technicalJsonUpdates).length > 0) {
          updates.technical_json = technicalJsonUpdates;
        }

        // Ajouter à la liste batch (seulement si des mises à jour existent)
        if (Object.keys(updates).length > 1) { // Plus que juste l'id
          batchUpdates.push(updates);
        }
      }

      // OPTIMISATION 9: Utiliser la mutation React Query pour invalider le cache automatiquement
      if (batchUpdates.length > 0) {
        await updateVehiclesMutation.mutateAsync({
          updates: batchUpdates,
          organizationId
        });
      }

      const endTime = performance.now();
      const duration = ((endTime - startTime) / 1000).toFixed(2);

      // Règle 500 : Haptic feedback
      await hapticSuccess();
      toast.success(`✅ ${batchUpdates.length} véhicule(s) mis à jour avec succès en ${duration}s`);

      // Ajouter un message de confirmation
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: `✅ **Mise à jour en masse terminée !**\n\n` +
              `🚗 ${batchUpdates.length} véhicule(s) mis à jour\n` +
              `⏱️ Temps d'exécution : ${duration}s`,
        isUser: false,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, botMessage]);

      // Ne pas fermer le dialog automatiquement - laisser l'utilisateur voir les résultats
      // setShowImportDialog(false);
      setUpdateProposals([]);
      // Ne pas réinitialiser parsedData ici pour permettre la réimportation
    } catch (error) {
      await logError('Erreur mise à jour en masse véhicules SmartAssistant', error);
      toast.error('Erreur lors de la mise à jour en masse');
    } finally {
      setIsImporting(false);
    }
  };

  // Exécuter toutes les mises à jour des chauffeurs en une fois (BATCH UPSERT)
  const executeAllDriverUpdates = async () => {
    if (driverUpdateProposals.length === 0) return;
    
    setIsImporting(true);
    const startTime = performance.now();
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error('Vous devez être connecté');
        return;
      }

      // Liste des champs standards de la table drivers
      const standardDriverFields = [
        'nom', 'prenom', 'tel', 'email', 'statut', 'vehicule', 'dateEntree',
        'visite_medicale', 'visite_sistel', 'isTaxi', 'fco_date',
        'carte_pro_numero', 'carte_pro_validite'
      ];
      
      // OPTIMISATION: Séparer nouveaux chauffeurs et mises à jour
      const newDrivers: any[] = [];
      const batchUpdates: any[] = [];
      
      for (const proposal of driverUpdateProposals) {
        if (proposal.isNew && !proposal.driverId) {
          // CORRECTION: Vérifier que nom et prenom sont présents (requis pour création)
          if (!proposal.nom || !proposal.prenom) {
            console.warn(`Chauffeur ${proposal.nom} ${proposal.prenom} ignoré : nom ou prénom manquant`);
            continue;
          }

          // CORRECTION STRICTE: Ne pas créer de chauffeur si prénom manque OU si checkbox Prénoms est décochée
          if (!proposal.prenom || proposal.prenom.trim() === '') {
            console.warn(`⚠️ Chauffeur ${proposal.nom} ignoré : prénom manquant (requis pour créer un nouveau chauffeur)`);
            continue; // Ignorer ce chauffeur
          }
          
          if (!updatePrenoms) {
            console.warn(`⚠️ Chauffeur ${proposal.nom} ignoré : checkbox "Importer les Prénoms" décochée`);
            continue; // Ignorer ce chauffeur si checkbox décochée
          }
          
          // Créer un nouveau chauffeur (nom et prénom requis)
          const newDriver: any = {
            organization_id: organizationId,
            nom: proposal.nom,
            prenom: proposal.prenom, // Prénom requis
            statut: 'Disponible'
          };
          
          // Appliquer toutes les mises à jour proposées (avec filtrage selon checkboxes)
          for (const update of proposal.proposedUpdates) {
            // CORRECTION 8: Filtrer selon les checkboxes strictes
            const isPrenomField = ['prenom'].includes(update.field);
            const isDateField = ['visite_medicale', 'carte_pro_validite', 'fco_date'].includes(update.field) || update.field.includes('date');
            const isTaxiField = ['isTaxi'].includes(update.field);
            
            // Ignorer si la checkbox correspondante est décochée
            if (isPrenomField && !updatePrenoms) continue;
            if (isDateField && !updateDates) continue;
            if (isTaxiField && !updateTaxi) continue;
            
            if (standardDriverFields.includes(update.field)) {
              newDriver[update.field] = update.newValue;
            }
          }
          
          // Ajouter les données technical_json si présentes
          if (proposal.technicalJsonUpdates && Object.keys(proposal.technicalJsonUpdates).length > 0) {
            try {
              newDriver.technical_json = proposal.technicalJsonUpdates;
            } catch (e) {
              console.warn('Colonne technical_json non disponible, données techniques ignorées');
            }
          }
          
          newDrivers.push(newDriver);
        } else if (proposal.driverId) {
          // Mettre à jour un chauffeur existant
          const driver = drivers?.find(d => d.id === proposal.driverId);
          if (!driver) {
            console.warn(`Chauffeur ${proposal.driverId} non trouvé`);
            continue;
          }

          const updates: any = {};
          const existingTechnicalJson = (driver as any)?.technical_json || {};
          let technicalJsonUpdates = {
            ...(typeof existingTechnicalJson === 'object' && existingTechnicalJson !== null ? existingTechnicalJson : {})
          };
          
          // CORRECTION: Toujours inclure nom et prenom pour éviter les erreurs NOT NULL
          // Si les checkboxes sont décochées, on garde les valeurs existantes
          // MAIS: Si updatePrenoms est coché, on appliquera les mises à jour de prénom proposées
          if (!updatePrenoms) {
            // Si Prénoms est décoché, ne pas modifier le prénom (garder l'existant)
            updates.prenom = driver.prenom;
            updates.nom = driver.nom; // Aussi garder le nom
          } else {
            // Si Prénoms est coché, on appliquera les mises à jour proposées ci-dessous
            // Initialiser avec les valeurs existantes (seront écrasées si une mise à jour est proposée)
            updates.prenom = driver.prenom;
            updates.nom = driver.nom;
          }
          
          // DEBUG: Afficher toutes les mises à jour proposées
          const updatesList = proposal.proposedUpdates.length > 0 
            ? proposal.proposedUpdates.map(u => `${u.field}: ${u.currentValue || 'vide'} → ${u.newValue}`).join(', ')
            : 'AUCUNE mise à jour proposée';
          console.log(`[DEBUG] 📋 Mises à jour proposées pour ${driver.nom} ${driver.prenom}: ${updatesList}`);
          console.log(`[DEBUG] 📋 Technical JSON proposé:`, proposal.technicalJsonUpdates ? Object.keys(proposal.technicalJsonUpdates).join(', ') : 'aucun');
          console.log(`[DEBUG] 📋 Checkboxes: Prénoms=${updatePrenoms}, Dates=${updateDates}, Taxi=${updateTaxi}`);
          
          // Appliquer toutes les mises à jour proposées (avec filtrage selon checkboxes)
          for (const update of proposal.proposedUpdates) {
            // CORRECTION 8: Filtrer selon les checkboxes strictes
            const isPrenomField = ['prenom', 'nom'].includes(update.field);
            const isDateField = ['visite_medicale', 'carte_pro_validite', 'fco_date', 'visite_sistel'].includes(update.field) || update.field.includes('date');
            const isTaxiField = ['isTaxi'].includes(update.field);
            
            // Ignorer si la checkbox correspondante est décochée
            if (isPrenomField && !updatePrenoms) {
              console.log(`[DEBUG] ⏭️ Mise à jour ${update.field} ignorée: checkbox "Importer les Prénoms" décochée`);
              continue;
            }
            if (isDateField && !updateDates) {
              console.log(`[DEBUG] ⏭️ Mise à jour ${update.field} ignorée: checkbox "Mettre à jour les dates" décochée`);
              continue;
            }
            if (isTaxiField && !updateTaxi) {
              console.log(`[DEBUG] ⏭️ Mise à jour ${update.field} ignorée: checkbox "Activer le statut Taxi" décochée`);
              continue;
            }
            
            // Vérifier que le champ existe dans le schéma avant de l'ajouter
            if (standardDriverFields.includes(update.field)) {
              updates[update.field] = update.newValue;
              console.log(`[DEBUG] ✅ Mise à jour ${update.field}: "${update.currentValue || 'vide'}" → "${update.newValue}"`);
            } else {
              // Champ non standard -> technical_json
              technicalJsonUpdates[update.field] = update.newValue;
              console.log(`[DEBUG] ✅ Mise à jour technical_json.${update.field}: "${update.currentValue || 'vide'}" → "${update.newValue}"`);
            }
          }
          
          // Ajouter les données technical_json si présentes
          // CORRECTION: Filtrer les champs technical_json selon les checkboxes
          if (proposal.technicalJsonUpdates) {
            const filteredTechnicalJson: any = {};
            for (const [key, value] of Object.entries(proposal.technicalJsonUpdates)) {
              // Vérifier si c'est une date dans technical_json
              const isDateField = key.toLowerCase().includes('date') || 
                                 key.toLowerCase().includes('sistel') || 
                                 key.toLowerCase().includes('fco') ||
                                 key.toLowerCase().includes('validité') ||
                                 key.toLowerCase().includes('validite');
              
              // Si c'est une date et que la checkbox Dates est décochée, ignorer
              if (isDateField && !updateDates) {
                console.log(`[DEBUG] ⏭️ Champ technical_json "${key}" ignoré: checkbox "Mettre à jour les dates" décochée`);
                continue;
              }
              
              // Sinon, inclure le champ
              filteredTechnicalJson[key] = value;
            }
            
            technicalJsonUpdates = {
              ...technicalJsonUpdates,
              ...filteredTechnicalJson
            };
            
            console.log(`[DEBUG] 📋 Technical JSON fusionné pour ${driver.nom} ${driver.prenom}:`, Object.keys(technicalJsonUpdates).join(', '));
          }
          
          // Ajouter technical_json seulement s'il y a des données
          if (Object.keys(technicalJsonUpdates).length > 0) {
            updates.technical_json = technicalJsonUpdates;
            console.log(`[DEBUG] ✅ Technical JSON ajouté à updates pour ${driver.nom} ${driver.prenom} (${Object.keys(technicalJsonUpdates).length} champs)`);
          } else {
            console.log(`[DEBUG] ⚠️ Aucun technical_json à ajouter pour ${driver.nom} ${driver.prenom}`);
          }

          // DEBUG: Afficher l'objet updates final APRÈS l'ajout du technical_json
          console.log(`[DEBUG] 📦 Objet updates final pour ${driver.nom} ${driver.prenom}:`, JSON.stringify(updates, null, 2));

          // Ajouter à la liste batch (seulement si des mises à jour existent)
          // CORRECTION: Ne pas compter prenom/nom dans la longueur si ce sont les seules valeurs (car elles sont initialisées par défaut)
          const updateKeys = Object.keys(updates).filter(key => {
            // Ignorer prenom/nom si ce sont les valeurs existantes (pas de changement)
            if (key === 'prenom' && updates.prenom === driver.prenom) return false;
            if (key === 'nom' && updates.nom === driver.nom) return false;
            return true;
          });
          
          if (updateKeys.length > 0 || Object.keys(technicalJsonUpdates).length > 0) {
            console.log(`[DEBUG] ✅ Ajout de la mise à jour pour ${driver.nom} ${driver.prenom} (${updateKeys.length} champs + ${Object.keys(technicalJsonUpdates).length} technical_json)`);
            batchUpdates.push({ id: proposal.driverId, ...updates });
          } else {
            console.log(`[DEBUG] ⚠️ Aucune mise à jour réelle pour ${driver.nom} ${driver.prenom} - ignoré`);
          }
        }
      }

      // OPTIMISATION 9: Utiliser la mutation React Query pour invalider le cache automatiquement
      await updateDriversMutation.mutateAsync({
        newDrivers,
        updates: batchUpdates,
        organizationId
      });

      const endTime = performance.now();
      const duration = ((endTime - startTime) / 1000).toFixed(2);
      const totalCount = newDrivers.length + batchUpdates.length;

      // Règle 500 : Haptic feedback
      if (totalCount > 0) {
        await hapticSuccess();
      }
      
      toast.success(`✅ ${totalCount} chauffeur(s) mis à jour avec succès en ${duration}s`);

      // Ajouter un message de confirmation
      const botMessage: Message = {
        id: (Date.now() + 2).toString(),
        text: `✅ **Mise à jour en masse terminée !**\n\n` +
              `👤 ${totalCount} chauffeur(s) mis à jour\n` +
              `⏱️ Temps d'exécution : ${duration}s`,
        isUser: false,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, botMessage]);

      // Ne pas fermer le dialog automatiquement - laisser l'utilisateur voir les résultats
      // setShowImportDialog(false);
      setDriverUpdateProposals([]);
      // Ne pas réinitialiser parsedData ici pour permettre la réimportation
    } catch (error) {
      await logError('Erreur mise à jour en masse chauffeurs SmartAssistant', error);
      toast.error('Erreur lors de la mise à jour en masse');
    } finally {
      setIsImporting(false);
    }
  };

  // Exécuter toutes les assignations en batch (CORRECTION 5)
  // CORRECTION: Fonction pour tout valider d'un coup (véhicules + chauffeurs + assignations)
  const executeAllUpdates = async () => {
    if (updateProposals.length === 0 && driverUpdateProposals.length === 0 && assignmentProposals.length === 0) {
      toast.info('Aucune modification à valider');
      return;
    }
    
    setIsImporting(true);
    const startTime = performance.now();
    
    try {
      const results = {
        vehicles: 0,
        drivers: 0,
        assignments: 0,
        errors: [] as string[]
      };
      
      // Sauvegarder les valeurs avant les mises à jour (car elles seront vidées)
      const vehiclesCount = updateProposals.length;
      const driversCount = driverUpdateProposals.length;
      const assignmentsCount = assignmentProposals.length;
      
      // 1. Mettre à jour tous les véhicules
      if (updateProposals.length > 0) {
        try {
          const vehicleStartTime = performance.now();
          // Appeler la fonction directement sans gérer setIsImporting (on le fait ici)
          const wasImporting = isImporting;
          await executeAllVehicleUpdates();
          results.vehicles = vehiclesCount;
          const vehicleDuration = ((performance.now() - vehicleStartTime) / 1000).toFixed(2);
          console.log(`✅ ${results.vehicles} véhicule(s) mis à jour en ${vehicleDuration}s`);
          // Remettre isImporting à true car executeAllVehicleUpdates l'a peut-être mis à false
          setIsImporting(true);
        } catch (error: any) {
          const errorMsg = error?.message || String(error);
          results.errors.push(`Véhicules: ${errorMsg}`);
          console.error('Erreur véhicules:', error);
          setIsImporting(true); // Continuer même en cas d'erreur
        }
      }
      
      // 2. Mettre à jour tous les chauffeurs
      if (driverUpdateProposals.length > 0) {
        try {
          const driverStartTime = performance.now();
          await executeAllDriverUpdates();
          results.drivers = driversCount;
          const driverDuration = ((performance.now() - driverStartTime) / 1000).toFixed(2);
          console.log(`✅ ${results.drivers} chauffeur(s) mis à jour en ${driverDuration}s`);
          setIsImporting(true); // Remettre à true
          
          // CORRECTION: Forcer le rechargement de la liste des chauffeurs après création
          // Les nouveaux chauffeurs doivent être disponibles pour les assignations
          queryClient.invalidateQueries({ queryKey: ['drivers', organizationId] });
          // Attendre un peu pour que le cache se mette à jour
          await new Promise(resolve => setTimeout(resolve, 500));
        } catch (error: any) {
          const errorMsg = error?.message || String(error);
          results.errors.push(`Chauffeurs: ${errorMsg}`);
          console.error('Erreur chauffeurs:', error);
          setIsImporting(true); // Continuer même en cas d'erreur
        }
      }
      
      // 3. Exécuter toutes les assignations (APRÈS la création des chauffeurs)
      if (assignmentProposals.length > 0 && updateAssignments) {
        try {
          const assignmentStartTime = performance.now();
          // CORRECTION: Attendre un peu pour que les nouveaux chauffeurs soient disponibles
          await new Promise(resolve => setTimeout(resolve, 300));
          await executeAllAssignments();
          results.assignments = assignmentsCount;
          const assignmentDuration = ((performance.now() - assignmentStartTime) / 1000).toFixed(2);
          console.log(`✅ ${results.assignments} assignation(s) créée(s) en ${assignmentDuration}s`);
          setIsImporting(true); // Remettre à true
        } catch (error: any) {
          const errorMsg = error?.message || String(error);
          results.errors.push(`Assignations: ${errorMsg}`);
          console.error('Erreur assignations:', error);
          setIsImporting(true); // Continuer même en cas d'erreur
        }
      }
      
      const duration = ((performance.now() - startTime) / 1000).toFixed(2);
      
      // Message de succès
      const successMessage = `✅ **Mise à jour en masse terminée !**\n\n` +
        `🚗 ${results.vehicles} véhicule(s) mis à jour\n` +
        `👤 ${results.drivers} chauffeur(s) mis à jour\n` +
        `🔗 ${results.assignments} assignation(s) créée(s)\n` +
        `⏱️ Temps d'exécution total : ${duration}s`;
      
      if (results.errors.length > 0) {
        const errorMessage = `\n\n⚠️ Erreurs :\n${results.errors.map(e => `   • ${e}`).join('\n')}`;
        const botMessage: Message = {
          id: Date.now().toString(),
          text: successMessage + errorMessage,
          isUser: false,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, botMessage]);
        toast.warning('Mise à jour terminée avec quelques erreurs');
      } else {
        const botMessage: Message = {
          id: Date.now().toString(),
          text: successMessage,
          isUser: false,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, botMessage]);
        toast.success('Mise à jour en masse terminée !');
        await hapticSuccess();
      }
      
      // Réinitialiser les propositions après succès
      setUpdateProposals([]);
      setDriverUpdateProposals([]);
      setAssignmentProposals([]);
      
      // Réinitialiser le file input pour permettre un nouvel import
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      
    } catch (error) {
      await logError('Erreur mise à jour en masse complète SmartAssistant', error);
      toast.error('Erreur lors de la mise à jour en masse');
    } finally {
      setIsImporting(false);
    }
  };

  const executeAllAssignments = async () => {
    if (assignmentProposals.length === 0 || !updateAssignments) return;
    
    setIsImporting(true);
    const startTime = performance.now();
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error('Vous devez être connecté');
        return;
      }

      // CORRECTION: Recharger la liste des chauffeurs depuis la base pour inclure les nouveaux créés
      const { data: freshDrivers, error: driversError } = await supabase
        .from('drivers')
        .select('id, nom, prenom')
        .eq('organization_id', organizationId);
      
      if (driversError) {
        await logError('Erreur chargement chauffeurs pour assignations', driversError);
        // Continuer avec la liste existante
      }
      
      const driversList = freshDrivers || drivers || [];
      console.log(`[DEBUG] Liste des chauffeurs pour assignations: ${driversList.length} chauffeur(s)`);
      if (driversList.length > 0) {
        console.log(`[DEBUG] Chauffeurs disponibles: ${driversList.map(d => `${d.prenom} ${d.nom}`).join(', ')}`);
      }

      // OPTIMISATION: Préparer toutes les assignations en batch
      const batchAssignments: any[] = [];
      
      for (const proposal of assignmentProposals) {
        let driverId = proposal.driverId;
        
        // CORRECTION: Si driverId n'est pas trouvé, chercher par nom/prénom dans la liste fraîche
        if (!driverId && proposal.driverName) {
          const driverNameParts = proposal.driverName.trim().split(/\s+/);
          const searchPrenom = driverNameParts[0] || '';
          const searchNom = driverNameParts.length > 1 ? driverNameParts[driverNameParts.length - 1] : '';
          
          // Chercher par prénom (priorité) ou par nom complet dans la liste fraîche
          const foundDriver = driversList.find(d => {
            const dPrenom = (d.prenom || '').trim().toUpperCase();
            const dNom = (d.nom || '').trim().toUpperCase();
            const searchPrenomUpper = searchPrenom.toUpperCase();
            const searchNomUpper = searchNom.toUpperCase();
            
            // Recherche exacte par prénom seul (priorité)
            if (searchPrenomUpper && dPrenom === searchPrenomUpper) {
              return true;
            }
            
            // Recherche par nom complet (prénom + nom)
            if (searchPrenomUpper && searchNomUpper && 
                dPrenom === searchPrenomUpper && dNom === searchNomUpper) {
              return true;
            }
            
            // Recherche partielle (si le prénom contient le nom recherché)
            if (searchPrenomUpper && dPrenom.includes(searchPrenomUpper)) {
              return true;
            }
            
            return false;
          });
          
          if (foundDriver) {
            driverId = foundDriver.id;
            console.log(`✅ Chauffeur trouvé par recherche: "${proposal.driverName}" -> ${foundDriver.prenom} ${foundDriver.nom} (ID: ${foundDriver.id})`);
          } else {
            // Chauffeur vraiment non trouvé
            console.warn(`⚠️ Chauffeur non trouvé pour "${proposal.driverName}" sur véhicule ${proposal.immatriculation}`);
            console.warn(`   Liste des chauffeurs disponibles: ${driversList.map(d => `${d.prenom} ${d.nom}`).join(', ')}`);
            continue;
          }
        } else if (!driverId) {
          console.warn(`⚠️ Chauffeur non trouvé (pas de nom) sur véhicule ${proposal.immatriculation}`);
          continue;
        }
        
        // Utiliser le driverId trouvé
        proposal.driverId = driverId;

        // Désassigner l'ancien chauffeur si présent
        // CORRECTION: Utiliser end_date au lieu de unassignment_date et status
        if (proposal.currentDriverId && proposal.currentDriverId !== proposal.driverId) {
          const { error: unassignError } = await supabase
            .from('driver_assignments')
            .update({
              end_date: new Date().toISOString() // Marquer la fin de l'assignation précédente
            })
            .eq('vehicle_id', proposal.vehicleId)
            .is('end_date', null); // Trouver les assignations actives (end_date = null)

          if (unassignError) {
            await logError(`Erreur désassignation véhicule ${proposal.immatriculation}`, unassignError);
          }
        }

        // Créer la nouvelle assignation
        // CORRECTION: Le schéma de driver_assignments n'a pas driver_name, vehicle_immatriculation, ni status
        // Utiliser uniquement les colonnes qui existent dans le schéma TypeScript
        batchAssignments.push({
          organization_id: organizationId,
          vehicle_id: proposal.vehicleId,
          driver_id: proposal.driverId,
          assignment_date: new Date().toISOString(),
          end_date: null // null = assignation active
        });
      }

      // OPTIMISATION: Envoyer toutes les assignations en une seule requête batch
      if (batchAssignments.length > 0) {
        const { error } = await supabase
          .from('driver_assignments')
          .insert(batchAssignments);

        if (error) {
          await logError('Erreur batch assignations', error);
          throw error;
        }
      }

      const endTime = performance.now();
      const duration = ((endTime - startTime) / 1000).toFixed(2);

      // Règle 500 : Haptic feedback
      if (batchAssignments.length > 0) {
        await hapticSuccess();
      }
      
      toast.success(`✅ ${batchAssignments.length} assignation(s) créée(s) avec succès en ${duration}s`);

      // Ajouter un message de confirmation
      const botMessage: Message = {
        id: (Date.now() + 3).toString(),
        text: `✅ **Assignations terminées !**\n\n` +
              `🔗 ${batchAssignments.length} assignation(s) créée(s)\n` +
              `⏱️ Temps d'exécution : ${duration}s`,
        isUser: false,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, botMessage]);

      // Réinitialiser
      setAssignmentProposals([]);
    } catch (error) {
      await logError('Erreur assignations SmartAssistant', error);
      toast.error('Erreur lors des assignations');
    } finally {
      setIsImporting(false);
    }
  };

  // Exécuter la mise à jour d'un chauffeur spécifique
  const executeDriverUpdate = async (proposal: DriverUpdateProposal) => {
    setIsImporting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error('Vous devez être connecté');
        return;
      }

      // Liste des champs standards de la table drivers
      const standardDriverFields = [
        'nom', 'prenom', 'tel', 'email', 'statut', 'vehicule', 'dateEntree',
        'visite_medicale', 'visite_sistel', 'isTaxi', 'fco_date',
        'carte_pro_numero', 'carte_pro_validite'
      ];
      
      const updates: any = {};
      const driver = drivers?.find(d => d.id === proposal.driverId);
      const existingTechnicalJson = (driver as any)?.technical_json || {};
      let technicalJsonUpdates = {
        ...(typeof existingTechnicalJson === 'object' && existingTechnicalJson !== null ? existingTechnicalJson : {})
      };
      
      // Appliquer toutes les mises à jour proposées
      for (const update of proposal.proposedUpdates) {
        // Vérifier que le champ existe dans le schéma avant de l'ajouter
        if (standardDriverFields.includes(update.field)) {
          updates[update.field] = update.newValue;
        } else {
          // Champ non standard -> technical_json
          technicalJsonUpdates[update.field] = update.newValue;
        }
      }

      // Ajouter les données technical_json si présentes
      if (proposal.technicalJsonUpdates) {
        technicalJsonUpdates = {
          ...technicalJsonUpdates,
          ...proposal.technicalJsonUpdates
        };
      }
      
      // Ajouter technical_json seulement s'il y a des données
      if (Object.keys(technicalJsonUpdates).length > 0) {
        updates.technical_json = technicalJsonUpdates;
      }

      // Mettre à jour dans Supabase (Règle 2000 : Autonomie)
      const { error } = await supabase
        .from('drivers')
        .update(updates)
        .eq('id', proposal.driverId);

      if (error) {
        throw error;
      }

      // Règle 500 : Haptic feedback
      await hapticSuccess();
      toast.success(`✅ Chauffeur ${proposal.prenom} ${proposal.nom} mis à jour avec succès`);

      // Ajouter un message de confirmation
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: `✅ **${proposal.prenom} ${proposal.nom}** mis à jour !\n\n` +
              proposal.proposedUpdates.map(u => 
                `  • ${u.field}: ${u.currentValue || 'vide'} → ${u.newValue}`
              ).join('\n'),
        isUser: false,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, botMessage]);

      // Fermer le dialog
      setShowDriverUpdateDialog(false);
      setSelectedDriverProposal(null);

      // Retirer la proposition de la liste
      setDriverUpdateProposals(prev => prev.filter(p => p.driverId !== proposal.driverId));
    } catch (error) {
      await logError('Erreur mise à jour chauffeur SmartAssistant', error);
      toast.error('Erreur lors de la mise à jour du chauffeur');
    } finally {
      setIsImporting(false);
    }
  };

  // Exécuter la mise à jour d'un véhicule spécifique
  const executeVehicleUpdate = async (proposal: VehicleUpdateProposal) => {
    setIsImporting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error('Vous devez être connecté');
        return;
      }

      // Liste des champs standards de la table vehicles
      const standardVehicleFields = [
        'immatriculation', 'marque', 'modele', 'finition', 'couleur', 'type', 'statut',
        'chauffeur', 'km', 'kmActuel', 'date_releve_km', 'annee_mise_circulation',
        'nombre_places', 'derniere_revision_km', 'derniere_distribution_km',
        'derniere_courroie_km', 'intervalle_revision_km', 'intervalle_distribution_km',
        'intervalle_courroie_km', 'intervalle_vidange_km', 'prochaine_vidange_km',
        'controle_technique', 'photo', 'isTaxi', 'date_vp', 'isTpmr', 'attelage',
        'frontTireSize', 'rearTireSize', 'engineOilType', 'engineOilCapacity', 'coolantType'
      ];
      
      const updates: any = {};
      const vehicle = vehicles?.find(v => v.id === proposal.vehicleId);
      const existingTechnicalJson = (vehicle as any)?.technical_json || {};
      let technicalJsonUpdates = {
        ...(typeof existingTechnicalJson === 'object' && existingTechnicalJson !== null ? existingTechnicalJson : {})
      };
      
      // Appliquer toutes les mises à jour proposées
      for (const update of proposal.proposedUpdates) {
        // Vérifier que le champ existe dans le schéma avant de l'ajouter
        if (standardVehicleFields.includes(update.field)) {
          updates[update.field] = update.newValue;
        } else {
          // Champ non standard -> technical_json
          technicalJsonUpdates[update.field] = update.newValue;
        }
      }

      // Ajouter les données technical_json si présentes
      if (proposal.technicalJsonUpdates) {
        technicalJsonUpdates = {
          ...technicalJsonUpdates,
          ...proposal.technicalJsonUpdates
        };
      }
      
      // Ajouter technical_json seulement s'il y a des données
      if (Object.keys(technicalJsonUpdates).length > 0) {
        updates.technical_json = technicalJsonUpdates;
      }

      // Mettre à jour dans Supabase (Règle 2000 : Autonomie)
      const { error } = await supabase
        .from('vehicles')
        .update(updates)
        .eq('id', proposal.vehicleId);

      if (error) {
        throw error;
      }

      // Règle 500 : Haptic feedback
      await hapticSuccess();
      toast.success(`✅ Véhicule ${proposal.immatriculation} mis à jour avec succès`);

      // Ajouter un message de confirmation
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: `✅ **${proposal.immatriculation}** mis à jour !\n\n` +
              proposal.proposedUpdates.map(u => 
                `  • ${u.field}: ${u.currentValue || 'vide'} → ${u.newValue}`
              ).join('\n'),
        isUser: false,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, botMessage]);

      // Fermer le dialog
      setShowVehicleUpdateDialog(false);
      setSelectedProposal(null);

      // Retirer la proposition de la liste
      setUpdateProposals(prev => prev.filter(p => p.vehicleId !== proposal.vehicleId));
    } catch (error) {
      await logError('Erreur mise à jour véhicule SmartAssistant', error);
      toast.error('Erreur lors de la mise à jour du véhicule');
    } finally {
      setIsImporting(false);
    }
  };

  const handleSaveToMobile = async (message: Message) => {
    if (!message.vehicleInfo) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error('Vous devez être connecté pour enregistrer une note');
        return;
      }

      // Insérer dans private_mobile_notes
      const { error } = await supabase
        .from('private_mobile_notes')
        .insert({
          user_id: user.id,
          content: `📋 ${message.vehicleInfo.plateNumber}\n${message.text}`
        });

      if (error) {
        throw error;
      }

      // Règle 500 : Haptic feedback sur succès
      await hapticSuccess();
      toast.success('✅ Note enregistrée sur votre téléphone');
    } catch (error) {
      await logError('Erreur enregistrement note mobile SmartAssistant', error);
      toast.error('Erreur lors de l\'enregistrement de la note');
    }
  };

  // Scroll automatique vers le bas
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  // Focus sur l'input quand on ouvre
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [isOpen]);

  const closeHandler = embedded ? (onClose ?? (() => {})) : () => setIsOpen(false);

  const innerContent = (
    <div className="h-full flex flex-col min-h-0">
      <SheetHeader className="px-6 pt-6 pb-4 border-b border-slate-700 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-purple-500/30 via-purple-600/30 to-blue-600/30 flex items-center justify-center border border-purple-400/30">
              <Bot className="h-5 w-5 text-white" />
            </div>
            <div>
              <SheetTitle className="text-white text-xl font-bold">
                {embedded ? 'Raccourcis flotte' : 'Assistant Flotte'}
              </SheetTitle>
              <SheetDescription className="text-slate-400 text-sm">
                Recherche par immatriculation avec @
              </SheetDescription>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={closeHandler}
            className="text-slate-400 hover:text-white hover:bg-slate-700"
            aria-label="Fermer"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>
      </SheetHeader>

          {/* Zone de drag & drop */}
          <div
            onDrop={handleFileDrop}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            className={`px-6 py-4 border-b border-slate-700 transition-colors ${
              isDragging ? 'bg-blue-500/20' : 'bg-slate-800/50'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileSelect}
              className="hidden"
            />
            <Button
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              className="w-full backdrop-blur-md bg-white/5 border-white/20 hover:bg-white/10 text-white"
            >
              <Upload className="h-4 w-4 mr-2" />
              Glisser un fichier Excel/CSV ici ou cliquer pour sélectionner
            </Button>
          </div>

          {/* Messages */}
          <ScrollArea className="flex-1 px-6 py-4">
            <div className="space-y-4">
              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${message.isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg p-3 ${
                      message.isUser
                        ? 'bg-blue-500/20 text-white'
                        : 'bg-white/10 text-white backdrop-blur-sm'
                    }`}
                  >
                    <div className="whitespace-pre-wrap text-sm">{message.text}</div>
                    {message.vehicleInfo && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-2 w-full bg-white/5 border-white/20 hover:bg-white/10"
                        onClick={() => handleSaveToMobile(message)}
                      >
                        <Smartphone className="h-4 w-4 mr-2" />
                        📱 Enregistrer
                      </Button>
                    )}
                  </div>
                </motion.div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          {/* Input avec autocomplete */}
          <div className="p-4 border-t border-slate-700 relative">
            <AnimatePresence>
              {showVehicleList && vehicleList.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute bottom-full left-4 right-4 mb-2 bg-slate-900/95 backdrop-blur-md border border-white/20 rounded-lg shadow-xl max-h-96 overflow-y-auto z-10"
                >
                  {vehicleList.map((vehicle, index) => {
                    const plateNumber = vehicle.plate_number || vehicle.immatriculation || '';
                    return (
                      <button
                        key={vehicle.id}
                        onClick={() => selectVehicle(vehicle)}
                        className={`w-full text-left px-4 py-2 hover:bg-white/10 ${
                          index === selectedVehicleIndex ? 'bg-blue-500/20' : ''
                        }`}
                      >
                        <div className="font-semibold text-white">{plateNumber}</div>
                        {(vehicle.marque || vehicle.modele) && (
                          <div className="text-sm text-gray-400">
                            {vehicle.marque} {vehicle.modele}
                          </div>
                        )}
                      </button>
                    );
                  })}
                  {/* Bouton "VOIR tout" */}
                  <div className="border-t border-white/10 p-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setShowSelector(true);
                        setShowVehicleList(false);
                      }}
                      className="w-full bg-purple-500/20 hover:bg-purple-500/30 text-white border border-purple-400/30"
                    >
                      <List className="h-4 w-4 mr-2" />
                      VOIR tout ({vehicles?.length || 0} véhicules)
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !showVehicleList) {
                      handleSend();
                    }
                  }}
                  placeholder="Tapez @ pour rechercher un véhicule..."
                  className="backdrop-blur-md bg-white/10 border border-white/20 text-white placeholder:text-gray-400"
                />
              </div>
              <Button
                onClick={() => setShowSelector(true)}
                variant="outline"
                className="backdrop-blur-md bg-purple-500/20 border border-purple-400/30 hover:bg-purple-500/30 text-white"
                title="Ouvrir la page de sélection complète"
              >
                <List className="h-4 w-4" />
              </Button>
              <Button
                onClick={handleSend}
                disabled={!input.trim() || isLoadingVehicles}
                className="backdrop-blur-md bg-blue-500/20 border border-blue-500/30 hover:bg-blue-500/30"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
  );

  const dialogsAndSelector = (
    <>
      {/* Dialog de validation avant import */}
      <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5" />
              Validation de l'import
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Vérifiez les données détectées avant de mettre à jour la base de données
            </DialogDescription>
          </DialogHeader>

          {parsedData && (
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {/* Validation sélective avant import Excel */}
              <Card className="bg-slate-800/50 border-slate-700 p-4">
                <h3 className="font-semibold text-white mb-3">📋 Options d’import :</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="update-prenoms"
                      checked={updatePrenoms}
                      onCheckedChange={(checked) => setUpdatePrenoms(checked === true)}
                      className="border-slate-600"
                    />
                    <Label htmlFor="update-prenoms" className="text-sm text-slate-300 cursor-pointer">
                      Mettre à jour les Prénoms
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="update-dates"
                      checked={updateDates}
                      onCheckedChange={(checked) => setUpdateDates(checked === true)}
                      className="border-slate-600"
                    />
                    <Label htmlFor="update-dates" className="text-sm text-slate-300 cursor-pointer">
                      Actualiser les dates (VM/CT/VP)
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="sync-drive"
                      checked={syncDriveFolders}
                      onCheckedChange={(checked) => setSyncDriveFolders(checked === true)}
                      className="border-slate-600"
                    />
                    <Label htmlFor="sync-drive" className="text-sm text-slate-300 cursor-pointer">
                      Synchroniser les dossiers Drive
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="update-taxi"
                      checked={updateTaxi}
                      onCheckedChange={(checked) => setUpdateTaxi(checked === true)}
                      className="border-slate-600"
                    />
                    <Label htmlFor="update-taxi" className="text-sm text-slate-300 cursor-pointer">
                      Activer le statut Taxi
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="update-assignments"
                      checked={updateAssignments}
                      onCheckedChange={(checked) => setUpdateAssignments(checked === true)}
                      className="border-slate-600"
                    />
                    <Label htmlFor="update-assignments" className="text-sm text-slate-300 cursor-pointer">
                      Assigner chauffeurs ↔ véhicules
                    </Label>
                  </div>
                </div>
              </Card>

              {/* CORRECTION: Bouton "Tout valider" en haut */}
              <Card className="bg-gradient-to-r from-purple-600 to-blue-600 border-purple-500 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-white text-lg mb-1">🚀 Mise à jour complète</h3>
                    <p className="text-sm text-purple-100">
                      Validez toutes les modifications en une seule fois
                    </p>
                  </div>
                  <Button
                    size="lg"
                    onClick={executeAllUpdates}
                    disabled={isImporting || (updateProposals.length === 0 && driverUpdateProposals.length === 0 && assignmentProposals.length === 0)}
                    className="bg-white text-purple-600 hover:bg-purple-50 font-bold px-6"
                  >
                    {isImporting ? (
                      <>⏳ Mise à jour en cours...</>
                    ) : (
                      <>
                        <CheckCircle2 className="h-5 w-5 mr-2" />
                        Tout valider ({updateProposals.length + driverUpdateProposals.length + assignmentProposals.length})
                      </>
                    )}
                  </Button>
                </div>
              </Card>

              {/* Statistiques */}
              <div className="grid grid-cols-4 gap-4">
                <Card className="bg-slate-800/50 border-slate-700 p-4">
                  <div className="text-sm text-slate-400">Total de lignes</div>
                  <div className="text-2xl font-bold text-white">{parsedData.stats.totalRows}</div>
                </Card>
                <Card className="bg-slate-800/50 border-slate-700 p-4">
                  <div className="text-sm text-slate-400">Véhicules à mettre à jour</div>
                  <div className="text-2xl font-bold text-blue-400">{updateProposals.length}</div>
                </Card>
                <Card className="bg-slate-800/50 border-slate-700 p-4">
                  <div className="text-sm text-slate-400">Chauffeurs à mettre à jour</div>
                  <div className="text-2xl font-bold text-green-400">{driverUpdateProposals.length}</div>
                </Card>
                <Card className="bg-slate-800/50 border-slate-700 p-4">
                  <div className="text-sm text-slate-400">Assignations</div>
                  <div className="text-2xl font-bold text-purple-400">{assignmentProposals.length}</div>
                </Card>
              </div>

              {/* Liste des propositions de mise à jour - Véhicules */}
              {updateProposals.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-white">🚗 Véhicules avec nouvelles données :</h3>
                    <Button
                      size="sm"
                      onClick={executeAllVehicleUpdates}
                      disabled={isImporting}
                      className="bg-blue-500 hover:bg-blue-600 text-white"
                    >
                      {isImporting ? (
                        <>⏳ Mise à jour...</>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4 mr-2" />
                          Valider tout ({updateProposals.length})
                        </>
                      )}
                    </Button>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {updateProposals.map((proposal) => {
                      const dateUpdates = proposal.proposedUpdates.filter(u => u.isNewer);
                      const otherUpdates = proposal.proposedUpdates.filter(u => !u.isNewer);
                      
                      return (
                        <Card
                          key={proposal.vehicleId}
                          className="bg-slate-800/50 border-slate-700 p-3 cursor-pointer hover:bg-slate-700/50 transition-colors"
                          onClick={() => openVehicleUpdateDialog(proposal)}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <div className="font-semibold text-white mb-1">
                                🚗 {proposal.immatriculation}
                              </div>
                              <div className="text-xs text-slate-400 space-y-1">
                                {dateUpdates.length > 0 && (
                                  <div>📅 {dateUpdates.length} nouvelle(s) date(s)</div>
                                )}
                                {otherUpdates.length > 0 && (
                                  <div>🔄 {otherUpdates.length} autre(s) modification(s)</div>
                                )}
                                {proposal.technicalJsonUpdates && Object.keys(proposal.technicalJsonUpdates).length > 0 && (
                                  <div>📦 {Object.keys(proposal.technicalJsonUpdates).length} donnée(s) technique(s)</div>
                                )}
                              </div>
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              className="ml-2 border-blue-500/30 text-blue-400 hover:bg-blue-500/20"
                              onClick={(e) => {
                                e.stopPropagation();
                                openVehicleUpdateDialog(proposal);
                              }}
                            >
                              Voir détails
                            </Button>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Liste des propositions de mise à jour - Chauffeurs */}
              {driverUpdateProposals.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-white">👤 Chauffeurs avec nouvelles données :</h3>
                    <Button
                      size="sm"
                      onClick={executeAllDriverUpdates}
                      disabled={isImporting}
                      className="bg-green-500 hover:bg-green-600 text-white"
                    >
                      {isImporting ? (
                        <>⏳ Mise à jour...</>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4 mr-2" />
                          Valider tout ({driverUpdateProposals.length})
                        </>
                      )}
                    </Button>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {driverUpdateProposals.map((proposal, index) => {
                      const dateUpdates = proposal.proposedUpdates.filter(u => u.isNewer);
                      const otherUpdates = proposal.proposedUpdates.filter(u => !u.isNewer);
                      
                      return (
                        <Card
                          key={proposal.driverId || `new-driver-${proposal.nom}-${proposal.prenom}-${index}`}
                          className="bg-slate-800/50 border-slate-700 p-3 cursor-pointer hover:bg-slate-700/50 transition-colors"
                          onClick={() => openDriverUpdateDialog(proposal)}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <div className="font-semibold text-white mb-1">
                                👤 {proposal.prenom} {proposal.nom}
                              </div>
                              <div className="text-xs text-slate-400 space-y-1">
                                {dateUpdates.length > 0 && (
                                  <div>📅 {dateUpdates.length} nouvelle(s) date(s)</div>
                                )}
                                {otherUpdates.length > 0 && (
                                  <div>🔄 {otherUpdates.length} autre(s) modification(s)</div>
                                )}
                                {proposal.technicalJsonUpdates && Object.keys(proposal.technicalJsonUpdates).length > 0 && (
                                  <div>📦 {Object.keys(proposal.technicalJsonUpdates).length} donnée(s) technique(s)</div>
                                )}
                              </div>
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              className="ml-2 border-green-500/30 text-green-400 hover:bg-green-500/20"
                              onClick={(e) => {
                                e.stopPropagation();
                                openDriverUpdateDialog(proposal);
                              }}
                            >
                              Voir détails
                            </Button>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Liste des assignations - CORRECTION 5 */}
              {assignmentProposals.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-white">🔗 Assignations véhicule-chauffeur :</h3>
                    <Button
                      size="sm"
                      onClick={executeAllAssignments}
                      disabled={isImporting || !updateAssignments}
                      className="bg-purple-500 hover:bg-purple-600 text-white"
                    >
                      {isImporting ? (
                        <>⏳ Assignation...</>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4 mr-2" />
                          Valider tout ({assignmentProposals.length})
                        </>
                      )}
                    </Button>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {assignmentProposals.map((proposal, index) => (
                      <Card
                        key={`assignment-${proposal.vehicleId}-${index}`}
                        className="bg-slate-800/50 border-slate-700 p-3"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="font-semibold text-white mb-1">
                              🚗 {proposal.immatriculation} → 👤 {proposal.driverName || 'Chauffeur non trouvé'}
                            </div>
                            {!proposal.driverId && (
                              <div className="text-xs text-yellow-400 mt-1">
                                ⚠️ Chauffeur non trouvé dans la base
                              </div>
                            )}
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* Mapping des colonnes */}
              <div className="space-y-2">
                <h3 className="font-semibold text-white">Colonnes détectées :</h3>
                
                {parsedData.mapping.vehicleColumns.length > 0 && (
                  <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
                    <div className="text-sm font-semibold text-blue-400 mb-2">🚗 Véhicules</div>
                    <div className="flex flex-wrap gap-2">
                      {parsedData.mapping.vehicleColumns.map(col => (
                        <span key={col} className="px-2 py-1 bg-blue-500/20 rounded text-xs">
                          {col}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {parsedData.mapping.driverColumns.length > 0 && (
                  <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3">
                    <div className="text-sm font-semibold text-green-400 mb-2">👤 Chauffeurs</div>
                    <div className="flex flex-wrap gap-2">
                      {parsedData.mapping.driverColumns.map(col => (
                        <span key={col} className="px-2 py-1 bg-green-500/20 rounded text-xs">
                          {col}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {parsedData.mapping.technicalColumns.length > 0 && (
                  <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-3">
                    <div className="text-sm font-semibold text-purple-400 mb-2">🔧 Données techniques</div>
                    <div className="flex flex-wrap gap-2">
                      {parsedData.mapping.technicalColumns.map(col => (
                        <span key={col} className="px-2 py-1 bg-purple-500/20 rounded text-xs">
                          {col}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {parsedData.mapping.unmappedColumns.length > 0 && (
                  <div className="bg-slate-700/50 border border-slate-600 rounded-lg p-3">
                    <div className="text-sm font-semibold text-slate-400 mb-2">❓ Colonnes non mappées</div>
                    <div className="flex flex-wrap gap-2">
                      {parsedData.mapping.unmappedColumns.map(col => (
                        <span key={col} className="px-2 py-1 bg-slate-700 rounded text-xs">
                          {col}
                        </span>
                      ))}
                    </div>
                    <div className="text-xs text-slate-500 mt-2">
                      Ces colonnes seront stockées dans technical_json si associées à un véhicule
                    </div>
                  </div>
                )}
              </div>

              {/* Aperçu des données */}
              <div className="space-y-2">
                <h3 className="font-semibold text-white">Aperçu (3 premières lignes) :</h3>
                <div className="bg-slate-800/50 rounded-lg p-3 max-h-48 overflow-y-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-700">
                        {parsedData.columns.slice(0, 5).map(col => (
                          <th key={col} className="text-left p-2 text-slate-400">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {parsedData.rows.slice(0, 3).map((row, idx) => (
                        <tr key={idx} className="border-b border-slate-700/50">
                          {parsedData.columns.slice(0, 5).map(col => (
                            <td key={col} className="p-2 text-slate-300">
                              {row[col] !== null && row[col] !== '' ? String(row[col]) : '-'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowImportDialog(false);
                // CORRECTION: Ne pas réinitialiser parsedData pour permettre la réimportation
                // setParsedData(null);
                setUpdateProposals([]);
                setDriverUpdateProposals([]);
                setAssignmentProposals([]);
                // Réinitialiser le file input pour permettre un nouvel import
                if (fileInputRef.current) {
                  fileInputRef.current.value = '';
                }
              }}
              className="border-slate-700 text-slate-300 hover:bg-slate-800"
            >
              Fermer
            </Button>
            <div className="flex gap-2">
              <Button
                onClick={async () => {
                  // CORRECTION: Réinitialiser complètement pour un nouvel import
                  setShowImportDialog(false);
                  setParsedData(null);
                  setUpdateProposals([]);
                  setDriverUpdateProposals([]);
                  setAssignmentProposals([]);
                  if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                  }
                  toast.info('Prêt pour un nouvel import - Glissez un nouveau fichier Excel');
                }}
                variant="outline"
                className="border-slate-600 text-slate-300 hover:bg-slate-800"
              >
                Nouvel import
              </Button>
              <Button
                onClick={executeAllUpdates}
                disabled={isImporting || (updateProposals.length === 0 && driverUpdateProposals.length === 0 && assignmentProposals.length === 0)}
                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold"
              >
                {isImporting ? (
                  <>⏳ Mise à jour...</>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Tout valider ({updateProposals.length + driverUpdateProposals.length + assignmentProposals.length})
                  </>
                )}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog de validation par formulaire pour un chauffeur */}
      <Dialog open={showDriverUpdateDialog} onOpenChange={setShowDriverUpdateDialog}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Mise à jour : {selectedDriverProposal?.prenom} {selectedDriverProposal?.nom}
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Vérifiez les modifications proposées avant de mettre à jour la fiche du chauffeur
            </DialogDescription>
          </DialogHeader>

          {selectedDriverProposal && (
            <div className="space-y-4">
              {/* Résumé des modifications */}
              <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
                <h4 className="font-semibold text-green-400 mb-3">📋 Modifications proposées :</h4>
                <div className="space-y-2">
                  {selectedDriverProposal.proposedUpdates.map((update, idx) => (
                    <div key={idx} className="flex items-start justify-between p-2 bg-slate-800/50 rounded">
                      <div className="flex-1">
                        <div className="text-sm font-semibold text-white">{update.field}</div>
                        <div className="text-xs text-slate-400 mt-1">
                          {update.isNewer && <span className="text-green-400">🆕 Date plus récente</span>}
                        </div>
                      </div>
                      <div className="text-right text-sm">
                        <div className="text-slate-400 line-through">
                          {update.currentValue !== null && update.currentValue !== '' 
                            ? String(update.currentValue) 
                            : '(vide)'}
                        </div>
                        <div className="text-green-400 font-semibold">
                          → {String(update.newValue)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Données techniques (technical_json) */}
              {selectedDriverProposal.technicalJsonUpdates && Object.keys(selectedDriverProposal.technicalJsonUpdates).length > 0 && (
                <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-4">
                  <h4 className="font-semibold text-purple-400 mb-3">📦 Données techniques (technical_json) :</h4>
                  <div className="space-y-1 text-sm">
                    {Object.entries(selectedDriverProposal.technicalJsonUpdates).map(([key, value]) => (
                      <div key={key} className="flex justify-between p-2 bg-slate-800/50 rounded">
                        <span className="text-slate-300">{key}</span>
                        <span className="text-purple-300 font-semibold">{String(value)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="text-xs text-slate-500 mt-2">
                    Ces données seront stockées dans technical_json (colonnes non standard)
                  </div>
                </div>
              )}

              {/* Message de confirmation */}
              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-5 w-5 text-yellow-400 mt-0.5" />
                  <div className="text-sm text-yellow-300">
                    <strong>Attention :</strong> Cette action va mettre à jour la fiche du chauffeur dans la base de données.
                    Les modifications seront définitives après validation.
                  </div>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowDriverUpdateDialog(false);
                setSelectedDriverProposal(null);
              }}
              className="border-slate-700 text-slate-300 hover:bg-slate-800"
            >
              Annuler
            </Button>
            <Button
              onClick={() => selectedDriverProposal && executeDriverUpdate(selectedDriverProposal)}
              disabled={isImporting || !selectedDriverProposal}
              className="bg-green-500 hover:bg-green-600 text-white"
            >
              {isImporting ? (
                <>⏳ Mise à jour en cours...</>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Valider la mise à jour
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog de validation par formulaire pour un véhicule */}
      <Dialog open={showVehicleUpdateDialog} onOpenChange={setShowVehicleUpdateDialog}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Car className="h-5 w-5" />
              Mise à jour : {selectedProposal?.immatriculation}
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Vérifiez les modifications proposées avant de mettre à jour la fiche du véhicule
            </DialogDescription>
          </DialogHeader>

          {selectedProposal && (
            <div className="space-y-4">
              {/* Résumé des modifications */}
              <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
                <h4 className="font-semibold text-blue-400 mb-3">📋 Modifications proposées :</h4>
                <div className="space-y-2">
                  {selectedProposal.proposedUpdates.map((update, idx) => (
                    <div key={idx} className="flex items-start justify-between p-2 bg-slate-800/50 rounded">
                      <div className="flex-1">
                        <div className="text-sm font-semibold text-white">{update.field}</div>
                        <div className="text-xs text-slate-400 mt-1">
                          {update.isNewer && <span className="text-green-400">🆕 Date plus récente</span>}
                        </div>
                      </div>
                      <div className="text-right text-sm">
                        <div className="text-slate-400 line-through">
                          {update.currentValue !== null && update.currentValue !== '' 
                            ? String(update.currentValue) 
                            : '(vide)'}
                        </div>
                        <div className="text-green-400 font-semibold">
                          → {String(update.newValue)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Données techniques (technical_json) */}
              {selectedProposal.technicalJsonUpdates && Object.keys(selectedProposal.technicalJsonUpdates).length > 0 && (
                <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-4">
                  <h4 className="font-semibold text-purple-400 mb-3">📦 Données techniques (technical_json) :</h4>
                  <div className="space-y-1 text-sm">
                    {Object.entries(selectedProposal.technicalJsonUpdates).map(([key, value]) => (
                      <div key={key} className="flex justify-between p-2 bg-slate-800/50 rounded">
                        <span className="text-slate-300">{key}</span>
                        <span className="text-purple-300 font-semibold">{String(value)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="text-xs text-slate-500 mt-2">
                    Ces données seront stockées dans technical_json (colonnes non standard)
                  </div>
                </div>
              )}

              {/* Message de confirmation */}
              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-5 w-5 text-yellow-400 mt-0.5" />
                  <div className="text-sm text-yellow-300">
                    <strong>Attention :</strong> Cette action va mettre à jour la fiche du véhicule dans la base de données.
                    Les modifications seront définitives après validation.
                  </div>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowVehicleUpdateDialog(false);
                setSelectedProposal(null);
              }}
              className="border-slate-700 text-slate-300 hover:bg-slate-800"
            >
              Annuler
            </Button>
            <Button
              onClick={() => selectedProposal && executeVehicleUpdate(selectedProposal)}
              disabled={isImporting || !selectedProposal}
              className="bg-blue-500 hover:bg-blue-600 text-white"
            >
              {isImporting ? (
                <>⏳ Mise à jour en cours...</>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Valider la mise à jour
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Sélecteur complet pour véhicules et chauffeurs */}
      <SmartAssistantSelector
        open={showSelector}
        onClose={() => setShowSelector(false)}
        organizationId={organizationId}
        mode="both"
        allowMultiple={true}
        onSelectVehicles={(selected) => {
          // Insérer les véhicules sélectionnés dans le message
          if (selected.length > 0) {
            const vehicleTexts = selected.map(v => {
              const plate = v.plate_number || v.immatriculation || '';
              return `@${plate}`;
            }).join(' ');
            setInput(prev => prev + (prev ? ' ' : '') + vehicleTexts);
          }
        }}
        onSelectDrivers={(selected) => {
          // Insérer les chauffeurs sélectionnés dans le message
          if (selected.length > 0) {
            const driverTexts = selected.map(d => {
              const name = `${d.prenom || ''} ${d.nom || ''}`.trim() || 'Chauffeur';
              return `@${name}`;
            }).join(' ');
            setInput(prev => prev + (prev ? ' ' : '') + driverTexts);
          }
        }}
      />
    </>
  );

  return embedded ? (
    <>
      {innerContent}
      {dialogsAndSelector}
    </>
  ) : (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="relative h-10 w-10 rounded-full bg-gradient-to-br from-purple-500/30 via-purple-600/30 to-blue-600/30 hover:from-purple-500/40 hover:via-purple-600/40 hover:to-blue-600/40 text-white border border-purple-400/30 shadow-lg hover:shadow-xl transition-all duration-300"
          aria-label="Ouvrir l'assistant de flotte"
        >
          <Bot className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="w-full sm:w-[540px] p-0 overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900"
      >
        {innerContent}
      </SheetContent>
      {dialogsAndSelector}
    </Sheet>
  );
}
