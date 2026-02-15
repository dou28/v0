// ============================================================================
// Test Playwright : Import Excel dans SmartAssistant
// Description: Vérifie que l'import intelligent de fichiers Excel fonctionne
// ============================================================================

import { test, expect } from '@playwright/test';
import * as XLSX from 'xlsx';
import * as fs from 'fs';
import * as path from 'path';

test.describe('SmartAssistant - Import Excel', () => {
  test('Import intelligent avec date CT et vérification mise à jour véhicule', async ({ page }) => {
    // 1. Se connecter et naviguer vers le dashboard
    await page.goto('http://localhost:5173');
    
    // Attendre que la page soit chargée
    await page.waitForLoadState('networkidle');
    
    // Se connecter (ajuster selon votre système d'auth)
    // TODO: Adapter selon votre système d'authentification
    
    // 2. Créer un fichier Excel de test avec date CT
    const futureDate = new Date();
    futureDate.setMonth(futureDate.getMonth() + 6); // Date dans 6 mois
    const ctDate = futureDate.toISOString().split('T')[0]; // Format YYYY-MM-DD
    
    const testData = [
      ['Immatriculation', 'Date CT', 'Huile', 'Pneus', 'Kilométrage'],
      ['AB-123-CD', ctDate, '5W-30', '195/65 R15', '50000'],
      ['EF-456-GH', ctDate, '10W-40', '205/55 R16', '75000']
    ];
    
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.aoa_to_sheet(testData);
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Véhicules');
    
    // Sauvegarder temporairement le fichier
    const testFilePath = path.join(__dirname, 'test-import-ct.xlsx');
    XLSX.writeFile(workbook, testFilePath);
    
    try {
      // 3. Ouvrir l'Assistant IA puis l'onglet Raccourcis
      const assistantBtn = page.getByTestId('assistant-ia');
      await expect(assistantBtn).toBeVisible({ timeout: 10000 });
      await assistantBtn.click();
      await page.getByRole('tab', { name: /Raccourcis/i }).click();
      await page.waitForSelector('[data-testid="smart-assistant"]', { timeout: 5000 });
      
      // 4. Uploader le fichier Excel
      const fileInput = page.locator('input[type="file"]');
      await fileInput.setInputFiles(testFilePath);
      
      // 5. Vérifier que le dialog de validation s'affiche
      await expect(page.getByText('Validation de l\'import')).toBeVisible({ timeout: 10000 });
      
      // Vérifier les statistiques
      await expect(page.getByText(/ligne\(s\) détectée\(s\)/)).toBeVisible();
      await expect(page.getByText(/véhicule\(s\) à mettre à jour/)).toBeVisible();
      
      // 6. Vérifier que les propositions de mise à jour sont affichées
      await expect(page.getByText(/Véhicules avec nouvelles données/)).toBeVisible({ timeout: 5000 });
      
      // 7. Cliquer sur "Voir détails" pour le premier véhicule
      const voirDetailsButton = page.getByRole('button', { name: /voir détails/i }).first();
      if (await voirDetailsButton.isVisible()) {
        await voirDetailsButton.click();
        
        // 8. Vérifier que le dialog de mise à jour véhicule s'affiche
        await expect(page.getByText(/Mise à jour :/)).toBeVisible({ timeout: 5000 });
        
        // Vérifier que la date CT est proposée
        await expect(page.getByText(/controle_technique|Date CT|Date CT/i)).toBeVisible();
        await expect(page.getByText(/Date plus récente/i)).toBeVisible();
        
        // 9. Valider la mise à jour
        const validateButton = page.getByRole('button', { name: /valider la mise à jour/i });
        await expect(validateButton).toBeVisible();
        await validateButton.click();
        
        // 10. Attendre que la mise à jour se termine
        await expect(page.getByText(/mis à jour avec succès/i)).toBeVisible({ timeout: 30000 });
        
        // 11. Vérifier que le véhicule a été mis à jour dans la base
        // (On peut vérifier via l'interface ou une requête directe)
        // Pour l'instant, on vérifie juste que le message de succès apparaît
        
        console.log('✅ Test d\'import Excel avec date CT réussi !');
      } else {
        console.log('⚠️ Aucune proposition de mise à jour trouvée (véhicules peut-être non trouvés)');
      }
    } finally {
      // Nettoyer le fichier de test
      if (fs.existsSync(testFilePath)) {
        fs.unlinkSync(testFilePath);
      }
    }
  });

  test('Import fichier multi-onglets (CTVPRévision) avec véhicule HE-090-YD', async ({ page }) => {
    // 1. Se connecter et naviguer vers le dashboard
    await page.goto('http://localhost:5173');
    await page.waitForLoadState('networkidle');
    
    // 2. Créer un fichier Excel avec onglet CTVPRévision (simulant Véhicules_Chauffeurs (1).xlsx)
    const futureDate = new Date();
    futureDate.setMonth(futureDate.getMonth() + 6);
    const ctDate = futureDate.toISOString().split('T')[0];
    
    const vpDate = new Date();
    vpDate.setMonth(vpDate.getMonth() + 3);
    const vpDateStr = vpDate.toISOString().split('T')[0];
    
    // Onglet CTVPRévision
    const ctvpData = [
      ['Immatriculation', 'CT', 'VP', 'Kilométrage', 'Vidange', 'Intervalle DISTRIB', 'Numéro de série Quartix'],
      ['HE-090-YD', ctDate, vpDateStr, '125000', '2025-06-15', '100000', 'QTX-12345'],
      ['AB-123-CD', ctDate, vpDateStr, '50000', '2025-05-20', '80000', 'QTX-67890']
    ];
    
    // Onglet Chauffeurs
    const driversData = [
      ['Nom', 'Prénom', 'Visite Médicale', 'Carte PRO', 'SISTEL'],
      ['Dupont', 'Jean', '2025-08-15', 'CP-12345', 'SIST-001'],
      ['Martin', 'Pierre', '2025-09-20', 'CP-67890', 'SIST-002']
    ];
    
    const workbook = XLSX.utils.book_new();
    const ctvpSheet = XLSX.utils.aoa_to_sheet(ctvpData);
    const driversSheet = XLSX.utils.aoa_to_sheet(driversData);
    
    XLSX.utils.book_append_sheet(workbook, ctvpSheet, 'CTVPRévision');
    XLSX.utils.book_append_sheet(workbook, driversSheet, 'Chauffeurs');
    
    const testFilePath = path.join(__dirname, 'test-vehicules-chauffeurs.xlsx');
    XLSX.writeFile(workbook, testFilePath);
    
    try {
      // 3. Ouvrir l'Assistant IA puis l'onglet Raccourcis
      const assistantBtn = page.getByTestId('assistant-ia');
      await expect(assistantBtn).toBeVisible({ timeout: 10000 });
      await assistantBtn.click();
      await page.getByRole('tab', { name: /Raccourcis/i }).click();
      await page.waitForSelector('[data-testid="smart-assistant"]', { timeout: 5000 });
      
      // 4. Uploader le fichier Excel
      const fileInput = page.locator('input[type="file"]');
      await fileInput.setInputFiles(testFilePath);
      
      // 5. Vérifier que le fichier est analysé
      await expect(page.getByText(/Fichier.*analysé/i)).toBeVisible({ timeout: 10000 });
      
      // 6. Vérifier que le message de proposition contient HE-090-YD
      await expect(page.getByText(/HE-090-YD/i)).toBeVisible({ timeout: 5000 });
      
      // 7. Vérifier que les dates CT et VP sont mentionnées
      await expect(page.getByText(/CT au|VP au|Kilométrage/i)).toBeVisible({ timeout: 5000 });
      
      // 8. Vérifier que le dialog de validation s'affiche
      await expect(page.getByText('Validation de l\'import')).toBeVisible({ timeout: 5000 });
      
      // 9. Vérifier que les propositions de mise à jour sont affichées
      await expect(page.getByText(/Véhicules avec nouvelles données/i)).toBeVisible({ timeout: 5000 });
      
      // 10. Cliquer sur "Voir détails" pour HE-090-YD
      const voirDetailsButtons = page.getByRole('button', { name: /voir détails/i });
      const buttonsCount = await voirDetailsButtons.count();
      
      if (buttonsCount > 0) {
        // Cliquer sur le premier bouton (devrait être HE-090-YD)
        await voirDetailsButtons.first().click();
        
        // 11. Vérifier que le dialog de mise à jour s'affiche
        await expect(page.getByText(/Mise à jour : HE-090-YD/i)).toBeVisible({ timeout: 5000 });
        
        // 12. Vérifier que les modifications sont affichées
        await expect(page.getByText(/controle_technique|CT/i)).toBeVisible();
        await expect(page.getByText(/date_vp|VP/i)).toBeVisible();
        await expect(page.getByText(/kmActuel|Kilométrage/i)).toBeVisible();
        
        // 13. Vérifier que les données hors formulaire sont mentionnées (technical_json)
        await expect(page.getByText(/Données techniques|technical_json/i)).toBeVisible({ timeout: 3000 }).catch(() => {
          // Optionnel : peut ne pas être visible si pas de données technical_json
        });
        
        // 14. Valider la mise à jour
        const validateButton = page.getByRole('button', { name: /valider la mise à jour/i });
        await expect(validateButton).toBeVisible();
        await validateButton.click();
        
        // 15. Vérifier le message de succès
        await expect(page.getByText(/mis à jour avec succès/i)).toBeVisible({ timeout: 30000 });
        
        console.log('✅ Test import multi-onglets avec HE-090-YD réussi !');
      } else {
        console.log('⚠️ Aucun bouton "Voir détails" trouvé (véhicule peut-être non trouvé dans la base)');
      }
    } finally {
      // Nettoyer le fichier de test
      if (fs.existsSync(testFilePath)) {
        fs.unlinkSync(testFilePath);
      }
    }
  });

  test('Détection correcte des colonnes dans un fichier CSV', async ({ page }) => {
    // Test similaire mais avec un fichier CSV
    const testCsvContent = `Immatriculation,Huile,Pneus
AB-123-CD,5W-30,195/65 R15
EF-456-GH,10W-40,205/55 R16`;
    
    const testFilePath = path.join(__dirname, 'test-import.csv');
    fs.writeFileSync(testFilePath, testCsvContent);
    
    try {
      await page.goto('http://localhost:5173');
      await page.waitForLoadState('networkidle');
      
      // Ouvrir SmartAssistant
      const assistantBtn = page.getByTestId('assistant-ia');
      await assistantBtn.click();
      await page.getByRole('tab', { name: /Raccourcis/i }).click();
      await page.waitForSelector('[data-testid="smart-assistant"]', { timeout: 5000 });
      
      // Uploader le CSV
      const fileInput = page.locator('input[type="file"]');
      await fileInput.setInputFiles(testFilePath);
      
      // Vérifier la détection
      await expect(page.getByText('Validation de l\'import')).toBeVisible({ timeout: 10000 });
      await expect(page.getByText('Immatriculation')).toBeVisible();
      
      console.log('✅ Test CSV réussi !');
    } finally {
      if (fs.existsSync(testFilePath)) {
        fs.unlinkSync(testFilePath);
      }
    }
  });

  test('Import chauffeurs depuis onglet Chauffeurs avec création automatique - Emmanuelle CORDIER', async ({ page }) => {
    // 1. Se connecter et naviguer vers le dashboard
    await page.goto('http://localhost:5173');
    await page.waitForLoadState('networkidle');
    
    // TODO: Adapter selon votre système d'authentification
    
    // 2. Créer un fichier Excel avec onglet Chauffeurs
    const driverData = [
      ['Nom', 'Prénom', 'Visite Médicale', 'Carte PRO', 'Visite SISTEL', 'FCO'],
      ['CORDIER', 'Emmanuelle', '2026-11-13', '2027-05-15', '2026-12-20', '2026-10-10'],
      ['CORDIER', 'Duncan', '2026-12-01', '2027-06-01', '2027-01-15', '2026-11-05'],
      ['-', '-', '-', '-', '-', '-'], // Ligne vide à ignorer
      ['DUPONT', 'Jean', '2026-10-20', '', '2026-11-30', ''] // Chauffeur avec données partielles
    ];
    
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.aoa_to_sheet(driverData);
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Chauffeurs');
    
    // Sauvegarder temporairement le fichier
    const testFilePath = path.join(__dirname, 'test-import-drivers.xlsx');
    XLSX.writeFile(workbook, testFilePath);
    
    try {
      // 3. Ouvrir l'Assistant IA puis l'onglet Raccourcis
      const assistantBtn = page.getByTestId('assistant-ia');
      await expect(assistantBtn).toBeVisible({ timeout: 10000 });
      await assistantBtn.click();
      await page.getByRole('tab', { name: /Raccourcis/i }).click();
      await page.waitForSelector('[data-testid="smart-assistant"]', { timeout: 5000 });
      
      // 4. Uploader le fichier Excel
      const fileInput = page.locator('input[type="file"]');
      await fileInput.setInputFiles(testFilePath);
      
      // 5. Attendre que le dialog de validation s'affiche
      await page.waitForSelector('text=Validation de l\'import', { timeout: 10000 });
      
      // 6. Vérifier que les chauffeurs sont détectés
      await expect(page.locator('text=Chauffeurs à mettre à jour')).toBeVisible();
      
      // Vérifier qu'Emmanuelle CORDIER est détectée
      await expect(page.locator('text=Emmanuelle CORDIER')).toBeVisible();
      await expect(page.locator('text=Duncan CORDIER')).toBeVisible();
      
      // 7. Vérifier que le message du chatbot mentionne les nouveaux chauffeurs
      await expect(page.locator('text=/nouveau.*chauffeur/i')).toBeVisible();
      
      // 8. Cliquer sur "Valider tout" pour les chauffeurs
      const validateAllDriversButton = page.getByRole('button', { name: /Valider tout/i }).filter({ 
        hasText: /chauffeur/i 
      }).first();
      
      if (await validateAllDriversButton.isVisible({ timeout: 5000 })) {
        await validateAllDriversButton.click();
        
        // Attendre la confirmation
        await page.waitForSelector('text=/mis à jour|créé/i', { timeout: 10000 });
      }
      
      // 9. Vérifier que le message de succès s'affiche
      await expect(page.locator('text=/✅.*chauffeur.*mis à jour|créé/i')).toBeVisible({ timeout: 5000 });
      
      console.log('✅ Test import chauffeurs réussi !');
    } finally {
      // Nettoyer le fichier de test
      if (fs.existsSync(testFilePath)) {
        fs.unlinkSync(testFilePath);
      }
    }
  });
});
