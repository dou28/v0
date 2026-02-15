// Script TypeScript pour exécuter le SQL directement via l'API Supabase
// Utilise la clé service_role pour contourner RLS et exécuter le SQL
// Conforme à la règle Autonomie-Supabase-Expert

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

// Lire les variables d'environnement
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://pqfatdcrzmvqlolnmxkb.supabase.co';
const serviceRoleKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBxZmF0ZGNyem12cWxvbG5teGtiIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NzM3MzY5NywiZXhwIjoyMDgyOTQ5Njk3fQ.ozJ3BGXHHn-Wuj9FomdF6vVdg08zytn3F03qWTsXS-8';

// Créer le client Supabase avec la clé service_role
const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

async function executeSQL() {
  console.log('🚀 Exécution du SQL via API Supabase...\n');

  try {
    // Étape 1: Créer la fonction RPC si elle n'existe pas
    console.log('📋 Étape 1: Vérification de la fonction RPC...');
    
    // Lire le fichier SQL de la fonction RPC
    const rpcSqlPath = path.join(__dirname, 'create-debug-connection-rpc.sql');
    const rpcSql = fs.readFileSync(rpcSqlPath, 'utf-8');
    
    // Note: On ne peut pas exécuter du DDL via l'API REST
    // On doit d'abord créer la fonction RPC via le dashboard, puis l'appeler
    
    // Étape 2: Appeler la fonction RPC (si elle existe)
    console.log('📋 Étape 2: Appel de la fonction RPC create_debug_connection_table()...');
    
    const { data, error } = await supabase.rpc('create_debug_connection_table');
    
    if (error) {
      if (error.message.includes('function') && error.message.includes('does not exist')) {
        console.log('⚠️  La fonction RPC n\'existe pas encore.');
        console.log('\n📝 INSTRUCTIONS:');
        console.log('1. Exécutez d\'abord: supabase-scripts/create-debug-connection-rpc.sql');
        console.log('2. Puis réexécutez ce script');
        return;
      }
      throw error;
    }
    
    console.log('✅ Fonction RPC exécutée avec succès!');
    console.log('📊 Résultat:', JSON.stringify(data, null, 2));
    
    // Étape 3: Vérifier que la table existe
    console.log('\n📋 Étape 3: Vérification de la table debug_connection...');
    
    const { data: tableData, error: tableError } = await supabase
      .from('debug_connection')
      .select('*')
      .limit(5);
    
    if (tableError) {
      throw tableError;
    }
    
    console.log('✅ Table debug_connection accessible!');
    console.log('📊 Données:', JSON.stringify(tableData, null, 2));
    
    console.log('\n✅ SUCCÈS COMPLET! La table debug_connection a été créée et est accessible.');
    
  } catch (error) {
    console.error('❌ Erreur:', error);
    process.exit(1);
  }
}

// Exécuter le script
executeSQL();
