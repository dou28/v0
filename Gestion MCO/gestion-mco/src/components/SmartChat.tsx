/**
 * SmartChat - Chatbot intelligent avec fonctionnalité @véhicule
 * Règle 100 : Utilise dataService pour récupérer les véhicules
 * Règle 500 : Haptic feedback sur enregistrement
 * Règle 1300 : Pas de logs, données sécurisées
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import { useDataCache } from '@/hooks/useDataCache';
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
import { Send, Car, Save } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type VehicleRow = Database['public']['Tables']['vehicles']['Row'];
type NoteInsert = Database['public']['Tables']['notes']['Insert'];

interface SmartChatProps {
  organizationId: string;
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
    color?: string;
    oilType?: string;
    coolantType?: string;
  };
}

export function SmartChat({ organizationId }: SmartChatProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: 'Bonjour ! Tapez @ suivi d\'une immatriculation pour obtenir les informations d\'un véhicule.',
      isUser: false,
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [showVehicleList, setShowVehicleList] = useState(false);
  const [vehicleList, setVehicleList] = useState<VehicleRow[]>([]);
  const [selectedVehicleIndex, setSelectedVehicleIndex] = useState(0);
  const [atPosition, setAtPosition] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Récupérer les véhicules avec cache
  const { data: vehicles, isLoading: isLoadingVehicles } = useDataCache<VehicleRow[]>({
    cacheKey: `vehicles_${organizationId}`,
    fetchFn: async () => {
      const result = await dataService.getVehiclesByOrganization(organizationId, 0, 50);
      return {
        data: result.data || [],
        error: result.error || null
      };
    },
    enabled: !!organizationId
  });

  // Filtrer les véhicules selon la recherche après @
  useEffect(() => {
    if (atPosition !== null && vehicles) {
      const searchTerm = input.slice(atPosition + 1).toLowerCase().trim();
      if (searchTerm.length > 0) {
        const filtered = vehicles.filter(v => 
          v.immatriculation?.toLowerCase().includes(searchTerm)
        );
        setVehicleList(filtered.slice(0, 10)); // Limiter à 10 résultats
        setShowVehicleList(filtered.length > 0);
      } else {
        setVehicleList(vehicles.slice(0, 10));
        setShowVehicleList(vehicles.length > 0);
      }
    } else {
      setShowVehicleList(false);
    }
  }, [input, atPosition, vehicles]);

  // Détecter la position du @
  useEffect(() => {
    const lastAt = input.lastIndexOf('@');
    if (lastAt !== -1) {
      const afterAt = input.slice(lastAt + 1);
      // Si on n'a pas encore tapé de caractère après @ ou si on est en train de taper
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
  }, [input]);

  // Gérer la sélection avec les flèches
  useEffect(() => {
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
            prev > 0 ? prev - 1 : vehicleList.length - 1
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
  }, [showVehicleList, vehicleList, selectedVehicleIndex]);

  const selectVehicle = useCallback((vehicle: VehicleRow) => {
    if (atPosition !== null) {
      const plateNumber = vehicle.immatriculation || '';
      const beforeAt = input.slice(0, atPosition);
      const afterAt = input.slice(atPosition + 1);
      const spaceAfter = afterAt.indexOf(' ');
      const afterSpace = spaceAfter !== -1 ? afterAt.slice(spaceAfter) : '';
      
      setInput(beforeAt + '@' + plateNumber + afterSpace);
      setShowVehicleList(false);
      setAtPosition(null);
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
    setInput('');

    // Détecter si le message contient @véhicule
    const atMatch = input.match(/@([A-Z0-9-]+)/i);
    if (atMatch && vehicles) {
      const plateNumber = atMatch[1];
      const vehicle = vehicles.find(v => 
        v.immatriculation?.toUpperCase() === plateNumber.toUpperCase()
      );

      if (vehicle) {
        const vehicleInfo = {
          plateNumber: vehicle.immatriculation || '',
          brand: vehicle.marque || '',
          model: vehicle.modele || '',
          color: vehicle.couleur || vehicle.color || undefined,
          oilType: vehicle.oil_type || vehicle.engineOilType || undefined,
          coolantType: vehicle.coolant_type || undefined
        };

        const botMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: `📋 **${vehicleInfo.plateNumber}**\n\n` +
                `🚗 Marque : ${vehicleInfo.brand}\n` +
                `🔧 Modèle : ${vehicleInfo.model}\n` +
                (vehicleInfo.color ? `🎨 Couleur : ${vehicleInfo.color}\n` : '') +
                (vehicleInfo.oilType ? `🛢️ Huile : ${vehicleInfo.oilType}\n` : '') +
                (vehicleInfo.coolantType ? `❄️ Liquide de refroidissement : ${vehicleInfo.coolantType}\n` : ''),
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

  const handleSaveNote = async (message: Message) => {
    if (!message.vehicleInfo) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error('Vous devez être connecté pour enregistrer une note');
        return;
      }

      const vehicleId = vehicles?.find(v => 
        v.immatriculation === message.vehicleInfo?.plateNumber
      )?.id || null;

      const noteData: NoteInsert = {
        organization_id: organizationId,
        title: `Note véhicule ${message.vehicleInfo.plateNumber}`,
        description: message.text,
        createdBy: user.id, // Note privée : créée par l'utilisateur
        vehicleId: vehicleId,
        completed: false,
        priority: 'low'
      };

      const result = await dataService.createNote(noteData);
      
      if (result.error) {
        throw result.error;
      }

      // Règle 500 : Haptic feedback sur succès
      await hapticSuccess();
      toast.success('Note enregistrée sur votre téléphone');
    } catch (error) {
      await logError('Erreur enregistrement note SmartChat', error);
      toast.error('Erreur lors de l\'enregistrement de la note');
    }
  };

  // Scroll automatique vers le bas
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <Card className="flex flex-col h-[600px] backdrop-blur-md bg-white/10 border border-white/20">
      <div className="p-4 border-b border-white/20">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <Car className="h-5 w-5" />
          Chatbot Véhicules
        </h2>
      </div>

      <ScrollArea className="flex-1 p-4">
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
                <div className="whitespace-pre-wrap">{message.text}</div>
                {message.vehicleInfo && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-2 w-full"
                    onClick={() => handleSaveNote(message)}
                  >
                    <Save className="h-4 w-4 mr-2" />
                    Enregistrer sur mon tel
                  </Button>
                )}
              </div>
            </motion.div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      <div className="p-4 border-t border-white/20 relative">
        <AnimatePresence>
          {showVehicleList && vehicleList.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute bottom-full left-4 right-4 mb-2 bg-slate-900/95 backdrop-blur-md border border-white/20 rounded-lg shadow-xl max-h-48 overflow-auto z-10"
            >
              {vehicleList.map((vehicle, index) => {
                const plateNumber = vehicle.immatriculation || '';
                return (
                  <button
                    key={vehicle.id}
                    onClick={() => selectVehicle(vehicle)}
                    className={`w-full text-left px-4 py-2 hover:bg-white/10 ${
                      index === selectedVehicleIndex ? 'bg-blue-500/20' : ''
                    }`}
                  >
                    <div className="font-semibold">{plateNumber}</div>
                    {(vehicle.marque || vehicle.brand) && (
                      <div className="text-sm text-gray-400">
                        {vehicle.marque || vehicle.brand} {vehicle.modele || vehicle.model}
                      </div>
                    )}
                  </button>
                );
              })}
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
              className="backdrop-blur-md bg-white/10 border border-white/20"
            />
          </div>
          <Button
            onClick={handleSend}
            disabled={!input.trim() || isLoadingVehicles}
            className="backdrop-blur-md bg-blue-500/20 border border-blue-500/30"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
