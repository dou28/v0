// ============================================
// SOLUTION DE CONTOURNEMENT POUR ERREURS 406
// ============================================
// Utilise fetch directement au lieu de Supabase JS
// pour éviter les erreurs 406
// ============================================

const SUPABASE_URL = 'https://pqfatdcrzmvqlolnmxkb.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBxZmF0ZGNyem12cWxvbG5teGtiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczNzM2OTcsImV4cCI6MjA4Mjk0OTY5N30.IE2tKnJ9PJLXY60BuRL59uuMwyaesY2SQbE_2oGC2gg';

// Récupérer le token de session
async function getAuthToken(): Promise<string | null> {
  try {
    const sessionStr = localStorage.getItem('sb-pqfatdcrzmvqlolnmxkb-auth-token');
    if (sessionStr) {
      const session = JSON.parse(sessionStr);
      return session?.access_token || null;
    }
  } catch (e) {
    // Ignorer
  }
  return null;
}

// Fonction pour faire des requêtes GET directement
export async function directFetch<T = any>(
  table: string,
  options: {
    select?: string;
    filters?: Record<string, any>;
    organizationId?: string;
  } = {}
): Promise<{ data: T[] | null; error: any }> {
  try {
    const token = await getAuthToken();
    
    // Construire l'URL
    let url = `${SUPABASE_URL}/rest/v1/${table}`;
    const params = new URLSearchParams();
    
    if (options.select) {
      params.append('select', options.select);
    } else {
      params.append('select', '*');
    }
    
    // Ajouter les filtres
    if (options.organizationId) {
      params.append('organization_id', `eq.${options.organizationId}`);
    }
    
    if (Object.keys(params).length > 0) {
      url += '?' + params.toString();
    }
    
    // Faire la requête avec les bons en-têtes
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${token || SUPABASE_ANON_KEY}`,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      }
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      return {
        data: null,
        error: {
          message: `HTTP ${response.status}: ${errorText}`,
          status: response.status,
          statusText: response.statusText
        }
      };
    }
    
    const data = await response.json();
    return { data, error: null };
  } catch (error: any) {
    return {
      data: null,
      error: {
        message: error.message || 'Erreur inconnue',
        error
      }
    };
  }
}

// Fonctions spécifiques pour clients et interventions
export async function fetchClients(organizationId: string) {
  return directFetch('clients', {
    select: '*',
    organizationId
  });
}

export async function fetchInterventions(organizationId: string) {
  return directFetch('interventions', {
    select: 'id, vehicule_id, type, description, lieu, organization_id, created_at, cout, factures, pieces_changees',
    organizationId
  });
}
