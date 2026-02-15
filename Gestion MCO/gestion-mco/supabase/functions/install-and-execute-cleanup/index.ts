// Edge Function pour installer et exécuter automatiquement la fonction RPC cleanup_test_data()
// Utilise la clé service_role pour exécuter le SQL directement
// Conforme à la règle Autonomie-Supabase-Expert

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Client } from "https://deno.land/x/postgres@v0.17.0/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
};

const CLEANUP_FUNCTION_SQL = `
CREATE OR REPLACE FUNCTION cleanup_test_data()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  total_cleaned INTEGER := 0;
  errors_array TEXT[] := ARRAY[]::TEXT[];
  org_count INTEGER;
  note_count INTEGER;
  vehicle_count INTEGER;
  client_count INTEGER;
  driver_count INTEGER;
  intervention_count INTEGER;
BEGIN
  BEGIN
    DELETE FROM organization_members
    WHERE organization_id IN (
      SELECT id FROM organizations
      WHERE name ILIKE 'TEST_%'
         OR name ILIKE 'TEST_PERMISSIONS_%'
         OR name ILIKE 'TEST_DIAGNOSTIC_%'
         OR name ILIKE 'TEST_TEMP_ORG_%'
         OR name ILIKE 'TEST_PERMISSION_CHECK_%'
    );
    
    WITH deleted_orgs AS (
      DELETE FROM organizations
      WHERE name ILIKE 'TEST_%'
         OR name ILIKE 'TEST_PERMISSIONS_%'
         OR name ILIKE 'TEST_DIAGNOSTIC_%'
         OR name ILIKE 'TEST_TEMP_ORG_%'
         OR name ILIKE 'TEST_PERMISSION_CHECK_%'
      RETURNING id
    )
    SELECT COUNT(*) INTO org_count FROM deleted_orgs;
    
    total_cleaned := total_cleaned + COALESCE(org_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur nettoyage organisations: ' || SQLERRM);
  END;

  BEGIN
    WITH deleted_notes AS (
      DELETE FROM notes
      WHERE title ILIKE 'TEST_%'
         OR title ILIKE 'TEST_DELETE_%'
         OR title ILIKE 'TEST_DIAGNOSTIC_%'
      RETURNING id
    )
    SELECT COUNT(*) INTO note_count FROM deleted_notes;
    
    total_cleaned := total_cleaned + COALESCE(note_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur nettoyage notes: ' || SQLERRM);
  END;

  BEGIN
    WITH deleted_vehicles AS (
      DELETE FROM vehicles
      WHERE immatriculation ILIKE 'TEST_%'
         OR immatriculation ILIKE 'TEST_TEMP_%'
         OR immatriculation ILIKE 'TEST_TEMP_MODIFIED_%'
      RETURNING id
    )
    SELECT COUNT(*) INTO vehicle_count FROM deleted_vehicles;
    
    total_cleaned := total_cleaned + COALESCE(vehicle_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur nettoyage véhicules: ' || SQLERRM);
  END;

  BEGIN
    WITH deleted_clients AS (
      DELETE FROM clients
      WHERE nom ILIKE 'Test_%'
      RETURNING id
    )
    SELECT COUNT(*) INTO client_count FROM deleted_clients;
    
    total_cleaned := total_cleaned + COALESCE(client_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur nettoyage clients: ' || SQLERRM);
  END;

  BEGIN
    WITH deleted_drivers AS (
      DELETE FROM drivers
      WHERE nom ILIKE 'Test_%'
      RETURNING id
    )
    SELECT COUNT(*) INTO driver_count FROM deleted_drivers;
    
    total_cleaned := total_cleaned + COALESCE(driver_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur nettoyage chauffeurs: ' || SQLERRM);
  END;

  BEGIN
    WITH deleted_interventions AS (
      DELETE FROM interventions
      WHERE description ILIKE '%Test diagnostic%'
      RETURNING id
    )
    SELECT COUNT(*) INTO intervention_count FROM deleted_interventions;
    
    total_cleaned := total_cleaned + COALESCE(intervention_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur nettoyage interventions: ' || SQLERRM);
  END;

  RETURN json_build_object(
    'success', true,
    'cleaned', total_cleaned,
    'errors', errors_array,
    'summary', CASE 
      WHEN array_length(errors_array, 1) > 0 THEN
        total_cleaned || ' donnée(s) supprimée(s), ' || array_length(errors_array, 1) || ' erreur(s)'
      ELSE
        total_cleaned || ' donnée(s) supprimée(s) avec succès'
    END,
    'details', json_build_object(
      'organizations', COALESCE(org_count, 0),
      'notes', COALESCE(note_count, 0),
      'vehicles', COALESCE(vehicle_count, 0),
      'clients', COALESCE(client_count, 0),
      'drivers', COALESCE(driver_count, 0),
      'interventions', COALESCE(intervention_count, 0)
    )
  );
END;
$$;
`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const dbUrl = Deno.env.get("DATABASE_URL");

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

    // Étape 1: Vérifier si la fonction existe déjà
    console.log("Vérification de l'existence de la fonction...");
    const { data: testCall, error: testError } = await supabaseAdmin.rpc('cleanup_test_data');

    if (!testError) {
      // La fonction existe, l'exécuter directement
      console.log("Fonction RPC existe, exécution du nettoyage...");
      return new Response(
        JSON.stringify({
          success: true,
          message: "Fonction RPC existe déjà, nettoyage exécuté",
          result: testCall,
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // La fonction n'existe pas, essayer de la créer via connexion PostgreSQL directe
    if (dbUrl) {
      try {
        console.log("Tentative de création de la fonction via connexion PostgreSQL directe...");
        const client = new Client(dbUrl);
        await client.connect();

        // Exécuter le SQL pour créer la fonction
        await client.queryObject(CLEANUP_FUNCTION_SQL);

        // Exécuter la fonction
        const result = await client.queryObject("SELECT cleanup_test_data() as result");
        const cleanupResult = result.rows[0]?.result;

        await client.end();

        return new Response(
          JSON.stringify({
            success: true,
            message: "Fonction RPC créée et exécutée avec succès",
            result: cleanupResult,
          }),
          {
            status: 200,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      } catch (pgError) {
        console.error("Erreur connexion PostgreSQL:", pgError);
        // Continuer avec la méthode alternative
      }
    }

    // Méthode alternative: Utiliser l'API Supabase pour exécuter via rpc après création manuelle
    // Note: On ne peut pas créer la fonction via l'API REST, mais on peut fournir les instructions
    return new Response(
      JSON.stringify({
        success: false,
        message: "La fonction RPC n'existe pas encore et ne peut pas être créée automatiquement",
        instructions: {
          step1: "Allez sur: https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new",
          step2: "Copiez le contenu de: supabase-scripts/cleanup-test-data-rpc.sql",
          step3: "Collez et cliquez sur 'Run'",
          step4: "Puis réappelez cette Edge Function",
        },
        sql: CLEANUP_FUNCTION_SQL.substring(0, 500) + "...",
      }),
      {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );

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
