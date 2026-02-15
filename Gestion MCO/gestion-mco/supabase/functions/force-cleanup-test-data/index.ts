// Edge Function pour supprimer FORCEMENT toutes les données de test
// Utilise service_role pour contourner RLS
// Conforme à la règle Autonomie-Supabase-Expert

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Créer un client avec service_role pour contourner RLS
    // Note: L'authentification est gérée automatiquement par Supabase via les headers
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Variables d'environnement manquantes",
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Créer un client avec service_role pour contourner RLS
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    let totalCleaned = 0;
    const details: Record<string, number> = {
      organizations: 0,
      notes: 0,
      vehicles: 0,
      clients: 0,
      drivers: 0,
      interventions: 0,
    };

    // 1. Supprimer les organisations de test (tous les patterns)
    console.log("📋 Suppression des organisations de test...");
    
    const orgPatterns = [
      "TEST_%",
      "TEST_PERMISSIONS_%",
      "TEST_DIAGNOSTIC_%",
      "TEST_TEMP_ORG_%",
      "TEST_PERMISSION_CHECK_%",
    ];

    for (const pattern of orgPatterns) {
      // Récupérer les IDs
      const { data: orgs, error: orgsError } = await supabase
        .from("organizations")
        .select("id")
        .ilike("name", pattern);

      if (!orgsError && orgs && orgs.length > 0) {
        // Supprimer d'abord les membres
        for (const org of orgs) {
          await supabase
            .from("organization_members")
            .delete()
            .eq("organization_id", org.id);
        }

        // Puis supprimer les organisations
        const { error: deleteError } = await supabase
          .from("organizations")
          .delete()
          .ilike("name", pattern);

        if (!deleteError) {
          details.organizations += orgs.length;
          totalCleaned += orgs.length;
        }
      }
    }

    // Supprimer aussi les organisations nommées "test" (créées récemment)
    const { data: allOrgs, error: allOrgsError } = await supabase
      .from("organizations")
      .select("id, name, created_at")
      .ilike("name", "test");

    if (!allOrgsError && allOrgs && allOrgs.length > 0) {
      const now = new Date();
      const testOrgs = allOrgs.filter((org) => {
        const created = new Date(org.created_at);
        const daysDiff = (now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24);
        return daysDiff <= 30;
      });

      if (testOrgs.length > 0) {
        // Supprimer les membres
        for (const org of testOrgs) {
          await supabase
            .from("organization_members")
            .delete()
            .eq("organization_id", org.id);
        }

        // Supprimer les organisations
        const { error: deleteError } = await supabase
          .from("organizations")
          .delete()
          .in("id", testOrgs.map((o) => o.id));

        if (!deleteError) {
          details.organizations += testOrgs.length;
          totalCleaned += testOrgs.length;
        }
      }
    }

    // Supprimer les organisations contenant "test" (créées récemment)
    const { data: orgsWithTest, error: orgsWithTestError } = await supabase
      .from("organizations")
      .select("id, name, created_at");

    if (!orgsWithTestError && orgsWithTest) {
      const now = new Date();
      const recentTestOrgs = orgsWithTest.filter((org) => {
        const nameLower = org.name?.toLowerCase() || "";
        if (!nameLower.includes("test")) return false;
        const created = new Date(org.created_at);
        const daysDiff = (now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24);
        return daysDiff <= 7;
      });

      if (recentTestOrgs.length > 0) {
        // Supprimer les membres
        for (const org of recentTestOrgs) {
          await supabase
            .from("organization_members")
            .delete()
            .eq("organization_id", org.id);
        }

        // Supprimer les organisations
        const { error: deleteError } = await supabase
          .from("organizations")
          .delete()
          .in("id", recentTestOrgs.map((o) => o.id));

        if (!deleteError) {
          details.organizations += recentTestOrgs.length;
          totalCleaned += recentTestOrgs.length;
        }
      }
    }

    // 2. Supprimer les notes de test
    console.log("📋 Suppression des notes de test...");
    
    const notePatterns = [
      "TEST_%",
      "TEST_DELETE_%",
      "TEST_DIAGNOSTIC_%",
    ];

    for (const pattern of notePatterns) {
      const { data: notes, error: notesError } = await supabase
        .from("notes")
        .select("id")
        .ilike("title", pattern);

      if (!notesError && notes && notes.length > 0) {
        const { error: deleteError } = await supabase
          .from("notes")
          .delete()
          .ilike("title", pattern);

        if (!deleteError) {
          details.notes += notes.length;
          totalCleaned += notes.length;
        }
      }
    }

    // Supprimer les notes contenant "test" (créées récemment)
    const { data: allNotes, error: allNotesError } = await supabase
      .from("notes")
      .select("id, title, created_at");

    if (!allNotesError && allNotes) {
      const now = new Date();
      const recentTestNotes = allNotes.filter((note) => {
        const titleLower = note.title?.toLowerCase() || "";
        if (!titleLower.includes("test")) return false;
        const created = new Date(note.created_at);
        const daysDiff = (now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24);
        return daysDiff <= 7;
      });

      if (recentTestNotes.length > 0) {
        const { error: deleteError } = await supabase
          .from("notes")
          .delete()
          .in("id", recentTestNotes.map((n) => n.id));

        if (!deleteError) {
          details.notes += recentTestNotes.length;
          totalCleaned += recentTestNotes.length;
        }
      }
    }

    // 3. Supprimer les véhicules de test
    console.log("📋 Suppression des véhicules de test...");
    
    const vehiclePatterns = [
      "TEST_%",
      "TEST_TEMP_%",
      "TEST_TEMP_MODIFIED_%",
    ];

    for (const pattern of vehiclePatterns) {
      const { data: vehicles, error: vehiclesError } = await supabase
        .from("vehicles")
        .select("id")
        .ilike("immatriculation", pattern);

      if (!vehiclesError && vehicles && vehicles.length > 0) {
        const { error: deleteError } = await supabase
          .from("vehicles")
          .delete()
          .ilike("immatriculation", pattern);

        if (!deleteError) {
          details.vehicles += vehicles.length;
          totalCleaned += vehicles.length;
        }
      }
    }

    // Résultat final
    return new Response(
      JSON.stringify({
        success: true,
        cleaned: totalCleaned,
        errors: [],
        summary: `${totalCleaned} donnée(s) supprimée(s) avec succès`,
        details,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("❌ Erreur:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
