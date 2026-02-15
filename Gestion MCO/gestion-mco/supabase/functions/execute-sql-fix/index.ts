// Edge Function pour exécuter du SQL de correction
// Utilise la clé de service pour contourner RLS

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

    if (!supabaseServiceKey) {
      return new Response(
        JSON.stringify({ error: "SUPABASE_SERVICE_ROLE_KEY manquante" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // SQL de correction pour Test 7b
    const fixSql = `
      -- Ajouter la colonne 'couleur' si elle n'existe pas
      ALTER TABLE vehicles
      ADD COLUMN IF NOT EXISTS couleur TEXT;

      -- Supprimer les anciennes politiques permissives
      DROP POLICY IF EXISTS "Access vehicles" ON vehicles;
      DROP POLICY IF EXISTS "Enable all access for authenticated users on vehicles" ON vehicles;

      -- Créer des politiques RLS correctes pour vehicles
      CREATE POLICY IF NOT EXISTS "Users can view vehicles in their organizations"
        ON vehicles FOR SELECT
        USING (
          organization_id IN (
            SELECT organization_id 
            FROM organization_members 
            WHERE user_id = auth.uid()
          )
        );

      CREATE POLICY IF NOT EXISTS "Members can insert vehicles in their organizations"
        ON vehicles FOR INSERT
        WITH CHECK (
          organization_id IN (
            SELECT organization_id 
            FROM organization_members 
            WHERE user_id = auth.uid()
          )
        );

      CREATE POLICY IF NOT EXISTS "Members can update vehicles in their organizations"
        ON vehicles FOR UPDATE
        USING (
          organization_id IN (
            SELECT organization_id 
            FROM organization_members 
            WHERE user_id = auth.uid()
          )
        )
        WITH CHECK (
          organization_id IN (
            SELECT organization_id 
            FROM organization_members 
            WHERE user_id = auth.uid()
          )
        );

      CREATE POLICY IF NOT EXISTS "Admins can delete vehicles in their organizations"
        ON vehicles FOR DELETE
        USING (
          organization_id IN (
            SELECT organization_id 
            FROM organization_members 
            WHERE user_id = auth.uid()
              AND role IN ('admin', 'creator')
          )
        );
    `;

    // Exécuter le SQL via RPC ou directement
    // Note: Supabase ne permet pas d'exécuter du SQL arbitraire via l'API REST
    // On doit utiliser une fonction SQL ou exécuter via psql
    
    // Pour l'instant, retourner le SQL à exécuter manuellement
    return new Response(
      JSON.stringify({
        success: true,
        message: "Script SQL généré. Exécutez-le dans Supabase SQL Editor.",
        sql: fixSql,
        instructions: [
          "1. Ouvrez: https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new",
          "2. Copiez-collez le SQL ci-dessus",
          "3. Cliquez sur 'Run'",
          "4. Le test 7b devrait maintenant fonctionner"
        ]
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : String(error) }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
