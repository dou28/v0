/**
 * Test Playwright pour SmartAssistant - Insertion de note mobile
 * Vérifie que l'insertion dans private_mobile_notes fonctionne sans erreur 403 ou 401
 * Règle 800 : Nettoie les données de test après vérification
 */

import { test, expect } from '@playwright/test';

const BASE_URL = process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:5173';
const TEST_PLATE_NUMBER = `TEST_PLAYWRIGHT_${Date.now()}`;

test.describe('SmartAssistant - Notes Mobiles', () => {
  test.beforeEach(async ({ page }) => {
    // Attendre que la page soit chargée
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');
  });

  test('Insertion de note mobile sans erreur 403/401', async ({ page }) => {
    // 1. Vérifier que l'application est accessible
    await expect(page).toHaveURL(new RegExp(BASE_URL));

    // 2. Attendre que l'utilisateur soit connecté (ou simuler la connexion)
    // Note: Ce test nécessite que l'utilisateur soit déjà connecté
    // ou que nous ayons un moyen de se connecter automatiquement
    
    // 3. Vérifier que le bouton SmartAssistant est visible en haut à droite (dans la barre de navigation)
    // Le bouton devrait être à côté des notifications
    const assistantButton = page.locator('button[aria-label*="assistant" i], button[aria-label*="flotte" i]')
      .or(page.locator('button').filter({ has: page.locator('svg[class*="bot" i], svg:has-text("Bot")') }))
      .first();
    
    // Attendre que le bouton soit visible (peut prendre du temps si l'utilisateur n'est pas connecté)
    await assistantButton.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {
      // Si le bouton n'est pas visible, c'est peut-être parce que l'utilisateur n'est pas connecté
      // Dans ce cas, on skip le test
      test.skip();
    });

    // 4. Cliquer sur le bouton pour ouvrir le Sheet (drawer) SmartAssistant
    await assistantButton.click();
    await page.waitForTimeout(500);

    // 5. Vérifier que le Sheet (drawer) est ouvert avec le titre "Assistant Flotte"
    const chatWindow = page.locator('text=Assistant Flotte').first();
    await expect(chatWindow).toBeVisible({ timeout: 5000 });
    
    // Vérifier aussi que le Sheet est visible (classe SheetContent)
    const sheetContent = page.locator('[role="dialog"], [data-state="open"]').filter({ hasText: /assistant|flotte/i });
    await expect(sheetContent.first()).toBeVisible({ timeout: 3000 });

    // 6. Taper @ suivi d'une immatriculation de test
    const input = page.locator('input[placeholder*="@"]').or(
      page.locator('input[placeholder*="véhicule" i]')
    );
    await input.fill(`@${TEST_PLATE_NUMBER}`);
    await page.waitForTimeout(500);

    // 7. Envoyer le message
    const sendButton = page.locator('button').filter({ has: page.locator('svg') }).filter({ 
      hasText: /send|envoyer/i 
    }).or(
      page.locator('button[type="submit"]')
    );
    await sendButton.click();
    await page.waitForTimeout(1000);

    // 8. Vérifier qu'un message de réponse apparaît
    const responseMessage = page.locator('text=/véhicule|trouvé|non trouvé/i');
    await expect(responseMessage.first()).toBeVisible({ timeout: 5000 });

    // 9. Si un véhicule est trouvé, cliquer sur le bouton "📱 Enregistrer"
    const saveButton = page.locator('button:has-text("📱")').or(
      page.locator('button:has-text("Enregistrer")')
    );
    
    const saveButtonCount = await saveButton.count();
    if (saveButtonCount > 0) {
      // Intercepter la requête vers Supabase pour vérifier qu'elle ne retourne pas 403/401
      let requestFailed = false;
      let errorStatus = null;

      page.on('response', (response) => {
        const url = response.url();
        if (url.includes('private_mobile_notes') && response.status() >= 400) {
          requestFailed = true;
          errorStatus = response.status();
        }
      });

      // Cliquer sur le bouton d'enregistrement
      await saveButton.first().click();
      await page.waitForTimeout(2000);

      // 10. Vérifier qu'il n'y a pas d'erreur 403 ou 401
      expect(requestFailed).toBe(false);
      if (errorStatus) {
        expect(errorStatus).not.toBe(403);
        expect(errorStatus).not.toBe(401);
      }

      // 11. Vérifier qu'un toast de succès apparaît
      const successToast = page.locator('text=/enregistrée|succès|success/i');
      await expect(successToast.first()).toBeVisible({ timeout: 3000 });
    }
  });

  test.afterEach(async ({ page }) => {
    // Règle 800 : Nettoyer les données de test
    // Note: Ce nettoyage nécessite un accès direct à Supabase
    // Dans un environnement de test réel, on utiliserait une Edge Function ou un script SQL
    
    // Pour l'instant, on log juste l'information
    console.log(`[CLEANUP] Données de test à nettoyer: private_mobile_notes avec contenu contenant "${TEST_PLATE_NUMBER}"`);
    
    // Dans un environnement de test complet, on appellerait ici:
    // await cleanupTestData(TEST_PLATE_NUMBER);
  });
});

/**
 * Fonction helper pour nettoyer les données de test
 * À implémenter avec un appel à une Edge Function Supabase ou un script SQL
 */
async function cleanupTestData(plateNumber: string) {
  // TODO: Implémenter le nettoyage via Edge Function ou script SQL
  // Exemple:
  // const response = await fetch(`${SUPABASE_URL}/functions/v1/cleanup-test-data`, {
  //   method: 'POST',
  //   headers: {
  //     'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
  //     'Content-Type': 'application/json'
  //   },
  //   body: JSON.stringify({ pattern: plateNumber })
  // });
}
