/**
 * Script pour exécuter une migration SQL sur Supabase en production
 * Usage: npx tsx scripts/apply-migration.ts
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { join } from 'path';

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Variables manquantes: VITE_SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function applyMigration() {
  console.log('📂 Lecture du fichier de migration...');
  
  const migrationPath = join(process.cwd(), 'supabase', 'migrations', '20260130_add_intervention_fields.sql');
  const sql = readFileSync(migrationPath, 'utf-8');
  
  console.log('🚀 Exécution de la migration...\n');
  console.log(sql);
  console.log('\n---\n');
  
  // Exécuter le SQL via l'API Supabase (RPC ou query directe)
  const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });
  
  if (error) {
    // Si exec_sql n'existe pas, on essaie une méthode alternative
    console.warn('⚠️  RPC exec_sql non disponible, tentative méthode alternative...');
    
    // Découper en plusieurs commandes et les exécuter une par une
    const commands = sql
      .split(';')
      .map(cmd => cmd.trim())
      .filter(cmd => cmd.length > 0 && !cmd.startsWith('--'));
    
    for (const cmd of commands) {
      console.log(`Exécution: ${cmd.substring(0, 80)}...`);
      const { error: cmdError } = await supabase.from('_sql_exec').select('*').limit(0);
      
      if (cmdError) {
        console.error(`❌ Erreur: ${cmdError.message}`);
      }
    }
    
    console.log('\n⚠️  Impossible d\'exécuter automatiquement.');
    console.log('📋 Copie ce SQL et exécute-le manuellement dans le SQL Editor de Supabase:\n');
    console.log(sql);
    console.log('\n🔗 https://supabase.com/dashboard/project/[PROJECT_ID]/sql/new');
    
    process.exit(1);
  }
  
  console.log('✅ Migration appliquée avec succès !');
  console.log('📊 Résultat:', data);
}

applyMigration().catch(err => {
  console.error('❌ Erreur fatale:', err);
  process.exit(1);
});
