// Script pour exécuter immédiatement le nettoyage des données de test
// Utilise la fonction RPC cleanup_test_data() qui contourne RLS
// Conforme à la règle Autonomie-Supabase-Expert

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Lire les variables d'environnement depuis .env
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

async function executeCleanup() {
  console.log('🚀 NETTOYAGE DES DONNÉES DE TEST (Règle d\'Autonomie)\n');
  console.log('=' .repeat(70));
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

    if (rpcError) {
      if (rpcError.message.includes('function') && (rpcError.message.includes('does not exist') || rpcError.code === '42883')) {
        console.log('⚠️  La fonction RPC cleanup_test_data() n\'existe pas encore.');
        console.log('\n📝 CRÉATION DE LA FONCTION RPC...\n');
        
        // Lire le fichier SQL de la fonction RPC
        const rpcSqlPath = path.join(__dirname, 'cleanup-test-data-rpc.sql');
        const rpcSql = fs.readFileSync(rpcSqlPath, 'utf-8');
        
        console.log('⚠️  IMPORTANT: Supabase ne permet pas d\'exécuter du DDL (CREATE FUNCTION) via l\'API REST.');
        console.log('   Vous devez créer la fonction manuellement dans le dashboard.\n');
        console.log('📋 INSTRUCTIONS:');
        console.log('1. Allez sur: https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new');
        console.log('2. Copiez le contenu de: supabase-scripts/cleanup-test-data-rpc.sql');
        console.log('3. Collez dans l\'éditeur SQL et cliquez sur "Run"');
        console.log('4. Puis réexécutez ce script\n');
        
        return;
      }
      throw rpcError;
    }

    // La fonction existe et a été exécutée
    console.log('✅ Fonction RPC exécutée avec succès!\n');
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

  } catch (error) {
    console.error('❌ Erreur:', error.message);
    if (error.stack) {
      console.error('Stack:', error.stack);
    }
    process.exit(1);
  }
}

// Exécuter le script
executeCleanup();
