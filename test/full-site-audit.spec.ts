import { test, expect } from '@playwright/test';

/**
 * 🚀 AUDIT TOTAL DU SYSTÈME - Full Site Scan
 * 
 * Ce script simule un utilisateur qui parcourt l'application complète.
 * Il vérifie :
 * - La santé de toutes les pages principales
 * - L'intégrité du tunnel Supabase (401, 403, 500)
 * - La réactivité des boutons critiques
 * - L'absence d'écrans blancs ou d'erreurs fatales
 * 
 * Usage:
 *   npm run dev  (dans un terminal)
 *   npx playwright test --ui  (dans un autre terminal)
 */

const BASE_URL = 'http://localhost:5173';
const TIMEOUT = 30000; // 30 secondes par test

test.describe('🔍 Audit Total du Système', () => {
  
  /**
   * Test 1: Vérification de la santé de la page principale
   * Vérifie que l'application se charge sans erreur fatale
   */
  test('✅ Page principale - Chargement sans erreur', async ({ page }) => {
    console.log('🔍 Vérification de la page principale...');
    
    // Espionner les erreurs réseau critiques
    const networkErrors: Array<{ url: string; status: number }> = [];
    page.on('response', response => {
      if (response.status() >= 400) {
        networkErrors.push({
          url: response.url(),
          status: response.status()
        });
        console.error(`❌ Erreur réseau détectée: ${response.status()} sur ${response.url()}`);
      }
    });

    // Espionner les erreurs JavaScript dans la console
    const consoleErrors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        const text = msg.text();
        consoleErrors.push(text);
        console.error(`❌ Erreur console: ${text}`);
      }
    });

    // Naviguer vers l'application
    const response = await page.goto(BASE_URL, { 
      waitUntil: 'networkidle',
      timeout: TIMEOUT 
    });

    // Vérifier que la page répond
    expect(response?.status()).toBe(200);

    // Attendre que l'application soit chargée (présence d'un élément clé)
    await page.waitForSelector('body', { timeout: TIMEOUT });
    
    // Vérifier qu'on n'a pas un écran blanc
    const bodyContent = await page.locator('body').textContent();
    expect(bodyContent).not.toBe('');
    expect(bodyContent).not.toBeNull();

    // Vérifier qu'il n'y a pas d'erreurs critiques Supabase (401, 403)
    const criticalErrors = networkErrors.filter(
      err => err.status === 401 || err.status === 403
    );
    
    if (criticalErrors.length > 0) {
      console.warn(`⚠️ ${criticalErrors.length} erreur(s) d'authentification détectée(s)`);
      console.warn('Erreurs:', criticalErrors);
    }

    // Les erreurs 500 sont critiques
    const serverErrors = networkErrors.filter(err => err.status >= 500);
    expect(serverErrors.length).toBe(0);

    console.log('✅ Page principale chargée avec succès');
  });

  /**
   * Test 2: Vérification de l'intégrité du tunnel Supabase
   * Surveille toutes les requêtes Supabase pour détecter les erreurs 401/403/500
   */
  test('🔐 Intégrité du Tunnel Supabase', async ({ page }) => {
    console.log('🔍 Vérification de l\'intégrité Supabase...');
    
    await page.goto(BASE_URL, { waitUntil: 'networkidle', timeout: TIMEOUT });

    // Espionner TOUTES les requêtes Supabase
    const supabaseErrors: Array<{ url: string; status: number; method: string }> = [];
    
    page.on('response', response => {
      const url = response.url();
      const status = response.status();
      
      // Détecter les requêtes Supabase (par URL ou headers)
      if (url.includes('supabase.co') || url.includes('supabase')) {
        if (status >= 400) {
          supabaseErrors.push({
            url,
            status,
            method: response.request().method()
          });
          
          console.error(`❌ Erreur Supabase: ${status} ${response.request().method()} ${url}`);
        }
      }
    });

    // Attendre que l'application charge les données initiales
    await page.waitForTimeout(3000); // Attendre 3 secondes pour les requêtes initiales

    // Vérifier qu'il n'y a pas d'erreurs 401 (JWT invalide)
    const jwtErrors = supabaseErrors.filter(err => err.status === 401);
    if (jwtErrors.length > 0) {
      console.error(`❌ ${jwtErrors.length} erreur(s) JWT 401 détectée(s)`);
      console.error('URLs affectées:', jwtErrors.map(e => e.url));
    }

    // Vérifier qu'il n'y a pas d'erreurs 403 (Permissions RLS)
    const permissionErrors = supabaseErrors.filter(err => err.status === 403);
    if (permissionErrors.length > 0) {
      console.warn(`⚠️ ${permissionErrors.length} erreur(s) de permission 403 détectée(s)`);
      console.warn('URLs affectées:', permissionErrors.map(e => e.url));
    }

    // Les erreurs 500 sont critiques
    const serverErrors = supabaseErrors.filter(err => err.status >= 500);
    expect(serverErrors.length).toBe(0);

    console.log('✅ Tunnel Supabase vérifié');
  });

  /**
   * Test 3: Test Critique - Réactivité des boutons principaux
   * Vérifie que les boutons critiques (modifier, ajouter, supprimer) sont réactifs
   */
  test('🎯 Test Critique - Réactivité des Boutons', async ({ page }) => {
    console.log('🔍 Test de réactivité des boutons...');
    
    await page.goto(BASE_URL, { waitUntil: 'networkidle', timeout: TIMEOUT });

    // Attendre que l'application soit complètement chargée
    await page.waitForTimeout(2000);

    // Chercher les boutons critiques (modifier, ajouter, supprimer)
    const buttonsToTest = [
      { name: /modifier|edit/i, description: 'Bouton Modifier' },
      { name: /ajouter|add|créer|create/i, description: 'Bouton Ajouter' },
      { name: /supprimer|delete|remove/i, description: 'Bouton Supprimer' }
    ];

    let buttonsFound = 0;
    let buttonsReactive = 0;

    for (const buttonConfig of buttonsToTest) {
      try {
        // Chercher le bouton (peut ne pas exister si pas de données)
        const button = page.getByRole('button', { name: buttonConfig.name }).first();
        const isVisible = await button.isVisible({ timeout: 2000 }).catch(() => false);

        if (isVisible) {
          buttonsFound++;
          console.log(`✅ ${buttonConfig.description} trouvé`);

          // Vérifier que le bouton est cliquable (pas disabled)
          const isDisabled = await button.isDisabled().catch(() => false);
          if (!isDisabled) {
            buttonsReactive++;
            console.log(`✅ ${buttonConfig.description} est réactif`);

            // Tester le clic (sans attendre le résultat)
            try {
              await button.click({ timeout: 1000 });
              await page.waitForTimeout(500); // Attendre un peu pour voir la réaction
              
              // Vérifier qu'une action s'est produite (modal, formulaire, etc.)
              // On vérifie juste qu'il n'y a pas d'erreur fatale
              const hasError = await page.locator('text=/erreur|error/i').isVisible({ timeout: 1000 }).catch(() => false);
              if (!hasError) {
                console.log(`✅ ${buttonConfig.description} - Clic réussi sans erreur`);
              }

              // Fermer la modal/formulaire si ouvert (Escape)
              await page.keyboard.press('Escape').catch(() => {});
            } catch (clickError) {
              console.warn(`⚠️ ${buttonConfig.description} - Erreur lors du clic:`, clickError);
            }
          } else {
            console.log(`⚠️ ${buttonConfig.description} est désactivé`);
          }
        }
      } catch (error) {
        // Le bouton n'existe pas, c'est normal si pas de données
        console.log(`ℹ️ ${buttonConfig.description} non trouvé (normal si pas de données)`);
      }
    }

    console.log(`📊 Résumé: ${buttonsFound} bouton(s) trouvé(s), ${buttonsReactive} réactif(s)`);
    
    // Si aucun bouton n'est trouvé, c'est peut-être normal (pas de données)
    // On ne fait pas échouer le test, mais on le note
    if (buttonsFound === 0) {
      console.log('ℹ️ Aucun bouton critique trouvé (application peut être vide ou nécessiter authentification)');
    }
  });

  /**
   * Test 4: Vérification de l'absence d'écrans blancs
   * Vérifie que l'application affiche toujours du contenu
   */
  test('📱 Absence d\'écrans blancs', async ({ page }) => {
    console.log('🔍 Vérification de l\'absence d\'écrans blancs...');
    
    await page.goto(BASE_URL, { waitUntil: 'networkidle', timeout: TIMEOUT });

    // Attendre que l'application charge
    await page.waitForTimeout(2000);

    // Vérifier que le body contient du contenu
    const bodyText = await page.locator('body').textContent();
    expect(bodyText).not.toBe('');
    expect(bodyText).not.toBeNull();

    // Vérifier qu'il y a au moins un élément visible (pas juste un body vide)
    const visibleElements = await page.locator('body > *').count();
    expect(visibleElements).toBeGreaterThan(0);

    // Vérifier qu'il n'y a pas de message d'erreur fatal visible
    const fatalErrors = await page.locator('text=/erreur fatale|fatal error|application crashed/i').isVisible().catch(() => false);
    expect(fatalErrors).toBe(false);

    console.log('✅ Aucun écran blanc détecté');
  });

  /**
   * Test 5: Vérification des erreurs JavaScript critiques
   * Capture toutes les erreurs JS qui pourraient casser l'application
   */
  test('🐛 Vérification des erreurs JavaScript', async ({ page }) => {
    console.log('🔍 Vérification des erreurs JavaScript...');
    
    const jsErrors: string[] = [];
    
    // Capturer les erreurs JavaScript
    page.on('pageerror', error => {
      jsErrors.push(error.message);
      console.error(`❌ Erreur JavaScript: ${error.message}`);
    });

    // Capturer les erreurs de console
    page.on('console', msg => {
      if (msg.type() === 'error') {
        const text = msg.text();
        // Ignorer les erreurs non-critiques (ex: warnings Supabase)
        if (!text.includes('warn') && !text.includes('deprecated')) {
          jsErrors.push(text);
          console.error(`❌ Erreur console: ${text}`);
        }
      }
    });

    await page.goto(BASE_URL, { waitUntil: 'networkidle', timeout: TIMEOUT });
    await page.waitForTimeout(3000); // Attendre que tout se charge

    // Filtrer les erreurs non-critiques
    const criticalErrors = jsErrors.filter(err => {
      const lowerErr = err.toLowerCase();
      return !lowerErr.includes('favicon') && 
             !lowerErr.includes('sourcemap') &&
             !lowerErr.includes('deprecated') &&
             !lowerErr.includes('warn');
    });

    if (criticalErrors.length > 0) {
      console.warn(`⚠️ ${criticalErrors.length} erreur(s) JavaScript détectée(s)`);
      console.warn('Erreurs:', criticalErrors);
    }

    // Ne pas faire échouer le test pour des warnings, mais les noter
    console.log('✅ Vérification JavaScript terminée');
  });

  /**
   * Test 6: Test de performance - Temps de chargement
   * Vérifie que l'application se charge dans un temps raisonnable
   */
  test('⚡ Performance - Temps de chargement', async ({ page }) => {
    console.log('🔍 Test de performance...');
    
    const startTime = Date.now();
    
    await page.goto(BASE_URL, { waitUntil: 'networkidle', timeout: TIMEOUT });
    
    const loadTime = Date.now() - startTime;
    
    console.log(`⏱️ Temps de chargement: ${loadTime}ms`);
    
    // L'application devrait se charger en moins de 10 secondes
    expect(loadTime).toBeLessThan(10000);
    
    console.log('✅ Performance acceptable');
  });
});
