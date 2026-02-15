/**
 * Upload de fichiers vers le Drive personnel de l'utilisateur (OAuth)
 * Utilise le quota gratuit de 15 Go du compte Google - aucune facturation
 */

const CATEGORY = "Historique interventions";

async function getOrCreateFolder(
  accessToken: string,
  parentId: string,
  folderName: string
): Promise<string> {
  const q = `name='${folderName.replace(/'/g, "''")}' and '${parentId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  const listRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id)`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!listRes.ok) throw new Error(`Liste dossiers: ${await listRes.text()}`);
  const data = await listRes.json();
  if (data.files?.length > 0) return data.files[0].id;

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
  if (!createRes.ok) throw new Error(`Création dossier: ${await createRes.text()}`);
  const created = await createRes.json();
  return created.id;
}

/**
 * Upload un fichier dans le Drive de l'utilisateur.
 * Structure: Mon Drive / [orgName] / Historique interventions / [immat] / fichier
 */
export async function uploadToUserDrive(
  accessToken: string,
  orgName: string,
  immatriculation: string,
  fileName: string,
  fileData: string,
  mimeType: string
): Promise<{ fileId: string; webViewLink: string }> {
  const rootId = "root";
  const orgFolderId = await getOrCreateFolder(accessToken, rootId, orgName);
  const categoryId = await getOrCreateFolder(accessToken, orgFolderId, CATEGORY);
  const vehicleFolderId = await getOrCreateFolder(accessToken, categoryId, immatriculation);

  const base64Data = fileData.includes(",") ? fileData.split(",")[1]?.trim() ?? fileData : fileData;
  if (!base64Data) throw new Error("Données fichier invalides");
  const binaryString = atob(base64Data);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);

  const boundary = "-------upload-boundary";
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelim = `\r\n--${boundary}--`;
  const metadata = JSON.stringify({
    name: fileName,
    parents: [vehicleFolderId],
  });
  const body =
    delimiter +
    "Content-Type: application/json\r\n\r\n" +
    metadata +
    delimiter +
    `Content-Type: ${mimeType}\r\nContent-Transfer-Encoding: base64\r\n\r\n` +
    base64Data +
    closeDelim;

  const uploadRes = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
      },
      body,
    }
  );
  if (!uploadRes.ok) throw new Error(`Upload: ${await uploadRes.text()}`);
  const fileInfo = await uploadRes.json();
  return {
    fileId: fileInfo.id,
    webViewLink: `https://drive.google.com/file/d/${fileInfo.id}/view`,
  };
}
