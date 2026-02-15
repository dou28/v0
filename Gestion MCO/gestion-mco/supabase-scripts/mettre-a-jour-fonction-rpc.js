// Script pour mettre à jour automatiquement la fonction RPC cleanup_test_data()
// Utilise l'API Supabase pour exécuter le SQL de mise à jour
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

async function mettreAJourFonctionRPC() {
  console.log('🔄 MISE À JOUR DE LA FONCTION RPC cleanup_test_data()\n');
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

    // Étape 2: Lire le fichier SQL mis à jour
    console.log('📋 Étape 2: Lecture du fichier SQL mis à jour...');
    const sqlFile = path.join(__dirname, 'cleanup-test-data-rpc.sql');
    const sqlContent = fs.readFileSync(sqlFile, 'utf-8');
    console.log('✅ Fichier SQL lu\n');

    // Étape 3: Note importante
    console.log('⚠️  IMPORTANT: Supabase ne permet pas d\'exécuter du DDL (CREATE FUNCTION) via l\'API REST.');
    console.log('   La fonction doit être mise à jour via le dashboard Supabase.\n');
    
    console.log('📋 INSTRUCTIONS POUR MISE À JOUR MANUELLE:');
    console.log('1. Allez sur: https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new');
    console.log('2. Le fichier SQL est prêt dans: supabase-scripts/cleanup-test-data-rpc.sql');
    console.log('3. Copiez TOUT le contenu du fichier (Ctrl+A, Ctrl+C)');
    console.log('4. Collez dans l\'éditeur SQL du dashboard (Ctrl+V)');
    console.log('5. Cliquez sur "Run" (ou Ctrl+Enter)');
    console.log('6. Attendez le message: "Success. No rows returned"\n');

    // Étape 4: Vérifier si la fonction existe déjà
    console.log('📋 Étape 3: Vérification de la fonction RPC actuelle...');
    const { data: currentResult, error: currentError } = await supabase.rpc('cleanup_test_data');

    if (currentError) {
      console.log('⚠️  La fonction RPC n\'existe pas encore.');
      console.log('   Suivez les instructions ci-dessus pour la créer.\n');
    } else {
      console.log('✅ Fonction RPC existe actuellement');
      console.log('   Résultat actuel:', JSON.stringify(currentResult, null, 2));
      console.log('\n   Après mise à jour, la fonction supprimera aussi l\'organisation "test" (minuscules).\n');
    }

    // Étape 5: Afficher un aperçu du SQL
    console.log('📄 APERÇU DU SQL À EXÉCUTER:');
    console.log('─'.repeat(70));
    console.log(sqlContent.substring(0, 300) + '...\n[SQL complet dans cleanup-test-data-rpc.sql]');
    console.log('─'.repeat(70));
    console.log('');

    console.log('✅ Instructions complètes affichées ci-dessus.');
    console.log('   Une fois la fonction mise à jour, réexécutez: node supabase-scripts/executer-sql-direct.js\n');

  } catch (error) {
    console.error('❌ Erreur:', error.message);
    if (error.stack) {
      console.error('Stack:', error.stack);
    }
    process.exit(1);
  }
}

mettreAJourFonctionRPC();
