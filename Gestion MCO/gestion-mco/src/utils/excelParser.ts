// ============================================================================
// Excel Parser Utility
// Description: Parse Excel/CSV files and map columns intelligently
// ============================================================================

import * as XLSX from 'xlsx';

export interface ParsedRow {
  [key: string]: string | number | null;
}

export interface ColumnMapping {
  vehicleColumns: string[];
  driverColumns: string[];
  technicalColumns: string[];
  dateColumns: string[]; // Colonnes de dates (CT, VP, vidange, etc.)
  mileageColumns: string[]; // Colonnes de kilométrage
  unmappedColumns: string[];
}

export interface VehicleUpdateProposal {
  vehicleId: string;
  immatriculation: string;
  proposedUpdates: {
    field: string;
    currentValue: any;
    newValue: any;
    isNewer?: boolean; // Pour les dates : true si la nouvelle date est plus récente
  }[];
  technicalJsonUpdates?: { [key: string]: any }; // Pour les colonnes non standard
}

export interface DriverUpdateProposal {
  driverId?: string; // Optionnel : si undefined, c'est un nouveau chauffeur
  nom: string;
  prenom: string;
  isNew?: boolean; // True si c'est un nouveau chauffeur à créer
  proposedUpdates: {
    field: string;
    currentValue: any;
    newValue: any;
    isNewer?: boolean; // Pour les dates : true si la nouvelle date est plus récente
  }[];
  technicalJsonUpdates?: { [key: string]: any }; // Pour les colonnes non standard (SISTEL, etc.)
}

export interface AssignmentProposal {
  vehicleId: string;
  immatriculation: string;
  driverId?: string;
  driverName?: string; // Nom du chauffeur à assigner (si driverId n'est pas trouvé)
  currentDriverId?: string; // Chauffeur actuellement assigné
}

export interface SheetData {
  name: string;
  rows: ParsedRow[];
  columns: string[];
  mapping: ColumnMapping;
}

export interface ParsedData {
  sheets: SheetData[];
  activeSheet: SheetData; // Pour compatibilité avec l'ancien code
  rows: ParsedRow[]; // Alias vers activeSheet.rows
  columns: string[]; // Alias vers activeSheet.columns
  mapping: ColumnMapping; // Alias vers activeSheet.mapping
  stats: {
    totalRows: number;
    vehicleMatches: number;
    driverMatches: number;
    technicalMatches: number;
  };
}

/**
 * Détecte automatiquement le type de colonne basé sur son nom
 */
function detectColumnType(columnName: string): 'vehicle' | 'driver' | 'technical' | 'unmapped' {
  const normalized = columnName.toLowerCase().trim();
  
  // Colonnes véhicules
  const vehiclePatterns = [
    'immat', 'plaque', 'registration', 'immatriculation', 'vehicule', 'vehicle',
    'marque', 'brand', 'modele', 'model', 'couleur', 'color', 'annee', 'year',
    'kilometrage', 'mileage', 'km', 'type', 'statut', 'status'
  ];
  
  // Colonnes chauffeurs
  const driverPatterns = [
    'chauffeur', 'driver', 'conducteur', 'nom', 'name', 'prenom', 'firstname',
    'tel', 'phone', 'telephone', 'email', 'statut', 'status'
  ];
  
  // Colonnes techniques
  const technicalPatterns = [
    'huile', 'oil', 'huile moteur', 'engine oil', 'pneus', 'tires', 'tire',
    'pneu', 'coolant', 'liquide refroidissement', 'refroidissement',
    'tire_specs', 'oil_type', 'coolant_type', 'technical', 'technique',
    'maintenance', 'entretien', 'date dernier lavage', 'last wash'
  ];
  
  if (vehiclePatterns.some(pattern => normalized.includes(pattern))) {
    return 'vehicle';
  }
  
  if (driverPatterns.some(pattern => normalized.includes(pattern))) {
    return 'driver';
  }
  
  if (technicalPatterns.some(pattern => normalized.includes(pattern))) {
    return 'technical';
  }
  
  return 'unmapped';
}

/**
 * Détecte le type d'onglet basé sur son nom
 */
export function detectSheetType(sheetName: string): 'ctvp' | 'drivers' | 'vehicles' | 'liste_vehicules' | 'unknown' {
  const normalized = sheetName.toLowerCase().trim();
  if (normalized.includes('ctvp') || normalized.includes('révision') || normalized.includes('revision')) {
    return 'ctvp';
  }
  if (normalized.includes('chauffeur') || normalized.includes('driver')) {
    return 'drivers';
  }
  if (normalized.includes('liste_véhicules') || normalized.includes('liste_vehicules') || normalized.includes('liste vehicules')) {
    return 'liste_vehicules';
  }
  if (normalized.includes('véhicule') || normalized.includes('vehicle')) {
    return 'vehicles';
  }
  return 'unknown';
}

/**
 * Mapping spécifique pour les colonnes selon le type d'onglet
 */
function getSheetSpecificMapping(header: string, sheetType: 'ctvp' | 'drivers' | 'vehicles' | 'unknown'): 'vehicle' | 'driver' | 'technical' | 'date' | 'mileage' | 'unmapped' {
  const normalized = header.toLowerCase().trim();
  
  // Mapping spécifique pour onglet CTVPRévision
  if (sheetType === 'ctvp') {
    // Colonnes de dates
    if (normalized.includes('ct') || normalized.includes('controle technique') || normalized.includes('contrôle technique')) {
      return 'date';
    }
    if (normalized.includes('vp') || normalized.includes('visite périodique')) {
      return 'date';
    }
    if (normalized.includes('vidange') && normalized.includes('date')) {
      return 'date';
    }
    // Colonnes de kilométrage
    if (normalized.includes('kilométrage') || normalized.includes('kilometrage') || normalized === 'km') {
      return 'mileage';
    }
    // Colonnes véhicules
    if (normalized.includes('immat') || normalized.includes('plaque') || normalized.includes('registration')) {
      return 'vehicle';
    }
    // Colonnes techniques (Intervalle DISTRIB, etc.)
    if (normalized.includes('intervalle') || normalized.includes('distrib') || normalized.includes('quartix') || normalized.includes('sistel')) {
      return 'technical';
    }
  }
  
  // Mapping spécifique pour onglet Chauffeurs
  if (sheetType === 'drivers') {
    // Dates pour chauffeurs
    if (normalized.includes('visite médicale') || normalized.includes('visite medicale') || 
        normalized.includes('medical_due_date') || normalized.includes('medical due date')) {
      return 'date';
    }
    if (normalized.includes('carte pro') || normalized.includes('carte_pro') || 
        normalized.includes('carte professionnelle') || normalized.includes('pro_card_expiry') ||
        normalized.includes('pro card expiry')) {
      return 'date'; // Carte PRO est une date de validité
    }
    // CORRECTION: Visite SISTEL et FCO sont des dates, pas des colonnes techniques
    if (normalized.includes('visite sistel') || normalized.includes('visite_sistel') ||
        normalized.includes('sistel')) {
      return 'date'; // SISTEL est une date de visite
    }
    if (normalized.includes('fco') || normalized.includes('fco_date') || normalized.includes('fco date')) {
      return 'date'; // FCO est une date de validité
    }
    // Colonnes de base - Détection améliorée pour Nom et Prénom
    // Priorité à la recherche exacte pour "Prénom" (avec accent)
    if (normalized === 'nom' || normalized === 'name' || normalized === 'lastname' || 
        (normalized.includes('nom') && !normalized.includes('prenom') && !normalized.includes('prénom'))) {
      return 'driver';
    }
    // CORRECTION: Recherche exacte d'abord pour "Prénom" (avec accent)
    if (normalized === 'prénom' || normalized === 'prenom' || normalized === 'firstname' || 
        normalized === 'first name' || normalized.includes('prénom') || normalized.includes('prenom') ||
        normalized.includes('firstname') || normalized.includes('first name')) {
      return 'driver';
    }
    if (normalized.includes('tel') || normalized.includes('phone') || normalized.includes('téléphone')) {
      return 'driver';
    }
    if (normalized.includes('email') || normalized.includes('mail')) {
      return 'driver';
    }
  }
  
  // Fallback vers la détection standard
  return detectColumnType(header);
}

/**
 * Parse un fichier Excel ou CSV avec support multi-onglets
 */
export async function parseExcelFile(file: File): Promise<ParsedData> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        if (!data) {
          reject(new Error('Impossible de lire le fichier'));
          return;
        }
        
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheets: SheetData[] = [];
        
        // Parser chaque onglet
        for (const sheetName of workbook.SheetNames) {
          const worksheet = workbook.Sheets[sheetName];
          const sheetType = detectSheetType(sheetName);
          
          // Convertir en JSON
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { 
            header: 1,
            defval: null 
          }) as any[][];
          
          if (jsonData.length === 0) {
            continue; // Ignorer les onglets vides
          }
          
          // Première ligne = en-têtes
          // CORRECTION: Préserver les accents (ex: "Prénom" avec accent)
          const headers = (jsonData[0] || []).map((h: any) => {
            const str = String(h || '').trim();
            // Préserver les accents dans les noms de colonnes
            return str;
          }).filter(h => h);
          
          if (headers.length === 0) {
            continue; // Ignorer les onglets sans en-têtes
          }
          
          // Créer le mapping des colonnes avec détection spécifique par onglet
          const mapping: ColumnMapping = {
            vehicleColumns: [],
            driverColumns: [],
            technicalColumns: [],
            dateColumns: [],
            mileageColumns: [],
            unmappedColumns: []
          };
          
          headers.forEach(header => {
            const type = getSheetSpecificMapping(header, sheetType);
            switch (type) {
              case 'vehicle':
                mapping.vehicleColumns.push(header);
                break;
              case 'driver':
                mapping.driverColumns.push(header);
                break;
              case 'technical':
                mapping.technicalColumns.push(header);
                break;
              case 'date':
                mapping.dateColumns.push(header);
                break;
              case 'mileage':
                mapping.mileageColumns.push(header);
                break;
              default:
                mapping.unmappedColumns.push(header);
            }
          });
          
          // Parser les lignes de données
          const rows: ParsedRow[] = [];
          for (let i = 1; i < jsonData.length; i++) {
            const row = jsonData[i];
            if (!row || row.every(cell => cell === null || cell === '')) {
              continue; // Ignorer les lignes vides
            }
            
            const parsedRow: ParsedRow = {};
            headers.forEach((header, index) => {
              const value = row[index];
              parsedRow[header] = value !== null && value !== undefined ? value : null;
            });
            rows.push(parsedRow);
          }
          
          sheets.push({
            name: sheetName,
            rows,
            columns: headers,
            mapping
          });
        }
        
        if (sheets.length === 0) {
          reject(new Error('Aucun onglet valide trouvé dans le fichier'));
          return;
        }
        
        // Déterminer l'onglet actif (priorité : CTVPRévision > Chauffeurs > premier onglet)
        let activeSheet = sheets[0];
        const ctvpSheet = sheets.find(s => detectSheetType(s.name) === 'ctvp');
        const driversSheet = sheets.find(s => detectSheetType(s.name) === 'drivers');
        
        if (ctvpSheet) {
          activeSheet = ctvpSheet;
        } else if (driversSheet) {
          activeSheet = driversSheet;
        }
        
        // Calculer les statistiques globales
        const allRows = sheets.flatMap(s => s.rows);
        const stats = {
          totalRows: allRows.length,
          vehicleMatches: allRows.filter(row => 
            activeSheet.mapping.vehicleColumns.some(col => row[col] !== null && row[col] !== '')
          ).length,
          driverMatches: allRows.filter(row => 
            activeSheet.mapping.driverColumns.some(col => row[col] !== null && row[col] !== '')
          ).length,
          technicalMatches: allRows.filter(row => 
            activeSheet.mapping.technicalColumns.some(col => row[col] !== null && row[col] !== '')
          ).length
        };
        
        resolve({
          sheets,
          activeSheet,
          rows: activeSheet.rows,
          columns: activeSheet.columns,
          mapping: activeSheet.mapping,
          stats
        });
      } catch (error) {
        reject(error);
      }
    };
    
    reader.onerror = () => {
      reject(new Error('Erreur lors de la lecture du fichier'));
    };
    
    // Lire le fichier
    if (file.name.endsWith('.csv')) {
      reader.readAsText(file);
    } else {
      reader.readAsBinaryString(file);
    }
  });
}

/**
 * Normalise le nom d'une colonne pour correspondre aux champs de la base de données
 */
export function normalizeColumnName(
  columnName: string, 
  type: 'vehicle' | 'driver' | 'technical' | 'date' | 'mileage'
): string {
  const normalized = columnName.toLowerCase().trim();
  
  // Mapping pour véhicules
  if (type === 'vehicle') {
    const vehicleMap: { [key: string]: string } = {
      'immat': 'immatriculation',
      'plaque': 'immatriculation',
      'registration': 'immatriculation',
      'immatriculation': 'immatriculation',
      'marque': 'marque',
      'brand': 'marque',
      'modele': 'modele',
      'model': 'modele',
      'couleur': 'couleur',
      'color': 'couleur',
      'finition': 'finition',
      'annee': 'annee_mise_circulation',
      'year': 'annee_mise_circulation',
      'type': 'type',
      'statut': 'statut',
      'status': 'statut',
      'nombre_places': 'nombre_places',
      'places': 'nombre_places',
      'istaxi': 'isTaxi',
      'is_taxi': 'isTaxi',
      'taxi': 'isTaxi',
      'istpmr': 'isTpmr',
      'is_tpmr': 'isTpmr',
      'tpmr': 'isTpmr',
      'attelage': 'attelage'
    };
    
    return vehicleMap[normalized] || columnName;
  }
  
  // Mapping pour dates
  if (type === 'date') {
    const dateMap: { [key: string]: string } = {
      'date_ct': 'controle_technique',
      'controle technique': 'controle_technique',
      'contrôle technique': 'controle_technique',
      'ct': 'controle_technique',
      'prochain ct': 'controle_technique',
      'prochain contrôle': 'controle_technique',
      'date_vp': 'date_vp',
      'visite périodique': 'date_vp',
      'visite periodique': 'date_vp',
      'vp': 'date_vp',
      'date_releve_km': 'date_releve_km',
      'date relevé': 'date_releve_km',
      'date releve': 'date_releve_km',
      'date_releve': 'date_releve_km',
      'date_vidange': 'date_vidange', // Sera stocké dans technical_json
      'vidange': 'date_vidange',
      'date vidange': 'date_vidange',
      'date_tachygraphe': 'date_tachygraphe', // Sera stocké dans technical_json
      'tachygraphe': 'date_tachygraphe',
      'date tachygraphe': 'date_tachygraphe',
      'date_extincteur': 'date_extincteur', // Sera stocké dans technical_json
      'extincteur': 'date_extincteur',
      'date extincteur': 'date_extincteur',
      'date_revision': 'date_revision', // Sera stocké dans technical_json
      'date révision': 'date_revision',
      'date revision': 'date_revision',
      'date_distribution': 'date_distribution', // Sera stocké dans technical_json
      'date distribution': 'date_distribution',
      'date_courroie': 'date_courroie', // Sera stocké dans technical_json
      'date courroie': 'date_courroie',
      'visite médicale': 'visite_medicale', // Pour chauffeurs
      'visite medicale': 'visite_medicale',
      'visite_medicale': 'visite_medicale',
      'medical_due_date': 'visite_medicale',
      'medical due date': 'visite_medicale',
      'carte pro': 'carte_pro_validite',
      'carte_pro': 'carte_pro_validite',
      'carte professionnelle': 'carte_pro_validite',
      'pro_card_expiry': 'carte_pro_validite',
      'pro card expiry': 'carte_pro_validite',
      'visite sistel': 'visite_sistel',
      'visite_sistel': 'visite_sistel',
      'sistel': 'visite_sistel',
      'fco': 'fco_date',
      'fco_date': 'fco_date',
      'fco date': 'fco_date'
    };
    
    return dateMap[normalized] || columnName;
  }
  
  // Mapping pour kilométrages
  if (type === 'mileage') {
    const mileageMap: { [key: string]: string } = {
      'km': 'kmActuel',
      'kmactuel': 'kmActuel',
      'km actuel': 'kmActuel',
      'kilometrage': 'kmActuel',
      'mileage': 'kmActuel',
      'kilométrage': 'kmActuel',
      'derniere_revision_km': 'derniere_revision_km',
      'dernière révision km': 'derniere_revision_km',
      'derniere_distribution_km': 'derniere_distribution_km',
      'dernière distribution km': 'derniere_distribution_km',
      'derniere_courroie_km': 'derniere_courroie_km',
      'dernière courroie km': 'derniere_courroie_km',
      'prochaine_vidange_km': 'prochaine_vidange_km',
      'prochaine vidange km': 'prochaine_vidange_km',
      'intervalle_revision_km': 'intervalle_revision_km',
      'intervalle révision km': 'intervalle_revision_km',
      'intervalle_distribution_km': 'intervalle_distribution_km',
      'intervalle distribution km': 'intervalle_distribution_km',
      'intervalle_courroie_km': 'intervalle_courroie_km',
      'intervalle courroie km': 'intervalle_courroie_km',
      'intervalle_vidange_km': 'intervalle_vidange_km',
      'intervalle vidange km': 'intervalle_vidange_km'
    };
    
    return mileageMap[normalized] || columnName;
  }
  
  // Mapping pour chauffeurs
  if (type === 'driver') {
    const driverMap: { [key: string]: string } = {
      'nom': 'nom',
      'name': 'nom',
      'prenom': 'prenom',
      'prénom': 'prenom', // CORRECTION: Ajout de "prénom" avec accent
      'firstname': 'prenom',
      'first name': 'prenom',
      'tel': 'tel',
      'phone': 'tel',
      'telephone': 'tel',
      'email': 'email',
      'statut': 'statut',
      'status': 'statut'
    };
    
    return driverMap[normalized] || columnName;
  }
  
  // Mapping pour données techniques
  if (type === 'technical') {
    const technicalMap: { [key: string]: string } = {
      'huile': 'engineOilType',
      'oil': 'engineOilType',
      'huile moteur': 'engineOilType',
      'engine oil': 'engineOilType',
      'engineoiltype': 'engineOilType',
      'engine_oil_type': 'engineOilType',
      'capacité huile': 'engineOilCapacity',
      'oil capacity': 'engineOilCapacity',
      'engineoilcapacity': 'engineOilCapacity',
      'engine_oil_capacity': 'engineOilCapacity',
      'pneus': 'frontTireSize',
      'tires': 'frontTireSize',
      'tire': 'frontTireSize',
      'pneu': 'frontTireSize',
      'fronttiresize': 'frontTireSize',
      'front_tire_size': 'frontTireSize',
      'pneus avant': 'frontTireSize',
      'reartiresize': 'rearTireSize',
      'rear_tire_size': 'rearTireSize',
      'pneus arrière': 'rearTireSize',
      'tire_specs': 'frontTireSize',
      'coolant': 'coolantType',
      'liquide refroidissement': 'coolantType',
      'refroidissement': 'coolantType',
      'coolanttype': 'coolantType',
      'coolant_type': 'coolantType',
      // Données hors formulaire (stockées dans technical_json)
      'intervalle distrib': 'intervalle_distribution',
      'intervalle distribution': 'intervalle_distribution',
      'intervalle_distrib': 'intervalle_distribution',
      'sistel': 'sistel',
      'numéro de série quartix': 'quartix_serial',
      'numero de serie quartix': 'quartix_serial',
      'quartix serial': 'quartix_serial',
      'quartix_serial': 'quartix_serial',
      'carte pro': 'carte_pro',
      'carte_pro': 'carte_pro',
      'carte professionnelle': 'carte_pro',
      'carte pro numero': 'carte_pro_numero',
      'carte pro validite': 'carte_pro_validite'
    };
    
    return technicalMap[normalized] || columnName;
  }
  
  return columnName;
}

// Importer smartDateExtract depuis le module dédié
import { smartDateExtract, containsDigit } from './smartDateExtract';

/**
 * Nettoie et extrait une date depuis une chaîne complexe
 * Gère les plages de dates : "13-11-21 au 13-11-26" -> "2026-11-13" (date de fin)
 * Utilise smartDateExtract pour la logique
 */
export function cleanDate(dateString: string | null | undefined): string | null {
  if (!dateString) return null;
  return smartDateExtract(dateString);
}

/**
 * Extrait la date de fin d'une plage de dates (ex: "13-11-21 au 13-11-26" -> "2026-11-13")
 * Utilise cleanDate (qui utilise smartDateExtract)
 */
function extractEndDate(dateString: string | null): string | null {
  return cleanDate(dateString);
}

/**
 * Sépare un nom complet en nom et prénom
 * CORRECTION 4: Amélioration pour mieux séparer dans deux colonnes distinctes
 * Ex: "DUPONT Jean" -> nom: "DUPONT", prénom: "Jean"
 * Ex: "Jean DUPONT" -> nom: "DUPONT", prénom: "Jean" (détection si nom en majuscules)
 */
function splitFullName(fullName: string): { nom: string; prenom: string } {
  const trimmed = fullName.trim();
  if (!trimmed) return { nom: '', prenom: '' };
  
  // Si le nom contient plusieurs espaces, chercher le dernier
  const parts = trimmed.split(/\s+/);
  
  if (parts.length === 1) {
    // Pas d'espace, considérer comme nom uniquement
    return { nom: trimmed.toUpperCase(), prenom: '' };
  }
  
  // Détecter si le nom est en majuscules (ex: "DUPONT Jean")
  const isLastPartUpperCase = parts[parts.length - 1] === parts[parts.length - 1].toUpperCase();
  const isFirstPartUpperCase = parts[0] === parts[0].toUpperCase();
  
  if (isLastPartUpperCase && !isFirstPartUpperCase) {
    // Format "Jean DUPONT" -> prénom: "Jean", nom: "DUPONT"
    const prenom = parts.slice(0, -1).join(' ').trim();
    const nom = parts[parts.length - 1].toUpperCase();
    return { nom, prenom };
  } else {
    // Format "DUPONT Jean" -> nom: "DUPONT", prénom: "Jean"
    const nom = parts[0].toUpperCase();
    const prenom = parts.slice(1).join(' ').trim();
    return { nom, prenom };
  }
}

/**
 * Compare deux dates et retourne true si la nouvelle date est plus récente
 */
function isDateNewer(newDate: string | null, currentDate: string | null): boolean {
  if (!newDate) return false;
  if (!currentDate) return true; // Si pas de date actuelle, la nouvelle est considérée comme plus récente
  
  try {
    const newDateObj = new Date(newDate);
    const currentDateObj = new Date(currentDate);
    return newDateObj > currentDateObj;
  } catch {
    return false;
  }
}

/**
 * Compare deux valeurs numériques (pour kilométrages)
 */
function isValueGreater(newValue: number | null, currentValue: number | null): boolean {
  if (newValue === null || newValue === undefined) return false;
  if (currentValue === null || currentValue === undefined) return true;
  return newValue > currentValue;
}

/**
 * Analyse les données parsées et génère des propositions de mise à jour pour chaque véhicule
 * Gère les onglets multiples (CTVPRévision, Chauffeurs, etc.)
 */
export function generateUpdateProposals(
  parsedData: ParsedData,
  vehicles: Array<{ id: string; immatriculation: string; plate_number?: string; [key: string]: any }>
): VehicleUpdateProposal[] {
  const proposals: VehicleUpdateProposal[] = [];
  
  // CORRECTION 5: Traiter l'onglet Liste_Véhicules séparément pour les assignations
  const listeVehiculesSheet = parsedData.sheets.find(sheet => 
    detectSheetType(sheet.name) === 'liste_vehicules'
  );
  
  // Traiter tous les onglets pertinents (CTVPRévision et autres onglets véhicules)
  const vehicleSheets = parsedData.sheets.filter(sheet => {
    const sheetType = detectSheetType(sheet.name);
    return sheetType === 'ctvp' || sheetType === 'vehicles' || sheetType === 'unknown';
  });
  
  // Si pas d'onglets spécifiques, utiliser l'onglet actif
  const sheetsToProcess = vehicleSheets.length > 0 ? vehicleSheets : [parsedData.activeSheet];
  
  for (const sheet of sheetsToProcess) {
    // Trouver la colonne d'immatriculation
    const immatColumn = sheet.mapping.vehicleColumns.find(col => {
      const normalized = col.toLowerCase();
      return normalized.includes('immat') || normalized.includes('plaque') || normalized.includes('registration');
    });
    
    if (!immatColumn) {
      continue; // Pas de colonne immatriculation dans cet onglet
    }
    
    // Pour chaque ligne de cet onglet
    for (const row of sheet.rows) {
    const immatValue = row[immatColumn];
    if (!immatValue) continue;
    
    const immat = String(immatValue).trim().toUpperCase();
    
    // Trouver le véhicule correspondant
    const vehicle = vehicles.find(v => {
      const plate = (v.plate_number || v.immatriculation || '').toUpperCase();
      return plate === immat;
    });
    
    if (!vehicle) continue; // Véhicule non trouvé
    
    // Vérifier si une proposition existe déjà pour ce véhicule
    let proposal = proposals.find(p => p.vehicleId === vehicle.id);
    
    if (!proposal) {
      // Créer une nouvelle proposition
      proposal = {
        vehicleId: vehicle.id,
        immatriculation: immat,
        proposedUpdates: [],
        technicalJsonUpdates: {}
      };
      proposals.push(proposal);
    }
    
    // Analyser les colonnes de dates
    for (const dateCol of sheet.mapping.dateColumns) {
      const normalized = normalizeColumnName(dateCol, 'date');
      const newDateValue = row[dateCol];
      
      if (newDateValue === null || newDateValue === '') continue;
      
      // CORRECTION 2: Extraire la date de fin pour les plages de dates
      const dateString = String(newDateValue);
      const newDate = extractEndDate(dateString);
      if (!newDate) continue;
      
      const currentDate = vehicle[normalized] || null;
      
      // Vérifier si c'est une date plus récente
      // Les champs date_vidange, date_tachygraphe, date_extincteur vont dans technical_json
      const isStandardDateField = ['controle_technique', 'date_vp', 'date_releve_km'].includes(normalized);
      const isTechnicalJsonDate = ['date_vidange', 'date_tachygraphe', 'date_extincteur', 'date_revision', 'date_distribution', 'date_courroie'].includes(normalized);
      
      if (isDateNewer(newDate, currentDate)) {
        if (isStandardDateField) {
          proposal.proposedUpdates.push({
            field: normalized,
            currentValue: currentDate,
            newValue: newDate,
            isNewer: true
          });
        } else if (isTechnicalJsonDate) {
          // Stocker dans technical_json pour les dates non standard
          if (!proposal.technicalJsonUpdates) proposal.technicalJsonUpdates = {};
          proposal.technicalJsonUpdates[normalized] = newDate;
        } else {
          // Autres dates non reconnues -> technical_json
          if (!proposal.technicalJsonUpdates) proposal.technicalJsonUpdates = {};
          proposal.technicalJsonUpdates[normalized] = newDate;
        }
      } else if (!currentDate && newDate) {
        // Si pas de date actuelle mais une nouvelle date disponible
        if (isStandardDateField) {
          proposal.proposedUpdates.push({
            field: normalized,
            currentValue: null,
            newValue: newDate,
            isNewer: true
          });
        } else if (isTechnicalJsonDate) {
          if (!proposal.technicalJsonUpdates) proposal.technicalJsonUpdates = {};
          proposal.technicalJsonUpdates[normalized] = newDate;
        } else {
          if (!proposal.technicalJsonUpdates) proposal.technicalJsonUpdates = {};
          proposal.technicalJsonUpdates[normalized] = newDate;
        }
      }
    }
    
    // Analyser les colonnes de kilométrage
    for (const mileageCol of sheet.mapping.mileageColumns) {
      const normalized = normalizeColumnName(mileageCol, 'mileage');
      const newMileageValue = row[mileageCol];
      
      if (newMileageValue === null || newMileageValue === '') continue;
      
      const newMileage = typeof newMileageValue === 'number' ? newMileageValue : parseInt(String(newMileageValue));
      if (isNaN(newMileage)) continue;
      
      const currentMileage = vehicle[normalized] || null;
      
      // Proposer la mise à jour si la nouvelle valeur est plus grande
      if (isValueGreater(newMileage, currentMileage)) {
        proposal.proposedUpdates.push({
          field: normalized,
          currentValue: currentMileage,
          newValue: newMileage,
          isNewer: true
        });
      } else if (currentMileage === null && newMileage > 0) {
        // Si pas de valeur actuelle
        proposal.proposedUpdates.push({
          field: normalized,
          currentValue: null,
          newValue: newMileage,
          isNewer: true
        });
      }
    }
    
    // Analyser les colonnes véhicules (non-dates, non-kilométrages)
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
    
    for (const vehicleCol of sheet.mapping.vehicleColumns) {
      if (vehicleCol === immatColumn) continue; // Skip immatriculation
      
      const normalized = normalizeColumnName(vehicleCol, 'vehicle');
      const newValue = row[vehicleCol];
      
      if (newValue === null || newValue === '') continue;
      
      // Vérifier si c'est un champ standard
      if (standardVehicleFields.includes(normalized)) {
        const currentValue = vehicle[normalized];
        
        // Proposer la mise à jour si la valeur est différente
        if (String(newValue) !== String(currentValue || '')) {
          proposal.proposedUpdates.push({
            field: normalized,
            currentValue: currentValue || null,
            newValue: newValue
          });
        }
      } else {
        // Colonne non standard -> technical_json
        if (!proposal.technicalJsonUpdates) proposal.technicalJsonUpdates = {};
        // Utiliser le nom original de la colonne pour préserver le contexte
        proposal.technicalJsonUpdates[vehicleCol] = newValue;
      }
    }
    
    // Analyser les colonnes techniques
    for (const technicalCol of sheet.mapping.technicalColumns) {
      const normalized = normalizeColumnName(technicalCol, 'technical');
      const newValue = row[technicalCol];
      
      if (newValue === null || newValue === '') continue;
      
      // Vérifier si c'est un champ standard (engineOilType, frontTireSize, etc.)
      const isStandardField = ['engineOilType', 'engineOilCapacity', 'frontTireSize', 'rearTireSize', 'coolantType'].includes(normalized);
      
      if (isStandardField) {
        const currentValue = vehicle[normalized];
        // Proposer la mise à jour si la valeur est différente
        if (String(newValue) !== String(currentValue || '')) {
          proposal.proposedUpdates.push({
            field: normalized,
            currentValue: currentValue || null,
            newValue: newValue
          });
        }
      } else {
        // Données hors formulaire (Intervalle DISTRIB, SISTEL, Quartix, etc.) -> technical_json
        if (!proposal.technicalJsonUpdates) proposal.technicalJsonUpdates = {};
        proposal.technicalJsonUpdates[normalized] = newValue;
      }
    }
    
    // Analyser les colonnes non mappées (stockées dans technical_json)
    for (const unmappedCol of sheet.mapping.unmappedColumns) {
      const newValue = row[unmappedCol];
      if (newValue !== null && newValue !== '') {
        // Stocker dans technical_json avec le nom original de la colonne
        if (!proposal.technicalJsonUpdates) proposal.technicalJsonUpdates = {};
        proposal.technicalJsonUpdates[unmappedCol] = newValue;
      }
    }
    } // Fin de la boucle sur les lignes de l'onglet
  } // Fin de la boucle sur les onglets
  
  // CORRECTION: Filtrer mais garder les nouveaux chauffeurs même sans autres données
  const filteredProposals = proposals.filter(p => {
    // Toujours garder les nouveaux chauffeurs
    if (p.isNew) return true;
    // Garder les chauffeurs existants avec des mises à jour
    return p.proposedUpdates.length > 0 || 
           (p.technicalJsonUpdates && Object.keys(p.technicalJsonUpdates).length > 0);
  });
  
  console.log(`[DEBUG] 📊 Résumé des propositions de chauffeurs:`);
  console.log(`[DEBUG]   - Total de propositions générées: ${proposals.length}`);
  console.log(`[DEBUG]   - Nouveaux chauffeurs: ${proposals.filter(p => p.isNew).length}`);
  console.log(`[DEBUG]   - Chauffeurs existants à mettre à jour: ${proposals.filter(p => !p.isNew).length}`);
  console.log(`[DEBUG]   - Propositions filtrées (avec données): ${filteredProposals.length}`);
  
  return filteredProposals;
}

/**
 * Génère des propositions de mise à jour pour les chauffeurs
 * Gère les onglets multiples (Chauffeurs, etc.)
 */
export function generateDriverUpdateProposals(
  parsedData: ParsedData,
  drivers: Array<{ id: string; nom: string; prenom: string; [key: string]: any }>
): DriverUpdateProposal[] {
  const proposals: DriverUpdateProposal[] = [];
  
  // Traiter tous les onglets pertinents (Chauffeurs)
  const driverSheets = parsedData.sheets.filter(sheet => {
    const sheetType = detectSheetType(sheet.name);
    return sheetType === 'drivers';
  });
  
  // Si pas d'onglets spécifiques, utiliser l'onglet actif si c'est un onglet chauffeurs
  const sheetsToProcess = driverSheets.length > 0 
    ? driverSheets 
    : (detectSheetType(parsedData.activeSheet.name) === 'drivers' ? [parsedData.activeSheet] : []);
  
  for (const sheet of sheetsToProcess) {
    // CORRECTION: Chercher les colonnes nom et prénom dans TOUTES les colonnes, pas seulement driverColumns
    // Car parfois elles ne sont pas correctement mappées
    const nomColumn = sheet.columns.find(col => {
      const normalized = col.toLowerCase().trim();
      return (normalized === 'nom' || normalized.includes('nom')) && 
             !normalized.includes('prenom') && 
             !normalized.includes('prénom') &&
             !normalized.includes('firstname');
    }) || sheet.mapping.driverColumns.find(col => {
      const normalized = col.toLowerCase();
      return normalized.includes('nom') && !normalized.includes('prenom');
    });
    
    // CORRECTION: Recherche exacte d'abord pour "Prénom" (avec accent)
    const prenomColumn = sheet.columns.find(col => {
      const trimmed = col.trim();
      // Recherche exacte (case-insensitive)
      if (trimmed.toLowerCase() === 'prénom' || trimmed.toLowerCase() === 'prenom' || 
          trimmed.toLowerCase() === 'firstname' || trimmed.toLowerCase() === 'first name') {
        return true;
      }
      // Recherche partielle
      const normalized = trimmed.toLowerCase();
      return normalized.includes('prénom') || normalized.includes('prenom') || 
             normalized.includes('firstname') || normalized.includes('first name');
    }) || sheet.mapping.driverColumns.find(col => {
      const trimmed = col.trim();
      const normalized = trimmed.toLowerCase();
      return normalized === 'prénom' || normalized === 'prenom' ||
             normalized.includes('prénom') || normalized.includes('prenom') || 
             normalized.includes('firstname');
    });
    
    if (!nomColumn) {
      console.warn(`[WARN] Colonne "Nom" non trouvée dans l'onglet "${sheet.name}"`);
      continue; // Pas de colonne nom dans cet onglet
    }
    
    if (!prenomColumn) {
      console.warn(`[WARN] ⚠️ Colonne "Prénom" non trouvée dans l'onglet "${sheet.name}"`);
      console.warn(`[WARN] Colonnes disponibles:`, sheet.columns);
      console.warn(`[WARN] Colonnes driverColumns:`, sheet.mapping.driverColumns);
      // CONTINUER quand même - on essaiera de séparer le nom complet
    }
    
    // DEBUG: Afficher toutes les colonnes disponibles et celles trouvées
    console.log(`[DEBUG] Toutes les colonnes de l'onglet "${sheet.name}":`, sheet.columns);
    console.log(`[DEBUG] Colonnes driverColumns:`, sheet.mapping.driverColumns);
    console.log(`[DEBUG] Colonnes détectées - Nom: "${nomColumn}", Prénom: "${prenomColumn || 'NON TROUVÉ - Tentative de séparation du nom complet'}"`);
    
    // Pour chaque ligne de cet onglet
    for (const row of sheet.rows) {
      const nomValue = row[nomColumn];
      const prenomValue = prenomColumn ? row[prenomColumn] : null;
      
      // DEBUG: Afficher les valeurs lues
      console.log(`[DEBUG] Ligne - Nom colonne: "${nomColumn}", Prénom colonne: "${prenomColumn || 'NON TROUVÉ'}"`);
      console.log(`[DEBUG] Valeurs - Nom: "${nomValue}", Prénom: "${prenomValue}"`);
      
      // CORRECTION STRICTE: Ne pas créer de chauffeur si Nom OU Prénom manque
      // Filtrer les lignes vides ou avec tirets/neant
      if (!nomValue) {
        console.log(`[DEBUG] Ligne ignorée: nomValue vide`);
        continue;
      }
      
      let nom = String(nomValue).trim();
      let prenom = prenomValue ? String(prenomValue).trim() : '';
      
      // DEBUG: Afficher les valeurs après trim
      console.log(`[DEBUG] Après trim - Nom: "${nom}", Prénom: "${prenom}"`);
      
      // Ignorer les lignes avec tirets, "neant", "n/a", etc.
      const emptyValues = ['-', 'neant', 'néant', 'n/a', 'na', 'null', 'none', ''];
      if (emptyValues.includes(nom.toLowerCase())) {
        console.log(`[DEBUG] Ligne ignorée: nom est une valeur vide`);
        continue;
      }
      
      // CORRECTION STRICTE: Si prénom est vide, essayer de séparer le nom
      // Mais si après séparation le prénom est toujours vide, IGNORER la ligne
      if (!prenom && nom.includes(' ')) {
        console.log(`[DEBUG] Tentative de séparation du nom complet: "${nom}"`);
        const split = splitFullName(nom);
        nom = split.nom;
        prenom = split.prenom;
        console.log(`[DEBUG] Après séparation - Nom: "${nom}", Prénom: "${prenom}"`);
      }
      
      // CORRECTION STRICTE: Ne pas créer de chauffeur si prénom est toujours vide après séparation
      if (!prenom || emptyValues.includes(prenom.toLowerCase())) {
        console.log(`[DEBUG] Ligne ignorée: prénom vide ou invalide après traitement`);
        continue; // Ignorer cette ligne - pas de prénom valide
      }
      
      console.log(`[DEBUG] ✅ Chauffeur valide détecté - Nom: "${nom}", Prénom: "${prenom}"`);
      
      // Fonction pour normaliser les noms (enlever accents, espaces multiples, etc.)
      const normalizeName = (str: string): string => {
        return str
          .trim()
          .toLowerCase()
          .normalize('NFD') // Décompose les caractères accentués
          .replace(/[\u0300-\u036f]/g, '') // Enlève les accents
          .replace(/\s+/g, ' ') // Remplace les espaces multiples par un seul
          .replace(/[^\w\s]/g, ''); // Enlève les caractères spéciaux
      };
      
      // Trouver le chauffeur correspondant (recherche flexible)
      const normalizedNom = normalizeName(nom);
      const normalizedPrenom = normalizeName(prenom);
      
      let driver = drivers.find(d => {
        const driverNom = normalizeName(d.nom || '');
        const driverPrenom = normalizeName(d.prenom || '');
        
        // Recherche exacte par nom ET prénom (priorité)
        if (normalizedPrenom && normalizedNom) {
          if (driverNom === normalizedNom && driverPrenom === normalizedPrenom) {
            console.log(`[DEBUG] ✅ Correspondance exacte trouvée: "${d.nom}" "${d.prenom}"`);
            return true;
          }
        }
        
        // Recherche par nom seul si prénom ne correspond pas exactement
        if (driverNom === normalizedNom) {
          // Si le prénom est vide en base, accepter quand même
          if (!driverPrenom || !normalizedPrenom) {
            console.log(`[DEBUG] ⚠️ Correspondance par nom seul (prénom vide): "${d.nom}" "${d.prenom || 'vide'}"`);
            return true;
          }
          // Si les prénoms sont similaires (contiennent l'un l'autre)
          if (driverPrenom.includes(normalizedPrenom) || normalizedPrenom.includes(driverPrenom)) {
            console.log(`[DEBUG] ⚠️ Correspondance par nom + prénom similaire: "${d.nom}" "${d.prenom}"`);
            return true;
          }
        }
        
        return false;
      });
      
      // Si pas trouvé, essayer une recherche encore plus flexible (nom partiel)
      if (!driver && normalizedNom.length > 3) {
        driver = drivers.find(d => {
          const driverNom = normalizeName(d.nom || '');
          const driverPrenom = normalizeName(d.prenom || '');
          
          // Recherche partielle : le nom en base contient le nom Excel ou vice versa
          if (driverNom.includes(normalizedNom) || normalizedNom.includes(driverNom)) {
            // Si les prénoms correspondent aussi (même partiellement)
            if (normalizedPrenom && driverPrenom) {
              if (driverPrenom.includes(normalizedPrenom) || normalizedPrenom.includes(driverPrenom)) {
                console.log(`[DEBUG] ⚠️ Correspondance partielle trouvée: "${d.nom}" "${d.prenom}"`);
                return true;
              }
            } else {
              // Si un des prénoms est vide, accepter
              console.log(`[DEBUG] ⚠️ Correspondance partielle (prénom manquant): "${d.nom}" "${d.prenom || 'vide'}"`);
              return true;
            }
          }
          
          return false;
        });
      }
      
      if (!driver) {
        console.warn(`[WARN] ⚠️ Chauffeur non trouvé en base pour: "${nom}" "${prenom}"`);
        console.warn(`[WARN] Chauffeurs disponibles en base:`, drivers.map(d => `"${d.nom}" "${d.prenom || 'vide'}"`).join(', '));
      }
      
      // Si le chauffeur n'existe pas, créer une proposition pour un nouveau chauffeur
      if (!driver) {
        const newDriverProposal: DriverUpdateProposal = {
          nom: nom,
          prenom: prenom,
          isNew: true,
          proposedUpdates: [],
          technicalJsonUpdates: {}
        };
        
        // Extraire toutes les données de la ligne pour le nouveau chauffeur
        // Dates
        for (const dateCol of sheet.mapping.dateColumns) {
          const normalized = normalizeColumnName(dateCol, 'date');
          const newDateValue = row[dateCol];
          
          if (newDateValue === null || newDateValue === '' || 
              emptyValues.includes(String(newDateValue).toLowerCase())) continue;
          
          // CORRECTION 2: Utiliser cleanDate pour extraire la date de fin des plages
          const dateString = String(newDateValue);
          const extractedDate = cleanDate(dateString);
          if (!extractedDate) continue;
          
          const isStandardDateField = ['visite_medicale', 'carte_pro_validite', 'fco_date'].includes(normalized);
          
          if (isStandardDateField) {
            newDriverProposal.proposedUpdates.push({
              field: normalized,
              currentValue: null,
              newValue: extractedDate,
              isNewer: true
            });
          } else {
            if (!newDriverProposal.technicalJsonUpdates) newDriverProposal.technicalJsonUpdates = {};
            newDriverProposal.technicalJsonUpdates[normalized] = extractedDate;
          }
        }
        
      // CORRECTION 6: Détection Taxi - Si Numéros Carte PRO contient une valeur (non vide), passer is_taxi: true
      // Pour les nouveaux chauffeurs, créer allDateColumns comme pour les existants
      const allDateColumnsForNew = [
        ...sheet.mapping.dateColumns,
        ...sheet.mapping.technicalColumns.filter(col => {
          const normalized = col.toLowerCase();
          return normalized.includes('date') || 
                 normalized.includes('sistel') || 
                 normalized.includes('fco') ||
                 normalized.includes('validité') ||
                 normalized.includes('validite');
        })
      ];
      
      // IMPORTANT: Chercher UNIQUEMENT la colonne "Numéros Carte PRO" (pas "Carte PRO" qui est la date de validité)
      const carteProNumeroCol = sheet.mapping.driverColumns.find(col => {
        const normalized = col.toLowerCase();
        return normalized.includes('carte') && normalized.includes('pro') && (normalized.includes('numero') || normalized.includes('numéro'));
      }) || sheet.mapping.technicalColumns.find(col => {
        const normalized = col.toLowerCase();
        return normalized.includes('carte') && normalized.includes('pro') && (normalized.includes('numero') || normalized.includes('numéro'));
      }) || allDateColumnsForNew.find(col => {
        const normalized = col.toLowerCase();
        // Chercher uniquement les colonnes qui contiennent "numero" ou "numéro" (pas juste "carte" et "pro")
        return normalized.includes('carte') && normalized.includes('pro') && (normalized.includes('numero') || normalized.includes('numéro'));
      });
      
      if (carteProNumeroCol) {
        const carteProValue = row[carteProNumeroCol];
        // Si Carte PRO contient une valeur (même sans chiffre), activer is_taxi
        if (carteProValue !== null && carteProValue !== '' && 
            !emptyValues.includes(String(carteProValue).toLowerCase())) {
          newDriverProposal.proposedUpdates.push({
            field: 'isTaxi',
            currentValue: false,
            newValue: true
          });
          console.log(`[DEBUG] ✅ Statut Taxi proposé pour nouveau chauffeur ${nom} ${prenom}: Carte PRO détectée ("${carteProValue}")`);
        } else {
          console.log(`[DEBUG] ⏭️ Statut Taxi non activé pour nouveau chauffeur ${nom} ${prenom}: Carte PRO vide ou invalide`);
        }
      } else {
        console.log(`[DEBUG] ⏭️ Colonne "Numéros Carte PRO" non trouvée pour nouveau chauffeur ${nom} ${prenom}`);
      }
        
        // Colonnes chauffeurs (non-dates)
        for (const driverCol of sheet.mapping.driverColumns) {
          if (driverCol === nomColumn || driverCol === prenomColumn) continue;
          
          const normalized = normalizeColumnName(driverCol, 'driver');
          const newValue = row[driverCol];
          
          if (newValue === null || newValue === '' || 
              emptyValues.includes(String(newValue).toLowerCase())) continue;
          
          const standardDriverFields = [
            'nom', 'prenom', 'tel', 'email', 'statut', 'vehicule', 'dateEntree',
            'visite_medicale', 'visite_sistel', 'isTaxi', 'fco_date',
            'carte_pro_numero', 'carte_pro_validite'
          ];
          
          // CORRECTION: Si c'est carte_pro_validite, appliquer cleanDate
          if (normalized === 'carte_pro_validite') {
            const cleanedDate = cleanDate(String(newValue));
            if (cleanedDate) {
              newDriverProposal.proposedUpdates.push({
                field: normalized,
                currentValue: null,
                newValue: cleanedDate
              });
            }
          } else if (standardDriverFields.includes(normalized)) {
            newDriverProposal.proposedUpdates.push({
              field: normalized,
              currentValue: null,
              newValue: newValue
            });
          } else {
            if (!newDriverProposal.technicalJsonUpdates) newDriverProposal.technicalJsonUpdates = {};
            newDriverProposal.technicalJsonUpdates[driverCol] = newValue;
          }
        }
        
        // Colonnes techniques (SISTEL, FCO, etc.)
        for (const technicalCol of sheet.mapping.technicalColumns) {
          const normalized = normalizeColumnName(technicalCol, 'technical');
          const newValue = row[technicalCol];
          
          if (newValue === null || newValue === '' || 
              emptyValues.includes(String(newValue).toLowerCase())) continue;
          
          // CORRECTION: Vérifier si c'est un champ de date (FCO, etc.) et appliquer cleanDate
          const isDateField = technicalCol.toLowerCase().includes('date') || 
                              technicalCol.toLowerCase().includes('validité') ||
                              technicalCol.toLowerCase().includes('validite') ||
                              technicalCol.toLowerCase().includes('fco');
          
          let processedValue = newValue;
          if (isDateField) {
            const cleanedDate = cleanDate(String(newValue));
            if (cleanedDate) {
              processedValue = cleanedDate; // Utiliser la date nettoyée
            } else {
              continue; // Ignorer si la date n'est pas valide
            }
          }
          
          const isStandardField = ['carte_pro_numero', 'carte_pro_validite'].includes(normalized);
          
          if (isStandardField) {
            // CORRECTION: Si c'est carte_pro_validite, appliquer cleanDate
            if (normalized === 'carte_pro_validite') {
              const cleanedDate = cleanDate(String(newValue));
              if (cleanedDate) {
                newDriverProposal.proposedUpdates.push({
                  field: normalized,
                  currentValue: null,
                  newValue: cleanedDate
                });
              }
            } else {
              newDriverProposal.proposedUpdates.push({
                field: normalized,
                currentValue: null,
                newValue: processedValue
              });
            }
          } else {
            if (!newDriverProposal.technicalJsonUpdates) newDriverProposal.technicalJsonUpdates = {};
            newDriverProposal.technicalJsonUpdates[normalized] = processedValue;
          }
        }
        
        // Colonnes non mappées - CORRECTION: Appliquer cleanDate si c'est une date
        for (const unmappedCol of sheet.mapping.unmappedColumns) {
          const newValue = row[unmappedCol];
          if (newValue === null || newValue === '' || 
              emptyValues.includes(String(newValue).toLowerCase())) continue;
          
          // Vérifier si c'est un champ de date
          const isDateField = unmappedCol.toLowerCase().includes('date') || 
                              unmappedCol.toLowerCase().includes('validité') ||
                              unmappedCol.toLowerCase().includes('validite');
          
          let processedValue = newValue;
          if (isDateField) {
            const cleanedDate = cleanDate(String(newValue));
            if (cleanedDate) {
              processedValue = cleanedDate;
            } else {
              continue; // Ignorer si la date n'est pas valide
            }
          }
          
          if (!newDriverProposal.technicalJsonUpdates) newDriverProposal.technicalJsonUpdates = {};
          newDriverProposal.technicalJsonUpdates[unmappedCol] = processedValue;
        }
        
        // CORRECTION: Toujours ajouter les nouveaux chauffeurs, même sans autres données
        // Car ils doivent être créés en base
        proposals.push(newDriverProposal);
        console.log(`[DEBUG] ✅ Nouveau chauffeur proposé: "${nom}" "${prenom}"`);
        
        continue; // Passer à la ligne suivante
      }
      
      // Chauffeur existant : créer une proposition de mise à jour
      
      // Vérifier si une proposition existe déjà pour ce chauffeur
      let proposal = proposals.find(p => p.driverId === driver.id);
      
      if (!proposal) {
        // Créer une nouvelle proposition
        proposal = {
          driverId: driver.id,
          nom: driver.nom,
          prenom: driver.prenom,
          proposedUpdates: [],
          technicalJsonUpdates: {}
        };
        proposals.push(proposal);
        console.log(`[DEBUG] ✅ Proposition créée pour chauffeur existant: "${driver.nom}" "${driver.prenom}"`);
      } else {
        console.log(`[DEBUG] ✅ Proposition existante trouvée pour: "${driver.nom}" "${driver.prenom}"`);
      }
      
      // CORRECTION: Vérifier si le prénom doit être mis à jour
      const currentPrenom = (driver.prenom || '').trim();
      const excelPrenom = prenom.trim();
      
      if (excelPrenom && excelPrenom.toLowerCase() !== currentPrenom.toLowerCase()) {
        console.log(`[DEBUG] Prénom différent détecté pour ${driver.nom}: "${currentPrenom}" → "${excelPrenom}"`);
        proposal.proposedUpdates.push({
          field: 'prenom',
          currentValue: currentPrenom || null,
          newValue: excelPrenom,
          isNewer: true
        });
      }
      
      // CORRECTION: Vérifier si le nom doit être mis à jour
      const currentNom = (driver.nom || '').trim();
      const excelNom = nom.trim();
      
      if (excelNom && excelNom.toLowerCase() !== currentNom.toLowerCase()) {
        console.log(`[DEBUG] Nom différent détecté pour ${currentPrenom}: "${currentNom}" → "${excelNom}"`);
        proposal.proposedUpdates.push({
          field: 'nom',
          currentValue: currentNom || null,
          newValue: excelNom,
          isNewer: true
        });
      }
      
      // CORRECTION: Analyser aussi les colonnes techniques qui sont des dates (SISTEL, FCO)
      // Combiner dateColumns et technicalColumns qui contiennent "date", "sistel", "fco"
      const allDateColumns = [
        ...sheet.mapping.dateColumns,
        ...sheet.mapping.technicalColumns.filter(col => {
          const normalized = col.toLowerCase();
          return normalized.includes('date') || 
                 normalized.includes('sistel') || 
                 normalized.includes('fco') ||
                 normalized.includes('validité') ||
                 normalized.includes('validite');
        })
      ];
      
      console.log(`[DEBUG] 📅 Colonnes de dates détectées:`, allDateColumns);
      
      // Analyser les colonnes de dates (visite médicale, carte pro validité, SISTEL, FCO)
      for (const dateCol of allDateColumns) {
        const normalized = normalizeColumnName(dateCol, 'date');
        const newDateValue = row[dateCol];
        
        if (newDateValue === null || newDateValue === '') continue;
        
        // CORRECTION 2: Utiliser cleanDate pour extraire la date de fin des plages ET convertir les numéros Excel
        // cleanDate gère maintenant : plages de dates ("13-11-21 au 13-11-26") ET numéros Excel (47226, 47370, etc.)
        const dateString = String(newDateValue);
        const extractedDate = cleanDate(dateString);
        if (!extractedDate) {
          console.warn(`[WARN] Date invalide pour ${normalized}: "${dateString}"`);
          continue;
        }
        
        const currentDate = driver[normalized] || null;
        
        // Vérifier si c'est une date plus récente
        const isStandardDateField = ['visite_medicale', 'carte_pro_validite', 'fco_date', 'visite_sistel'].includes(normalized);
        
        // CORRECTION: Normaliser les dates pour la comparaison (enlever les heures si présentes)
        const normalizeDateForComparison = (dateStr: string | null): string | null => {
          if (!dateStr) return null;
          // Extraire uniquement la partie date (YYYY-MM-DD)
          const dateOnly = dateStr.split('T')[0].trim();
          return dateOnly;
        };
        
        const normalizedCurrentDate = normalizeDateForComparison(currentDate);
        const normalizedExtractedDate = normalizeDateForComparison(extractedDate);
        
        // CORRECTION: Toujours proposer la mise à jour si la date est différente
        // Même si elle n'est pas "plus récente", on doit permettre la correction
        const datesAreDifferent = normalizedCurrentDate !== normalizedExtractedDate;
        
        // DEBUG: Afficher les valeurs brutes pour comprendre
        console.log(`[DEBUG] 🔍 Comparaison date ${normalized}:`);
        console.log(`[DEBUG]   - Valeur Excel brute: "${dateString}"`);
        console.log(`[DEBUG]   - Date extraite (cleanDate): "${extractedDate}"`);
        console.log(`[DEBUG]   - Date en base: "${currentDate}"`);
        console.log(`[DEBUG]   - Normalisées: current="${normalizedCurrentDate}", extracted="${normalizedExtractedDate}"`);
        console.log(`[DEBUG]   - Différentes: ${datesAreDifferent}`);
        
        // CORRECTION: Proposer la mise à jour si :
        // 1. Pas de date en base, OU
        // 2. Les dates sont différentes, OU
        // 3. La date Excel est plus récente
        // MAIS: Ne pas forcer si les dates sont vraiment identiques (pour éviter les mises à jour inutiles)
        const shouldUpdate = !currentDate || 
                            datesAreDifferent ||
                            isDateNewer(extractedDate, currentDate);
        
        if (shouldUpdate) {
          if (isStandardDateField) {
            proposal.proposedUpdates.push({
              field: normalized,
              currentValue: currentDate,
              newValue: extractedDate,
              isNewer: isDateNewer(extractedDate, currentDate) || !currentDate
            });
            console.log(`[DEBUG] ✅ Date proposée pour ${normalized}: "${currentDate || 'vide'}" → "${extractedDate}"`);
          } else {
            // Autres dates -> technical_json
            // CORRECTION: Vérifier si la valeur existe déjà dans technical_json
            const existingTechnicalJson = driver.technical_json || {};
            const existingValue = typeof existingTechnicalJson === 'object' && existingTechnicalJson !== null
              ? existingTechnicalJson[normalized]
              : null;
            
            // DEBUG: Afficher les valeurs pour comprendre
            console.log(`[DEBUG] 🔍 Comparaison technical_json ${normalized}:`);
            console.log(`[DEBUG]   - Valeur dans driver.technical_json:`, existingValue);
            console.log(`[DEBUG]   - Valeur extraite:`, extractedDate);
            
            // Comparer avec la valeur existante
            const existingValueStr = existingValue !== null && existingValue !== undefined ? String(existingValue).trim() : null;
            const extractedValueStr = extractedDate ? String(extractedDate).trim() : null;
            
            // DEBUG: Afficher les valeurs normalisées
            console.log(`[DEBUG]   - Normalisées: existing="${existingValueStr}", extracted="${extractedValueStr}"`);
            console.log(`[DEBUG]   - Identiques: ${existingValueStr === extractedValueStr}`);
            
            if (existingValueStr === extractedValueStr && existingValueStr !== null) {
              console.log(`[DEBUG] ⏭️ Date technical_json ${normalized} ignorée: valeur identique (current="${existingValueStr}", extracted="${extractedValueStr}")`);
            } else {
              if (!proposal.technicalJsonUpdates) proposal.technicalJsonUpdates = {};
              proposal.technicalJsonUpdates[normalized] = extractedDate;
              console.log(`[DEBUG] ✅ Date technical_json proposée pour ${normalized}: "${existingValueStr || 'null'}" → "${extractedDate}"`);
            }
          }
        } else {
          console.log(`[DEBUG] ⏭️ Date ${normalized} ignorée: dates identiques (current="${normalizedCurrentDate}", extracted="${normalizedExtractedDate}")`);
        }
      }
      
      // CORRECTION 6: Détection Taxi - Si Numéros Carte PRO contient une valeur (non vide), passer is_taxi: true
      // IMPORTANT: Chercher UNIQUEMENT la colonne "Numéros Carte PRO" (pas "Carte PRO" qui est la date de validité)
      // Priorité: chercher d'abord les colonnes qui contiennent "numero" ou "numéro"
      const carteProNumeroCol = sheet.mapping.driverColumns.find(col => {
        const normalized = col.toLowerCase();
        return normalized.includes('carte') && normalized.includes('pro') && (normalized.includes('numero') || normalized.includes('numéro'));
      }) || sheet.mapping.technicalColumns.find(col => {
        const normalized = col.toLowerCase();
        return normalized.includes('carte') && normalized.includes('pro') && (normalized.includes('numero') || normalized.includes('numéro'));
      }) || allDateColumns.find(col => {
        const normalized = col.toLowerCase();
        // Chercher uniquement les colonnes qui contiennent "numero" ou "numéro" (pas juste "carte" et "pro")
        return normalized.includes('carte') && normalized.includes('pro') && (normalized.includes('numero') || normalized.includes('numéro'));
      });
      
      if (carteProNumeroCol) {
        const carteProValue = row[carteProNumeroCol];
        // Si Carte PRO contient une valeur (même sans chiffre), activer is_taxi
        if (carteProValue !== null && carteProValue !== '' && 
            !emptyValues.includes(String(carteProValue).toLowerCase())) {
          const currentIsTaxi = driver.isTaxi || false;
          // CORRECTION: Toujours proposer la mise à jour si une valeur Carte PRO est détectée
          // pour garantir la cohérence (même si isTaxi est déjà true, on force à true pour être sûr)
          proposal.proposedUpdates.push({
            field: 'isTaxi',
            currentValue: currentIsTaxi,
            newValue: true
          });
          if (!currentIsTaxi) {
            console.log(`[DEBUG] ✅ Statut Taxi proposé pour ${driver.nom} ${driver.prenom}: Carte PRO détectée ("${carteProValue}")`);
          } else {
            console.log(`[DEBUG] ✅ Statut Taxi forcé à true pour ${driver.nom} ${driver.prenom}: Carte PRO détectée ("${carteProValue}")`);
          }
        } else {
          console.log(`[DEBUG] ⏭️ Statut Taxi non activé pour ${driver.nom} ${driver.prenom}: Carte PRO vide ou invalide`);
        }
      } else {
        console.log(`[DEBUG] ⏭️ Colonne "Numéros Carte PRO" non trouvée pour ${driver.nom} ${driver.prenom}`);
      }
      
      // Liste des champs standards de la table drivers
      const standardDriverFields = [
        'nom', 'prenom', 'tel', 'email', 'statut', 'vehicule', 'dateEntree',
        'visite_medicale', 'visite_sistel', 'isTaxi', 'fco_date',
        'carte_pro_numero', 'carte_pro_validite'
      ];
      
      // Analyser les colonnes chauffeurs (non-dates)
      // NOTE: On ne skip plus nom/prénom car on les traite maintenant explicitement ci-dessus
      for (const driverCol of sheet.mapping.driverColumns) {
        // Skip nom/prénom car on les a déjà traités explicitement
        if (driverCol === nomColumn || driverCol === prenomColumn) continue;
        
        const normalized = normalizeColumnName(driverCol, 'driver');
        const newValue = row[driverCol];
        
        if (newValue === null || newValue === '') continue;
        
        // CORRECTION: Si c'est carte_pro_validite, appliquer cleanDate
        if (normalized === 'carte_pro_validite') {
          const cleanedDate = cleanDate(String(newValue));
          if (cleanedDate) {
            const currentValue = driver[normalized];
            if (cleanedDate !== String(currentValue || '')) {
              proposal.proposedUpdates.push({
                field: normalized,
                currentValue: currentValue || null,
                newValue: cleanedDate
              });
            }
          }
        } else if (standardDriverFields.includes(normalized)) {
          // Vérifier si c'est un champ standard
          const currentValue = driver[normalized];
          
          // Proposer la mise à jour si la valeur est différente
          if (String(newValue).trim() !== String(currentValue || '').trim()) {
            proposal.proposedUpdates.push({
              field: normalized,
              currentValue: currentValue || null,
              newValue: String(newValue).trim()
            });
            console.log(`[DEBUG] 📝 Champ ${normalized} proposé: "${currentValue || 'vide'}" → "${newValue}"`);
          } else {
            console.log(`[DEBUG] ⏭️ Champ ${normalized} ignoré: valeur identique ("${currentValue || 'vide'}")`);
          }
        } else {
          // Colonne non standard -> technical_json
          // CORRECTION: Vérifier si la valeur existe déjà dans technical_json
          const existingTechnicalJson = driver.technical_json || {};
          const existingValue = typeof existingTechnicalJson === 'object' && existingTechnicalJson !== null
            ? existingTechnicalJson[driverCol]
            : null;
          
          // Comparer avec la valeur existante
          const existingValueStr = existingValue ? String(existingValue).trim() : null;
          const newValueStr = newValue ? String(newValue).trim() : null;
          
          if (existingValueStr === newValueStr) {
            console.log(`[DEBUG] ⏭️ Champ technical_json ${driverCol} ignoré: valeur identique (current="${existingValueStr}", extracted="${newValueStr}")`);
          } else {
            if (!proposal.technicalJsonUpdates) proposal.technicalJsonUpdates = {};
            // Utiliser le nom original de la colonne pour préserver le contexte
            proposal.technicalJsonUpdates[driverCol] = newValue;
            console.log(`[DEBUG] 📝 Champ technical_json ${driverCol} proposé: "${existingValueStr || 'null'}" → "${newValue}"`);
          }
        }
      }
      
      // Analyser les colonnes techniques (Carte PRO, etc.)
      // CORRECTION: Exclure les colonnes qui sont déjà traitées comme dates dans allDateColumns
      const technicalColsToProcess = sheet.mapping.technicalColumns.filter(col => {
        const normalized = col.toLowerCase();
        // Exclure les colonnes qui sont des dates (déjà traitées dans allDateColumns)
        const isDateCol = normalized.includes('date') || 
                         normalized.includes('sistel') || 
                         normalized.includes('fco') ||
                         normalized.includes('validité') ||
                         normalized.includes('validite');
        return !isDateCol;
      });
      
      for (const technicalCol of technicalColsToProcess) {
        const normalized = normalizeColumnName(technicalCol, 'technical');
        const newValue = row[technicalCol];
        
        if (newValue === null || newValue === '') continue;
        
        // Vérifier si c'est un champ standard
        const isStandardField = ['carte_pro_numero', 'carte_pro_validite'].includes(normalized);
        
        if (isStandardField) {
          const currentValue = driver[normalized];
          // Proposer la mise à jour si la valeur est différente
          if (String(newValue).trim() !== String(currentValue || '').trim()) {
            proposal.proposedUpdates.push({
              field: normalized,
              currentValue: currentValue || null,
              newValue: String(newValue).trim()
            });
            console.log(`[DEBUG] 📝 Champ ${normalized} proposé: "${currentValue || 'vide'}" → "${newValue}"`);
          }
        } else {
          // Colonne non standard -> technical_json
          // CORRECTION: Vérifier si la valeur existe déjà dans technical_json
          const existingTechnicalJson = driver.technical_json || {};
          const existingValue = typeof existingTechnicalJson === 'object' && existingTechnicalJson !== null
            ? existingTechnicalJson[technicalCol]
            : null;
          
          // Comparer avec la valeur existante
          const existingValueStr = existingValue ? String(existingValue).trim() : null;
          const newValueStr = newValue ? String(newValue).trim() : null;
          
          if (existingValueStr === newValueStr) {
            console.log(`[DEBUG] ⏭️ Champ technical_json ${technicalCol} ignoré: valeur identique (current="${existingValueStr}", extracted="${newValueStr}")`);
          } else {
            if (!proposal.technicalJsonUpdates) proposal.technicalJsonUpdates = {};
            proposal.technicalJsonUpdates[technicalCol] = newValue;
            console.log(`[DEBUG] 📝 Champ technical_json ${technicalCol} proposé: "${existingValueStr || 'null'}" → "${newValue}"`);
          }
        }
      }
      
      // Analyser les colonnes non mappées (stockées dans technical_json)
      for (const unmappedCol of sheet.mapping.unmappedColumns) {
        const newValue = row[unmappedCol];
        if (newValue !== null && newValue !== '') {
          // Stocker dans technical_json avec le nom original de la colonne
          if (!proposal.technicalJsonUpdates) proposal.technicalJsonUpdates = {};
          proposal.technicalJsonUpdates[unmappedCol] = newValue;
        }
      }
    } // Fin de la boucle sur les lignes de l'onglet
  } // Fin de la boucle sur les onglets
  
  // CORRECTION: Filtrer mais garder les nouveaux chauffeurs même sans autres données
  const filteredProposals = proposals.filter(p => {
    // Toujours garder les nouveaux chauffeurs
    if (p.isNew) return true;
    // Garder les chauffeurs existants avec des mises à jour
    return p.proposedUpdates.length > 0 || 
           (p.technicalJsonUpdates && Object.keys(p.technicalJsonUpdates).length > 0);
  });
  
  console.log(`[DEBUG] 📊 Résumé des propositions de chauffeurs:`);
  console.log(`[DEBUG]   - Total de propositions générées: ${proposals.length}`);
  console.log(`[DEBUG]   - Nouveaux chauffeurs: ${proposals.filter(p => p.isNew).length}`);
  console.log(`[DEBUG]   - Chauffeurs existants à mettre à jour: ${proposals.filter(p => !p.isNew).length}`);
  console.log(`[DEBUG]   - Propositions filtrées (avec données): ${filteredProposals.length}`);
  
  return filteredProposals;
}

/**
 * Génère des propositions d'assignation véhicule-chauffeur depuis l'onglet Liste_Véhicules
 * CORRECTION 5: Assignation automatique
 */
export function generateAssignmentProposals(
  parsedData: ParsedData,
  vehicles: Array<{ id: string; immatriculation: string; plate_number?: string; [key: string]: any }>,
  drivers: Array<{ id: string; nom: string; prenom: string; [key: string]: any }>
): AssignmentProposal[] {
  const proposals: AssignmentProposal[] = [];
  
  // Trouver l'onglet Liste_Véhicules
  const listeVehiculesSheet = parsedData.sheets.find(sheet => 
    detectSheetType(sheet.name) === 'liste_vehicules'
  );
  
  if (!listeVehiculesSheet) {
    return proposals; // Pas d'onglet Liste_Véhicules
  }
  
  // CORRECTION 7: Dans Liste_Véhicules, colonne A (index 0) = nom chauffeur, colonne C (index 2) = immatriculation
  const columns = listeVehiculesSheet.columns;
  
  if (columns.length < 3) {
    return proposals; // Pas assez de colonnes (besoin de A, B, C minimum)
  }
  
  // Colonne A (index 0) = nom chauffeur
  const driverColumn = columns[0];
  
  // Colonne C (index 2) = immatriculation
  const immatColumn = columns[2];
  
  if (!immatColumn || !driverColumn) {
    return proposals; // Colonnes manquantes
  }
  
  // Pour chaque ligne de l'onglet Liste_Véhicules
  for (const row of listeVehiculesSheet.rows) {
    const immatValue = row[immatColumn];
    const driverValue = row[driverColumn];
    
    if (!immatValue || !driverValue) continue;
    
    const immat = String(immatValue).trim().toUpperCase();
    const driverName = String(driverValue).trim();
    
    // Ignorer les valeurs vides
    const emptyValues = ['-', 'neant', 'néant', 'n/a', 'na', 'null', 'none', ''];
    if (emptyValues.includes(driverName.toLowerCase())) continue;
    
    // Trouver le véhicule correspondant
    const vehicle = vehicles.find(v => {
      const plate = (v.plate_number || v.immatriculation || '').toUpperCase();
      return plate === immat;
    });
    
    if (!vehicle) continue; // Véhicule non trouvé
    
    // Trouver le chauffeur correspondant (par nom complet ou nom/prénom)
    const driverNameParts = splitFullName(driverName);
    const driver = drivers.find(d => {
      const dNom = (d.nom || '').trim().toUpperCase();
      const dPrenom = (d.prenom || '').trim();
      
      // Recherche exacte par nom complet
      const fullName = `${dNom} ${dPrenom}`.trim().toUpperCase();
      if (fullName === driverName.toUpperCase()) return true;
      
      // Recherche par nom uniquement si prénom vide dans Excel
      if (!driverNameParts.prenom && dNom === driverNameParts.nom) return true;
      
      // Recherche par nom et prénom
      if (driverNameParts.prenom && dNom === driverNameParts.nom && 
          dPrenom.toLowerCase() === driverNameParts.prenom.toLowerCase()) {
        return true;
      }
      
      return false;
    });
    
    // Créer une proposition d'assignation
    proposals.push({
      vehicleId: vehicle.id,
      immatriculation: immat,
      driverId: driver?.id,
      driverName: driverName, // Garder le nom pour référence si chauffeur non trouvé
      currentDriverId: (vehicle as any).chauffeur_id || null
    });
  }
  
  return proposals;
}
