// Edge Function pour exécuter du SQL directement
// Utilise la clé de service pour exécuter du SQL avec permissions admin

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { 
      status: 200,
      headers: corsHeaders 
    });
  }

  try {
    const { sql } = await req.json();

    if (!sql) {
      return new Response(
        JSON.stringify({ error: "SQL requis" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Créer le client avec la clé de service
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Exécuter le SQL via l'API PostgREST (via une fonction RPC ou directement)
    // Note: Supabase ne permet pas d'exécuter du SQL arbitraire directement
    // On doit utiliser une fonction SQL pré-existante ou créer la fonction via migration
    
    // Pour créer une fonction, on doit utiliser l'API Management
    // Mais cela nécessite des permissions spéciales
    
    return new Response(
      JSON.stringify({ 
        success: false,
        error: "L'exécution de SQL arbitraire n'est pas supportée via l'API. Utilisez le dashboard Supabase ou les migrations.",
        message: "Exécutez le SQL manuellement via le dashboard Supabase: https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new"
      }),
      {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
