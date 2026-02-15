// ============================================================================
// Edge Function: Google Sheets
// Description: Création et mise à jour de Google Sheets pour les organisations
// Utilise l'API REST de Google directement avec JWT signé via Web Crypto (compatible Deno)
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// Variables d'environnement
const GOOGLE_CREDENTIALS = Deno.env.get("GOOGLE_DRIVE_CREDENTIALS");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

// Dossier Google Drive par défaut où créer les Sheets
const DEFAULT_DRIVE_FOLDER_ID = "1c0Z17arP_odxWuQqHz5PPVf-MeKHQ_oK";

if (!GOOGLE_CREDENTIALS) {
  console.error("❌ GOOGLE_DRIVE_CREDENTIALS not configured");
}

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
    if (!cachedCredentials?.client_email || !cachedCredentials?.private_key) {
      throw new Error("GOOGLE_DRIVE_CREDENTIALS must contain 'client_email' and 'private_key' fields");
    }
    
    // Vérifier que le client_email correspond au Service Account attendu
    const expectedEmail = "admin-949@marchand-gestions.iam.gserviceaccount.com";
    if (cachedCredentials.client_email !== expectedEmail) {
      console.warn(`⚠️ Service Account email mismatch. Expected: ${expectedEmail}, Got: ${cachedCredentials.client_email}`);
    }
    
    // Vérifier le format de la clé privée
    const privateKey = cachedCredentials.private_key;
    if (!privateKey.includes("BEGIN PRIVATE KEY") || !privateKey.includes("END PRIVATE KEY")) {
      console.error(`❌ Format de clé privée invalide. Doit contenir "BEGIN PRIVATE KEY" et "END PRIVATE KEY"`);
      throw new Error("Format de clé privée invalide dans GOOGLE_DRIVE_CREDENTIALS. La clé doit être au format PEM.");
    }
    
    // Vérifier que la clé contient des \n (sauts de ligne)
    if (!privateKey.includes("\n") && !privateKey.includes("\\n")) {
      console.warn(`⚠️ La clé privée ne contient pas de sauts de ligne. Cela peut causer des problèmes de parsing.`);
    }
    
    console.log(`✅ Credentials chargés pour: ${cachedCredentials.client_email}`);
    console.log(`📋 Project ID: ${cachedCredentials.project_id || 'N/A'}`);
    console.log(`🔑 Private key length: ${privateKey.length} chars`);
    return cachedCredentials;
  } catch (parseError) {
    const errorMessage = parseError instanceof Error ? parseError.message : String(parseError);
    console.error(`❌ Erreur parsing credentials. First 100 chars: ${GOOGLE_CREDENTIALS?.substring(0, 100)}`);
    throw new Error(`Invalid JSON in GOOGLE_DRIVE_CREDENTIALS: ${errorMessage}`);
  }
}

/**
 * Convertit une clé privée PEM en CryptoKey pour Web Crypto API
 */
async function importPrivateKey(pemKey: string): Promise<CryptoKey> {
  // Nettoyer la clé PEM
  const pemHeader = "-----BEGIN PRIVATE KEY-----";
  const pemFooter = "-----END PRIVATE KEY-----";
  
  // Gérer les \n littéraux (dans JSON stringifié) et les vrais \n
  let cleanedKey = pemKey
    .replace(/\\n/g, "\n")  // Remplacer \n littéraux par de vrais sauts de ligne
    .replace(pemHeader, "")
    .replace(pemFooter, "")
    .replace(/\r/g, "")     // Supprimer les retours chariot
    .replace(/\n/g, "")      // Supprimer les sauts de ligne
    .replace(/\s/g, "");    // Supprimer tous les espaces restants
  
  console.log(`🔑 Nettoyage clé privée: ${pemKey.length} → ${cleanedKey.length} chars`);
  
  try {
    const keyData = Uint8Array.from(atob(cleanedKey), (c) => c.charCodeAt(0));
    console.log(`✅ Clé privée décodée: ${keyData.length} bytes`);
    
    const cryptoKey = await crypto.subtle.importKey(
      "pkcs8",
      keyData,
      {
        name: "RSASSA-PKCS1-v1_5",
        hash: "SHA-256",
      },
      false,
      ["sign"]
    );
    
    console.log(`✅ Clé privée importée avec succès`);
    return cryptoKey;
  } catch (importError) {
    console.error(`❌ Erreur lors de l'import de la clé privée:`, importError);
    throw new Error(`Impossible d'importer la clé privée. Vérifiez que GOOGLE_DRIVE_CREDENTIALS contient une clé privée valide au format PEM.`);
  }
}

/**
 * Génère un JWT signé pour Google Service Account (utilise Web Crypto API de Deno)
 */
async function generateJWT(credentials: GoogleCredentials, scopes: string[]): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = {
    alg: "RS256",
    typ: "JWT",
  };
  
  const claim = {
    iss: credentials.client_email,
    sub: credentials.client_email,
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600, // 1 heure
    iat: now,
    scope: scopes.join(" "),
  };
  
  const encodedHeader = btoa(JSON.stringify(header)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const encodedClaim = btoa(JSON.stringify(claim)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  
  const message = `${encodedHeader}.${encodedClaim}`;
  
  // Importer la clé privée
  const privateKey = await importPrivateKey(credentials.private_key);
  
  // Signer avec Web Crypto API
  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    privateKey,
    new TextEncoder().encode(message)
  );
  
  // Convertir ArrayBuffer en string base64
  const signatureArray = new Uint8Array(signature);
  let signatureString = "";
  for (let i = 0; i < signatureArray.length; i++) {
    signatureString += String.fromCharCode(signatureArray[i]);
  }
  
  const encodedSignature = btoa(signatureString)
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
  
  const jwt = `${message}.${encodedSignature}`;
  console.log(`🔐 JWT créé: ${jwt.substring(0, 50)}... (longueur totale: ${jwt.length})`);
  return jwt;
}

/**
 * Obtient un token d'accès OAuth2 depuis Google
 */
async function getAccessToken(scopes: string[]): Promise<string> {
  const credentials = getCredentials();
  console.log(`🔑 Génération JWT pour scopes: ${scopes.join(", ")}`);
  console.log(`📧 Service Account: ${credentials.client_email}`);
  
  const jwt = await generateJWT(credentials, scopes);
  console.log(`✅ JWT généré (longueur: ${jwt.length})`);
  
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
    const errorText = await response.text();
    console.error(`❌ Erreur OAuth2: ${response.status} - ${errorText}`);
    
    // Parser l'erreur pour donner plus de détails
    try {
      const errorJson = JSON.parse(errorText);
      if (errorJson.error === "invalid_grant") {
        throw new Error(`JWT invalide ou expiré. Vérifiez que les credentials dans Supabase Secrets sont corrects et que le Service Account existe.`);
      }
      if (errorJson.error === "invalid_scope") {
        throw new Error(`Scope invalide. Vérifiez que les APIs Google Sheets et Google Drive sont activées.`);
      }
    } catch {
      // Si le parsing échoue, utiliser le message d'erreur brut
    }
    
    throw new Error(`Failed to get access token (${response.status}): ${errorText}`);
  }
  
  const data = await response.json();
  console.log(`✅ Token d'accès obtenu (expires in: ${data.expires_in}s)`);
  console.log(`🔑 Token type: ${data.token_type || 'Bearer'}`);
  return data.access_token;
}

/**
 * Extrait l'email de l'utilisateur depuis le JWT dans les headers
 */
function extractUserEmailFromRequest(req: Request): string | null {
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return null;
    }
    
    const token = authHeader.replace("Bearer ", "");
    const parts = token.split(".");
    
    if (parts.length !== 3) {
      return null;
    }
    
    const payload = JSON.parse(atob(parts[1]));
    return payload.email || null;
  } catch (error) {
    console.warn("⚠️ Impossible d'extraire l'email depuis le JWT:", error);
    return null;
  }
}

/**
 * Partage un fichier Google Drive avec un utilisateur en tant qu'éditeur
 */
async function shareFileWithUser(fileId: string, userEmail: string, accessToken: string): Promise<void> {
  const response = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}/permissions`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      role: "writer",
      type: "user",
      emailAddress: userEmail,
    }),
  });
  
  if (!response.ok) {
    const errorText = await response.text();
    // Si la permission existe déjà, c'est OK
    if (errorText.includes("already") || errorText.includes("exists")) {
      console.log(`ℹ️ L'utilisateur ${userEmail} a déjà accès au Sheet`);
      return;
    }
    throw new Error(`Failed to share file: ${errorText}`);
  }
  
  console.log(`✅ Fichier partagé avec ${userEmail} en tant qu'éditeur`);
}

async function getOrCreateSheet(
  organizationId: string,
  organizationName: string,
  creatorEmail?: string | null,
  userGoogleToken?: string | null
): Promise<{ sheetId: string; sheetUrl: string }> {
  // Vérifier si un sheet existe déjà dans Supabase
  const supabaseResponse = await fetch(
    `${SUPABASE_URL}/rest/v1/organization_sheets?organization_id=eq.${organizationId}&select=*`,
    {
      headers: {
        "apikey": SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      },
    }
  );

  if (supabaseResponse.ok) {
    const existingSheets = await supabaseResponse.json();
    if (existingSheets && existingSheets.length > 0) {
      const existing = existingSheets[0];
      console.log(`✅ Sheet exists: ${existing.sheet_id}`);
      
      // Si un utilisateur demande l'accès, lui donner les permissions d'éditeur
      if (creatorEmail) {
        try {
          const accessToken = await getAccessToken([
            "https://www.googleapis.com/auth/drive",
            "https://www.googleapis.com/auth/spreadsheets",
          ]);
          await shareFileWithUser(existing.sheet_id, creatorEmail, accessToken);
          console.log(`✅ Permissions d'éditeur accordées à ${creatorEmail} sur le Sheet existant`);
        } catch (shareError) {
          const errorMsg = shareError instanceof Error ? shareError.message : String(shareError);
          if (errorMsg.includes("already") || errorMsg.includes("exists")) {
            console.log(`ℹ️ L'utilisateur ${creatorEmail} a déjà accès au Sheet`);
          } else {
            console.warn("⚠️ Impossible de partager le Sheet existant avec l'utilisateur:", shareError);
          }
        }
      }
      
      return {
        sheetId: existing.sheet_id,
        sheetUrl: existing.sheet_url,
      };
    }
  }

  // Créer un nouveau Google Sheets
  console.log(`📊 Creating new sheet for: ${organizationName}`);
  
  const sheetName = `Données ${organizationName} - ${new Date().toLocaleDateString("fr-FR")}`;
  console.log(`📝 Sheet name: ${sheetName}`);
  
  // Déterminer si on utilise le token utilisateur ou le Service Account
  const useUserToken = !!userGoogleToken;
  console.log(`🔑 Mode: ${useUserToken ? "Token OAuth utilisateur" : "Service Account"}`);
  
  if (useUserToken) {
    console.log(`✅ Utilisation du token OAuth de l'utilisateur pour créer le Sheet dans son Drive`);
  } else {
    console.log(`📁 Dossier cible par défaut: ${DEFAULT_DRIVE_FOLDER_ID}`);
  }
  
  try {
    let accessToken: string;
    
    if (useUserToken && userGoogleToken) {
      // Utiliser le token OAuth de l'utilisateur directement
      accessToken = userGoogleToken;
      console.log("✅ Utilisation du token OAuth utilisateur");
      console.log(`🔑 Access Token (premiers 20 caractères): ${accessToken.substring(0, 20)}...`);
    } else {
      // Utiliser le Service Account
      console.log("🔑 Génération du token d'accès Service Account...");
      accessToken = await getAccessToken([
        "https://www.googleapis.com/auth/drive",
        "https://www.googleapis.com/auth/spreadsheets",
      ]);
      console.log("✅ Token d'accès Service Account obtenu");
      console.log(`🔑 Access Token (premiers 20 caractères): ${accessToken.substring(0, 20)}...`);
    }
    
    // TEST: Vérifier que le token fonctionne avec une requête simple vers Drive
    if (!useUserToken) {
      // Tests uniquement pour le Service Account
      console.log("🧪 Test: Vérification de l'accès aux APIs (Service Account)...");
      try {
        const testDriveResponse = await fetch("https://www.googleapis.com/drive/v3/about?fields=user", {
          headers: {
            "Authorization": `Bearer ${accessToken}`,
          },
        });
        console.log(`📁 Test Drive API: ${testDriveResponse.status} ${testDriveResponse.statusText}`);
        
        if (testDriveResponse.ok) {
          const driveInfo = await testDriveResponse.json();
          console.log(`✅ Drive API accessible. User: ${driveInfo.user?.emailAddress || 'N/A'}`);
        } else {
          const driveErrorText = await testDriveResponse.text();
          console.error(`❌ Drive API test failed: ${testDriveResponse.status} - ${driveErrorText}`);
          console.warn("⚠️ Le test d'accès Drive a échoué, mais on continue quand même...");
        }
      } catch (testError) {
        console.warn("⚠️ Le test d'accès Drive a échoué, mais on continue quand même...");
      }
    } else {
      // Pour le token utilisateur, juste vérifier qu'il fonctionne
      console.log("🧪 Test: Vérification du token OAuth utilisateur...");
      try {
        const testDriveResponse = await fetch("https://www.googleapis.com/drive/v3/about?fields=user", {
          headers: {
            "Authorization": `Bearer ${accessToken}`,
          },
        });
        if (testDriveResponse.ok) {
          const driveInfo = await testDriveResponse.json();
          console.log(`✅ Token OAuth utilisateur valide. User: ${driveInfo.user?.emailAddress || 'N/A'}`);
        } else {
          const driveErrorText = await testDriveResponse.text();
          console.error(`❌ Token OAuth utilisateur invalide: ${testDriveResponse.status} - ${driveErrorText}`);
          throw new Error(`Le token OAuth Google de l'utilisateur n'est pas valide. Veuillez vous reconnecter à Google Drive dans les paramètres de votre compte.`);
        }
      } catch (testError) {
        if (testError instanceof Error && testError.message.includes("token OAuth")) {
          throw testError;
        }
        console.warn("⚠️ Le test du token OAuth a échoué, mais on continue quand même...");
      }
    }
    
    // Créer le spreadsheet via l'API Drive v3
    if (useUserToken) {
      console.log("📝 Tentative de création du spreadsheet dans le Drive de l'utilisateur...");
    } else {
      console.log("📝 Tentative de création du spreadsheet dans le dossier Drive...");
      console.log(`📁 Dossier cible: ${DEFAULT_DRIVE_FOLDER_ID}`);
    }
    
    // Étape 1: Créer le fichier Sheet via Drive API
    const createBody: any = {
      name: sheetName,
      mimeType: "application/vnd.google-apps.spreadsheet",
    };
    
    // Si on utilise le Service Account, créer dans le dossier partagé
    // Si on utilise le token utilisateur, créer dans son Drive racine (pas de parent)
    if (!useUserToken) {
      createBody.parents = [DEFAULT_DRIVE_FOLDER_ID];
    }
    
    let driveCreateResponse = await fetch("https://www.googleapis.com/drive/v3/files", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(createBody),
    });
    
    let sheetId: string;
    let lastErrorText: string | null = null;
    
    // Si la création dans le dossier échoue avec 403, essayer de créer dans le Drive racine puis partager
    if (!driveCreateResponse.ok && driveCreateResponse.status === 403) {
      lastErrorText = await driveCreateResponse.text();
      console.warn(`⚠️ Impossible de créer directement dans le dossier (403).`);
      console.warn(`📄 Erreur: ${lastErrorText}`);
      console.warn(`🔄 Tentative alternative: création dans le Drive racine du Service Account...`);
      
      // Créer dans le Drive racine du Service Account (sans parent)
      driveCreateResponse = await fetch("https://www.googleapis.com/drive/v3/files", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: sheetName,
          mimeType: "application/vnd.google-apps.spreadsheet",
        }),
      });
      
      if (driveCreateResponse.ok) {
        const driveFile = await driveCreateResponse.json();
        sheetId = driveFile.id;
        console.log(`✅ Fichier créé dans le Drive racine du Service Account: ${sheetId}`);
        
        // Partager le fichier avec le dossier (en ajoutant le dossier comme parent)
        console.log(`📁 Tentative de partage du fichier avec le dossier ${DEFAULT_DRIVE_FOLDER_ID}...`);
        const shareResponse = await fetch(`https://www.googleapis.com/drive/v3/files/${sheetId}?addParents=${DEFAULT_DRIVE_FOLDER_ID}&fields=id,parents`, {
          method: "PATCH",
          headers: {
            "Authorization": `Bearer ${accessToken}`,
          },
        });
        
        if (shareResponse.ok) {
          const shareResult = await shareResponse.json();
          console.log(`✅ Fichier partagé avec le dossier. Parents: ${shareResult.parents?.join(", ") || "aucun"}`);
        } else {
          const shareError = await shareResponse.text();
          console.warn(`⚠️ Impossible de partager le fichier avec le dossier: ${shareResponse.status} - ${shareError}`);
          console.warn(`ℹ️ Le fichier a été créé dans le Drive racine mais n'a pas pu être ajouté au dossier.`);
          console.warn(`ℹ️ Sheet ID: ${sheetId} - Vous pouvez le déplacer manuellement si nécessaire.`);
        }
      } else {
        lastErrorText = await driveCreateResponse.text();
        console.error(`❌ La création dans le Drive racine a aussi échoué: ${driveCreateResponse.status}`);
        console.error(`📄 Erreur: ${lastErrorText}`);
        // On va dans le bloc d'erreur ci-dessous
      }
    }
    
    if (!driveCreateResponse.ok) {
      const errorText = lastErrorText || await driveCreateResponse.text();
      console.error(`❌ Erreur création fichier Drive: ${driveCreateResponse.status}`);
      console.error(`📄 Réponse complète: ${errorText}`);
      
      // Parser l'erreur pour donner plus de détails
      let detailedError = `Failed to create spreadsheet file in Drive (${driveCreateResponse.status}): ${errorText}`;
      
      try {
        const errorJson = JSON.parse(errorText);
        
        // Vérifier si c'est un problème de quota de stockage
        if (errorJson.error?.reason === "storageQuotaExceeded" || 
            errorJson.error?.message?.includes("storage quota") ||
            errorJson.error?.message?.includes("quota has been exceeded")) {
          
          if (useUserToken) {
            detailedError = `❌ ERREUR : QUOTA DE STOCKAGE GOOGLE DRIVE DÉPASSÉ

Votre compte Google a atteint sa limite de stockage Google Drive.

🔧 SOLUTIONS :

1️⃣ LIBÉRER DE L'ESPACE DANS VOTRE GOOGLE DRIVE :
   → Allez sur : https://drive.google.com/drive/my-drive
   → Supprimez les fichiers inutiles ou anciens
   → Videz la corbeille Google Drive

2️⃣ VÉRIFIER VOTRE ESPACE DISPONIBLE :
   → Allez sur : https://drive.google.com/drive/quota
   → Vérifiez l'espace utilisé et disponible
   → Les comptes Google gratuits ont 15 Go de stockage

3️⃣ UPGRADE DU PLAN GOOGLE WORKSPACE (si nécessaire) :
   → Si vous avez besoin de plus d'espace, considérez un upgrade vers Google Workspace
   → https://workspace.google.com/pricing.html

💡 NOTE : Les fichiers Google (Sheets, Docs, Slides) comptent dans le quota de stockage même s'ils sont "légers".`;
          } else {
            detailedError = `❌ ERREUR : QUOTA DE STOCKAGE GOOGLE DRIVE DÉPASSÉ

Le Service Account a atteint sa limite de stockage Google Drive.

🔧 SOLUTIONS :

1️⃣ UTILISER VOTRE PROPRE GOOGLE DRIVE (RECOMMANDÉ) :
   → Allez dans "Mon Compte" → Connectez-vous à Google Drive
   → Les Sheets seront créés dans votre Drive personnel (pas de limite de quota partagé)

2️⃣ LIBÉRER DE L'ESPACE DANS LE SERVICE ACCOUNT :
   → Le Service Account a atteint sa limite de stockage
   → Contactez l'administrateur pour libérer de l'espace

3️⃣ VÉRIFIER L'ESPACE DISPONIBLE :
   → Allez sur : https://drive.google.com/drive/quota
   → Vérifiez l'espace utilisé et disponible
   → Les comptes Google gratuits ont 15 Go de stockage

💡 NOTE : Les fichiers Google (Sheets, Docs, Slides) comptent dans le quota de stockage même s'ils sont "légers".`;
          }
        } else if (errorJson.error?.code === 403) {
          detailedError = `❌ ERREUR 403 PERMISSION_DENIED

Le Service Account n'a pas les permissions nécessaires pour créer des fichiers dans le dossier Google Drive.

🔧 SOLUTIONS (dans l'ordre) :

1️⃣ VÉRIFIER LES PERMISSIONS IAM :
   → https://console.cloud.google.com/iam-admin/iam?project=marchand-gestions
   → Cherchez : admin-949@marchand-gestions.iam.gserviceaccount.com
   → Vérifiez qu'il a le rôle "Editor" ou "Owner"

2️⃣ PARTAGER LE DOSSIER GOOGLE DRIVE (CRITIQUE - OBLIGATOIRE) :
   → https://drive.google.com/drive/folders/1c0Z17arP_odxWuQqHz5PPFv-MeKHQ_oK
   → Cliquez sur "Partager" (en haut à droite)
   → Ajoutez : admin-949@marchand-gestions.iam.gserviceaccount.com
   → Rôle : "Éditeur" (Editor) - PAS "Lecteur" !
   → Décochez "Notifier les personnes"
   → Cliquez sur "Partager"
   → ⚠️ ATTENDEZ 30 secondes après le partage pour que les permissions se propagent

3️⃣ VÉRIFIER LES APIs ACTIVÉES :
   → https://console.cloud.google.com/apis/library?project=marchand-gestions
   → Vérifiez que "Google Sheets API" et "Google Drive API" sont activées

4️⃣ VÉRIFIER LES CREDENTIALS DANS SUPABASE :
   → https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/settings/functions
   → Section "Secrets" → GOOGLE_DRIVE_CREDENTIALS
   → Vérifiez que le JSON est valide et que client_email correspond

📊 LOGS DÉTAILLÉS :
   → https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/logs/edge-functions
   → Sélectionnez "google-sheets" pour voir les logs de diagnostic

💡 NOTE IMPORTANTE : 
   - Même avec le rôle "Owner" dans IAM, le Service Account DOIT avoir accès explicite au dossier Google Drive.
   - Le dossier DOIT être partagé avec le Service Account avec le rôle "Éditeur" (Editor), pas "Lecteur" (Viewer).
   - Après le partage, attendez 30 secondes avant de réessayer.`;
        }
      } catch {
        // Si le parsing échoue, utiliser le texte brut
      }
      
      throw new Error(detailedError);
    }
    
    // Si sheetId n'est pas encore défini, c'est que la création dans le dossier a réussi
    if (!sheetId) {
      const driveFile = await driveCreateResponse.json();
      sheetId = driveFile.id;
    }
    
    console.log("✅ Fichier Sheet créé dans Drive");
    console.log("📋 Spreadsheet ID:", sheetId);
    
    // Étape 2: Ajouter les onglets via l'API Sheets
    console.log("📊 Ajout des onglets au spreadsheet...");
    
    // D'abord, récupérer les informations du Sheet pour obtenir l'ID de l'onglet par défaut
    const sheetInfoResponse = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}`, {
      headers: {
        "Authorization": `Bearer ${accessToken}`,
      },
    });
    
    let requests: any[] = [];
    
    if (sheetInfoResponse.ok) {
      const sheetInfo = await sheetInfoResponse.json();
      const defaultSheetId = sheetInfo.sheets?.[0]?.properties?.sheetId;
      
      if (defaultSheetId !== undefined) {
        // Renommer l'onglet par défaut en "Chauffeurs" au lieu de le supprimer
        requests.push({
          updateSheetProperties: {
            properties: {
              sheetId: defaultSheetId,
              title: "Chauffeurs",
            },
            fields: "title",
          },
        });
      } else {
        // Si on ne peut pas récupérer l'ID, ajouter un nouvel onglet
        requests.push({
          addSheet: {
            properties: {
              title: "Chauffeurs",
            },
          },
        });
      }
    } else {
      // Si on ne peut pas récupérer les infos, ajouter simplement les onglets
      requests.push({
        addSheet: {
          properties: {
            title: "Chauffeurs",
          },
        },
      });
    }
    
    // Ajouter les autres onglets
    requests.push(
      {
        addSheet: {
          properties: {
            title: "Liste_Véhicules",
          },
        },
      },
      {
        addSheet: {
          properties: {
            title: "CTVPRévision",
          },
        },
      }
    );
    
    const sheetsUpdateResponse = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}:batchUpdate`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        requests,
      }),
    });
    
    if (!sheetsUpdateResponse.ok) {
      const errorText = await sheetsUpdateResponse.text();
      console.warn(`⚠️ Erreur lors de l'ajout des onglets: ${sheetsUpdateResponse.status} - ${errorText}`);
      // On continue quand même, le Sheet est créé
    } else {
      console.log("✅ Onglets configurés avec succès");
    }
    
    // Le Sheet est déjà dans le dossier, pas besoin de le déplacer
    console.log(`✅ Sheet créé directement dans le dossier Drive: ${DEFAULT_DRIVE_FOLDER_ID}`);
    
    // Partager le Sheet avec l'utilisateur qui l'a créé (éditeur par défaut)
    if (creatorEmail) {
      try {
        await shareFileWithUser(sheetId, creatorEmail, accessToken);
      } catch (shareError) {
        console.warn("⚠️ Impossible de partager le Sheet avec l'utilisateur:", shareError);
      }
    }
    
    const sheetUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/edit`;

    // Sauvegarder dans Supabase
    await fetch(`${SUPABASE_URL}/rest/v1/organization_sheets`, {
      method: "POST",
      headers: {
        "apikey": SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        "Content-Type": "application/json",
        "Prefer": "return=representation",
      },
      body: JSON.stringify({
        organization_id: organizationId,
        sheet_id: sheetId,
        sheet_url: sheetUrl,
        sheet_name: sheetName,
        last_sync_at: new Date().toISOString(),
      }),
    });

    console.log(`✅ Sheet created: ${sheetUrl}`);
    return { sheetId, sheetUrl };
  } catch (error) {
    console.error("❌ Error creating Google Sheet:", error);
    
    // Retourner un message d'erreur plus détaillé
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("📄 Message d'erreur complet:", errorMessage);
    
    throw error;
  }
}

/**
 * Met à jour les onglets avec des données pré-formatées
 */
async function updateSheetsWithFormattedData(
  organizationId: string,
  formattedData: {
    chauffeurs: string[][];
    liste_vehicules: string[][];
    ctvp_revision: string[][];
  },
  userGoogleToken?: string
): Promise<void> {
  // Récupérer le sheet ID depuis Supabase
  const supabaseResponse = await fetch(
    `${SUPABASE_URL}/rest/v1/organization_sheets?organization_id=eq.${organizationId}&select=sheet_id`,
    {
      headers: {
        "apikey": SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      },
    }
  );

  if (!supabaseResponse.ok) {
    throw new Error("Failed to fetch sheet ID from database");
  }

  const sheetData = await supabaseResponse.json();
  if (!sheetData || sheetData.length === 0) {
    throw new Error("No sheet found for this organization");
  }

  const sheetId = sheetData[0].sheet_id;
  
  // Utiliser le token utilisateur s'il est fourni, sinon utiliser le Service Account
  let accessToken: string;
  if (userGoogleToken) {
    console.log("🔑 Utilisation du token OAuth utilisateur pour la mise à jour");
    accessToken = userGoogleToken;
  } else {
    console.log("📁 Utilisation du Service Account pour la mise à jour");
    accessToken = await getAccessToken([
      "https://www.googleapis.com/auth/spreadsheets",
    ]);
  }

  // Mettre à jour chaque onglet avec les données pré-formatées
  await Promise.all([
    fetch(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/Chauffeurs!A1?valueInputOption=RAW`, {
      method: "PUT",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        values: formattedData.chauffeurs,
      }),
    }),
    fetch(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/Liste_Véhicules!A1?valueInputOption=RAW`, {
      method: "PUT",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        values: formattedData.liste_vehicules,
      }),
    }),
    fetch(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/CTVPRévision!A1?valueInputOption=RAW`, {
      method: "PUT",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        values: formattedData.ctvp_revision,
      }),
    }),
  ]);

  // Appliquer le formatage automatique de tableau pour chaque onglet
  console.log("🎨 Application du formatage de tableau...");
  
  // Récupérer les IDs des onglets
  const sheetInfoResponse = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}`, {
    headers: {
      "Authorization": `Bearer ${accessToken}`,
    },
  });
  
  if (sheetInfoResponse.ok) {
    const sheetInfo = await sheetInfoResponse.json();
    const sheets = sheetInfo.sheets || [];
    
    // Créer un mapping nom d'onglet -> sheetId
    const sheetIdMap = new Map<string, number>();
    sheets.forEach((sheet: any) => {
      const title = sheet.properties.title;
      const id = sheet.properties.sheetId;
      sheetIdMap.set(title, id);
    });
    
    // Préparer les requêtes de formatage pour chaque onglet
    const formatRequests: any[] = [];
    
    // Formatage pour chaque onglet
    ['Chauffeurs', 'Liste_Véhicules', 'CTVPRévision'].forEach((sheetName) => {
      const sheetIdForFormat = sheetIdMap.get(sheetName);
      if (sheetIdForFormat === undefined) {
        console.warn(`⚠️ Onglet "${sheetName}" non trouvé pour le formatage`);
        return;
      }
      
      // Compter le nombre de lignes et colonnes
      const data = formattedData[
        sheetName === 'Chauffeurs' ? 'chauffeurs' :
        sheetName === 'Liste_Véhicules' ? 'liste_vehicules' :
        'ctvp_revision'
      ];
      
      if (!data || data.length === 0) return;
      
      const numRows = data.length;
      const numCols = data[0]?.length || 0;
      
      if (numRows === 0 || numCols === 0) return;
      
      // 1. Formatage du header (ligne 1) : fond vert foncé, texte blanc, gras
      formatRequests.push({
        repeatCell: {
          range: {
            sheetId: sheetIdForFormat,
            startRowIndex: 0,
            endRowIndex: 1,
            startColumnIndex: 0,
            endColumnIndex: numCols,
          },
          cell: {
            userEnteredFormat: {
              backgroundColor: {
                red: 0.2,
                green: 0.6,
                blue: 0.3,
              },
              textFormat: {
                foregroundColor: {
                  red: 1.0,
                  green: 1.0,
                  blue: 1.0,
                },
                bold: true,
                fontSize: 11,
              },
              horizontalAlignment: 'CENTER',
            },
          },
          fields: 'userEnteredFormat(backgroundColor,textFormat,horizontalAlignment)',
        },
      });
      
      // 2. Ajouter des filtres automatiques sur la ligne 1
      formatRequests.push({
        setBasicFilter: {
          range: {
            sheetId: sheetIdForFormat,
            startRowIndex: 0,
            endRowIndex: numRows,
            startColumnIndex: 0,
            endColumnIndex: numCols,
          },
        },
      });
      
      // 3. Formatage des lignes de données : bordures et alternance de couleurs
      formatRequests.push({
        updateBorders: {
          range: {
            sheetId: sheetIdForFormat,
            startRowIndex: 0,
            endRowIndex: numRows,
            startColumnIndex: 0,
            endColumnIndex: numCols,
          },
          top: { style: 'SOLID', width: 1, color: { red: 0.8, green: 0.8, blue: 0.8 } },
          bottom: { style: 'SOLID', width: 1, color: { red: 0.8, green: 0.8, blue: 0.8 } },
          left: { style: 'SOLID', width: 1, color: { red: 0.8, green: 0.8, blue: 0.8 } },
          right: { style: 'SOLID', width: 1, color: { red: 0.8, green: 0.8, blue: 0.8 } },
          innerHorizontal: { style: 'SOLID', width: 1, color: { red: 0.9, green: 0.9, blue: 0.9 } },
          innerVertical: { style: 'SOLID', width: 1, color: { red: 0.9, green: 0.9, blue: 0.9 } },
        },
      });
    });
    
    // Appliquer tous les formatages en une seule requête batchUpdate
    if (formatRequests.length > 0) {
      const formatResponse = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}:batchUpdate`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          requests: formatRequests,
        }),
      });
      
      if (formatResponse.ok) {
        console.log(`✅ Formatage de tableau appliqué avec succès (${formatRequests.length} requêtes)`);
      } else {
        const errorText = await formatResponse.text();
        console.warn(`⚠️ Erreur lors du formatage (non bloquant): ${formatResponse.status} - ${errorText}`);
      }
    }
  } else {
    console.warn('⚠️ Impossible de récupérer les infos du Sheet pour le formatage');
  }

  // Mettre à jour last_sync_at dans Supabase
  await fetch(
    `${SUPABASE_URL}/rest/v1/organization_sheets?organization_id=eq.${organizationId}`,
    {
      method: "PATCH",
      headers: {
        "apikey": SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        last_sync_at: new Date().toISOString(),
      }),
    }
  );

  console.log(`✅ Sheets updated successfully (3 onglets)`);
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
    const { method } = req;
    const url = new URL(req.url);
    const path = url.pathname.split("/").pop() || "";

    let body: any = {};
    if (method === "POST") {
      try {
        const text = await req.text();
        if (text && text.trim()) {
          body = JSON.parse(text);
        }
      } catch (e) {
        return new Response(
          JSON.stringify({ error: "Invalid JSON body" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    const action = body.action || path;

    // Action pour nettoyer les fichiers du Service Account
    if ((action === "cleanup-files" || path === "cleanup-files") && method === "POST") {
      try {
        console.log("🧹 Nettoyage des fichiers du Service Account...");
        
        const accessToken = await getAccessToken([
          "https://www.googleapis.com/auth/drive",
        ]);
        
        // Lister uniquement les fichiers possédés par le Service Account
        const serviceAccountEmail = getCredentials().client_email;
        const listResponse = await fetch(
          `https://www.googleapis.com/drive/v3/files?q=mimeType='application/vnd.google-apps.spreadsheet' and '${serviceAccountEmail}' in owners&fields=files(id,name,createdTime,size,owners)&pageSize=100`,
          {
            headers: {
              "Authorization": `Bearer ${accessToken}`,
            },
          }
        );
        
        if (!listResponse.ok) {
          const errorText = await listResponse.text();
          throw new Error(`Failed to list files: ${listResponse.status} - ${errorText}`);
        }
        
        const filesData = await listResponse.json();
        const files = filesData.files || [];
        
        console.log(`📊 ${files.length} fichier(s) possédé(s) par le Service Account trouvé(s)`);
        
        if (files.length === 0) {
          return new Response(
            JSON.stringify({ 
              success: true, 
              message: "Aucun fichier possédé par le Service Account à nettoyer",
              deleted: 0,
              note: "Les fichiers partagés avec le Service Account mais créés par d'autres utilisateurs ne peuvent pas être supprimés automatiquement."
            }),
            { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        
        // Supprimer les fichiers (garder seulement les 5 plus récents)
        const sortedFiles = files.sort((a: any, b: any) => 
          new Date(b.createdTime).getTime() - new Date(a.createdTime).getTime()
        );
        
        const filesToDelete = sortedFiles.slice(5); // Garder les 5 plus récents
        let deletedCount = 0;
        const errors: string[] = [];
        const skipped: string[] = [];
        
        for (const file of filesToDelete) {
          try {
            // Vérifier d'abord si le Service Account est bien propriétaire
            const fileInfoResponse = await fetch(
              `https://www.googleapis.com/drive/v3/files/${file.id}?fields=owners`,
              {
                headers: {
                  "Authorization": `Bearer ${accessToken}`,
                },
              }
            );
            
            if (fileInfoResponse.ok) {
              const fileInfo = await fileInfoResponse.json();
              const isOwner = fileInfo.owners?.some((owner: any) => owner.emailAddress === serviceAccountEmail);
              
              if (!isOwner) {
                skipped.push(`${file.name}: Le Service Account n'est pas propriétaire de ce fichier`);
                console.warn(`⚠️ Fichier ignoré (pas propriétaire): ${file.name}`);
                continue;
              }
            }
            
            const deleteResponse = await fetch(
              `https://www.googleapis.com/drive/v3/files/${file.id}`,
              {
                method: "DELETE",
                headers: {
                  "Authorization": `Bearer ${accessToken}`,
                },
              }
            );
            
            if (deleteResponse.ok) {
              deletedCount++;
              console.log(`✅ Fichier supprimé: ${file.name} (${file.id})`);
            } else {
              const errorText = await deleteResponse.text();
              let errorMessage = `${file.name}: `;
              try {
                const errorJson = JSON.parse(errorText);
                if (errorJson.error?.reason === "insufficientFilePermissions") {
                  errorMessage += "Permissions insuffisantes (le fichier a peut-être été créé par un autre utilisateur)";
                } else {
                  errorMessage += errorJson.error?.message || errorText;
                }
              } catch {
                errorMessage += errorText;
              }
              errors.push(errorMessage);
              console.warn(`⚠️ Impossible de supprimer ${file.name}: ${deleteResponse.status}`);
            }
          } catch (error) {
            errors.push(`${file.name}: ${error instanceof Error ? error.message : String(error)}`);
          }
        }
        
        let message = `${deletedCount} fichier(s) supprimé(s), ${sortedFiles.length - filesToDelete.length} conservé(s)`;
        if (errors.length > 0) {
          message += `. ${errors.length} fichier(s) n'ont pas pu être supprimé(s) (permissions insuffisantes)`;
        }
        
        return new Response(
          JSON.stringify({ 
            success: true, 
            message,
            deleted: deletedCount,
            kept: sortedFiles.length - filesToDelete.length,
            skipped: skipped.length,
            errors: errors.length > 0 ? errors : undefined,
            note: errors.length > 0 ? "Certains fichiers ne peuvent pas être supprimés car le Service Account n'a pas les permissions nécessaires. Ces fichiers ont probablement été créés par un autre utilisateur." : undefined
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      } catch (error) {
        console.error("❌ Erreur lors du nettoyage:", error);
        return new Response(
          JSON.stringify({ 
            error: error instanceof Error ? error.message : String(error) 
          }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    if ((action === "get-or-create" || path === "get-or-create") && method === "POST") {
      const { organizationId, organizationName } = body;
      
      if (!organizationId || !organizationName) {
        return new Response(
          JSON.stringify({ error: "organizationId and organizationName are required" }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      const creatorEmail = extractUserEmailFromRequest(req);
      if (creatorEmail) {
        console.log(`👤 Utilisateur créateur détecté: ${creatorEmail}`);
      }

      // Récupérer le token OAuth Google de l'utilisateur s'il est fourni
      const userGoogleToken = body.userGoogleToken || null;
      if (userGoogleToken) {
        console.log(`🔑 Token OAuth utilisateur fourni (premiers 20 caractères): ${userGoogleToken.substring(0, 20)}...`);
      } else {
        console.log(`ℹ️ Aucun token OAuth utilisateur fourni, utilisation du Service Account`);
      }

      const { sheetId, sheetUrl } = await getOrCreateSheet(organizationId, organizationName, creatorEmail, userGoogleToken);
      
      return new Response(
        JSON.stringify({
          id: sheetId,
          organization_id: organizationId,
          sheet_id: sheetId,
          sheet_url: sheetUrl,
          sheet_name: `Données ${organizationName}`,
        }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    if ((action === "update-sheets" || path === "update-sheets") && method === "POST") {
      const { organizationId, data, userGoogleToken } = body;
      
      if (!organizationId || !data) {
        return new Response(
          JSON.stringify({ error: "organizationId and data are required" }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      if (!data.chauffeurs || !data.liste_vehicules || !data.ctvp_revision) {
        return new Response(
          JSON.stringify({ error: "data must contain chauffeurs, liste_vehicules, and ctvp_revision arrays" }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      await updateSheetsWithFormattedData(organizationId, data, userGoogleToken);
      
      return new Response(
        JSON.stringify({ success: true }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    return new Response(
      JSON.stringify({ error: "Not found" }),
      { status: 404, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error) {
    console.error("❌ Error:", error);
    
    let errorMessage = error instanceof Error ? error.message : String(error);
    
    // Si l'erreur contient déjà des instructions détaillées, les retourner telles quelles
    // Sinon, retourner un message générique avec un lien vers les logs
    if (!errorMessage.includes("SOLUTIONS") && !errorMessage.includes("VÉRIFIER")) {
      errorMessage = `Erreur lors de l'exécution de l'Edge Function: ${errorMessage}\n\n📊 Consultez les logs détaillés dans Supabase Dashboard:\n→ https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/logs/edge-functions\n→ Sélectionnez "google-sheets" pour voir les logs de diagnostic`;
    }
    
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
});
