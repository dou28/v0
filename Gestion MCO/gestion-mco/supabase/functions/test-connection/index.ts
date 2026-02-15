// Edge Function pour vérifier la connexion Supabase et créer la table debug_connection
// Utilise la clé service_role pour exécuter du SQL directement

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
};

const CREATE_TABLE_SQL = `
-- Créer la table debug_connection
CREATE TABLE IF NOT EXISTS debug_connection (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  status TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Activer RLS
ALTER TABLE debug_connection ENABLE ROW LEVEL SECURITY;

-- Créer une politique RLS permissive pour les tests
DROP POLICY IF EXISTS "Allow authenticated users to manage debug_connection" ON debug_connection;
CREATE POLICY "Allow authenticated users to manage debug_connection"
  ON debug_connection
  FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- Insérer une ligne de test
INSERT INTO debug_connection (status)
VALUES ('Table créée via Edge Function - Connexion Supabase OK')
ON CONFLICT DO NOTHING;
`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Variables d'environnement manquantes (SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY)",
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Créer un client Supabase avec la clé service_role
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Test 1: Vérifier la connexion en testant une requête simple
    const { data: connectionTest, error: connectionError } = await supabaseAdmin
      .from('organizations')
      .select('id')
      .limit(1);

    if (connectionError) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Erreur de connexion à Supabase",
          details: connectionError.message,
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Test 2: Vérifier si la table existe déjà
    const { data: tableCheck, error: tableCheckError } = await supabaseAdmin
      .from('debug_connection')
      .select('*')
      .limit(1);

    let tableExists = !tableCheckError;
    let tableCreated = false;

    // Test 3: Créer la table si elle n'existe pas
    // Note: Supabase ne permet pas d'exécuter du DDL via l'API REST
    // On doit utiliser une fonction RPC ou exécuter le SQL manuellement
    // Ici, on va simplement vérifier et retourner les instructions

    // Insérer une ligne de test si la table existe
    if (tableExists) {
      const { data: insertData, error: insertError } = await supabaseAdmin
        .from('debug_connection')
        .insert({ status: 'Connexion vérifiée via Edge Function - ' + new Date().toISOString() })
        .select();

      if (insertError) {
        return new Response(
          JSON.stringify({
            success: false,
            error: "Erreur lors de l'insertion dans debug_connection",
            details: insertError.message,
            connection: "OK",
            tableExists: true,
          }),
          {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      return new Response(
        JSON.stringify({
          success: true,
          message: "Connexion Supabase vérifiée et table debug_connection accessible",
          connection: "OK",
          tableExists: true,
          testInsert: insertData,
          instructions: "La table existe déjà. Une nouvelle ligne de test a été insérée.",
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    } else {
      // La table n'existe pas - fournir les instructions pour la créer
      return new Response(
        JSON.stringify({
          success: true,
          message: "Connexion Supabase vérifiée, mais la table debug_connection n'existe pas encore",
          connection: "OK",
          tableExists: false,
          instructions: {
            step1: "Exécutez le script SQL dans supabase-scripts/create-debug-connection-table.sql",
            step2: "Ou allez sur: https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new",
            step3: "Copiez-collez le SQL et cliquez sur 'Run'",
          },
          sql: CREATE_TABLE_SQL,
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        stack: error.stack,
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
