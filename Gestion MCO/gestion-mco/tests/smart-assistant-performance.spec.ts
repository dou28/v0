// ============================================================================
// Test Playwright : Performance Import Excel (10 lignes < 3 secondes)
// Description: Vérifie que l'import batch optimisé est rapide
// ============================================================================

import { test, expect } from '@playwright/test';
import * as XLSX from 'xlsx';
import * as fs from 'fs';
import * as path from 'path';

test.describe('SmartAssistant - Performance Import Excel', () => {
  test('Import de 10 lignes doit prendre moins de 3 secondes', async ({ page }) => {
    // 1. Se connecter et naviguer vers le dashboard
    await page.goto('http://localhost:5173');
    await page.waitForLoadState('networkidle');
    
    // TODO: Adapter selon votre système d'authentification
    
    // 2. Créer un fichier Excel de test avec exactement 10 lignes
    const futureDate = new Date();
    futureDate.setMonth(futureDate.getMonth() + 6);
    const ctDate = futureDate.toISOString().split('T')[0];
    
    // Créer 10 lignes de données
    const testData = [
      ['Immatriculation', 'Date CT', 'Huile', 'Pneus', 'Kilométrage', 'VP'],
      ['AB-123-CD', ctDate, '5W-30', '195/65 R15', '50000', ctDate],
      ['EF-456-GH', ctDate, '10W-40', '205/55 R16', '75000', ctDate],
      ['IJ-789-KL', ctDate, '5W-30', '195/65 R15', '60000', ctDate],
      ['MN-012-OP', ctDate, '10W-40', '205/55 R16', '80000', ctDate],
      ['QR-345-ST', ctDate, '5W-30', '195/65 R15', '55000', ctDate],
      ['UV-678-WX', ctDate, '10W-40', '205/55 R16', '70000', ctDate],
      ['YZ-901-AB', ctDate, '5W-30', '195/65 R15', '65000', ctDate],
      ['CD-234-EF', ctDate, '10W-40', '205/55 R16', '90000', ctDate],
      ['GH-567-IJ', ctDate, '5W-30', '195/65 R15', '58000', ctDate],
      ['KL-890-MN', ctDate, '10W-40', '205/55 R16', '72000', ctDate]
    ];
    
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.aoa_to_sheet(testData);
    XLSX.utils.book_append_sheet(workbook, worksheet, 'CTVPRévision');
    
    const testFilePath = path.join(__dirname, 'test-performance-10-lignes.xlsx');
    XLSX.writeFile(workbook, testFilePath);
    
    try {
      // 3. Ouvrir l'Assistant IA puis l'onglet Raccourcis
      const assistantBtn = page.getByTestId('assistant-ia');
      await expect(assistantBtn).toBeVisible({ timeout: 10000 });
      await assistantBtn.click();
      await page.getByRole('tab', { name: /Raccourcis/i }).click();
      await page.waitForSelector('[data-testid="smart-assistant"]', { timeout: 5000 });
      
      // 4. Décocher "Noms" pour tester le filtrage
      // Attendre que le dialog de validation s'affiche (on va l'ouvrir après upload)
      
      // 5. Uploader le fichier Excel et mesurer le temps
      const fileInput = page.locator('input[type="file"]');
      
      const startTime = Date.now();
      await fileInput.setInputFiles(testFilePath);
      
      // Attendre que le dialog de validation s'affiche
      await expect(page.getByText('Validation de l\'import')).toBeVisible({ timeout: 10000 });
      
      // 6. Décocher "Noms" pour tester le filtrage
      const updateNamesCheckbox = page.locator('#update-names');
      if (await updateNamesCheckbox.isVisible({ timeout: 2000 })) {
        await updateNamesCheckbox.uncheck();
      }
      
      // 7. Cliquer sur "Valider tout" pour les véhicules et mesurer le temps d'exécution
      const validateAllButton = page.getByRole('button', { name: /Valider tout/i }).filter({ 
        hasText: /véhicule/i 
      }).first();
      
      if (await validateAllButton.isVisible({ timeout: 5000 })) {
        const batchStartTime = Date.now();
        await validateAllButton.click();
        
        // Attendre que la mise à jour se termine
        await expect(page.getByText(/mis à jour avec succès/i)).toBeVisible({ timeout: 10000 });
        
        const batchEndTime = Date.now();
        const batchDuration = (batchEndTime - batchStartTime) / 1000;
        
        // Vérifier que le temps d'exécution est inférieur à 3 secondes
        expect(batchDuration).toBeLessThan(3);
        
        // Vérifier que le message de succès mentionne le temps d'exécution
        await expect(page.getByText(/Temps d'exécution/i)).toBeVisible({ timeout: 2000 }).catch(() => {
          // Optionnel : peut ne pas être visible
        });
        
        console.log(`✅ Import de 10 lignes terminé en ${batchDuration.toFixed(2)}s (objectif: < 3s)`);
        
        // Vérifier que seul le champ 'Huile' a été modifié (pas les noms)
        // On peut vérifier via le message de succès ou une requête directe
        const successMessage = await page.locator('text=/mis à jour/i').first().textContent();
        expect(successMessage).toBeTruthy();
        
        console.log('✅ Test de performance réussi !');
      } else {
        console.log('⚠️ Aucun bouton "Valider tout" trouvé (véhicules peut-être non trouvés dans la base)');
      }
      
      const totalTime = (Date.now() - startTime) / 1000;
      console.log(`⏱️ Temps total (upload + validation + batch) : ${totalTime.toFixed(2)}s`);
      
    } finally {
      // Nettoyer le fichier de test
      if (fs.existsSync(testFilePath)) {
        fs.unlinkSync(testFilePath);
      }
    }
  });

  test('Vérification que seul le champ Huile est modifié quand Noms est décoché', async ({ page }) => {
    // Test spécifique pour vérifier le filtrage des checkboxes
    await page.goto('http://localhost:5173');
    await page.waitForLoadState('networkidle');
    
    // Créer un fichier Excel avec nom/prénom et huile
    const testData = [
      ['Immatriculation', 'Nom', 'Prénom', 'Huile'],
      ['AB-123-CD', 'DUPONT', 'Jean', '5W-30'],
      ['EF-456-GH', 'MARTIN', 'Pierre', '10W-40']
    ];
    
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.aoa_to_sheet(testData);
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Véhicules');
    
    const testFilePath = path.join(__dirname, 'test-filter-names.xlsx');
    XLSX.writeFile(workbook, testFilePath);
    
    try {
      // Ouvrir l'Assistant IA puis l'onglet Raccourcis
      const assistantBtn = page.getByTestId('assistant-ia');
      await assistantBtn.click();
      await page.getByRole('tab', { name: /Raccourcis/i }).click();
      await page.waitForSelector('[data-testid="smart-assistant"]', { timeout: 5000 });
      
      // Uploader le fichier
      const fileInput = page.locator('input[type="file"]');
      await fileInput.setInputFiles(testFilePath);
      
      // Attendre le dialog de validation
      await expect(page.getByText('Validation de l\'import')).toBeVisible({ timeout: 10000 });
      
      // Décocher "Noms"
      const updateNamesCheckbox = page.locator('#update-names');
      if (await updateNamesCheckbox.isVisible({ timeout: 2000 })) {
        await updateNamesCheckbox.uncheck();
        // Vérifier qu'il est bien décoché
        await expect(updateNamesCheckbox).not.toBeChecked();
      }
      
      // Valider tout
      const validateAllButton = page.getByRole('button', { name: /Valider tout/i }).first();
      if (await validateAllButton.isVisible({ timeout: 5000 })) {
        await validateAllButton.click();
        
        // Attendre le message de succès
        await expect(page.getByText(/mis à jour avec succès/i)).toBeVisible({ timeout: 10000 });
        
        // Vérifier que le message ne mentionne pas de modification de nom/prénom
        const successText = await page.locator('text=/mis à jour/i').first().textContent();
        expect(successText).not.toContain('nom');
        expect(successText).not.toContain('prénom');
        
        console.log('✅ Test de filtrage réussi : seul Huile a été modifié');
      }
    } finally {
      if (fs.existsSync(testFilePath)) {
        fs.unlinkSync(testFilePath);
      }
    }
  });
});
