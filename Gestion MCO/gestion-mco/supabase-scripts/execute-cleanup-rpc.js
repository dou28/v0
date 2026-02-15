// Script Node.js pour exécuter le SQL de création de la fonction RPC
// Utilise la clé de service Supabase pour exécuter le SQL directement

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Charger les variables d'environnement
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://pqfatdcrzmvqlolnmxkb.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_SERVICE_ROLE_KEY) {
  console.error('❌ SUPABASE_SERVICE_ROLE_KEY non trouvée dans .env');
  console.log('💡 Ajoutez SUPABASE_SERVICE_ROLE_KEY dans votre fichier .env');
  process.exit(1);
}

async function executeSQL() {
  try {
    // Créer un client avec la clé de service
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Lire le fichier SQL
    const sqlPath = path.join(__dirname, 'cleanup-test-data-rpc.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    console.log('🚀 Exécution du script SQL...');

    // Exécuter le SQL via l'API REST (rpc ne fonctionne pas pour CREATE FUNCTION)
    // On doit utiliser l'API PostgREST directement
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ sql }),
    });

    if (!response.ok) {
      // Si exec_sql n'existe pas, on doit utiliser une autre méthode
      console.log('⚠️ La fonction exec_sql n\'existe pas. Utilisez le dashboard Supabase pour exécuter le SQL.');
      console.log('📋 Instructions:');
      console.log('1. Allez sur https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new');
      console.log('2. Copiez le contenu de supabase-scripts/cleanup-test-data-rpc.sql');
      console.log('3. Collez dans l\'éditeur et cliquez sur "Run"');
      return;
    }

    const result = await response.json();
    console.log('✅ Fonction RPC créée avec succès!');
    console.log('📊 Résultat:', result);

  } catch (error) {
    console.error('❌ Erreur:', error.message);
    console.log('💡 Exécutez le SQL manuellement via le dashboard Supabase');
  }
}

executeSQL();
