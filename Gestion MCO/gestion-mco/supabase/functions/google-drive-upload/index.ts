// ============================================================================
// Edge Function: Google Drive Upload
// Description: Upload sécurisé de fichiers vers Google Drive
// ⚠️ Les credentials ne sont JAMAIS exposés au client
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
// IMPORTANT: GoogleAuth vient de google-auth-library, pas de @googleapis/drive
import { GoogleAuth } from "https://esm.sh/google-auth-library@9.0.0?target=deno";
import { drive_v3 } from "https://esm.sh/@googleapis/drive@8.0.0?target=deno";

// Charger les credentials depuis les secrets Supabase
const GOOGLE_CREDENTIALS = Deno.env.get("GOOGLE_DRIVE_CREDENTIALS");

if (!GOOGLE_CREDENTIALS) {
  console.error("❌ GOOGLE_DRIVE_CREDENTIALS not configured");
}

// Fonction pour parser les credentials
function getGoogleAuth() {
  if (!GOOGLE_CREDENTIALS) {
    throw new Error("Google Drive credentials not configured");
  }

  const credentials = JSON.parse(GOOGLE_CREDENTIALS);
  
  return new GoogleAuth({
    credentials,
    scopes: ["https://www.googleapis.com/auth/drive.file"],
  });
}

// Fonction pour uploader un fichier vers Google Drive
async function uploadFileToDrive(
  file: File,
  folderId: string,
  fileName: string
): Promise<{ fileId: string; webViewLink: string }> {
  const auth = await getGoogleAuth();
  const drive = new drive_v3.Drive({ auth });

  // Convertir le fichier en buffer
  const buffer = await file.arrayBuffer();
  const blob = new Blob([buffer]);

  const fileMetadata = {
    name: fileName,
    parents: [folderId],
  };

  const media = {
    mimeType: file.type,
    body: blob,
  };

  const response = await drive.files.create({
    requestBody: fileMetadata,
    media: media,
    fields: "id, webViewLink",
  });

  if (!response.data.id) {
    throw new Error("Failed to upload file to Google Drive");
  }

  return {
    fileId: response.data.id,
    webViewLink: response.data.webViewLink || "",
  };
}

// Fonction pour supprimer un fichier de Google Drive
async function deleteFileFromDrive(fileId: string): Promise<void> {
  const auth = await getGoogleAuth();
  const drive = new drive_v3.Drive({ auth });

  await drive.files.delete({
    fileId: fileId,
  });
}

// Fonction pour obtenir un lien de téléchargement
async function getDownloadLink(fileId: string): Promise<string> {
  const auth = await getGoogleAuth();
  const drive = new drive_v3.Drive({ auth });

  const response = await drive.files.get({
    fileId: fileId,
    fields: "webContentLink",
  });

  return response.data.webContentLink || "";
}

// Handler principal
serve(async (req) => {
  // CORS headers
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
  };

  // Handle OPTIONS request
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const path = url.pathname;

    // Route: POST /upload - Upload un fichier
    if (path.endsWith("/upload") && req.method === "POST") {
      const formData = await req.formData();
      const file = formData.get("file") as File;
      const folderId = formData.get("folderId") as string;
      const fileName = formData.get("fileName") as string;

      if (!file) {
        return new Response(
          JSON.stringify({ error: "No file provided" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (!folderId) {
        return new Response(
          JSON.stringify({ error: "No folderId provided" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      console.log(`📤 Uploading file: ${fileName || file.name} to folder: ${folderId}`);

      const result = await uploadFileToDrive(
        file,
        folderId,
        fileName || file.name
      );

      console.log(`✅ File uploaded successfully: ${result.fileId}`);

      return new Response(
        JSON.stringify({
          success: true,
          fileId: result.fileId,
          webViewLink: result.webViewLink,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Route: DELETE /delete/:fileId - Supprimer un fichier
    if (path.includes("/delete/") && req.method === "DELETE") {
      const fileId = path.split("/delete/")[1];

      if (!fileId) {
        return new Response(
          JSON.stringify({ error: "No fileId provided" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      console.log(`🗑️ Deleting file: ${fileId}`);
      await deleteFileFromDrive(fileId);
      console.log(`✅ File deleted successfully`);

      return new Response(
        JSON.stringify({ success: true }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Route: GET /download/:fileId - Obtenir un lien de téléchargement
    if (path.includes("/download/") && req.method === "GET") {
      const fileId = path.split("/download/")[1];

      if (!fileId) {
        return new Response(
          JSON.stringify({ error: "No fileId provided" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      console.log(`⬇️ Getting download link for file: ${fileId}`);
      const downloadLink = await getDownloadLink(fileId);
      console.log(`✅ Download link retrieved`);

      return new Response(
        JSON.stringify({ success: true, downloadLink }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Route non trouvée
    return new Response(
      JSON.stringify({ error: "Route not found" }),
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
