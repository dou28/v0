/**
 * Service : photos d'inspection par véhicule (Supabase Storage + table vehicle_inspection_photos).
 * - Upload avec compression côté client pour limiter la taille (mobile).
 * - Stockage : bucket "documents", chemin inspection-photos/{org_id}/{vehicle_id}/{id}.ext
 */

import { supabase } from "@/utils/supabase/client";

const BUCKET = "documents";
const PATH_PREFIX = "inspection-photos";

const MAX_WIDTH = 1920;
const MAX_HEIGHT = 1920;
const JPEG_QUALITY = 0.85;

export interface VehicleInspectionPhoto {
  id: string;
  vehicle_id: string;
  organization_id: string;
  storage_path: string;
  comment: string | null;
  taken_at: string;
  created_at: string;
  created_by: string | null;
}

/**
 * Compresse une image côté client (Canvas) pour réduire le poids avant upload.
 * Cible : < 500 Ko pour des photos smartphone.
 */
export async function compressImageFile(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > MAX_WIDTH || height > MAX_HEIGHT) {
        const ratio = Math.min(MAX_WIDTH / width, MAX_HEIGHT / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else resolve(file);
        },
        "image/jpeg",
        JPEG_QUALITY
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

/**
 * Upload une photo d'inspection : compression, upload Storage, insertion en base.
 */
export async function uploadInspectionPhoto(
  vehicleId: string,
  organizationId: string,
  file: File,
  comment: string,
  userId?: string
): Promise<VehicleInspectionPhoto> {
  const ext = file.name.toLowerCase().endsWith(".png") ? "png" : "jpg";
  const photoId = crypto.randomUUID();
  const storagePath = `${PATH_PREFIX}/${organizationId}/${vehicleId}/${photoId}.${ext}`;

  const blob = file.type === "image/jpeg" || file.type === "image/jpg"
    ? await compressImageFile(file)
    : await compressImageFile(new File([file], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" }));

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, blob, { contentType: "image/jpeg", upsert: false });

  if (uploadError) throw new Error(uploadError.message);

  const { data: row, error: insertError } = await supabase
    .from("vehicle_inspection_photos")
    .insert({
      id: photoId,
      vehicle_id: vehicleId,
      organization_id: organizationId,
      storage_path: storagePath,
      comment: comment.trim() || null,
      taken_at: new Date().toISOString(),
      created_by: userId ?? null,
    })
    .select()
    .single();

  if (insertError) throw new Error(insertError.message);
  return row as VehicleInspectionPhoto;
}

/**
 * Liste les photos d'inspection d'un véhicule (tri par date décroissante).
 */
export async function listInspectionPhotos(vehicleId: string): Promise<VehicleInspectionPhoto[]> {
  const { data, error } = await supabase
    .from("vehicle_inspection_photos")
    .select("id, vehicle_id, organization_id, storage_path, comment, taken_at, created_at, created_by")
    .eq("vehicle_id", vehicleId)
    .order("taken_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as VehicleInspectionPhoto[];
}

/**
 * Génère une URL signée (1 an) pour afficher une photo à partir de storage_path.
 */
export async function getSignedPhotoUrl(storagePath: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(storagePath, 60 * 60 * 24 * 365);

  if (error) throw new Error(error.message);
  if (!data?.signedUrl) throw new Error("Signed URL non générée");
  return data.signedUrl;
}

/**
 * Supprime une photo d'inspection (ligne + fichier Storage).
 */
export async function deleteInspectionPhoto(
  photoId: string,
  storagePath: string
): Promise<void> {
  const [{ error: delRow }, { error: delStorage }] = await Promise.all([
    supabase.from("vehicle_inspection_photos").delete().eq("id", photoId),
    supabase.storage.from(BUCKET).remove([storagePath]),
  ]);
  if (delRow) throw new Error(delRow.message);
  if (delStorage) throw new Error(delStorage.message);
}
