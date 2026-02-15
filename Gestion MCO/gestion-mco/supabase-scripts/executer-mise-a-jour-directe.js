// Script pour exécuter directement la mise à jour de la fonction RPC
// Tente d'utiliser l'API Supabase Management pour exécuter le DDL
// Conforme à la règle Autonomie-Supabase-Expert

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://pqfatdcrzmvqlolnmxkb.supabase.co';
const serviceRoleKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!serviceRoleKey) {
  console.error('❌ Erreur: VITE_SUPABASE_SERVICE_ROLE_KEY non définie dans .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

async function executerMiseAJourDirecte() {
  console.log('🚀 MISE À JOUR DIRECTE DE LA FONCTION RPC\n');
  console.log('='.repeat(70));
  console.log('');

  try {
    // Lire le fichier SQL
    const sqlFile = path.join(__dirname, 'cleanup-test-data-rpc.sql');
    const sqlContent = fs.readFileSync(sqlFile, 'utf-8');

    console.log('📋 Tentative d\'exécution du SQL via API Supabase...\n');

    // Méthode 1: Utiliser l'API Supabase Management (si disponible)
    // Note: Cette API nécessite des permissions spéciales
    const projectId = supabaseUrl.match(/https:\/\/([^.]+)\.supabase\.co/)?.[1];
    
    if (projectId) {
      try {
        // Essayer d'utiliser l'API Management pour exécuter le SQL
        const managementUrl = `https://api.supabase.com/v1/projects/${projectId}/database/query`;
        
        const response = await fetch(managementUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${serviceRoleKey}`,
            'apikey': serviceRoleKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            query: sqlContent,
          }),
        });

        if (response.ok) {
          const result = await response.json();
          console.log('✅ Fonction RPC mise à jour avec succès via API Management!');
          console.log('📊 Résultat:', JSON.stringify(result, null, 2));
          console.log('');

          // Exécuter la fonction mise à jour
          console.log('📋 Exécution de la fonction mise à jour...');
          const { data: cleanupResult, error: cleanupError } = await supabase.rpc('cleanup_test_data');

          if (cleanupError) {
            throw cleanupError;
          }

          console.log('✅ Fonction exécutée avec succès!');
          console.log('📊 Résultat du nettoyage:', JSON.stringify(cleanupResult, null, 2));
          console.log('');

          if (cleanupResult && typeof cleanupResult === 'object') {
            const cleaned = cleanupResult.cleaned || 0;
            console.log(`✅ ${cleaned} donnée(s) de test supprimée(s)\n`);
          }

          return;
        } else {
          const errorText = await response.text();
          console.log('⚠️  API Management non disponible ou permissions insuffisantes');
          console.log(`   Erreur: ${response.status} - ${errorText.substring(0, 200)}\n`);
        }
      } catch (apiError) {
        console.log('⚠️  Erreur lors de l\'appel à l\'API Management:', apiError.message);
        console.log('');
      }
    }

    // Méthode 2: Instructions manuelles (fallback)
    console.log('📋 MÉTHODE ALTERNATIVE: Mise à jour manuelle requise\n');
    console.log('Supabase ne permet pas d\'exécuter du DDL (CREATE FUNCTION) via l\'API REST standard.');
    console.log('Vous devez mettre à jour la fonction via le dashboard Supabase.\n');
    
    console.log('📝 INSTRUCTIONS:');
    console.log('1. Ouvrez: https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new');
    console.log('2. Ouvrez le fichier: supabase-scripts/cleanup-test-data-rpc.sql');
    console.log('3. Copiez TOUT le contenu (Ctrl+A, Ctrl+C)');
    console.log('4. Collez dans l\'éditeur SQL du dashboard (Ctrl+V)');
    console.log('5. Cliquez sur "Run" (ou Ctrl+Enter)');
    console.log('6. Attendez: "Success. No rows returned"\n');

    console.log('💡 ASTUCE: Le fichier SQL est déjà mis à jour avec le pattern pour "test" (minuscules).');
    console.log('   Une fois la fonction mise à jour, elle supprimera aussi l\'organisation "test".\n');

  } catch (error) {
    console.error('❌ Erreur:', error.message);
    if (error.stack) {
      console.error('Stack:', error.stack);
    }
    process.exit(1);
  }
}

executerMiseAJourDirecte();
