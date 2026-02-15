import React, { useState, useEffect } from 'react';
import { supabase } from '@/utils/supabase/client';
import { Trash2, RotateCcw, Clock, User, AlertCircle } from 'lucide-react';

interface AuditLogEntry {
  id: string;
  user_email: string;
  action_type: string;
  entity_type: string;
  entity_id: string;
  entity_name: string;
  created_at: string;
  metadata?: any;
}

interface DeletedItem {
  entity_type: string;
  entity_id: string;
  entity_name: string;
  deleted_at: string;
  deleted_by: string;
  deletion_date: string;
}

export default function HistoryPanel() {
  const [activeTab, setActiveTab] = useState<'recent' | 'deleted'>('recent');
  const [recentActivity, setRecentActivity] = useState<AuditLogEntry[]>([]);
  const [deletedItems, setDeletedItems] = useState<DeletedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState<string>('system');

  useEffect(() => {
    const loadUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.email) setUserEmail(user.email);
    };
    loadUser();
  }, []);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'recent') {
        const { data, error } = await supabase
          .from('audit_log')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(50);

        if (error) throw error;
        setRecentActivity(data || []);
      } else {
        const { data, error } = await supabase
          .from('deleted_items')
          .select('*')
          .order('deletion_date', { ascending: false });

        if (error) throw error;
        setDeletedItems(data || []);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async (item: DeletedItem) => {
    if (!confirm(`Restaurer ${item.entity_name} ?`)) return;

    try {
      const { data, error } = await supabase.rpc('restore_item', {
        p_entity_type: item.entity_type,
        p_entity_id: item.entity_id,
        p_user_email: userEmail
      });

      if (error) throw error;

      alert(`✅ ${item.entity_name} restauré avec succès !`);
      loadData();
    } catch (error) {
      console.error('Error restoring item:', error);
      alert('❌ Erreur lors de la restauration');
    }
  };

  const handlePermanentDelete = async (item: DeletedItem) => {
    if (!confirm(`⚠️ ATTENTION : Supprimer DÉFINITIVEMENT ${item.entity_name} ?\n\nCette action est IRRÉVERSIBLE !`)) return;

    try {
      const { data, error } = await supabase.rpc('permanent_delete_item', {
        p_entity_type: item.entity_type,
        p_entity_id: item.entity_id,
        p_user_email: userEmail
      });

      if (error) throw error;

      alert(`✅ ${item.entity_name} supprimé définitivement`);
      loadData();
    } catch (error) {
      console.error('Error deleting item:', error);
      alert('❌ Erreur lors de la suppression');
    }
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'delete': return <Trash2 className="w-4 h-4 text-red-500" />;
      case 'restore': return <RotateCcw className="w-4 h-4 text-green-500" />;
      case 'permanent_delete': return <AlertCircle className="w-4 h-4 text-red-700" />;
      default: return <Clock className="w-4 h-4 text-blue-500" />;
    }
  };

  const getActionLabel = (action: string) => {
    const labels: Record<string, string> = {
      delete: 'Supprimé',
      restore: 'Restauré',
      permanent_delete: 'Supprimé définitivement',
      create: 'Créé',
      update: 'Modifié'
    };
    return labels[action] || action;
  };

  const getEntityLabel = (type: string) => {
    const labels: Record<string, string> = {
      driver: 'Chauffeur',
      vehicle: 'Véhicule',
      organization: 'Organisation',
      user: 'Utilisateur'
    };
    return labels[type] || type;
  };

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex gap-4 border-b border-gray-700">
        <button
          onClick={() => setActiveTab('recent')}
          className={`px-6 py-3 font-medium transition-colors ${
            activeTab === 'recent'
              ? 'text-blue-400 border-b-2 border-blue-400'
              : 'text-gray-400 hover:text-gray-300'
          }`}
        >
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Activité Récente
          </div>
        </button>
        <button
          onClick={() => setActiveTab('deleted')}
          className={`px-6 py-3 font-medium transition-colors ${
            activeTab === 'deleted'
              ? 'text-blue-400 border-b-2 border-blue-400'
              : 'text-gray-400 hover:text-gray-300'
          }`}
        >
          <div className="flex items-center gap-2">
            <Trash2 className="w-5 h-5" />
            Éléments Supprimés
          </div>
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="text-center py-12 text-gray-400">Chargement...</div>
      ) : activeTab === 'recent' ? (
        <div className="space-y-3">
          {recentActivity.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              Aucune activité récente
            </div>
          ) : (
            recentActivity.map((entry) => (
              <div
                key={entry.id}
                className="bg-gray-800/50 rounded-lg p-4 flex items-start gap-4 hover:bg-gray-800 transition-colors"
              >
                <div className="mt-1">{getActionIcon(entry.action_type)}</div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-white">
                      {getActionLabel(entry.action_type)}
                    </span>
                    <span className="text-gray-400">·</span>
                    <span className="text-gray-400">
                      {getEntityLabel(entry.entity_type)}
                    </span>
                    <span className="text-blue-400 font-medium">
                      {entry.entity_name}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-gray-500">
                    <div className="flex items-center gap-1">
                      <User className="w-3 h-3" />
                      {entry.user_email}
                    </div>
                    <span>·</span>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(entry.created_at).toLocaleString('fr-FR')}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {deletedItems.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              Aucun élément supprimé
            </div>
          ) : (
            deletedItems.map((item) => (
              <div
                key={`${item.entity_type}-${item.entity_id}`}
                className="bg-gray-800/50 rounded-lg p-4 flex items-center gap-4 hover:bg-gray-800 transition-colors"
              >
                <Trash2 className="w-5 h-5 text-red-500 flex-shrink-0" />
                <div className="flex-1">
                  <div className="font-medium text-white mb-1">
                    {getEntityLabel(item.entity_type)} : {item.entity_name}
                  </div>
                  <div className="flex items-center gap-3 text-sm text-gray-500">
                    <div className="flex items-center gap-1">
                      <User className="w-3 h-3" />
                      {item.deleted_by || 'Inconnu'}
                    </div>
                    <span>·</span>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(item.deletion_date || item.deleted_at).toLocaleString('fr-FR')}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleRestore(item)}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors flex items-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Restaurer
                  </button>
                  <button
                    onClick={() => handlePermanentDelete(item)}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4" />
                    Supprimer définitivement
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
