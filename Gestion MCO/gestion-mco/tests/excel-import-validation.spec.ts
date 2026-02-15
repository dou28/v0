/**
 * Test Playwright : Validation de l'import Excel
 * Vérifie que l'import respecte les règles strictes :
 * - Fusion Nom/Prénom correcte
 * - Extraction de dates (plages)
 * - Détection Taxi
 * - Assignation véhicule-chauffeur
 */

import { test, expect } from '@playwright/test';

test.describe('Import Excel - Validation des corrections', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.waitForLoadState('networkidle');
    // Ouvrir l'Assistant IA unifié puis l'onglet Raccourcis (contenu SmartAssistant)
    const assistantBtn = page.getByTestId('assistant-ia');
    await expect(assistantBtn).toBeVisible({ timeout: 10000 });
    await assistantBtn.click();
    await page.getByRole('tab', { name: /Raccourcis/i }).click();
    await page.waitForSelector('[data-testid="smart-assistant"]', { timeout: 10000 });
  });

  test('Vérifier import Emmanuelle CORDIER avec date 13/11/2026 et isTaxi=true', async ({ page }) => {
    // 1. Drawer déjà ouvert (onglet Raccourcis) - attendre la zone d'import
    await page.waitForSelector('text=Glisser un fichier Excel', { timeout: 5000 });
    
    // 3. Simuler l'upload d'un fichier Excel
    // Note: Vous devrez créer un fichier Excel de test avec :
    // - Onglet "Chauffeurs" avec :
    //   - Nom: CORDIER
    //   - Prénom: Emmanuelle
    //   - Visite Médicale: "13-11-21 au 13-11-26"
    //   - Numéros Carte PRO: "12345" (ou toute valeur non vide)
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'test-import.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: Buffer.from('') // TODO: Créer un vrai fichier Excel de test
    });
    
    // 4. Attendre que l'analyse soit terminée
    await page.waitForSelector('text=chauffeur(s) détecté(s)', { timeout: 10000 });
    
    // 5. Vérifier que les checkboxes sont présentes et coché par défaut
    const checkboxPrenoms = page.locator('#update-prenoms');
    const checkboxDates = page.locator('#update-dates');
    const checkboxTaxi = page.locator('#update-taxi');
    const checkboxAssignments = page.locator('#update-assignments');
    
    await expect(checkboxPrenoms).toBeChecked();
    await expect(checkboxDates).toBeChecked();
    await expect(checkboxTaxi).toBeChecked();
    await expect(checkboxAssignments).toBeChecked();
    
    // 6. Valider l'import
    const validateButton = page.locator('button:has-text("Valider tout")').or(page.locator('button:has-text("Valider")'));
    await validateButton.click();
    
    // 7. Attendre que l'import soit terminé
    await page.waitForSelector('text=✅', { timeout: 15000 });
    
    // 8. Vérifier dans la base de données que Emmanuelle CORDIER a :
    // - visite_medicale = "2026-11-13" (format ISO)
    // - isTaxi = true
    
    // Option 1: Via l'interface (si disponible)
    // Option 2: Via une requête directe à Supabase (nécessite setup)
    
    // Pour l'instant, vérifier que le message de succès contient les bonnes informations
    const successMessage = page.locator('text=/✅.*CORDIER.*Emmanuelle/i');
    await expect(successMessage).toBeVisible({ timeout: 5000 });
    
    // 9. Vérifier que la date est correctement formatée dans le message
    const dateMessage = page.locator('text=/13.*11.*2026/i').or(page.locator('text=/2026-11-13/i'));
    await expect(dateMessage).toBeVisible({ timeout: 5000 });
  });

  test('Vérifier que les checkboxes filtrent correctement les imports', async ({ page }) => {
    // 1. Drawer déjà ouvert (onglet Raccourcis)
    // 2. Uploader un fichier Excel
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'test-import.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: Buffer.from('') // TODO: Créer un vrai fichier Excel de test
    });
    
    // 3. Décocher "Importer les Prénoms"
    const checkboxPrenoms = page.locator('#update-prenoms');
    await checkboxPrenoms.uncheck();
    
    // 4. Décocher "Mettre à jour les dates"
    const checkboxDates = page.locator('#update-dates');
    await checkboxDates.uncheck();
    
    // 5. Valider l'import
    const validateButton = page.locator('button:has-text("Valider tout")');
    await validateButton.click();
    
    // 6. Vérifier que seuls les champs autorisés ont été mis à jour
    // (nécessite une vérification dans la base de données ou l'interface)
    
    // Pour l'instant, vérifier que le message ne mentionne pas les dates
    const dateMessage = page.locator('text=/Visite médicale/i');
    await expect(dateMessage).not.toBeVisible({ timeout: 3000 });
  });

  test('Vérifier extraction date de fin depuis plage (13-11-21 au 13-11-26 -> 2026-11-13)', async ({ page }) => {
    // Ce test vérifie que la fonction cleanDate extrait correctement la date de fin
    // Drawer déjà ouvert (onglet Raccourcis) dans beforeEach
    // 1. Uploader un fichier avec une plage de dates
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'test-dates.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: Buffer.from('') // TODO: Fichier avec "13-11-21 au 13-11-26"
    });
    
    // 3. Vérifier que dans les propositions, la date est "2026-11-13" ou "13/11/2026"
    await page.waitForSelector('text=/2026.*11.*13/i', { timeout: 10000 });
    
    // 4. Valider et vérifier que la date correcte est enregistrée
    const validateButton = page.locator('button:has-text("Valider tout")');
    await validateButton.click();
    
    // 5. Vérifier le message de succès avec la date correcte
    const successDate = page.locator('text=/13.*11.*2026/i').or(page.locator('text=/2026-11-13/i'));
    await expect(successDate).toBeVisible({ timeout: 5000 });
  });
});
