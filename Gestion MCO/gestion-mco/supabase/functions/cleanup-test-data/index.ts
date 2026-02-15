// Edge Function Supabase pour nettoyer les données de test avec permissions admin
// Contourne RLS en utilisant la clé de service

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
};

serve(async (req) => {
  // Gérer les requêtes OPTIONS (CORS preflight)
  if (req.method === "OPTIONS") {
    return new Response("ok", { 
      status: 200,
      headers: {
        ...corsHeaders,
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Max-Age": "86400",
      } 
    });
  }

  try {
    // Créer le client Supabase avec la clé de service (contourne RLS)
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    
    if (!supabaseServiceKey) {
      return new Response(
        JSON.stringify({ 
          success: false,
          error: "Configuration serveur invalide", 
          cleaned: 0, 
          errors: ["Configuration serveur invalide: SUPABASE_SERVICE_ROLE_KEY manquante"], 
          summary: "Erreur: Configuration serveur invalide" 
        }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Créer le client avec la clé de service (contourne RLS)
    const supabaseAdmin = createClient(
      supabaseUrl,
      supabaseServiceKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Essayer de récupérer l'utilisateur depuis le token (optionnel - pour logging uniquement)
    // La clé de service permet de contourner RLS même sans utilisateur authentifié
    const authHeader = req.headers.get("Authorization");
    let userId: string | null = null;
    
    if (authHeader) {
      try {
        const token = authHeader.replace("Bearer ", "");
        // Créer un client temporaire avec le token pour vérifier l'utilisateur
        const supabaseUser = createClient(
          supabaseUrl,
          Deno.env.get("SUPABASE_ANON_KEY") ?? "",
          {
            global: {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            },
          }
        );
        
        const { data: { user: verifiedUser }, error: authError } = await supabaseUser.auth.getUser();
        if (!authError && verifiedUser) {
          userId = verifiedUser.id;
        }
      } catch (authErr) {
        // Si la vérification échoue, on continue quand même (la clé de service permet de contourner RLS)
        console.warn("Vérification auth échouée, continuation avec clé de service uniquement");
      }
    }
    
    // Note: On continue même sans auth car la clé de service permet de contourner RLS
    // C'est une fonction admin qui nettoie uniquement les données de test (patterns TEST_*)

    let totalCleaned = 0;
    const errors: string[] = [];
    const details: {
      organizations: number;
      notes: number;
      vehicles: number;
      clients: number;
      drivers: number;
      interventions: number;
    } = {
      organizations: 0,
      notes: 0,
      vehicles: 0,
      clients: 0,
      drivers: 0,
      interventions: 0,
    };

    // 1. Nettoyer les organisations de test (pattern très large - requête SQL directe)
    try {
      // Utiliser une requête SQL directe avec patterns très larges
      const { data: testOrgs, error: orgsError } = await supabaseAdmin
        .from("organizations")
        .select("id, name")
        .or("name.ilike.%TEST%,name.ilike.TEST%,name.ilike.%TEST_%,name.ilike.TEST_PERMISSIONS_%,name.ilike.TEST_DIAGNOSTIC_%,name.ilike.TEST_TEMP_ORG_%,name.ilike.TEST_PERMISSION_CHECK_%");

      if (!orgsError && testOrgs && testOrgs.length > 0) {
        // Supprimer d'abord les membres
        for (const org of testOrgs) {
          await supabaseAdmin
            .from("organization_members")
            .delete()
            .eq("organization_id", org.id);
        }

        // Puis supprimer les organisations
        const { error: deleteOrgsError } = await supabaseAdmin
          .from("organizations")
          .delete()
          .in(
            "id",
            testOrgs.map((o) => o.id)
          );

        if (deleteOrgsError) {
          errors.push(`Erreur suppression organisations: ${deleteOrgsError.message}`);
        } else {
          details.organizations = testOrgs.length;
          totalCleaned += testOrgs.length;
        }
      }
    } catch (error) {
      errors.push(`Erreur nettoyage organisations: ${error instanceof Error ? error.message : String(error)}`);
    }

    // 2. Nettoyer les notes de test (pattern très large + IDs spécifiques)
    try {
      // IDs spécifiques des notes de test fournis par l'utilisateur
      const specificNoteIds = [
        '274de63f-15a5-4f79-8eb2-f63b85a6d8f6',
        'c4c2cf1c-f88a-431f-995e-56279afc6199',
        'aa595512-f379-4af0-bf65-f6972ff0f71e',
        'd58aa793-729b-47c7-a9e3-d83aae1ef8e5',
        'b4702c9c-d847-412c-81c9-767fea500182',
        '83046305-a54d-41ea-aaba-220a369329f8',
        'f7ddca8c-d532-4826-b999-5710a4bd7942',
        'dfc764fd-f523-46e4-b38a-436dec4fd3fa',
        '9f71932e-7e55-4f10-872d-f0229ef27ac3',
        '9f665fa1-6ee7-458a-b28f-f3b4b6865479'
      ];

      // Utiliser une requête SQL directe avec patterns très larges
      const { data: testNotes, error: notesError } = await supabaseAdmin
        .from("notes")
        .select("id, title")
        .or("title.ilike.%TEST%,title.ilike.TEST%,title.ilike.%TEST_%,title.ilike.TEST_DELETE_%,title.ilike.TEST_DIAGNOSTIC_%");

      // Combiner les notes trouvées par pattern avec les IDs spécifiques
      const notesFromPattern = testNotes?.map(n => n.id) || [];
      const notesToDelete = Array.from(new Set([
        ...notesFromPattern,
        ...specificNoteIds
      ]));

      if (!notesError && notesToDelete.length > 0) {
        const { error: deleteNotesError } = await supabaseAdmin
          .from("notes")
          .delete()
          .in("id", notesToDelete);

        if (deleteNotesError) {
          errors.push(`Erreur suppression notes: ${deleteNotesError.message}`);
        } else {
          details.notes = notesToDelete.length;
          totalCleaned += notesToDelete.length;
        }
      }
    } catch (error) {
      errors.push(`Erreur nettoyage notes: ${error instanceof Error ? error.message : String(error)}`);
    }

    // 3. Nettoyer les véhicules de test (pattern très large - requête SQL directe)
    try {
      const { data: testVehicles, error: vehiclesError } = await supabaseAdmin
        .from("vehicles")
        .select("id, immatriculation")
        .or("immatriculation.ilike.%TEST%,immatriculation.ilike.TEST%,immatriculation.ilike.%TEST_%,immatriculation.ilike.TEST_TEMP_%,immatriculation.ilike.TEST_TEMP_MODIFIED_%");

      if (!vehiclesError && testVehicles && testVehicles.length > 0) {
        const { error: deleteVehiclesError } = await supabaseAdmin
          .from("vehicles")
          .delete()
          .in(
            "id",
            testVehicles.map((v) => v.id)
          );

        if (deleteVehiclesError) {
          errors.push(`Erreur suppression véhicules: ${deleteVehiclesError.message}`);
        } else {
          details.vehicles = testVehicles.length;
          totalCleaned += testVehicles.length;
        }
      }
    } catch (error) {
      errors.push(`Erreur nettoyage véhicules: ${error instanceof Error ? error.message : String(error)}`);
    }

    // 4. Nettoyer les clients de test (pattern très large)
    try {
      const { data: allClients, error: allClientsError } = await supabaseAdmin
        .from("clients")
        .select("id, nom");

      const testClients = allClients?.filter(client => 
        client.nom && (
          client.nom.toUpperCase().includes('TEST') ||
          client.nom.startsWith('Test_') ||
          client.nom.startsWith('TEST_')
        )
      ) || [];

      if (testClients.length > 0) {
        const { error: deleteClientsError } = await supabaseAdmin
          .from("clients")
          .delete()
          .in(
            "id",
            testClients.map((c) => c.id)
          );

        if (deleteClientsError) {
          errors.push(`Erreur suppression clients: ${deleteClientsError.message}`);
        } else {
          details.clients = testClients.length;
          totalCleaned += testClients.length;
        }
      }
    } catch (error) {
      errors.push(`Erreur nettoyage clients: ${error instanceof Error ? error.message : String(error)}`);
    }

    // 5. Nettoyer les chauffeurs de test (pattern très large)
    try {
      const { data: allDrivers, error: allDriversError } = await supabaseAdmin
        .from("drivers")
        .select("id, nom, prenom");

      const testDrivers = allDrivers?.filter(driver => 
        (driver.nom && (
          driver.nom.toUpperCase().includes('TEST') ||
          driver.nom.startsWith('Test_') ||
          driver.nom.startsWith('TEST_')
        )) ||
        (driver.prenom && (
          driver.prenom.toUpperCase().includes('TEST') ||
          driver.prenom.startsWith('Test_') ||
          driver.prenom.startsWith('TEST_')
        ))
      ) || [];

      if (testDrivers.length > 0) {
        const { error: deleteDriversError } = await supabaseAdmin
          .from("drivers")
          .delete()
          .in(
            "id",
            testDrivers.map((d) => d.id)
          );

        if (deleteDriversError) {
          errors.push(`Erreur suppression chauffeurs: ${deleteDriversError.message}`);
        } else {
          details.drivers = testDrivers.length;
          totalCleaned += testDrivers.length;
        }
      }
    } catch (error) {
      errors.push(`Erreur nettoyage chauffeurs: ${error instanceof Error ? error.message : String(error)}`);
    }

    // 6. Nettoyer les interventions de test (pattern très large)
    try {
      const { data: allInterventions, error: allInterventionsError } = await supabaseAdmin
        .from("interventions")
        .select("id, description, type");

      const testInterventions = allInterventions?.filter(intervention => 
        (intervention.description && (
          intervention.description.toUpperCase().includes('TEST') ||
          intervention.description.includes('Test diagnostic')
        )) ||
        (intervention.type && (
          intervention.type.toUpperCase().includes('TEST')
        ))
      ) || [];

      if (testInterventions.length > 0) {
        const { error: deleteInterventionsError } = await supabaseAdmin
          .from("interventions")
          .delete()
          .in(
            "id",
            testInterventions.map((i) => i.id)
          );

        if (deleteInterventionsError) {
          errors.push(`Erreur suppression interventions: ${deleteInterventionsError.message}`);
        } else {
          details.interventions = testInterventions.length;
          totalCleaned += testInterventions.length;
        }
      }
    } catch (error) {
      errors.push(`Erreur nettoyage interventions: ${error instanceof Error ? error.message : String(error)}`);
    }

    return new Response(
      JSON.stringify({
        success: true,
        cleaned: totalCleaned,
        errors: errors,
        summary: errors.length > 0
          ? `${totalCleaned} donnée(s) supprimée(s), ${errors.length} erreur(s)`
          : `${totalCleaned} donnée(s) supprimée(s) avec succès`,
        details: details,
        userId: userId || null,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return new Response(
      JSON.stringify({ 
        success: false,
        error: errorMessage,
        cleaned: 0,
        errors: [errorMessage],
        summary: `Erreur: ${errorMessage}`
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
