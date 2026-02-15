/**
 * Excel Parser Web Worker
 * Traite les fichiers Excel 100% côté client sans bloquer le thread principal
 * Zero-Latency : Vercel ne reçoit jamais le fichier brut, seulement le résultat JSON
 */

import * as XLSX from 'xlsx';
import type { ParsedData, SheetData, ColumnMapping, ParsedRow } from '../utils/excelParser';

// Importer les fonctions nécessaires depuis excelParser
// Note: Les fonctions doivent être copiées ou importées dynamiquement
// Pour simplifier, on va traiter directement ici

self.onmessage = async (e: MessageEvent<{ file: File }>) => {
  try {
    const { file } = e.data;
    
    // Lire le fichier
    const arrayBuffer = await file.arrayBuffer();
    
    // Parser le fichier Excel
    const workbook = XLSX.read(arrayBuffer, { type: 'array' });
    const sheets: SheetData[] = [];
    
    // Parser chaque onglet
    for (const sheetName of workbook.SheetNames) {
      const worksheet = workbook.Sheets[sheetName];
      
      // Convertir en JSON
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { 
        header: 1,
        defval: null 
      }) as any[][];
      
      if (jsonData.length === 0) {
        continue; // Ignorer les onglets vides
      }
      
      // Première ligne = en-têtes
      const headers = (jsonData[0] || []).map((h: any) => String(h || '').trim()).filter(h => h);
      
      if (headers.length === 0) {
        continue; // Ignorer les onglets sans en-têtes
      }
      
      // Créer le mapping des colonnes (simplifié)
      const mapping: ColumnMapping = {
        vehicleColumns: [],
        driverColumns: [],
        technicalColumns: [],
        dateColumns: [],
        mileageColumns: [],
        unmappedColumns: []
      };
      
      headers.forEach(header => {
        const normalized = header.toLowerCase();
        if (normalized.includes('immat') || normalized.includes('plaque')) {
          mapping.vehicleColumns.push(header);
        } else if (normalized.includes('nom') || normalized.includes('prenom') || normalized.includes('chauffeur')) {
          mapping.driverColumns.push(header);
        } else if (normalized.includes('date') || normalized.includes('ct') || normalized.includes('vp')) {
          mapping.dateColumns.push(header);
        } else if (normalized.includes('km') || normalized.includes('kilometrage')) {
          mapping.mileageColumns.push(header);
        } else if (normalized.includes('huile') || normalized.includes('pneu')) {
          mapping.technicalColumns.push(header);
        } else {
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
      throw new Error('Aucun onglet valide trouvé dans le fichier');
    }
    
    // Déterminer l'onglet actif
    let activeSheet = sheets[0];
    const ctvpSheet = sheets.find(s => s.name.toLowerCase().includes('ctvp') || s.name.toLowerCase().includes('révision'));
    const driversSheet = sheets.find(s => s.name.toLowerCase().includes('chauffeur') || s.name.toLowerCase().includes('driver'));
    
    if (ctvpSheet) {
      activeSheet = ctvpSheet;
    } else if (driversSheet) {
      activeSheet = driversSheet;
    }
    
    // Calculer les statistiques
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
    
    const parsedData: ParsedData = {
      sheets,
      activeSheet,
      rows: activeSheet.rows,
      columns: activeSheet.columns,
      mapping: activeSheet.mapping,
      stats
    };
    
    // Envoyer le résultat au thread principal
    self.postMessage({ success: true, data: parsedData });
  } catch (error) {
    self.postMessage({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Erreur inconnue' 
    });
  }
};
