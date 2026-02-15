/**

 * ============================================================================

 * Service: Google Sheets Sync (Temps Réel)

 * Description: Synchronise automatiquement les modifications vers Google Sheets

 * Performance: Utilise une file d'attente pour ne pas bloquer l'UI

 * ============================================================================

 */



import { getOrganizationSheetFromDB, updateOrganizationSheet } from './googleSheets';

import type { Database } from '@/types/database.types';

import { logError, logWarning } from '@/utils/secureLogger';

import { smartDateExtract } from '@/utils/smartDateExtract';



/**

 * Convertit un numéro de série Excel en date

 * Excel compte les jours depuis le 1er janvier 1900

 */

function excelSerialToDate(serial: number): Date {

  // Excel compte depuis le 1er janvier 1900, mais a un bug : il considère 1900 comme année bissextile

  // Donc on doit soustraire 1 jour pour les dates après le 28 février 1900

  const excelEpoch = new Date(1899, 11, 30); // 30 décembre 1899

  const date = new Date(excelEpoch.getTime() + (serial - 1) * 24 * 60 * 60 * 1000);

  

  // Correction pour le bug Excel (1900 n'était pas bissextile)

  if (serial > 59) {

    date.setTime(date.getTime() - 24 * 60 * 60 * 1000);

  }

  

  return date;

}



/**

 * Format de date intelligent qui gère :

 * - Les valeurs vides/null (retourne chaîne vide)

 * - Les valeurs "NEANT", "N/A", "NULL", etc. (retourne chaîne vide)

 * - Les plages de dates (extrait la date de fin)

 * - Les numéros de série Excel (convertit en date réelle)

 * - Les dates ISO (YYYY-MM-DD)

 * - Les dates françaises (JJ/MM/AAAA)

 */

function formatDateFrench(dateString: string | null | undefined): string {

  if (!dateString) return '';

  

  try {

    const str = String(dateString).trim();

    if (!str) return '';

    

    // Gérer les valeurs "vides" représentées par du texte

    const emptyValues = ['neant', 'néant', 'n/a', 'na', 'null', 'nil', 'vide', 'empty', ''];

    if (emptyValues.includes(str.toLowerCase())) {

      return ''; // Retourner chaîne vide pour les valeurs vides

    }

    

    // 1. Vérifier si c'est un numéro de série Excel (nombre entier > 1)

    const numericValue = parseFloat(str);

    if (!isNaN(numericValue) && numericValue > 1 && numericValue < 1000000 && Number.isInteger(numericValue)) {

      // Probablement un numéro de série Excel

      try {

        const date = excelSerialToDate(numericValue);

        if (!isNaN(date.getTime())) {

          const day = String(date.getDate()).padStart(2, '0');

          const month = String(date.getMonth() + 1).padStart(2, '0');

          const year = date.getFullYear();

          return `${day}/${month}/${year}`;

        }

      } catch {

        // Si la conversion échoue, continuer avec le traitement normal

      }

    }

    

    // 2. Utiliser smartDateExtract pour gérer les plages de dates et convertir en ISO

    const isoDate = smartDateExtract(str);

    if (isoDate && isoDate.match(/^\d{4}-\d{2}-\d{2}/)) {

      // Convertir ISO (YYYY-MM-DD) en format français (JJ/MM/AAAA)

      const [year, month, day] = isoDate.split('-');

      return `${day}/${month}/${year}`;

    }

    

    // 3. Si c'est déjà au format ISO (YYYY-MM-DD)

    if (str.match(/^\d{4}-\d{2}-\d{2}/)) {

      const [year, month, day] = str.split('-');

      return `${day}/${month}/${year}`;

    }

    

    // 4. Si c'est déjà au format français valide (JJ/MM/AAAA), retourner tel quel

    if (str.match(/^\d{2}\/\d{2}\/\d{4}$/)) {

      return str;

    }

    

    // 5. Essayer de parser avec Date native

    const date = new Date(str);

    if (!isNaN(date.getTime())) {

      const day = String(date.getDate()).padStart(2, '0');

      const month = String(date.getMonth() + 1).padStart(2, '0');

      const year = date.getFullYear();

      return `${day}/${month}/${year}`;

    }

    

    // 6. Si rien ne fonctionne, retourner chaîne vide (au lieu de la valeur brute)

    // Ne pas loguer pour éviter le spam dans la console

    return '';

  } catch (error) {

    console.warn(`⚠️ Erreur lors du formatage de la date "${dateString}":`, error);

    return String(dateString);

  }

}



type VehicleRow = Database['public']['Tables']['vehicles']['Row'];

type DriverRow = Database['public']['Tables']['drivers']['Row'];



// File d'attente pour les mises à jour (évite de bloquer l'UI)

interface SyncQueueItem {

  organizationId: string;

  type: 'vehicle' | 'driver' | 'full';

  data?: {

    vehicle?: Partial<VehicleRow>;

    driver?: Partial<DriverRow>;

  };

}



let syncQueue: SyncQueueItem[] = [];

let isProcessing = false;

let syncTimeout: NodeJS.Timeout | null = null;





/**

 * Mappe un véhicule vers le format Google Sheets (Liste_Véhicules)

 */

function mapVehicleToSheetRow(vehicle: VehicleRow, driverName?: string): string[] {

  // Utiliser kmActuel en priorité, sinon km (string), sinon 0

  const kilometrage = vehicle.kmActuel?.toString() || 

                      (typeof vehicle.km === 'string' ? vehicle.km : '') || 

                      (typeof vehicle.km === 'number' ? vehicle.km.toString() : '') ||

                      '0';

  

  return [

    driverName || vehicle.chauffeur || '', // Chauffeur assigné

    vehicle.immatriculation || '',

    vehicle.marque || '',

    vehicle.modele || '',

    vehicle.couleur || '',

    vehicle.annee_mise_circulation || '',

    kilometrage,

    formatDateFrench(vehicle.controle_technique), // CT

    formatDateFrench(vehicle.date_vp), // VP

    vehicle.engineOilType || '', // Type d'huile

    vehicle.engineOilCapacity || '', // Capacité huile

    vehicle.coolantType || '', // Liquide refroidissement

    vehicle.frontTireSize || '', // Pneus avant

    vehicle.rearTireSize || '', // Pneus arrière

    vehicle.statut || '',

  ];

}



/**

 * Mappe un chauffeur vers le format Google Sheets (Chauffeurs)

 */

function mapDriverToSheetRow(driver: DriverRow): string[] {

  return [

    driver.nom || '',

    driver.prenom || '',

    driver.tel || '',

    driver.email || '',

    driver.statut || '',

    formatDateFrench(driver.visite_medicale), // Visite médicale

    formatDateFrench(driver.visite_sistel), // Visite SISTEL

    formatDateFrench(driver.fco_date), // FCO

    driver.carte_pro_numero || '', // Numéro Carte PRO (si isTaxi = true)

    formatDateFrench(driver.carte_pro_validite), // Validité Carte PRO

    driver.vehicule || '', // Véhicule assigné

  ];

}



/**

 * Mappe les véhicules pour l'onglet CTVPRévision

 */

function mapVehicleToCTVPRow(vehicle: VehicleRow): string[] {

  // Utiliser kmActuel en priorité, sinon km (string), sinon 0

  const kilometrage = vehicle.kmActuel?.toString() || 

                      (typeof vehicle.km === 'string' ? vehicle.km : '') || 

                      (typeof vehicle.km === 'number' ? vehicle.km.toString() : '') ||

                      '0';

  

  return [

    vehicle.immatriculation || '',

    vehicle.marque || '',

    vehicle.modele || '',

    formatDateFrench(vehicle.controle_technique), // CT

    formatDateFrench(vehicle.date_vp), // VP

    kilometrage,

    vehicle.derniere_revision_km?.toString() || '',

    vehicle.derniere_vidange_km?.toString() || '',

    vehicle.prochaine_vidange_km?.toString() || '',

    vehicle.statut || '',

  ];

}



/**

 * Récupère toutes les données de l'organisation pour synchronisation complète

 */

async function fetchFullOrganizationData(organizationId: string): Promise<{

  vehicles: VehicleRow[];

  drivers: DriverRow[];

  assignments: Array<{ vehicleId: string; driverId: string; driverName: string }>;

}> {

  const { supabase } = await import('@/utils/supabase/client');

  

  // Récupérer véhicules et chauffeurs en parallèle

  const [vehiclesRes, driversRes, assignmentsRes] = await Promise.all([

    supabase

      .from('vehicles')

      .select('*')

      .eq('organization_id', organizationId),

    supabase

      .from('drivers')

      .select('*')

      .eq('organization_id', organizationId),

    supabase

      .from('driver_assignments')

      .select('vehicle_id, driver_id, drivers(nom, prenom)')

      .eq('organization_id', organizationId),

  ]);



  if (vehiclesRes.error) throw vehiclesRes.error;

  if (driversRes.error) throw driversRes.error;



  const vehicles = (vehiclesRes.data || []) as VehicleRow[];

  const drivers = (driversRes.data || []) as DriverRow[];

  

  // Construire le mapping des assignations

  const assignments = (assignmentsRes.data || []).map((a: any) => ({

    vehicleId: a.vehicle_id,

    driverId: a.driver_id,

    driverName: a.drivers ? `${a.drivers.nom} ${a.drivers.prenom}`.trim() : '',

  }));



  return { vehicles, drivers, assignments };

}



/**

 * Synchronise une mise à jour vers Google Sheets (via Edge Function)

 */

async function syncToGoogleSheets(

  organizationId: string,

  updateType: 'vehicle' | 'driver' | 'full',

  updateData?: {

    vehicle?: Partial<VehicleRow>;

    driver?: Partial<DriverRow>;

  }

): Promise<void> {

  try {

    // Vérifier si un sheet existe pour cette organisation

    const sheetInfo = await getOrganizationSheetFromDB(organizationId);

    if (!sheetInfo) {

      // Pas de sheet créé, ignorer silencieusement (l'utilisateur peut en créer un via Settings)

      return;

    }



    // Récupérer toutes les données à jour

    const { vehicles, drivers, assignments } = await fetchFullOrganizationData(organizationId);



    // Construire le mapping véhicule → chauffeur

    const vehicleToDriverMap = new Map<string, string>();

    assignments.forEach(a => {

      vehicleToDriverMap.set(a.vehicleId, a.driverName);

    });



    // Construire les données pour chaque onglet

    // 1. Onglet "Chauffeurs"

    const chauffeursHeaders = [

      'Nom',

      'Prénom',

      'Téléphone',

      'Email',

      'Statut',

      'Visite Médicale',

      'Visite SISTEL',

      'FCO',

      'Numéros Carte PRO',

      'Carte PRO Validité',

      'Véhicule Assigné',

    ];

    const chauffeursData = [

      chauffeursHeaders,

      ...drivers.map(d => mapDriverToSheetRow(d)),

    ];



    // 2. Onglet "Liste_Véhicules"

    const listeVehiculesHeaders = [

      'Chauffeur',

      'Immatriculation',

      'Marque',

      'Modèle',

      'Couleur',

      'Année',

      'Kilométrage',

      'CT',

      'VP',

      'Type Huile',

      'Capacité Huile',

      'Liquide Refroidissement',

      'Pneus Avant',

      'Pneus Arrière',

      'Statut',

    ];

    const listeVehiculesData = [

      listeVehiculesHeaders,

      ...vehicles.map(v => mapVehicleToSheetRow(v, vehicleToDriverMap.get(v.id))),

    ];



    // 3. Onglet "CTVPRévision"

    const ctvpHeaders = [

      'Immatriculation',

      'Marque',

      'Modèle',

      'CT',

      'VP',

      'Kilométrage',

      'Dernière Révision (km)',

      'Dernière Vidange (km)',

      'Prochaine Vidange (km)',

      'Statut',

    ];

    const ctvpData = [

      ctvpHeaders,

      ...vehicles.map(v => mapVehicleToCTVPRow(v)),

    ];



    // Récupérer le token OAuth Google de l'utilisateur s'il existe

    const { supabase } = await import('@/utils/supabase/client');

    const { data: { session } } = await supabase.auth.getSession();

    let userGoogleToken: string | null = null;

    

    if (session) {

      try {

        const storageKey = `google_drive_token_${session.user.id}`;

        userGoogleToken = localStorage.getItem(storageKey);

        

        // Vérifier rapidement si le token est valide

        if (userGoogleToken) {

          try {

            const tokenCheck = await fetch(`https://www.googleapis.com/oauth2/v1/tokeninfo?access_token=${userGoogleToken}`);

            if (!tokenCheck.ok) {

              userGoogleToken = null;

            }

          } catch {

            userGoogleToken = null;

          }

        }

      } catch (error) {

        console.warn("⚠️ Impossible de récupérer le token Google:", error);

      }

    }

    

    // Vérifier que la session est valide avant d'appeler l'Edge Function

    const { data: { session: currentSession } } = await supabase.auth.getSession();

    if (!currentSession) {

      throw new Error('Session expirée. Veuillez vous reconnecter.');

    }



    // Appeler l'Edge Function pour mettre à jour le Sheet

    const { error } = await supabase.functions.invoke('google-sheets', {

      body: {

        organizationId,

        action: 'update-sheets',

        data: {

          chauffeurs: chauffeursData,

          liste_vehicules: listeVehiculesData,

          ctvp_revision: ctvpData,

        },

        userGoogleToken: userGoogleToken || undefined,

      },

    });



    if (error) {

      // Si l'erreur est 401 (Invalid JWT), donner des instructions claires

      if (error.message?.includes('401') || error.message?.includes('Invalid JWT') || error.message?.includes('Unauthorized')) {

        throw new Error(

          '❌ Erreur d\'authentification (401 Invalid JWT)\n\n' +

          '🔧 SOLUTION : Désactivez "Verify JWT with legacy secret" dans Supabase Dashboard:\n' +

          '→ https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/google-sheets\n' +

          '→ Section "Settings" → Décochez "Verify JWT with legacy secret"\n' +

          '→ Cliquez sur "Save"\n\n' +

          '💡 Cette option se réactive parfois après un déploiement. Si le problème persiste, utilisez le script:\n' +

          '   .\\scripts\\disable-jwt-verification.ps1'

        );

      }



      // Si invoke échoue, essayer avec fetch direct

      const { supabaseUrl, publicAnonKey } = await import('@/utils/supabase/info');



      const functionUrl = `${supabaseUrl}/functions/v1/google-sheets`;

      const response = await fetch(functionUrl, {

        method: 'POST',

        headers: {

          'Content-Type': 'application/json',

          'Authorization': `Bearer ${currentSession.access_token}`,

          'apikey': publicAnonKey,

        },

        body: JSON.stringify({

          organizationId,

          action: 'update-sheets',

          data: {

            chauffeurs: chauffeursData,

            liste_vehicules: listeVehiculesData,

            ctvp_revision: ctvpData,

          },

          userGoogleToken: userGoogleToken || undefined,

        }),

      });



      if (!response.ok) {

        const errorText = await response.text();

        

        // Si c'est toujours une erreur 401, donner le même message

        if (response.status === 401 || errorText.includes('Invalid JWT') || errorText.includes('Unauthorized')) {

          throw new Error(

            '❌ Erreur d\'authentification (401 Invalid JWT)\n\n' +

            '🔧 SOLUTION : Désactivez "Verify JWT with legacy secret" dans Supabase Dashboard:\n' +

            '→ https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/google-sheets\n' +

            '→ Section "Settings" → Décochez "Verify JWT with legacy secret"\n' +

            '→ Cliquez sur "Save"\n\n' +

            '💡 Cette option se réactive parfois après un déploiement. Si le problème persiste, utilisez le script:\n' +

            '   .\\scripts\\disable-jwt-verification.ps1'

          );

        }

        

        throw new Error(errorText || `HTTP ${response.status}`);

      }

    }

  } catch (error) {

    // Logger l'erreur mais ne pas bloquer l'UI

    await logError('Erreur synchronisation Google Sheets', error);

    // Ne pas throw pour éviter de bloquer les mises à jour Supabase

  }

}



/**

 * Ajoute une mise à jour à la file d'attente

 */

export function queueSheetSync(

  organizationId: string,

  type: 'vehicle' | 'driver' | 'full',

  data?: {

    vehicle?: Partial<VehicleRow>;

    driver?: Partial<DriverRow>;

  }

): void {

  // Ajouter à la file

  syncQueue.push({ organizationId, type, data });



  // Débounce : attendre 500ms avant de traiter (évite trop de syncs)

  if (syncTimeout) {

    clearTimeout(syncTimeout);

  }



  syncTimeout = setTimeout(() => {

    processSyncQueue();

  }, 500);

}



/**

 * Traite la file d'attente de synchronisation

 */

async function processSyncQueue(): Promise<void> {

  if (isProcessing || syncQueue.length === 0) {

    return;

  }



  isProcessing = true;



  try {

    // Grouper les mises à jour par organisation

    const updatesByOrg = new Map<string, SyncQueueItem[]>();

    syncQueue.forEach(item => {

      const orgId = item.organizationId;

      if (!updatesByOrg.has(orgId)) {

        updatesByOrg.set(orgId, []);

      }

      updatesByOrg.get(orgId)!.push(item);

    });



    // Traiter chaque organisation

    for (const [orgId, items] of updatesByOrg.entries()) {

      // Si une mise à jour "full" existe, on fait une sync complète

      const hasFullSync = items.some(item => item.type === 'full');

      const syncType = hasFullSync ? 'full' : items[0].type;



      await syncToGoogleSheets(orgId, syncType, items[0]?.data);

    }



    // Vider la file

    syncQueue = [];

  } catch (error) {

    await logError('Erreur traitement file synchronisation', error);

  } finally {

    isProcessing = false;

  }

}



/**

 * Force une synchronisation immédiate (pour le bouton de création)

 */

export async function forceSheetSync(organizationId: string): Promise<void> {

  await syncToGoogleSheets(organizationId, 'full');

}

