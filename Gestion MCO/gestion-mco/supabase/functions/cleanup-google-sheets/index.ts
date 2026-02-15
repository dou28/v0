// ============================================================================
// Edge Function: Cleanup Google Sheets
// Description: Nettoie les Sheets Google Drive pour libérer de l'espace
// Permet de supprimer les Sheets inutiles ou doublons
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// Variables d'environnement
const GOOGLE_CREDENTIALS = Deno.env.get("GOOGLE_DRIVE_CREDENTIALS");
const PARENT_FOLDER_ID = Deno.env.get("PARENT_FOLDER_ID") || "1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32";

interface GoogleCredentials {
  client_email: string;
  private_key: string;
  project_id?: string;
}

let cachedCredentials: GoogleCredentials | null = null;

/**
 * Parse et cache les credentials Google
 */
function getCredentials(): GoogleCredentials {
  if (cachedCredentials) {
    return cachedCredentials;
  }

  if (!GOOGLE_CREDENTIALS) {
    throw new Error("Google Drive credentials not configured");
  }

  try {
    cachedCredentials = JSON.parse(GOOGLE_CREDENTIALS);
    return cachedCredentials;
  } catch (error) {
    throw new Error(`Invalid JSON in GOOGLE_DRIVE_CREDENTIALS: ${error}`);
  }
}

/**
 * Convertit une clé privée PEM en CryptoKey pour Web Crypto API
 */
async function importPrivateKey(pemKey: string): Promise<CryptoKey> {
  const pemHeader = "-----BEGIN PRIVATE KEY-----";
  const pemFooter = "-----END PRIVATE KEY-----";
  
  let cleanedKey = pemKey
    .replace(/\\n/g, "\n")
    .replace(pemHeader, "")
    .replace(pemFooter, "")
    .replace(/\r/g, "")
    .replace(/\n/g, "")
    .replace(/\s/g, "");
  
  const keyData = Uint8Array.from(atob(cleanedKey), (c) => c.charCodeAt(0));
  
  return await crypto.subtle.importKey(
    "pkcs8",
    keyData,
    {
      name: "RSASSA-PKCS1-v1_5",
      hash: "SHA-256",
    },
    false,
    ["sign"]
  );
}

/**
 * Crée un JWT pour authentification Google Service Account
 */
async function createJWT(credentials: GoogleCredentials): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = {
    alg: "RS256",
    typ: "JWT",
  };

  const claim = {
    iss: credentials.client_email,
    sub: credentials.client_email,
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now,
    scope: "https://www.googleapis.com/auth/drive https://www.googleapis.com/auth/spreadsheets",
  };

  const encodedHeader = btoa(JSON.stringify(header)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const encodedClaim = btoa(JSON.stringify(claim)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const message = `${encodedHeader}.${encodedClaim}`;

  const privateKey = await importPrivateKey(credentials.private_key);
  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    privateKey,
    new TextEncoder().encode(message)
  );

  const encodedSignature = btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

  return `${message}.${encodedSignature}`;
}

/**
 * Obtient un access token Google via OAuth2
 */
async function getAccessToken(): Promise<string> {
  const credentials = getCredentials();
  const jwt = await createJWT(credentials);

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to get access token: ${error}`);
  }

  const data = await response.json();
  return data.access_token;
}

/**
 * Liste tous les Sheets dans le dossier parent
 */
async function listSheets(accessToken: string): Promise<Array<{ id: string; name: string; createdTime: string; modifiedTime: string }>> {
  const query = `'${PARENT_FOLDER_ID}' in parents and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false`;
  
  console.log(`[listSheets] Query: ${query}`);
  console.log(`[listSheets] PARENT_FOLDER_ID: ${PARENT_FOLDER_ID}`);
  
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name,createdTime,modifiedTime)&orderBy=createdTime desc`;
  console.log(`[listSheets] Request URL: ${url}`);
  
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  console.log(`[listSheets] Response status: ${response.status}`);
  
  if (!response.ok) {
    const error = await response.text();
    console.error(`[listSheets] Error response: ${error}`);
    throw new Error(`Failed to list sheets: ${error}`);
  }

  const data = await response.json();
  console.log(`[listSheets] Found ${data.files?.length || 0} sheets`);
  
  // Si aucun Sheet trouvé, essayer une recherche plus large pour diagnostiquer
  if (!data.files || data.files.length === 0) {
    console.log(`[listSheets] No sheets found. Trying broader search...`);
    
    // Recherche dans tout le Drive (sans filtre de dossier parent)
    const broadQuery = `mimeType='application/vnd.google-apps.spreadsheet' and trashed=false and name contains 'Historique_'`;
    const broadUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(broadQuery)}&fields=files(id,name,parents,createdTime)&maxResults=10`;
    
    try {
      const broadResponse = await fetch(broadUrl, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      
      if (broadResponse.ok) {
        const broadData = await broadResponse.json();
        console.log(`[listSheets] Broad search found ${broadData.files?.length || 0} sheets with 'Historique_' in name`);
        if (broadData.files && broadData.files.length > 0) {
          console.log(`[listSheets] Sample sheet parents: ${JSON.stringify(broadData.files[0]?.parents)}`);
        }
      }
    } catch (broadError) {
      console.warn(`[listSheets] Broad search failed: ${broadError}`);
    }
  }
  
  return data.files || [];
}

/**
 * Supprime un fichier (Sheet ou autre) du Drive (y compris dans dossiers partagés)
 */
async function deleteSheet(accessToken: string, sheetId: string): Promise<boolean> {
  const url = `https://www.googleapis.com/drive/v3/files/${sheetId}?supportsAllDrives=true`;
  const response = await fetch(url, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  return response.ok;
}

/**
 * Liste tous les fichiers accessibles au compte de service, puis filtre ceux dont il est propriétaire.
 * Évite les soucis de requête "in owners" avec les service accounts.
 */
async function listAllFilesOwnedByServiceAccount(
  accessToken: string,
  serviceAccountEmail: string
): Promise<Array<{ id: string; name: string; mimeType: string }>> {
  const all: Array<{ id: string; name: string; mimeType: string }> = [];
  let pageToken: string | undefined;
  const emailLower = serviceAccountEmail.trim().toLowerCase();

  const fetchPage = async (useAllDrives: boolean): Promise<void> => {
    let token: string | undefined;
    do {
      const url = new URL("https://www.googleapis.com/drive/v3/files");
      url.searchParams.set("q", "trashed = false");
      url.searchParams.set("fields", "nextPageToken, files(id, name, mimeType, owners(emailAddress))");
      url.searchParams.set("pageSize", "200");
      if (useAllDrives) {
        url.searchParams.set("corpora", "allDrives");
        url.searchParams.set("includeItemsFromAllDrives", "true");
        url.searchParams.set("supportsAllDrives", "true");
      }
      if (token) url.searchParams.set("pageToken", token);

      const response = await fetch(url.toString(), {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!response.ok) throw new Error(await response.text());

      const data = await response.json();
      const files = data.files || [];
      for (const f of files) {
        const owners = (f.owners as Array<{ emailAddress?: string }>) || [];
        const isOwner = owners.some(
          (o) => (o.emailAddress || "").trim().toLowerCase() === emailLower
        );
        if (isOwner) {
          all.push({ id: f.id, name: f.name || "(sans nom)", mimeType: f.mimeType || "" });
        }
      }
      token = data.nextPageToken;
    } while (token);
  };

  try {
    await fetchPage(false); // corpora=user (défaut)
  } catch {
    // Si user échoue ou retourne 0, essayer allDrives (dossiers partagés)
  }
  if (all.length === 0) {
    try {
      await fetchPage(true);
    } catch {
      // Ignorer
    }
  }

  return all;
}

/**
 * Trouve les doublons (Sheets avec le même nom)
 */
function findDuplicates(sheets: Array<{ id: string; name: string; createdTime: string; modifiedTime: string }>): Array<Array<string>> {
  const nameMap = new Map<string, Array<string>>();
  
  for (const sheet of sheets) {
    if (!nameMap.has(sheet.name)) {
      nameMap.set(sheet.name, []);
    }
    nameMap.get(sheet.name)!.push(sheet.id);
  }
  
  const duplicates: Array<Array<string>> = [];
  for (const [name, ids] of nameMap.entries()) {
    if (ids.length > 1) {
      duplicates.push(ids);
    }
  }
  
  return duplicates;
}

// Handler principal
serve(async (req) => {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  };

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const path = url.pathname;

    // Route: GET /list - Lister tous les Sheets
    if (path.endsWith("/list") && req.method === "GET") {
      if (!GOOGLE_CREDENTIALS) {
        return new Response(
          JSON.stringify({ error: "Google Drive credentials not configured" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const accessToken = await getAccessToken();
      const sheets = await listSheets(accessToken);
      const duplicates = findDuplicates(sheets);

      return new Response(
        JSON.stringify({
          success: true,
          total: sheets.length,
          sheets: sheets.map(s => ({
            id: s.id,
            name: s.name,
            url: `https://docs.google.com/spreadsheets/d/${s.id}`,
            created: s.createdTime,
            modified: s.modifiedTime
          })),
          duplicates: duplicates.map(ids => ({
            count: ids.length,
            sheetIds: ids
          }))
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Route: POST /delete - Supprimer un Sheet spécifique
    if (path.endsWith("/delete") && req.method === "POST") {
      const body = await req.json();
      const { sheetId } = body;

      if (!sheetId) {
        return new Response(
          JSON.stringify({ error: "sheetId is required" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (!GOOGLE_CREDENTIALS) {
        return new Response(
          JSON.stringify({ error: "Google Drive credentials not configured" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const accessToken = await getAccessToken();
      const deleted = await deleteSheet(accessToken, sheetId);

      return new Response(
        JSON.stringify({
          success: deleted,
          sheetId,
          message: deleted ? "Sheet deleted successfully" : "Failed to delete sheet"
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Route: POST /delete-duplicates - Supprimer les doublons (garde le plus récent)
    if (path.endsWith("/delete-duplicates") && req.method === "POST") {
      if (!GOOGLE_CREDENTIALS) {
        return new Response(
          JSON.stringify({ error: "Google Drive credentials not configured" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const accessToken = await getAccessToken();
      const sheets = await listSheets(accessToken);
      const duplicates = findDuplicates(sheets);

      const deleted: string[] = [];
      const errors: string[] = [];

      for (const duplicateGroup of duplicates) {
        // Trier par date de création (le plus récent en premier)
        const sortedSheets = duplicateGroup
          .map(id => sheets.find(s => s.id === id))
          .filter(Boolean)
          .sort((a, b) => new Date(b!.createdTime).getTime() - new Date(a!.createdTime).getTime());

        // Garder le premier (le plus récent), supprimer les autres
        for (let i = 1; i < sortedSheets.length; i++) {
          const sheetId = sortedSheets[i]!.id;
          const success = await deleteSheet(accessToken, sheetId);
          if (success) {
            deleted.push(sheetId);
          } else {
            errors.push(sheetId);
          }
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          deleted: deleted.length,
          errors: errors.length,
          deletedIds: deleted,
          errorIds: errors
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Route: POST /clear-service-account - Supprime TOUS les fichiers dont le compte de service est propriétaire (libère le quota)
    if (path.endsWith("/clear-service-account") && req.method === "POST") {
      if (!GOOGLE_CREDENTIALS) {
        return new Response(
          JSON.stringify({ error: "Google Drive credentials not configured" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const credentials = getCredentials();
      const accessToken = await getAccessToken();
      const files = await listAllFilesOwnedByServiceAccount(accessToken, credentials.client_email);

      // Supprimer d'abord les fichiers (pas les dossiers), puis les dossiers (Drive peut refuser de supprimer un dossier non vide)
      const folderMime = "application/vnd.google-apps.folder";
      const toDelete = [
        ...files.filter((f) => f.mimeType !== folderMime),
        ...files.filter((f) => f.mimeType === folderMime),
      ];

      const deleted: string[] = [];
      const errors: string[] = [];

      for (const f of toDelete) {
        const success = await deleteSheet(accessToken, f.id);
        if (success) {
          deleted.push(f.id);
          console.log(`[clear-service-account] Supprimé: ${f.name} (${f.id})`);
        } else {
          errors.push(f.id);
        }
      }

      console.log(`[clear-service-account] Terminé: ${deleted.length} supprimé(s), ${errors.length} erreur(s)`);

      // Si 0 fichier trouvé, récupérer le quota Drive pour aider au diagnostic
      let storageQuota: { limit?: string; usage?: string } | undefined;
      if (files.length === 0) {
        try {
          const quotaRes = await fetch(
            "https://www.googleapis.com/drive/v3/about?fields=storageQuota",
            { headers: { Authorization: `Bearer ${accessToken}` } }
          );
          if (quotaRes.ok) {
            const quotaData = await quotaRes.json();
            storageQuota = quotaData.storageQuota
              ? {
                  limit: quotaData.storageQuota.limit,
                  usage: quotaData.storageQuota.usage,
                }
              : undefined;
            console.log(`[clear-service-account] Quota Drive:`, storageQuota);
          }
        } catch {
          // Ignorer
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          totalFound: files.length,
          deleted: deleted.length,
          errors: errors.length,
          deletedIds: deleted,
          errorIds: errors,
          storageQuota,
          message:
            files.length === 0
              ? "Aucun fichier trouvé sur le compte de service. Le quota peut être dépassé côté Google (projet / compte de service)."
              : "Tous les fichiers du compte de service ont été supprimés. Les nouveaux Sheets seront créés dans le dossier (PARENT_FOLDER_ID).",
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Route: GET /quota - Vérifier le quota
    if (path.endsWith("/quota") && req.method === "GET") {
      if (!GOOGLE_CREDENTIALS) {
        return new Response(
          JSON.stringify({ error: "Google Drive credentials not configured" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const accessToken = await getAccessToken();
      const response = await fetch(
        "https://www.googleapis.com/drive/v3/about?fields=storageQuota",
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      if (!response.ok) {
        const error = await response.text();
        return new Response(
          JSON.stringify({ error: "Failed to get quota", details: error }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const data = await response.json();
      return new Response(
        JSON.stringify({
          success: true,
          quota: data.storageQuota
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Route: GET /diagnostic - Diagnostic automatique complet
    if (path.endsWith("/diagnostic") && req.method === "GET") {
      console.log("[diagnostic] Starting automatic diagnostic...");
      
      const diagnostic: any = {
        timestamp: new Date().toISOString(),
        checks: {}
      };

      // Check 1: Credentials
      diagnostic.checks.credentials = {
        configured: !!GOOGLE_CREDENTIALS,
        status: GOOGLE_CREDENTIALS ? "ok" : "missing"
      };

      if (!GOOGLE_CREDENTIALS) {
        return new Response(
          JSON.stringify({
            success: false,
            error: "GOOGLE_DRIVE_CREDENTIALS not configured",
            diagnostic
          }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      try {
        // Check 2: Access Token
        console.log("[diagnostic] Getting access token...");
        const accessToken = await getAccessToken();
        diagnostic.checks.accessToken = {
          obtained: true,
          length: accessToken.length,
          status: "ok"
        };

        // Check 3: Folder Access
        console.log("[diagnostic] Checking folder access...");
        const folderResponse = await fetch(
          `https://www.googleapis.com/drive/v3/files/${PARENT_FOLDER_ID}?fields=id,name,permissions`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          }
        );

        if (folderResponse.ok) {
          const folderData = await folderResponse.json();
          diagnostic.checks.folderAccess = {
            accessible: true,
            folderName: folderData.name,
            folderId: folderData.id,
            status: "ok"
          };
        } else {
          const errorText = await folderResponse.text();
          diagnostic.checks.folderAccess = {
            accessible: false,
            status: "error",
            error: errorText,
            hint: "Service account may not have permissions on this folder"
          };
        }

        // Check 4: List Sheets in folder
        console.log("[diagnostic] Listing sheets in folder...");
        const sheets = await listSheets(accessToken);
        diagnostic.checks.sheetsInFolder = {
          count: sheets.length,
          status: sheets.length > 0 ? "ok" : "empty",
          sheets: sheets.map(s => ({ id: s.id, name: s.name }))
        };

        // Check 5: Broad search (all sheets with "Historique_")
        console.log("[diagnostic] Broad search for all Historique_ sheets...");
        const broadQuery = `mimeType='application/vnd.google-apps.spreadsheet' and trashed=false and name contains 'Historique_'`;
        const broadResponse = await fetch(
          `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(broadQuery)}&fields=files(id,name,parents)&maxResults=20`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          }
        );

        if (broadResponse.ok) {
          const broadData = await broadResponse.json();
          diagnostic.checks.broadSearch = {
            found: broadData.files?.length || 0,
            status: "ok",
            sheets: broadData.files?.map((f: any) => ({
              id: f.id,
              name: f.name,
              parents: f.parents
            })) || []
          };
        }

        // Check 6: Quota
        console.log("[diagnostic] Checking quota...");
        const quotaResponse = await fetch(
          "https://www.googleapis.com/drive/v3/about?fields=storageQuota",
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          }
        );

        if (quotaResponse.ok) {
          const quotaData = await quotaResponse.json();
          diagnostic.checks.quota = {
            available: true,
            quota: quotaData.storageQuota,
            status: "ok"
          };
        }

        // Summary
        const allChecksOk = 
          diagnostic.checks.credentials?.status === "ok" &&
          diagnostic.checks.accessToken?.status === "ok" &&
          diagnostic.checks.folderAccess?.status === "ok";

        diagnostic.summary = {
          allChecksOk,
          recommendations: []
        };

        if (!diagnostic.checks.folderAccess?.accessible) {
          diagnostic.summary.recommendations.push({
            priority: "high",
            issue: "Folder access denied",
            solution: `Share folder ${PARENT_FOLDER_ID} with service account admin-949@marchand-gestions.iam.gserviceaccount.com with Editor role`
          });
        }

        if (diagnostic.checks.sheetsInFolder?.count === 0 && diagnostic.checks.broadSearch?.found > 0) {
          diagnostic.summary.recommendations.push({
            priority: "medium",
            issue: "Sheets found but not in expected folder",
            solution: `Sheets are in different folders. Check PARENT_FOLDER_ID or move sheets to folder ${PARENT_FOLDER_ID}`
          });
        }

        if (diagnostic.checks.quota?.quota?.limit && diagnostic.checks.quota?.quota?.usage) {
          const usage = parseInt(diagnostic.checks.quota.quota.usage);
          const limit = parseInt(diagnostic.checks.quota.quota.limit);
          const percentUsed = (usage / limit) * 100;
          
          if (percentUsed > 90) {
            diagnostic.summary.recommendations.push({
              priority: "high",
              issue: "Storage quota nearly full",
              solution: `Quota is ${percentUsed.toFixed(1)}% full. Free up space or upgrade account. Use POST /delete-duplicates to clean duplicates.`
            });
          }
        }

        return new Response(
          JSON.stringify({
            success: true,
            diagnostic
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );

      } catch (error) {
        diagnostic.checks.error = {
          message: error instanceof Error ? error.message : String(error),
          status: "error"
        };
        
        return new Response(
          JSON.stringify({
            success: false,
            error: error instanceof Error ? error.message : "Unknown error",
            diagnostic
          }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // Route par défaut : Afficher les routes disponibles
    console.log(`[cleanup-google-sheets] Route not found: ${path} (method: ${req.method})`);
    return new Response(
      JSON.stringify({ 
        error: "Route not found",
        availableRoutes: {
          "GET /list": "List all sheets in the parent folder",
          "GET /quota": "Check Google Drive storage quota",
          "POST /delete": "Delete a specific sheet (body: { sheetId: '...' })",
          "POST /delete-duplicates": "Delete duplicate sheets (keeps the most recent)",
          "POST /clear-service-account": "Delete ALL files owned by the service account (frees quota)"
        },
        path: path,
        method: req.method
      }),
      { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("❌ Error:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
