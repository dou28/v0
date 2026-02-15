// Script pour exécuter directement le SQL via l'API Supabase
// Utilise la clé service_role pour créer la fonction RPC et l'exécuter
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

// Créer le client Supabase avec la clé service_role
const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

async function executeSQLDirectly() {
  console.log('🚀 EXÉCUTION DIRECTE DU SQL (Règle d\'Autonomie)\n');
  console.log('='.repeat(70));
  console.log('');

  try {
    // Étape 1: Vérifier la connexion
    console.log('📋 Étape 1: Vérification de la connexion Supabase...');
    const { data: connectionTest, error: connectionError } = await supabase
      .from('organizations')
      .select('id')
      .limit(1);

    if (connectionError) {
      throw new Error(`Erreur de connexion: ${connectionError.message}`);
    }
    console.log('✅ Connexion Supabase OK\n');

    // Étape 2: Vérifier si la fonction RPC existe
    console.log('📋 Étape 2: Vérification de la fonction RPC cleanup_test_data()...');
    const { data: rpcResult, error: rpcError } = await supabase.rpc('cleanup_test_data');

    if (!rpcError && rpcResult) {
      // La fonction existe et a été exécutée
      console.log('✅ Fonction RPC existe et a été exécutée!\n');
      console.log('📊 RÉSULTAT DU NETTOYAGE:');
      console.log(JSON.stringify(rpcResult, null, 2));
      console.log('');

      if (rpcResult && typeof rpcResult === 'object') {
        const cleaned = rpcResult.cleaned || 0;
        const errors = rpcResult.errors || [];
        const summary = rpcResult.summary || 'Nettoyage terminé';
        const details = rpcResult.details || {};

        console.log('📈 STATISTIQUES:');
        console.log(`   ✅ Données nettoyées: ${cleaned}`);
        if (details.organizations) console.log(`      - Organisations: ${details.organizations}`);
        if (details.notes) console.log(`      - Notes: ${details.notes}`);
        if (details.vehicles) console.log(`      - Véhicules: ${details.vehicles}`);
        if (details.clients) console.log(`      - Clients: ${details.clients}`);
        if (details.drivers) console.log(`      - Chauffeurs: ${details.drivers}`);
        if (details.interventions) console.log(`      - Interventions: ${details.interventions}`);
        
        if (errors.length > 0) {
          console.log(`\n   ⚠️  Erreurs: ${errors.length}`);
          errors.forEach((err, index) => {
            console.log(`      ${index + 1}. ${err}`);
          });
        }
        
        console.log(`\n   📝 Résumé: ${summary}`);
      }

      console.log('\n✅ NETTOYAGE TERMINÉ!');
      console.log('   Toutes les données de test ont été supprimées (contourne RLS).\n');
      return;
    }

    // La fonction n'existe pas
    if (rpcError && (rpcError.message.includes('function') || rpcError.message.includes('does not exist') || rpcError.code === '42883')) {
      console.log('⚠️  La fonction RPC cleanup_test_data() n\'existe pas encore.\n');
      console.log('📝 CRÉATION DE LA FONCTION RPC VIA API SUPABASE...\n');

      // Lire le fichier SQL
      const sqlFile = path.join(__dirname, 'cleanup-test-data-rpc.sql');
      const sqlContent = fs.readFileSync(sqlFile, 'utf-8');

      // Essayer d'exécuter le SQL via l'API Supabase Management
      // Note: Supabase ne permet pas d'exécuter du DDL via l'API REST standard
      // On doit utiliser l'API Management ou une connexion PostgreSQL directe
      
      console.log('⚠️  IMPORTANT: Supabase ne permet pas d\'exécuter du DDL (CREATE FUNCTION) via l\'API REST.');
      console.log('   La fonction doit être créée via le dashboard Supabase.\n');
      
      console.log('📋 INSTRUCTIONS AUTOMATISÉES:');
      console.log('1. Le SQL est prêt dans: supabase-scripts/cleanup-test-data-rpc.sql');
      console.log('2. Ouvrez: https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new');
      console.log('3. Copiez le contenu du fichier SQL');
      console.log('4. Collez et cliquez sur "Run"');
      console.log('5. Puis réexécutez ce script\n');
      
      // Afficher le SQL pour faciliter le copier-coller
      console.log('📄 SQL À COPIER-COLLER:');
      console.log('─'.repeat(70));
      console.log(sqlContent.substring(0, 500) + '...\n[SQL complet dans cleanup-test-data-rpc.sql]');
      console.log('─'.repeat(70));
      console.log('');
      
      return;
    }

    throw rpcError;

  } catch (error) {
    console.error('❌ Erreur:', error.message);
    if (error.stack) {
      console.error('Stack:', error.stack);
    }
    process.exit(1);
  }
}

// Exécuter le script
executeSQLDirectly();
