// Script Node.js pour exécuter le SQL directement via l'API Supabase
// Utilise la clé service_role pour contourner RLS
// Conforme à la règle Autonomie-Supabase-Expert

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env' });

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

async function executeSQL() {
  console.log('🚀 Exécution du SQL via API Supabase (Règle d\'Autonomie)...\n');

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

    // Étape 2: Appeler la fonction RPC pour créer la table
    console.log('📋 Étape 2: Appel de la fonction RPC create_debug_connection_table()...');
    const { data: rpcResult, error: rpcError } = await supabase.rpc('create_debug_connection_table');

    if (rpcError) {
      if (rpcError.message.includes('function') && rpcError.message.includes('does not exist')) {
        console.log('⚠️  La fonction RPC n\'existe pas encore.');
        console.log('\n📝 INSTRUCTIONS POUR CRÉER LA FONCTION RPC:');
        console.log('1. Allez sur: https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new');
        console.log('2. Copiez le contenu de: supabase-scripts/create-debug-connection-rpc.sql');
        console.log('3. Collez et cliquez sur "Run"');
        console.log('4. Puis réexécutez ce script\n');
        return;
      }
      throw rpcError;
    }

    console.log('✅ Fonction RPC exécutée avec succès!');
    console.log('📊 Résultat:', JSON.stringify(rpcResult, null, 2));
    console.log('');

    // Étape 3: Vérifier que la table existe et contient des données
    console.log('📋 Étape 3: Vérification de la table debug_connection...');
    const { data: tableData, error: tableError } = await supabase
      .from('debug_connection')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5);

    if (tableError) {
      throw tableError;
    }

    console.log('✅ Table debug_connection accessible!');
    console.log(`📊 ${tableData.length} ligne(s) trouvée(s):`);
    tableData.forEach((row, index) => {
      console.log(`   ${index + 1}. [${row.id.substring(0, 8)}...] ${row.status} (${new Date(row.created_at).toLocaleString('fr-FR')})`);
    });

    console.log('\n✅ SUCCÈS COMPLET!');
    console.log('   La table debug_connection a été créée et est accessible.');
    console.log('   Connexion Supabase vérifiée ✅\n');

  } catch (error) {
    console.error('❌ Erreur:', error.message);
    if (error.stack) {
      console.error('Stack:', error.stack);
    }
    process.exit(1);
  }
}

// Exécuter le script
executeSQL();
