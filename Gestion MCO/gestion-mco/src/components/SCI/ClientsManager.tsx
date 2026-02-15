import React, { useState, useEffect } from 'react';
import { useSCI } from '../../contexts/SCIContext';
import { supabase } from '../../lib/supabase';
import { Users, Plus, Edit, Trash2, Search, Phone, Mail, MapPin, Building, User, Briefcase, FileText, Receipt } from 'lucide-react';
import { toast } from 'sonner';
import { formatKilometrage, formatNomFamille, formatTitleCase } from "@/utils/formatters";

interface ClientsManagerProps {
  isDarkMode?: boolean;
}

const ClientsManager: React.FC<ClientsManagerProps> = ({ isDarkMode = true }) => {
  const { clients, organizationId, refreshClients } = useSCI();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [clientType, setClientType] = useState<'particulier' | 'professionnel'>('particulier');
  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    entreprise: '',
    siret: '',
    num_tva: '',
    telephone: '',
    email: '',
    adresse: ''
  });

  // Fonction pour formater le téléphone français (XX XX XX XX XX)
  const formatPhone = (value: string): string => {
    // Supprimer tous les caractères non numériques
    const numbers = value.replace(/\D/g, '');
    // Limiter à 10 chiffres
    const limited = numbers.slice(0, 10);
    // Formater par groupes de 2 chiffres
    return limited.match(/.{1,2}/g)?.join(' ') || limited;
  };

  // Fonction pour capitaliser (première lettre en majuscule)
  const capitalize = (value: string): string => {
    if (!value) return '';
    return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
  };

  // Fonction pour mettre en majuscule
  const toUpperCase = (value: string): string => {
    return value.toUpperCase();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation selon le type de client
    if (clientType === 'particulier') {
      if (!formData.nom || !organizationId) {
        toast.error('Le nom est obligatoire');
        return;
      }
    } else {
      if (!formData.entreprise || !organizationId) {
        toast.error('Le nom de l\'entreprise est obligatoire');
        return;
      }
    }

    try {
      const clientData = {
        nom: clientType === 'particulier' ? formData.nom : (formData.nom || formData.entreprise),
        prenom: formData.prenom || null,
        entreprise: clientType === 'professionnel' ? formData.entreprise : null,
        siret: clientType === 'professionnel' ? (formData.siret || null) : null,
        num_tva: clientType === 'professionnel' ? (formData.num_tva || null) : null,
        telephone: formData.telephone || null,
        email: formData.email || null,
        adresse: formData.adresse || null,
        organization_id: organizationId
      };

      if (editingId) {
        const { error } = await supabase
          .from('clients_sci')
          .update(clientData)
          .eq('id', editingId);

        if (error) throw error;
        toast.success('Client modifié');
      } else {
        const { error } = await supabase
          .from('clients_sci')
          .insert([clientData]);

        if (error) throw error;
        toast.success('Client ajouté');
      }

      resetForm();
      refreshClients();
    } catch (error) {
      console.error('Erreur sauvegarde client:', error);
      toast.error('Erreur lors de la sauvegarde');
    }
  };

  const handleEdit = (client: any) => {
    // Déterminer le type de client basé sur la présence d'entreprise
    const type = client.entreprise ? 'professionnel' : 'particulier';
    setClientType(type);
    setFormData({
      nom: client.nom,
      prenom: client.prenom || '',
      entreprise: client.entreprise || '',
      siret: client.siret || '',
      num_tva: client.num_tva || '',
      telephone: client.telephone || '',
      email: client.email || '',
      adresse: client.adresse || ''
    });
    setEditingId(client.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce client ?')) return;

    try {
      const { error } = await supabase
        .from('clients_sci')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast.success('Client supprimé');
      refreshClients();
    } catch (error: any) {
      console.error('Erreur suppression client:', error);
      if (error.code === '23503') {
        toast.error('Impossible de supprimer : ce client a des véhicules ou interventions associés');
      } else {
        toast.error('Erreur lors de la suppression');
      }
    }
  };

  const resetForm = () => {
    setFormData({
      nom: '',
      prenom: '',
      entreprise: '',
      siret: '',
      num_tva: '',
      telephone: '',
      email: '',
      adresse: ''
    });
    setClientType('particulier');
    setEditingId(null);
    setShowForm(false);
  };

  const getClientDisplay = (client: any) => {
    if (client.entreprise) return formatNomFamille(client.entreprise);
    return `${formatTitleCase(client.prenom || '')} ${formatNomFamille(client.nom)}`.trim();
  };

  const filteredClients = clients.filter(c => {
    const searchLower = searchTerm.toLowerCase();
    return (
      c.nom.toLowerCase().includes(searchLower) ||
      (c.prenom && c.prenom.toLowerCase().includes(searchLower)) ||
      (c.entreprise && c.entreprise.toLowerCase().includes(searchLower)) ||
      (c.email && c.email.toLowerCase().includes(searchLower))
    );
  });

  const cardClass = isDarkMode
    ? 'bg-white/5 backdrop-blur-xl border border-purple-500/30'
    : 'bg-white/80 backdrop-blur-xl border border-purple-300/50';

  const textClass = isDarkMode ? 'text-white' : 'text-slate-900';
  const textMutedClass = isDarkMode ? 'text-slate-300' : 'text-slate-600';
  const inputClass = isDarkMode 
    ? 'bg-white/10 text-white border-purple-500/30 placeholder-slate-400' 
    : 'bg-white text-slate-900 border-purple-300 placeholder-slate-500';

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center shadow-lg">
            <Users className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-3xl font-bold">CLIENTS</h2>
            <p className={textMutedClass}>{clients.length} client(s)</p>
          </div>
        </div>

        <button
          onClick={() => setShowForm(!showForm)}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-500 to-purple-600 text-white hover:shadow-lg hover:shadow-purple-500/50 transition-all duration-300 flex items-center gap-2 font-medium"
        >
          <Plus className="w-5 h-5" />
          <span>Nouveau client</span>
        </button>
      </div>

      {/* Barre de recherche */}
      <div className={`${cardClass} rounded-xl p-4`}>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher un client..."
            className={`w-full pl-10 pr-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
          />
        </div>
      </div>

      {/* Formulaire */}
      {showForm && (
        <div className={`${cardClass} rounded-2xl p-6 shadow-2xl`}>
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold">
              {editingId ? 'Modifier le client' : 'Nouveau client'}
            </h3>
            
            {/* Sélecteur de type de client */}
            <div className="flex gap-2 bg-white/5 rounded-lg p-1">
              <button
                type="button"
                onClick={() => setClientType('particulier')}
                className={`px-4 py-2 rounded-md flex items-center gap-2 transition-all duration-300 ${
                  clientType === 'particulier'
                    ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <User className="w-4 h-4" />
                <span>Particulier</span>
              </button>
              <button
                type="button"
                onClick={() => setClientType('professionnel')}
                className={`px-4 py-2 rounded-md flex items-center gap-2 transition-all duration-300 ${
                  clientType === 'professionnel'
                    ? 'bg-gradient-to-r from-purple-500 to-purple-600 text-white shadow-lg'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Briefcase className="w-4 h-4" />
                <span>Professionnel</span>
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {clientType === 'particulier' ? (
              /* Formulaire Particulier */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                    Nom *
                  </label>
                  <input
                    type="text"
                    value={formData.nom}
                    onChange={(e) => setFormData({ ...formData, nom: toUpperCase(e.target.value) })}
                    placeholder="Dupont"
                    className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
                    required
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                    Prénom
                  </label>
                  <input
                    type="text"
                    value={formData.prenom}
                    onChange={(e) => setFormData({ ...formData, prenom: e.target.value })}
                    onBlur={(e) => setFormData({ ...formData, prenom: capitalize(e.target.value) })}
                    placeholder="Jean"
                    className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                    Téléphone
                  </label>
                  <input
                    type="tel"
                    value={formData.telephone}
                    onChange={(e) => setFormData({ ...formData, telephone: formatPhone(e.target.value) })}
                    placeholder="06 69 58 25 44"
                    className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                    Email
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="email@exemple.com"
                    className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                    Adresse
                  </label>
                  <input
                    type="text"
                    value={formData.adresse}
                    onChange={(e) => setFormData({ ...formData, adresse: e.target.value })}
                    placeholder="123 rue de la Paix, 75001 Paris"
                    className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
                  />
                </div>
              </div>
            ) : (
              /* Formulaire Professionnel */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                    Nom de l'entreprise *
                  </label>
                  <input
                    type="text"
                    value={formData.entreprise}
                    onChange={(e) => setFormData({ ...formData, entreprise: toUpperCase(e.target.value) })}
                    placeholder="ENTREPRISE SARL"
                    className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
                    required
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                    SIRET
                  </label>
                  <input
                    type="text"
                    value={formData.siret}
                    onChange={(e) => setFormData({ ...formData, siret: e.target.value })}
                    placeholder="123 456 789 00012"
                    className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                    Numéro TVA
                  </label>
                  <input
                    type="text"
                    value={formData.num_tva}
                    onChange={(e) => setFormData({ ...formData, num_tva: toUpperCase(e.target.value) })}
                    placeholder="FR12 123456789"
                    className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                    Nom du contact
                  </label>
                  <input
                    type="text"
                    value={formData.nom}
                    onChange={(e) => setFormData({ ...formData, nom: toUpperCase(e.target.value) })}
                    placeholder="Nom du responsable"
                    className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                    Prénom du contact
                  </label>
                  <input
                    type="text"
                    value={formData.prenom}
                    onChange={(e) => setFormData({ ...formData, prenom: e.target.value })}
                    onBlur={(e) => setFormData({ ...formData, prenom: capitalize(e.target.value) })}
                    placeholder="Prénom du responsable"
                    className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                    Téléphone
                  </label>
                  <input
                    type="tel"
                    value={formData.telephone}
                    onChange={(e) => setFormData({ ...formData, telephone: formatPhone(e.target.value) })}
                    placeholder="06 69 58 25 44"
                    className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                    Email
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="contact@entreprise.com"
                    className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                    Adresse
                  </label>
                  <input
                    type="text"
                    value={formData.adresse}
                    onChange={(e) => setFormData({ ...formData, adresse: e.target.value })}
                    placeholder="123 rue de l'entreprise, 75001 Paris"
                    className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={resetForm}
                className={`px-6 py-3 rounded-lg ${cardClass} hover:bg-white/10 transition-all duration-300`}
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-6 py-3 rounded-lg bg-gradient-to-r from-green-500 to-emerald-500 text-white hover:shadow-lg hover:shadow-green-500/50 transition-all duration-300 font-medium"
              >
                {editingId ? 'Modifier' : 'Ajouter'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Liste des clients */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredClients.length === 0 ? (
          <div className={`col-span-full ${cardClass} rounded-2xl p-12 text-center`}>
            <Users className={`w-16 h-16 mx-auto mb-4 ${textMutedClass}`} />
            <p className={`text-lg ${textMutedClass}`}>
              {searchTerm ? 'Aucun client trouvé' : 'Aucun client enregistré'}
            </p>
          </div>
        ) : (
          filteredClients.map((client) => (
            <div
              key={client.id}
              className={`${cardClass} rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${client.entreprise ? 'bg-gradient-to-br from-purple-500 to-purple-600' : 'bg-gradient-to-br from-blue-500 to-cyan-500'} shadow-lg`}>
                  {client.entreprise ? <Building className="w-6 h-6 text-white" /> : <Users className="w-6 h-6 text-white" />}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(client)}
                    className="p-2 rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 transition-colors"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(client.id)}
                    className="p-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <div className={`text-xl font-bold ${textClass}`}>
                  {getClientDisplay(client)}
                </div>

                {client.entreprise && client.siret && (
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-purple-400 flex-shrink-0" />
                    <span className={`text-sm ${textMutedClass}`}>SIRET: {client.siret}</span>
                  </div>
                )}

                {client.entreprise && client.num_tva && (
                  <div className="flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-purple-400 flex-shrink-0" />
                    <span className={`text-sm ${textMutedClass}`}>TVA: {client.num_tva}</span>
                  </div>
                )}

                {client.telephone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-green-400 flex-shrink-0" />
                    <span className={`text-sm ${textMutedClass}`}>{client.telephone}</span>
                  </div>
                )}

                {client.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-blue-400 flex-shrink-0" />
                    <span className={`text-sm ${textMutedClass} truncate`}>{client.email}</span>
                  </div>
                )}

                {client.adresse && (
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-red-400 flex-shrink-0" />
                    <span className={`text-sm ${textMutedClass} truncate`}>{client.adresse}</span>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ClientsManager;
