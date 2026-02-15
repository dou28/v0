// ============================================================================
// Edge Function: Vehicle Folder Upload
// Description: Logique universal-storage — Racine / [Organisation] / Historique interventions / [IMMAT]
// Factures nommées: DD-MM-YYYY - Facture [Garage].pdf
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const GOOGLE_CREDENTIALS = Deno.env.get("GOOGLE_DRIVE_CREDENTIALS");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const ROOT_FOLDER_ID = Deno.env.get("PARENT_FOLDER_ID") || "1c0Z17arP_odxWuQqHz5PPVf-MeKHQ_oK";
const CATEGORY_VEHICULES = "Historique interventions";
const DELAY_BETWEEN_STEPS_MS = 1500;

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

interface GoogleCredentials {
  client_email: string;
  private_key: string;
}

let cachedCredentials: GoogleCredentials | null = null;

function getCredentials(): GoogleCredentials {
  if (cachedCredentials) return cachedCredentials;
  if (!GOOGLE_CREDENTIALS) throw new Error("Google Drive credentials not configured");
  cachedCredentials = JSON.parse(GOOGLE_CREDENTIALS);
  return cachedCredentials;
}

async function importPrivateKey(pemKey: string): Promise<CryptoKey> {
  const cleanedKey = pemKey
    .replace(/\\n/g, "\n")
    .replace("-----BEGIN PRIVATE KEY-----", "")
    .replace("-----END PRIVATE KEY-----", "")
    .replace(/\r/g, "")
    .replace(/\n/g, "")
    .replace(/\s/g, "");
  
  const keyData = Uint8Array.from(atob(cleanedKey), (c) => c.charCodeAt(0));
  return await crypto.subtle.importKey("pkcs8", keyData, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
}

async function createJWT(credentials: GoogleCredentials): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "RS256", typ: "JWT" };
  const claim = {
    iss: credentials.client_email,
    sub: credentials.client_email,
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now,
    scope: "https://www.googleapis.com/auth/drive",
  };

  const encodedHeader = btoa(JSON.stringify(header)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const encodedClaim = btoa(JSON.stringify(claim)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const message = `${encodedHeader}.${encodedClaim}`;

  const privateKey = await importPrivateKey(credentials.private_key);
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", privateKey, new TextEncoder().encode(message));
  const encodedSignature = btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

  return `${message}.${encodedSignature}`;
}

async function getAccessToken(): Promise<string> {
  const credentials = getCredentials();
  const jwt = await createJWT(credentials);
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }),
  });

  if (!response.ok) throw new Error(`Failed to get access token: ${await response.text()}`);
  const data = await response.json();
  return data.access_token;
}

/**
 * Crée ou récupère un dossier enfant par nom dans un parent.
 */
async function getOrCreateChildFolder(
  accessToken: string,
  parentId: string,
  folderName: string
): Promise<string> {
  const safeName = folderName.replace(/'/g, "''");
  const query = `name='${safeName}' and '${parentId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  const listRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id)`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!listRes.ok) throw new Error(`Failed to list folders: ${await listRes.text()}`);
  const listData = await listRes.json();
  if (listData.files?.length > 0) return listData.files[0].id;

  const createRes = await fetch("https://www.googleapis.com/drive/v3/files", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: folderName,
      mimeType: "application/vnd.google-apps.folder",
      parents: [parentId],
    }),
  });
  if (!createRes.ok) throw new Error(`Failed to create folder ${folderName}: ${await createRes.text()}`);
  const created = await createRes.json();
  return created.id;
}

/**
 * Chaîne: Racine / [Organisation] / Historique interventions / [IMMAT]
 * Un délai entre chaque étape pour éviter le 507.
 */
async function getOrCreateFolderChain(
  accessToken: string,
  rootId: string,
  orgName: string,
  immatriculation: string
): Promise<string> {
  const orgFolderId = await getOrCreateChildFolder(accessToken, rootId, orgName);
  await sleep(DELAY_BETWEEN_STEPS_MS);
  const categoryId = await getOrCreateChildFolder(accessToken, orgFolderId, CATEGORY_VEHICULES);
  await sleep(DELAY_BETWEEN_STEPS_MS);
  const immatFolderId = await getOrCreateChildFolder(accessToken, categoryId, immatriculation);
  return immatFolderId;
}

/**
 * Upload un fichier dans un dossier avec un nom formaté
 */
async function uploadFileToFolder(
  accessToken: string,
  folderId: string,
  file: File,
  fileName: string
): Promise<{ fileId: string; webViewLink: string }> {
  // Étape 1: Créer le fichier avec les métadonnées
  const metadata = {
    name: fileName,
    parents: [folderId],
  };

  const metadataResponse = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(metadata),
  });

  if (!metadataResponse.ok) {
    throw new Error(`Failed to create file metadata: ${await metadataResponse.text()}`);
  }

  const uploadUrl = metadataResponse.headers.get("Location");
  if (!uploadUrl) {
    throw new Error("No upload URL returned");
  }

  // Étape 2: Upload du contenu du fichier
  const arrayBuffer = await file.arrayBuffer();
  const uploadResponse = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": file.type,
      "Content-Length": arrayBuffer.byteLength.toString(),
    },
    body: arrayBuffer,
  });

  if (!uploadResponse.ok) {
    throw new Error(`Failed to upload file content: ${await uploadResponse.text()}`);
  }

  const fileData = await uploadResponse.json();
  const fileId = fileData.id;

  // Étape 3: Obtenir le lien de visualisation
  const linkResponse = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?fields=id,webViewLink`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const linkData = await linkResponse.json();
  return {
    fileId,
    webViewLink: linkData.webViewLink || `https://drive.google.com/file/d/${fileId}/view`,
  };
}

serve(async (req) => {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  };

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    if (req.method === "POST") {
      const formData = await req.formData();
      const file = formData.get("file") as File;
      const immatriculation = (formData.get("immatriculation") as string)?.trim();
      const date = (formData.get("date") as string)?.trim();
      const organization_id = (formData.get("organization_id") as string)?.trim();
      const organization_name = (formData.get("organization_name") as string)?.trim();
      const garage = (formData.get("garage") as string)?.trim();

      if (!file || !immatriculation || !date) {
        return new Response(
          JSON.stringify({ error: "file, immatriculation, and date are required" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      let orgName = organization_name || "Organisation";
      if (!orgName && organization_id && SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
        const orgRes = await fetch(
          `${SUPABASE_URL}/rest/v1/organizations?id=eq.${encodeURIComponent(organization_id)}&select=name`,
          {
            headers: {
              apikey: SUPABASE_SERVICE_ROLE_KEY,
              Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
              Accept: "application/json",
            },
          }
        );
        if (orgRes.ok) {
          const orgData = await orgRes.json();
          if (orgData[0]?.name) orgName = String(orgData[0].name).trim();
        }
      }

      // Nom de fichier: YYYY-MM-DD - Facture [Garage].pdf (règle universal-storage)
      const dateObj = new Date(date);
      const yyyy = dateObj.getFullYear();
      const mm = String(dateObj.getMonth() + 1).padStart(2, "0");
      const dd = String(dateObj.getDate()).padStart(2, "0");
      const formattedDate = `${yyyy}-${mm}-${dd}`;
      const safeGarage = garage ? garage.replace(/[/\\:*?"<>|]/g, "_").trim() : "";
      const fileExtension = (file.name.split(".").pop() || "pdf").toLowerCase();
      const fileName = safeGarage
        ? `${formattedDate} - Facture ${safeGarage}.${fileExtension}`
        : `${formattedDate} - Facture.${fileExtension}`;

      const accessToken = await getAccessToken();
      const folderId = await getOrCreateFolderChain(accessToken, ROOT_FOLDER_ID, orgName, immatriculation);
      const result = await uploadFileToFolder(accessToken, folderId, file, fileName);

      return new Response(
        JSON.stringify({
          success: true,
          fileId: result.fileId,
          webViewLink: result.webViewLink,
          folderId,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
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
