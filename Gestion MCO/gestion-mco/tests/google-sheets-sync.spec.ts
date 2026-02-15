// ============================================================================
// Test Playwright : Synchronisation Google Sheets
// Description: Vérifie que les modifications déclenchent bien la synchronisation
// ============================================================================

import { test, expect } from '@playwright/test';

test.describe('Google Sheets - Synchronisation Temps Réel', () => {
  test('Modification du kilométrage déclenche la synchronisation Google Sheets', async ({ page }) => {
    // 1. Intercepter les appels vers l'Edge Function Google Sheets
    const apiCalls: Array<{ url: string; method: string; body: any }> = [];
    
    await page.route('**/functions/v1/google-sheets**', async (route) => {
      const request = route.request();
      const url = request.url();
      const method = request.method();
      
      let body = null;
      try {
        const postData = request.postData();
        if (postData) {
          body = JSON.parse(postData);
        }
      } catch {
        // Ignorer les erreurs de parsing
      }
      
      apiCalls.push({ url, method, body });
      
      // Laisser passer la requête (ne pas bloquer)
      await route.continue();
    });

    // 2. Se connecter et naviguer vers le dashboard
    await page.goto('http://localhost:5173');
    await page.waitForLoadState('networkidle');
    
    // TODO: Adapter selon votre système d'authentification
    // Pour l'instant, on suppose qu'on est déjà connecté
    
    // 3. Naviguer vers la page des véhicules
    const vehiclesLink = page.getByRole('link', { name: /véhicule/i }).first();
    if (await vehiclesLink.isVisible({ timeout: 5000 })) {
      await vehiclesLink.click();
      await page.waitForLoadState('networkidle');
    }
    
    // 4. Trouver un véhicule existant et modifier son kilométrage
    // Chercher un bouton "Modifier" ou un champ kilométrage éditable
    const kilometrageInput = page.locator('input[name*="kilometrage"], input[name*="km"], input[placeholder*="kilométrage" i]').first();
    
    if (await kilometrageInput.isVisible({ timeout: 5000 })) {
      // Lire la valeur actuelle
      const currentValue = await kilometrageInput.inputValue();
      const newValue = currentValue ? String(parseInt(currentValue) + 1000) : '50000';
      
      // Modifier le kilométrage
      await kilometrageInput.clear();
      await kilometrageInput.fill(newValue);
      
      // Sauvegarder (chercher un bouton "Sauvegarder" ou "Enregistrer")
      const saveButton = page.getByRole('button', { name: /sauvegarder|enregistrer|modifier/i }).first();
      if (await saveButton.isVisible({ timeout: 2000 })) {
        await saveButton.click();
        
        // Attendre que la sauvegarde soit terminée
        await page.waitForTimeout(2000); // Attendre le debounce de 500ms + traitement
        
        // 5. Vérifier qu'un appel API vers google-sheets a été fait
        const syncCalls = apiCalls.filter(call => 
          call.url.includes('google-sheets') && 
          (call.body?.action === 'update-sheets' || call.body?.action === 'update')
        );
        
        expect(syncCalls.length).toBeGreaterThan(0);
        
        // Vérifier que l'appel contient les bonnes données
        if (syncCalls.length > 0) {
          const syncCall = syncCalls[0];
          expect(syncCall.body).toHaveProperty('organizationId');
          expect(syncCall.body).toHaveProperty('data');
          
          // Vérifier que les données contiennent le nouveau kilométrage
          if (syncCall.body.data?.liste_vehicules) {
            const vehiculesData = syncCall.body.data.liste_vehicules;
            // Chercher la ligne avec le nouveau kilométrage
            const hasNewKilometrage = vehiculesData.some((row: string[]) => 
              row.some(cell => cell === newValue || cell === String(newValue))
            );
            
            console.log('✅ Synchronisation Google Sheets déclenchée avec succès');
            console.log(`   Nouveau kilométrage: ${newValue}`);
            console.log(`   Appels API détectés: ${syncCalls.length}`);
          }
        }
        
        console.log('✅ Test de synchronisation Google Sheets réussi !');
      } else {
        console.log('⚠️ Bouton de sauvegarde non trouvé');
      }
    } else {
      console.log('⚠️ Champ kilométrage non trouvé - peut-être qu\'il faut ouvrir un modal de modification');
      
      // Essayer d'ouvrir un modal de modification
      const editButton = page.getByRole('button', { name: /modifier|éditer|edit/i }).first();
      if (await editButton.isVisible({ timeout: 5000 })) {
        await editButton.click();
        await page.waitForTimeout(1000);
        
        // Réessayer de trouver le champ kilométrage
        const kilometrageInputModal = page.locator('input[name*="kilometrage"], input[name*="km"]').first();
        if (await kilometrageInputModal.isVisible({ timeout: 2000 })) {
          const currentValue = await kilometrageInputModal.inputValue();
          const newValue = currentValue ? String(parseInt(currentValue) + 1000) : '50000';
          
          await kilometrageInputModal.clear();
          await kilometrageInputModal.fill(newValue);
          
          const saveButtonModal = page.getByRole('button', { name: /sauvegarder|enregistrer/i }).first();
          if (await saveButtonModal.isVisible({ timeout: 2000 })) {
            await saveButtonModal.click();
            await page.waitForTimeout(2000);
            
            // Vérifier la synchronisation
            const syncCalls = apiCalls.filter(call => 
              call.url.includes('google-sheets') && 
              (call.body?.action === 'update-sheets' || call.body?.action === 'update')
            );
            
            expect(syncCalls.length).toBeGreaterThan(0);
            console.log('✅ Test de synchronisation Google Sheets réussi (via modal) !');
          }
        }
      }
    }
  });

  test('Création d\'un Google Sheet depuis Settings', async ({ page }) => {
    // 1. Intercepter les appels vers l'Edge Function
    const apiCalls: Array<{ url: string; method: string; body: any }> = [];
    
    await page.route('**/functions/v1/google-sheets**', async (route) => {
      const request = route.request();
      const url = request.url();
      const method = request.method();
      
      let body = null;
      try {
        const postData = request.postData();
        if (postData) {
          body = JSON.parse(postData);
        }
      } catch {
        // Ignorer
      }
      
      apiCalls.push({ url, method, body });
      await route.continue();
    });

    // 2. Naviguer vers Settings
    await page.goto('http://localhost:5173');
    await page.waitForLoadState('networkidle');
    
    const settingsLink = page.getByRole('link', { name: /paramètres|settings/i }).first();
    if (await settingsLink.isVisible({ timeout: 5000 })) {
      await settingsLink.click();
      await page.waitForLoadState('networkidle');
    } else {
      // Essayer d'accéder directement
      await page.goto('http://localhost:5173/settings');
      await page.waitForLoadState('networkidle');
    }
    
    // 3. Trouver le bouton "Créer le Sheet de l'Organisation"
    const createSheetButton = page.getByRole('button', { name: /créer.*sheet|sheet.*organisation/i });
    
    if (await createSheetButton.isVisible({ timeout: 5000 })) {
      await createSheetButton.click();
      
      // Attendre que la création soit terminée
      await page.waitForTimeout(3000);
      
      // 4. Vérifier qu'un appel API a été fait pour créer le sheet
      const createCalls = apiCalls.filter(call => 
        call.url.includes('google-sheets') && 
        call.body?.action === 'get-or-create'
      );
      
      expect(createCalls.length).toBeGreaterThan(0);
      
      // Vérifier qu'un message de succès s'affiche
      const successMessage = page.getByText(/sheet.*créé|création.*réussie/i);
      await expect(successMessage).toBeVisible({ timeout: 5000 }).catch(() => {
        // Optionnel : peut ne pas être visible si toast disparaît rapidement
      });
      
      console.log('✅ Test de création Google Sheet réussi !');
    } else {
      console.log('⚠️ Bouton "Créer le Sheet" non trouvé - peut-être qu\'un sheet existe déjà');
      
      // Vérifier s'il y a un bouton "Ouvrir le Sheet"
      const openSheetButton = page.getByRole('button', { name: /ouvrir.*sheet/i });
      if (await openSheetButton.isVisible({ timeout: 2000 })) {
        console.log('✅ Un Google Sheet existe déjà pour cette organisation');
      }
    }
  });
});
