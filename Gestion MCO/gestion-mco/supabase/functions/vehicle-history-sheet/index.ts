// ============================================================================
// Edge Function: Vehicle History Sheet
// Description: Logique universal-storage — Racine / [Organisation] / Historique interventions / [IMMAT]
// Un fichier Google Sheet "Historique" par véhicule, dans le dossier de l'immatriculation.
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// Variables d'environnement
const GOOGLE_CREDENTIALS = Deno.env.get("GOOGLE_DRIVE_CREDENTIALS");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
// Racine stockage (règle universal-storage-logic)
const ROOT_FOLDER_ID = Deno.env.get("PARENT_FOLDER_ID") || "1c0Z17arP_odxWuQqHz5PPVf-MeKHQ_oK";
const CATEGORY_VEHICULES = "Historique interventions";
// Si défini, les nouveaux Sheets sont transférés à cette adresse → le stockage compte sur TON quota Google
const DRIVE_STORAGE_OWNER_EMAIL = Deno.env.get("DRIVE_STORAGE_OWNER_EMAIL") || "";
/** Délai entre chaque création (dossier ou fichier) pour laisser Google traiter et limiter le 507 */
const DELAY_BETWEEN_STEPS_MS = 1800;

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * ========================================
 * FONCTIONS DE FORMATAGE (Règle Formatage-Donnees-Standard)
 * ========================================
 */

/**
 * Formate un kilométrage avec espace insécable comme séparateur de milliers
 * Règle: 29052 → 29 052, 458258 → 458 258
 */
function formatKilometrage(km: number | string | null | undefined): string {
  if (km === null || km === undefined || km === '') return '';
  
  const num = typeof km === 'string' ? parseInt(km.replace(/\s/g, '')) : km;
  if (isNaN(num)) return '';
  
  // Utiliser regex pour ajouter espaces insécables
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
}

/**
 * Formate un NOM DE FAMILLE en MAJUSCULES complètes
 * Règle: Dupont → DUPONT
 */
function formatNomFamille(nom: string): string {
  if (!nom) return '';
  return nom.trim().toUpperCase();
}

/**
 * Formate un texte en Title Case (majuscule à chaque mot)
 * Règle: moteur diesel turbo → Moteur Diesel Turbo
 */
function formatTitleCase(text: string): string {
  if (!text) return '';
  
  return text
    .trim()
    .toLowerCase()
    .split(' ')
    .map(word => {
      if (word.length === 0) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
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
 * Alias pour getOrCreateChildFolder (upload-facture utilise ce nom).
 */
async function findOrCreateFolder(
  accessToken: string,
  folderName: string,
  parentId: string
): Promise<string> {
  return getOrCreateChildFolder(accessToken, parentId, folderName);
}

/**
 * Crée ou récupère un dossier par son nom dans un parent. Retourne l'ID du dossier.
 */
async function getOrCreateChildFolder(
  accessToken: string,
  parentId: string,
  folderName: string
): Promise<string> {
  const safeName = folderName.replace(/'/g, "''");
  const query = `name='${safeName}' and '${parentId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  const listRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id)&supportsAllDrives=true&includeItemsFromAllDrives=true`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!listRes.ok) throw new Error(`Failed to list folders: ${await listRes.text()}`);
  const listData = await listRes.json();
  if (listData.files?.length > 0) return listData.files[0].id;

  const createRes = await fetch("https://www.googleapis.com/drive/v3/files?supportsAllDrives=true", {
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
 * Chaîne de dossiers : Racine / [Organisation] / Historique interventions / [IMMAT]
 * Retourne l'ID du dossier feuille (immat). Un délai entre chaque étape pour éviter le 507.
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
 * Liste les Sheets dans un dossier (pour cleanup quota)
 */
async function listSheetsInFolder(accessToken: string, folderId: string): Promise<Array<{ id: string; name: string; createdTime: string }>> {
  const query = `'${folderId}' in parents and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false`;
  const response = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name,createdTime)&orderBy=createdTime desc&supportsAllDrives=true&includeItemsFromAllDrives=true`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!response.ok) throw new Error(`Failed to list sheets: ${await response.text()}`);
  const data = await response.json();
  return data.files || [];
}

/**
 * Supprime un Sheet (pour cleanup quota)
 */
async function deleteSheetById(accessToken: string, sheetId: string): Promise<boolean> {
  const response = await fetch(`https://www.googleapis.com/drive/v3/files/${sheetId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return response.ok;
}

/**
 * Trouve les doublons (même nom) dans le dossier root et supprime les plus anciens.
 * Utilise ROOT_FOLDER_ID (sheets directs sous la racine, cas legacy).
 */
async function runCleanupDuplicates(accessToken: string): Promise<{ deleted: number }> {
  const sheets = await listSheetsInFolder(accessToken, ROOT_FOLDER_ID);
  const byName = new Map<string, Array<{ id: string; name: string; createdTime: string }>>();
  for (const s of sheets) {
    if (!byName.has(s.name)) byName.set(s.name, []);
    byName.get(s.name)!.push(s);
  }
  let deleted = 0;
  for (const [, group] of byName) {
    if (group.length <= 1) continue;
    group.sort((a, b) => new Date(b.createdTime).getTime() - new Date(a.createdTime).getTime());
    for (let i = 1; i < group.length; i++) {
      const ok = await deleteSheetById(accessToken, group[i].id);
      if (ok) deleted++;
    }
  }
  if (deleted > 0) console.log(`🧹 [vehicle-history-sheet] Cleanup: ${deleted} doublon(s) supprimé(s)`);
  return { deleted };
}

/**
 * Supprime le Sheet le plus ancien directement sous la racine (dernier recours quota).
 */
async function deleteOldestSheet(accessToken: string): Promise<boolean> {
  const sheets = await listSheetsInFolder(accessToken, ROOT_FOLDER_ID);
  if (sheets.length === 0) return false;
  sheets.sort((a, b) => new Date(a.createdTime).getTime() - new Date(b.createdTime).getTime());
  const oldest = sheets[0];
  const ok = await deleteSheetById(accessToken, oldest.id);
  if (ok) {
    console.log(`🧹 [vehicle-history-sheet] Quota: Sheet le plus ancien supprimé: ${oldest.name} (${oldest.id})`);
  }
  return ok;
}

/** Nom du fichier Sheet dans le dossier véhicule (règle universal-storage) */
const HISTORIQUE_SHEET_NAME = "Historique";

/**
 * Récupère ou crée un Google Sheet "Historique" dans le dossier donné (dossier IMMAT).
 * Un fichier par véhicule : Racine / [Org] / Historique interventions / [IMMAT] / Historique
 */
async function getOrCreateSpreadsheetInFolder(
  accessToken: string,
  folderId: string,
  credentials: GoogleCredentials
): Promise<{ spreadsheetId: string; firstSheetTitle: string }> {
  const query = `name='${HISTORIQUE_SHEET_NAME}' and '${folderId}' in parents and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false`;
  const listRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id)&supportsAllDrives=true&includeItemsFromAllDrives=true`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!listRes.ok) throw new Error(`Failed to list sheets in folder: ${await listRes.text()}`);
  const listData = await listRes.json();
  if (listData.files?.length > 0) {
    const spreadsheetId = listData.files[0].id;
    const metaRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets(properties(title))`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    const firstSheetTitle = metaRes.ok
      ? ((await metaRes.json()) as { sheets?: Array<{ properties: { title: string } }> }).sheets?.[0]?.properties?.title ?? "Feuille 1"
      : "Feuille 1";
    console.log(`📂 [getOrCreateSpreadsheetInFolder] Sheet existant: ${spreadsheetId}`);
    return { spreadsheetId, firstSheetTitle };
  }

  console.log(`📝 [getOrCreateSpreadsheetInFolder] Création du Sheet "${HISTORIQUE_SHEET_NAME}" dans le dossier...`);
  const createRes = await fetch("https://www.googleapis.com/drive/v3/files?supportsAllDrives=true", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: HISTORIQUE_SHEET_NAME,
      mimeType: "application/vnd.google-apps.spreadsheet",
      parents: [folderId],
    }),
  });

  if (!createRes.ok) {
    const errText = await createRes.text();
    const is507 = createRes.status === 507;
    if (is507 || errText.includes("quota") || errText.includes("storageQuotaExceeded")) {
      const hint =
        " Créez le dossier vous-même : Racine / [Nom Organisation] / Historique interventions / [IMMAT]. " +
        "Puis créez un Google Sheet nommé 'Historique' dans ce dossier et partagez-le avec le compte de service (Éditeur).";
      throw new Error(`Google Drive storage quota exceeded (${createRes.status}).${hint} ${errText}`);
    }
    throw new Error(`Failed to create spreadsheet: ${errText}`);
  }

  const created = await createRes.json();
  const spreadsheetId = created.id;
  await sleep(DELAY_BETWEEN_STEPS_MS);

  await fetch(`https://www.googleapis.com/drive/v3/files/${spreadsheetId}/permissions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      role: "writer",
      type: "user",
      emailAddress: credentials.client_email,
    }),
  });

  if (DRIVE_STORAGE_OWNER_EMAIL) {
    await transferOwnershipToUser(accessToken, spreadsheetId, DRIVE_STORAGE_OWNER_EMAIL);
    console.log(`✅ [getOrCreateSpreadsheetInFolder] Fichier transféré à ${DRIVE_STORAGE_OWNER_EMAIL}`);
  }

  const metaRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets(properties(title))`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  const firstSheetTitle = metaRes.ok
    ? ((await metaRes.json()) as { sheets?: Array<{ properties: { title: string } }> }).sheets?.[0]?.properties?.title ?? "Feuille 1"
    : "Feuille 1";
  const headers = [["Date", "Type", "Lieu", "Kilométrage", "Coût (€)", "Description", "Remarques", "Factures"]];
  const range = `'${firstSheetTitle.replace(/'/g, "''")}'!A1:H1`;
  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueInputOption=RAW`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ values: headers }),
    }
  );
  return { spreadsheetId, firstSheetTitle };
}

type InterventionRow = {
  created_at: string;
  date?: string | null;
  type: string | null;
  description?: string | null;
  descriptif?: string | null;
  lieu: string | null;
  cout: number | null;
  factures: unknown;
  pieces_changees: string | null;
  remarques?: string | null;
  kilometrage?: number | null;
};

/**
 * Formate une date ISO en JJ/MM/AAAA. Évite NaN.
 */
function formatDateSafe(isoDate: string | null | undefined): string {
  if (!isoDate) return "";
  const d = new Date(isoDate);
  if (isNaN(d.getTime())) return "";
  const j = String(d.getDate()).padStart(2, "0");
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const a = d.getFullYear();
  return `${j}/${m}/${a}`;
}

/**
 * Applique un formatage de tableau professionnel :
 * - En-tête avec fond vert foncé (#2F5233) et texte blanc en gras
 * - Filtres automatiques activés
 * - Bordures sur toutes les cellules
 * - Lignes alternées (blanc/gris clair)
 */
async function formatAsTable(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  lastRow: number,
  numColumns: number = 8 // 8 par défaut (pas Immat), 9 pour org-wide
): Promise<void> {
  // Récupérer l'ID du sheet
  const metaRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets(properties)`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!metaRes.ok) return;
  const meta = await metaRes.json() as { sheets?: Array<{ properties: { sheetId: number; title: string } }> };
  const sheet = meta.sheets?.find(s => s.properties.title === sheetTitle);
  if (!sheet) {
    console.warn(`[formatAsTable] Sheet "${sheetTitle}" non trouvé`);
    return;
  }
  const sheetId = sheet.properties.sheetId;
  const lastRowSafe = Math.max(lastRow, 2);

  const requests: object[] = [
    // 1. Formater l'en-tête (ligne 0) : fond vert foncé, texte blanc, gras
    {
      repeatCell: {
        range: {
          sheetId,
          startRowIndex: 0,
          endRowIndex: 1,
          startColumnIndex: 0,
          endColumnIndex: numColumns,
        },
        cell: {
          userEnteredFormat: {
            backgroundColor: { red: 0.18, green: 0.32, blue: 0.20 }, // #2F5233 (vert foncé)
            textFormat: {
              foregroundColor: { red: 1, green: 1, blue: 1 }, // Blanc
              bold: true,
              fontSize: 10,
            },
            horizontalAlignment: "CENTER",
            verticalAlignment: "MIDDLE",
          },
        },
        fields: "userEnteredFormat(backgroundColor,textFormat,horizontalAlignment,verticalAlignment)",
      },
    },
    // 2. Activer les filtres sur la ligne d'en-tête
    {
      setBasicFilter: {
        filter: {
          range: {
            sheetId,
            startRowIndex: 0,
            endRowIndex: lastRowSafe,
            startColumnIndex: 0,
            endColumnIndex: numColumns,
          },
        },
      },
    },
    // 3. Appliquer des bordures sur toutes les cellules
    {
      updateBorders: {
        range: {
          sheetId,
          startRowIndex: 0,
          endRowIndex: lastRowSafe,
          startColumnIndex: 0,
          endColumnIndex: numColumns,
        },
        top: { style: "SOLID", width: 1, color: { red: 0.8, green: 0.8, blue: 0.8 } },
        bottom: { style: "SOLID", width: 1, color: { red: 0.8, green: 0.8, blue: 0.8 } },
        left: { style: "SOLID", width: 1, color: { red: 0.8, green: 0.8, blue: 0.8 } },
        right: { style: "SOLID", width: 1, color: { red: 0.8, green: 0.8, blue: 0.8 } },
        innerHorizontal: { style: "SOLID", width: 1, color: { red: 0.8, green: 0.8, blue: 0.8 } },
        innerVertical: { style: "SOLID", width: 1, color: { red: 0.8, green: 0.8, blue: 0.8 } },
      },
    },
    // 4. Lignes alternées (bandes blanches/grises) - uniquement s'il y a des données
    ...(lastRow > 1 ? [{ addBanding: { bandedRange: { range: { sheetId, startRowIndex: 1, endRowIndex: lastRow, startColumnIndex: 0, endColumnIndex: numColumns }, rowProperties: { firstBandColor: { red: 1, green: 1, blue: 1 }, secondBandColor: { red: 0.95, green: 0.95, blue: 0.95 } } } } }] : []),
    // 5. Ajuster la largeur des colonnes pour visibilité
    {
      autoResizeDimensions: {
        dimensions: {
          sheetId,
          dimension: "COLUMNS",
          startIndex: 0,
          endIndex: numColumns,
        },
      },
    },
  ];

  const batchRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ requests }),
    }
  );
  if (!batchRes.ok) {
    console.error(`❌ Failed to format table: ${await batchRes.text()}`);
  }
}

/**
 * Résume les factures pour affichage (noms ou "n fichier(s)").
 */
function formatFactures(factures: unknown): string {
  if (!factures) return "";
  const arr = Array.isArray(factures) ? factures : [];
  if (arr.length === 0) return "";
  const names = arr
    .map((f: { nom?: string; name?: string }) => (f?.nom ?? f?.name ?? "").trim())
    .filter(Boolean);
  if (names.length === 0) return arr.length === 1 ? "1 fichier" : `${arr.length} fichiers`;
  return names.length <= 2 ? names.join(", ") : `${names.length} fichiers (${names.slice(0, 2).join(", ")}…)`;
}

const FETCH_HEADERS = {
  apikey: SUPABASE_SERVICE_ROLE_KEY,
  Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
  Accept: "application/json",
};

/**
 * Récupère les interventions du véhicule depuis Supabase.
 */
async function fetchInterventionsForVehicle(vehicleId: string): Promise<InterventionRow[]> {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return [];
  const url = `${SUPABASE_URL}/rest/v1/interventions?vehicule_id=eq.${encodeURIComponent(vehicleId)}&select=id,type,description,descriptif,lieu,created_at,date,cout,factures,pieces_changees,remarques,kilometrage&order=created_at.desc&limit=500`;
  const res = await fetch(url, { headers: FETCH_HEADERS });
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

type OrgInterventionRow = InterventionRow & { immat: string };

/**
 * Récupère toutes les interventions de tous les véhicules de l'organisation.
 * Retourne des lignes avec immat pour écriture dans l'Historique global (un Sheet par org).
 */
async function fetchAllInterventionsForOrg(organizationId: string): Promise<OrgInterventionRow[]> {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return [];
  const vehiclesRes = await fetch(
    `${SUPABASE_URL}/rest/v1/vehicles?organization_id=eq.${encodeURIComponent(organizationId)}&select=id,immatriculation`,
    { headers: FETCH_HEADERS }
  );
  if (!vehiclesRes.ok) return [];
  const vehicles = (await vehiclesRes.json()) as Array<{ id: string; immatriculation: string }>;
  if (!Array.isArray(vehicles) || vehicles.length === 0) return [];
  const vehicleIds = vehicles.map((v) => v.id);
  const byId = new Map(vehicles.map((v) => [v.id, v.immatriculation ?? ""]));
  const idList = vehicleIds.join(",");
  const intRes = await fetch(
    `${SUPABASE_URL}/rest/v1/interventions?vehicule_id=in.(${idList})&select=id,vehicule_id,type,description,descriptif,lieu,created_at,date,cout,factures,pieces_changees,remarques,kilometrage&order=created_at.desc&limit=2000`,
    { headers: FETCH_HEADERS }
  );
  if (!intRes.ok) return [];
  const interventions = (await intRes.json()) as Array<InterventionRow & { vehicule_id?: string }>;
  if (!Array.isArray(interventions)) return [];
  return interventions.map((i) => ({
    ...i,
    immat: byId.get(i.vehicule_id ?? "") ?? "",
  }));
}

/**
 * Écrit le tableau complet (en-têtes + toutes les interventions) dans le Sheet.
 * Remplace tout le contenu pour un historique propre, aligné sur le formulaire.
 * Crée un tableau formaté (en-tête vert foncé, filtres, bordures).
 */
async function writeInterventionsTable(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  interventions: InterventionRow[]
): Promise<void> {
  const headers = ["Date", "Type", "Lieu", "Kilométrage", "Coût (€)", "Description", "Remarques", "Factures"];
  const rows: string[][] = interventions.map((i) => [
    formatDateSafe(i.date ?? i.created_at),
    formatTitleCase(i.type ?? ""),
    formatTitleCase(i.lieu ?? ""),
    i.kilometrage != null ? formatKilometrage(i.kilometrage) : "",
    i.cout != null ? String(i.cout) : "",
    formatTitleCase(i.description ?? i.descriptif ?? ""),
    formatTitleCase((i.remarques ?? i.pieces_changees ?? "").trim()),
    formatFactures(i.factures),
  ]);
  const values = [headers, ...rows];
  const lastRow = values.length;
  const range = `'${sheetTitle.replace(/'/g, "''")}'!A1:H${lastRow}`;
  
  // 1. Écrire les données
  const writeRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueInputOption=RAW`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ values }),
    }
  );
  if (!writeRes.ok) throw new Error(`Failed to write table: ${await writeRes.text()}`);
  
  // 2. Appliquer le formatage de tableau (en-tête vert foncé, filtres)
  await formatAsTable(accessToken, spreadsheetId, sheetTitle, lastRow);
}

/**
 * Écrit le tableau org-wide : Immat + mêmes colonnes que par véhicule.
 * Un seul Sheet "Historique" dans "Historique interventions" avec tous les véhicules.
 * Crée un tableau formaté (en-tête vert foncé, filtres, bordures).
 */
async function writeOrgInterventionsTable(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  rows: OrgInterventionRow[]
): Promise<void> {
  const headers = ["Immat", "Date", "Type", "Lieu", "Kilométrage", "Coût (€)", "Description", "Remarques", "Factures"];
  const body = rows.map((i) => [
    (i.immat ?? "").trim(),
    formatDateSafe(i.date ?? i.created_at),
    formatTitleCase(i.type ?? ""),
    formatTitleCase(i.lieu ?? ""),
    i.kilometrage != null ? formatKilometrage(i.kilometrage) : "",
    i.cout != null ? String(i.cout) : "",
    formatTitleCase(i.description ?? i.descriptif ?? ""),
    formatTitleCase((i.remarques ?? i.pieces_changees ?? "").trim()),
    formatFactures(i.factures),
  ]);
  const values = [headers, ...body];
  const lastRow = values.length;
  const range = `'${sheetTitle.replace(/'/g, "''")}'!A1:I${lastRow}`;
  
  // 1. Écrire les données
  const writeRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueInputOption=RAW`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ values }),
    }
  );
  if (!writeRes.ok) throw new Error(`Failed to write org table: ${await writeRes.text()}`);
  
  // 2. Appliquer le formatage de tableau (en-tête vert foncé, filtres)
  await formatAsTable(accessToken, spreadsheetId, sheetTitle, lastRow, 9); // 9 colonnes (Immat + 8)
}

/**
 * Transfère la propriété du fichier à un utilisateur Google (stockage compte sur son quota)
 */
async function transferOwnershipToUser(accessToken: string, fileId: string, userEmail: string): Promise<void> {
  const response = await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}/permissions?transferOwnership=true&sendNotificationEmail=false`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        role: "owner",
        type: "user",
        emailAddress: userEmail.trim(),
      }),
    }
  );
  if (!response.ok) {
    const err = await response.text();
    console.warn(`⚠️ [vehicle-history-sheet] Transfert propriété vers ${userEmail} échoué (non bloquant): ${err}`);
    return;
  }
  console.log(`✅ [vehicle-history-sheet] Propriété transférée à ${userEmail} → stockage sur ton quota`);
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
    console.log("🚀 [vehicle-history-sheet] Request received:", req.method, req.url);
    
    const url = new URL(req.url);
    const path = url.pathname;
    console.log("📍 [vehicle-history-sheet] Path:", path);

    // Route: GET /get-drive-token - Retourne un access_token frais pour le picker
    if (path.endsWith("/get-drive-token") && req.method === "GET") {
      const authHeader = req.headers.get("Authorization");
      if (!authHeader?.startsWith("Bearer ")) {
        return new Response(JSON.stringify({ error: "Authorization required" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const userToken = authHeader.replace("Bearer ", "");
      const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { Authorization: `Bearer ${userToken}`, apikey: SUPABASE_SERVICE_ROLE_KEY } });
      if (!userRes.ok) {
        return new Response(JSON.stringify({ error: "Session invalide" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const user = await userRes.json();
      if (!user?.id) {
        return new Response(JSON.stringify({ error: "User not found" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const tokensRes = await fetch(
        `${SUPABASE_URL}/rest/v1/user_google_drive_tokens?user_id=eq.${user.id}&select=refresh_token`,
        { headers: { apikey: SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` } }
      );
      if (!tokensRes.ok) {
        return new Response(JSON.stringify({ error: "Connectez Google Drive dans Mon compte" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const tokensData = await tokensRes.json();
      const refreshToken = Array.isArray(tokensData) && tokensData[0]?.refresh_token ? tokensData[0].refresh_token : null;
      if (!refreshToken) {
        return new Response(JSON.stringify({ error: "Connectez Google Drive dans Mon compte" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const GCI = Deno.env.get("GOOGLE_CLIENT_ID") || "933607812850-fhlombafsoelnihi48g0c3i27ep5neu1.apps.googleusercontent.com";
      const GCS = Deno.env.get("GOOGLE_CLIENT_SECRET") || "";
      if (!GCS) {
        return new Response(JSON.stringify({ error: "GOOGLE_CLIENT_SECRET non configuré" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ refresh_token: refreshToken, client_id: GCI, client_secret: GCS, grant_type: "refresh_token" }),
      });
      if (!tokenRes.ok) {
        return new Response(JSON.stringify({ error: "Token expiré. Reconnectez Google Drive." }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const tokenData = await tokenRes.json();
      const accessToken = tokenData.access_token;
      if (!accessToken) {
        return new Response(JSON.stringify({ error: "Impossible d'obtenir l'accès" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      return new Response(JSON.stringify({ access_token: accessToken }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Route: POST /upload-facture-user - Upload via le Drive OAuth de l'utilisateur (connexion permanente)
    if (path.endsWith("/upload-facture-user") && req.method === "POST") {
      const authHeader = req.headers.get("Authorization");
      if (!authHeader?.startsWith("Bearer ")) {
        return new Response(
          JSON.stringify({ error: "Authorization required" }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const userToken = authHeader.replace("Bearer ", "");
      const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
        headers: { Authorization: `Bearer ${userToken}`, apikey: SUPABASE_SERVICE_ROLE_KEY },
      });
      if (!userRes.ok) {
        return new Response(
          JSON.stringify({ error: "Session invalide" }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const user = await userRes.json();
      if (!user?.id) {
        return new Response(
          JSON.stringify({ error: "Connectez Google Drive dans Mon compte (une seule fois)" }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const tokensRes = await fetch(
        `${SUPABASE_URL}/rest/v1/user_google_drive_tokens?user_id=eq.${user.id}&select=refresh_token`,
        { headers: { apikey: SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` } }
      );
      if (!tokensRes.ok) {
        return new Response(
          JSON.stringify({ error: "Connectez Google Drive dans Mon compte (une seule fois)" }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const tokensData = await tokensRes.json();
      const refreshToken = Array.isArray(tokensData) && tokensData[0]?.refresh_token ? tokensData[0].refresh_token : null;
      if (!refreshToken) {
        return new Response(
          JSON.stringify({ error: "Connectez Google Drive dans Mon compte (une seule fois)" }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const GOOGLE_CLIENT_ID = Deno.env.get("GOOGLE_CLIENT_ID") || "933607812850-fhlombafsoelnihi48g0c3i27ep5neu1.apps.googleusercontent.com";
      const GOOGLE_CLIENT_SECRET = Deno.env.get("GOOGLE_CLIENT_SECRET") || "";
      if (!GOOGLE_CLIENT_SECRET) {
        return new Response(
          JSON.stringify({ error: "GOOGLE_CLIENT_SECRET non configuré" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          refresh_token: refreshToken,
          client_id: GOOGLE_CLIENT_ID,
          client_secret: GOOGLE_CLIENT_SECRET,
          grant_type: "refresh_token",
        }),
      });
      if (!tokenRes.ok) {
        return new Response(
          JSON.stringify({ error: "Token Google expiré. Reconnectez Google Drive dans Mon compte." }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const tokenData = await tokenRes.json();
      const accessToken = tokenData.access_token;
      if (!accessToken) {
        return new Response(
          JSON.stringify({ error: "Impossible d'obtenir l'accès Google" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const body = await req.json();
      const { organizationName, immatriculation, fileName, fileData, mimeType } = body;
      if (!organizationName || !immatriculation || !fileName || !fileData) {
        return new Response(JSON.stringify({ error: "Champs manquants" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const base64Raw = typeof fileData === "string" ? fileData : "";
      const base64Data = base64Raw.includes(",") ? base64Raw.split(",")[1]?.trim() ?? base64Raw : base64Raw;
      if (!base64Data) {
        return new Response(JSON.stringify({ error: "Données fichier invalides" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      let vehicleFolderId: string | undefined;
      const rootsToTry = [ROOT_FOLDER_ID || "root", "root"];
      for (const rootId of rootsToTry) {
        try {
          const orgFolderId = await findOrCreateFolder(accessToken, organizationName, rootId);
          await sleep(800);
          const categoryFolderId = await findOrCreateFolder(accessToken, CATEGORY_VEHICULES, orgFolderId);
          await sleep(800);
          vehicleFolderId = await findOrCreateFolder(accessToken, immatriculation, categoryFolderId);
          break;
        } catch (folderErr) {
          const msg = folderErr instanceof Error ? folderErr.message : String(folderErr);
          const is403404 = /403|404|forbidden|not found/i.test(msg);
          if (is403404 && rootId !== "root") {
            console.warn("[upload-facture-user] Dossier partagé inaccessible, fallback vers Drive utilisateur (root)");
            continue;
          }
          return new Response(
            JSON.stringify({ error: msg }),
            { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
      }
      if (!vehicleFolderId) {
        return new Response(JSON.stringify({ error: "Impossible de créer le dossier véhicule" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      try {
        const boundary = "upload-boundary-user";
        const delimiter = `\r\n--${boundary}\r\n`;
        const metadataPart = delimiter + "Content-Type: application/json\r\n\r\n" + JSON.stringify({ name: fileName, parents: [vehicleFolderId] });
        const dataPart = delimiter + `Content-Type: ${mimeType}\r\nContent-Transfer-Encoding: base64\r\n\r\n` + base64Data + `\r\n--${boundary}--`;
        const uploadRes = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart", {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": `multipart/related; boundary=${boundary}` },
          body: metadataPart + dataPart,
        });
        if (!uploadRes.ok) throw new Error(`Upload: ${await uploadRes.text()}`);
        const fileInfo = await uploadRes.json();
        return new Response(
          JSON.stringify({ success: true, fileId: fileInfo.id, webViewLink: `https://drive.google.com/file/d/${fileInfo.id}/view` }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : String(err);
        return new Response(
          JSON.stringify({ error: errMsg }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // Route: POST /upload-facture - DÉSACTIVÉE (service account sans quota)
    // Utilisez upload-facture-user (OAuth) uniquement.
    if (path.endsWith("/upload-facture") && req.method === "POST") {
      return new Response(
        JSON.stringify({
          error: "Route désactivée. Connectez Google Drive dans Mon compte pour enregistrer les factures (OAuth).",
          code: "USE_OAUTH",
        }),
        { status: 410, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    // Route: POST /create-or-update - Créer ou mettre à jour un Sheet
    if (path.endsWith("/create-or-update") && req.method === "POST") {
      console.log("📝 [vehicle-history-sheet] Processing create-or-update request");
      
      let body;
      try {
        body = await req.json();
        console.log("📦 [vehicle-history-sheet] Body received:", {
          vehicleId: body.vehicleId,
          immatriculation: body.immatriculation
        });
      } catch (error) {
        console.error("❌ [vehicle-history-sheet] Error parsing request body:", error);
        return new Response(
          JSON.stringify({ error: "Invalid JSON in request body", details: error instanceof Error ? error.message : "Unknown" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const { vehicleId, immatriculation } = body;

      if (!vehicleId || !immatriculation) {
        console.error("❌ [vehicle-history-sheet] Missing required fields:", { vehicleId: !!vehicleId, immatriculation: !!immatriculation });
        return new Response(
          JSON.stringify({ error: "vehicleId and immatriculation are required" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Vérifier que les credentials Google sont configurés
      console.log("🔐 [vehicle-history-sheet] Checking Google credentials...");
      if (!GOOGLE_CREDENTIALS) {
        console.error("❌ [vehicle-history-sheet] GOOGLE_DRIVE_CREDENTIALS not configured");
        return new Response(
          JSON.stringify({ 
            error: "Google Drive credentials not configured",
            hint: "Please set GOOGLE_DRIVE_CREDENTIALS secret in Supabase Edge Functions settings"
          }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      console.log("✅ [vehicle-history-sheet] Google credentials found");

      // Vérifier les autres variables d'environnement
      if (!SUPABASE_URL) {
        console.warn("⚠️ [vehicle-history-sheet] SUPABASE_URL not configured");
      }
      if (!SUPABASE_SERVICE_ROLE_KEY) {
        console.warn("⚠️ [vehicle-history-sheet] SUPABASE_SERVICE_ROLE_KEY not configured");
      }

      let accessToken: string;
      try {
        console.log("🔑 [vehicle-history-sheet] Getting Google access token...");
        accessToken = await getAccessToken();
        console.log("✅ [vehicle-history-sheet] Access token obtained (length:", accessToken.length, ")");
      } catch (error) {
        console.error("❌ [vehicle-history-sheet] Error getting Google access token:", error);
        const errorMessage = error instanceof Error ? error.message : String(error);
        return new Response(
          JSON.stringify({ 
            error: "Failed to authenticate with Google Drive",
            details: errorMessage,
            hint: "Check that GOOGLE_DRIVE_CREDENTIALS contains valid service account credentials"
          }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Récupérer organization_id et nom de l'organisation (hiérarchie universal-storage)
      let organizationId: string | undefined;
      let organizationName: string = "Organisation";
      if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
        const vehicleRes = await fetch(
          `${SUPABASE_URL}/rest/v1/vehicles?id=eq.${vehicleId}&select=organization_id`,
          {
            headers: {
              apikey: SUPABASE_SERVICE_ROLE_KEY,
              Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
              Accept: "application/json",
            },
          }
        );
        if (vehicleRes.ok) {
          const vehicleData = await vehicleRes.json();
          if (vehicleData[0]?.organization_id) {
            organizationId = vehicleData[0].organization_id;
            const orgRes = await fetch(
              `${SUPABASE_URL}/rest/v1/organizations?id=eq.${organizationId}&select=name`,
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
              if (orgData[0]?.name) organizationName = String(orgData[0].name).trim() || organizationName;
            }
          }
        }
      }
      if (!organizationId) {
        return new Response(
          JSON.stringify({ error: "Could not resolve organization for vehicle" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const credentials = getCredentials();
      let spreadsheetId: string | undefined;
      let sheetUrl: string | undefined;
      let sheetTitle: string | undefined;
      let lastError: Error | null = null;
      let isQuotaError = false;
      let immatFolderId: string | undefined;

      for (let attempt = 0; attempt <= 1; attempt++) {
        try {
          if (attempt === 1) {
            console.log("🧹 [vehicle-history-sheet] Quota dépassé: nettoyage puis retry...");
            const { deleted } = await runCleanupDuplicates(accessToken);
            if (deleted === 0) await deleteOldestSheet(accessToken);
          }
          immatFolderId = await getOrCreateFolderChain(
            accessToken,
            ROOT_FOLDER_ID,
            organizationName,
            immatriculation
          );
          await sleep(DELAY_BETWEEN_STEPS_MS);
          const { spreadsheetId: sid, firstSheetTitle: fst } = await getOrCreateSpreadsheetInFolder(
            accessToken,
            immatFolderId,
            credentials
          );
          spreadsheetId = sid;
          sheetTitle = fst;
          sheetUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
          console.log("✅ [vehicle-history-sheet] Sheet prêt:", sheetTitle, "dans", organizationName, "/", immatriculation);
          lastError = null;
          break;
        } catch (error) {
          lastError = error instanceof Error ? error : new Error(String(error));
          const errorMessage = lastError.message;
          isQuotaError =
            errorMessage.includes("storage quota") ||
            errorMessage.includes("storageQuotaExceeded") ||
            errorMessage.includes("quota") ||
            errorMessage.includes("507") ||
            errorMessage.includes("Insufficient Storage");
          if (!isQuotaError || attempt === 1) break;
        }
      }

      if (lastError || !spreadsheetId || !sheetUrl) {
        if (lastError) {
          const errorMessage = lastError.message;
          let statusCode = 500;
          let errorResponse: Record<string, unknown> = {
            error: "Failed to get or create Google Sheet",
            details: errorMessage,
            hint: "Check Google Drive permissions and PARENT_FOLDER_ID"
          };
          if (isQuotaError) {
            statusCode = 507;
            errorResponse = {
              error: "Google Drive storage quota exceeded",
              details: errorMessage,
              foldersCreated: !!immatFolderId,
              hint: immatFolderId
                ? "Les dossiers ont été créés. Créez un fichier Google Sheet nommé 'Historique' dans le dossier ci-dessous et partagez-le avec le compte de service (Éditeur)."
                : "Le quota du compte de service est dépassé. Vérifiez PARENT_FOLDER_ID et le partage avec le compte de service.",
              immatFolderUrl: immatFolderId ? `https://drive.google.com/drive/folders/${immatFolderId}` : undefined
            };
          }
          return new Response(
            JSON.stringify(errorResponse),
            { status: statusCode, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        return new Response(
          JSON.stringify({ error: "Sheet creation failed", details: "Unknown" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Remplir le Sheet avec toutes les interventions du véhicule (tableau propre)
      let interventionsList: InterventionRow[] = [];
      if (spreadsheetId && sheetTitle) {
        try {
          interventionsList = await fetchInterventionsForVehicle(vehicleId);
          console.log("📋 [vehicle-history-sheet] Writing table with", interventionsList.length, "intervention(s)");
          await writeInterventionsTable(accessToken, spreadsheetId, sheetTitle, interventionsList);
          console.log("✅ [vehicle-history-sheet] Table written");
        } catch (error) {
          console.error("❌ [vehicle-history-sheet] Error writing interventions table:", error);
          const errorMessage = error instanceof Error ? error.message : String(error);
          return new Response(
            JSON.stringify({
              error: "Failed to write interventions table",
              details: errorMessage
            }),
            { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
      }

      // Mettre à jour UNIQUEMENT l'URL du Sheet (pas le km_actuel — celui-ci est géré par l'UI lors de l'ajout/modif d'interventions, pour respecter les modifications manuelles)
      if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY && sheetUrl) {
        try {
          const updatePayload: Record<string, unknown> = { history_sheet_url: sheetUrl };
          console.log("💾 [vehicle-history-sheet] Updating vehicle in database", Object.keys(updatePayload));
          const updateResponse = await fetch(
            `${SUPABASE_URL}/rest/v1/vehicles?id=eq.${vehicleId}`,
            {
              method: "PATCH",
              headers: {
                "apikey": SUPABASE_SERVICE_ROLE_KEY,
                "Authorization": `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
                "Content-Type": "application/json",
                "Prefer": "return=minimal",
              },
              body: JSON.stringify(updatePayload),
            }
          );

          if (!updateResponse.ok) {
            const errorText = await updateResponse.text();
            console.warn(`⚠️ [vehicle-history-sheet] Erreur mise à jour history_sheet_url: ${errorText}`);
          } else {
            console.log("✅ [vehicle-history-sheet] Vehicle updated in database");
          }
        } catch (error) {
          console.warn("⚠️ [vehicle-history-sheet] Error updating vehicle (non-blocking):", error);
          // Ne pas bloquer si la mise à jour échoue
        }
      } else {
        console.warn("⚠️ [vehicle-history-sheet] Skipping database update (missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY)");
      }

      console.log("✅ [vehicle-history-sheet] Request completed successfully");
      return new Response(
        JSON.stringify({
          success: true,
          sheetId: spreadsheetId,
          sheetUrl,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Route: POST /add-org-drive-editors - Ajouter les membres de l'org comme éditeurs sur le dossier Drive
    if (path.endsWith("/add-org-drive-editors") && req.method === "POST") {
      let body: { organizationId?: string };
      try {
        body = await req.json();
      } catch {
        return new Response(
          JSON.stringify({ error: "Invalid JSON", details: "organizationId required" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const organizationId = body.organizationId;
      if (!organizationId) {
        return new Response(
          JSON.stringify({ error: "organizationId is required" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (!GOOGLE_CREDENTIALS || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
        return new Response(
          JSON.stringify({
            error: "Google Drive or Supabase not configured",
            hint: "Set GOOGLE_DRIVE_CREDENTIALS, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY",
          }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const headers = {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      };

      const orgRes = await fetch(
        `${SUPABASE_URL}/rest/v1/organizations?id=eq.${encodeURIComponent(organizationId)}&select=id,name`,
        { headers }
      );
      if (!orgRes.ok) {
        return new Response(
          JSON.stringify({ error: "Could not fetch organization" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const orgData = await orgRes.json();
      const org = orgData[0];
      if (!org?.name) {
        return new Response(
          JSON.stringify({ error: "Organization not found or has no name" }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const orgName = String(org.name).trim() || "Organisation";

      const memRes = await fetch(
        `${SUPABASE_URL}/rest/v1/organization_members?organization_id=eq.${encodeURIComponent(organizationId)}&select=user_id`,
        { headers }
      );
      if (!memRes.ok) {
        return new Response(
          JSON.stringify({ error: "Could not fetch organization members" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const members = await memRes.json();
      const userIds = [...new Set((members as { user_id: string }[]).map((m) => m.user_id).filter(Boolean))];
      if (userIds.length === 0) {
        return new Response(
          JSON.stringify({ added: 0, skipped: 0, errors: [], message: "No members in organization" }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const inFilter = userIds.join(",");
      const profRes = await fetch(
        `${SUPABASE_URL}/rest/v1/user_profiles?id=in.(${inFilter})&select=id,email`,
        { headers }
      );
      if (!profRes.ok) {
        return new Response(
          JSON.stringify({ error: "Could not fetch user profiles" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const profiles = (await profRes.json()) as { id: string; email: string }[];
      const emails = profiles.map((p) => (p.email || "").trim()).filter((e) => e.length > 0);

      let accessToken: string;
      try {
        accessToken = await getAccessToken();
      } catch (e) {
        return new Response(
          JSON.stringify({
            error: "Failed to get Google access token",
            details: e instanceof Error ? e.message : String(e),
          }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const orgFolderId = await getOrCreateChildFolder(accessToken, ROOT_FOLDER_ID, orgName);
      await sleep(DELAY_BETWEEN_STEPS_MS);

      const added: string[] = [];
      const errors: string[] = [];
      for (const email of emails) {
        try {
          const permRes = await fetch(
            `https://www.googleapis.com/drive/v3/files/${orgFolderId}/permissions?sendNotificationEmail=false`,
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                type: "user",
                role: "writer",
                emailAddress: email,
              }),
            }
          );
          if (permRes.ok) {
            added.push(email);
          } else {
            const errText = await permRes.text();
            if (permRes.status === 404 || errText.includes("notFound")) {
              errors.push(`${email}: dossier non trouvé`);
            } else if (permRes.status === 403 || errText.includes("permission") || errText.includes("Rate")) {
              errors.push(`${email}: permission ou quota (${permRes.status})`);
            } else {
              errors.push(`${email}: ${errText.slice(0, 120)}`);
            }
          }
        } catch (e) {
          errors.push(`${email}: ${e instanceof Error ? e.message : String(e)}`);
        }
        await sleep(400);
      }

      return new Response(
        JSON.stringify({
          success: errors.length === 0 || added.length > 0,
          added: added.length,
          skipped: emails.length - added.length - errors.length,
          errors,
          orgFolderId,
          orgName,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Route: POST /create-or-update-org — Un seul Sheet "Historique" par org avec tous les véhicules
    if (path.endsWith("/create-or-update-org") && req.method === "POST") {
      let body: { organizationId?: string };
      try {
        body = await req.json();
      } catch {
        return new Response(
          JSON.stringify({ error: "Invalid JSON", details: "organizationId required" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const organizationId = body.organizationId;
      if (!organizationId) {
        return new Response(
          JSON.stringify({ error: "organizationId is required" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (!GOOGLE_CREDENTIALS || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
        return new Response(
          JSON.stringify({
            error: "Google Drive or Supabase not configured",
            hint: "Set GOOGLE_DRIVE_CREDENTIALS, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY",
          }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      let accessToken: string;
      try {
        accessToken = await getAccessToken();
      } catch (e) {
        return new Response(
          JSON.stringify({
            error: "Failed to get Google access token",
            details: e instanceof Error ? e.message : String(e),
          }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const orgRes = await fetch(
        `${SUPABASE_URL}/rest/v1/organizations?id=eq.${encodeURIComponent(organizationId)}&select=id,name`,
        { headers: FETCH_HEADERS }
      );
      if (!orgRes.ok) {
        return new Response(
          JSON.stringify({ error: "Could not fetch organization" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const orgData = await orgRes.json();
      const org = orgData[0];
      if (!org?.name) {
        return new Response(
          JSON.stringify({ error: "Organization not found or has no name" }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const orgName = String(org.name).trim() || "Organisation";

      const credentials = getCredentials();
      const orgFolderId = await getOrCreateChildFolder(accessToken, ROOT_FOLDER_ID, orgName);
      await sleep(DELAY_BETWEEN_STEPS_MS);
      const categoryId = await getOrCreateChildFolder(accessToken, orgFolderId, CATEGORY_VEHICULES);
      await sleep(DELAY_BETWEEN_STEPS_MS);

      let spreadsheetId: string;
      let sheetTitle: string;
      try {
        const { spreadsheetId: sid, firstSheetTitle: fst } = await getOrCreateSpreadsheetInFolder(
          accessToken,
          categoryId,
          credentials
        );
        spreadsheetId = sid;
        sheetTitle = fst;
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        return new Response(
          JSON.stringify({ error: "Failed to get or create Historique sheet", details: msg }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const rows = await fetchAllInterventionsForOrg(organizationId);
      try {
        await writeOrgInterventionsTable(accessToken, spreadsheetId, sheetTitle, rows);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        return new Response(
          JSON.stringify({ error: "Failed to write org interventions table", details: msg }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const sheetUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
      return new Response(
        JSON.stringify({ success: true, sheetId: spreadsheetId, sheetUrl }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.warn("⚠️ [vehicle-history-sheet] Route not found:", path);
    return new Response(
      JSON.stringify({ error: "Route not found", path }),
      { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("❌ [vehicle-history-sheet] Unexpected error:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;
    
    return new Response(
      JSON.stringify({
        error: "Internal server error",
        message: errorMessage,
        ...(errorStack && { stack: errorStack })
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
