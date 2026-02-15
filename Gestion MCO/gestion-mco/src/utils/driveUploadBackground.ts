/**
 * Upload des factures vers Google Drive (OAuth utilisateur) en arrière-plan.
 * Utilise le quota personnel du compte Google connecté.
 */

import { supabase } from '@/utils/supabase/client';
import { projectId, publicAnonKey } from '@/utils/supabase/info';

export interface FactureUploadPayload {
  nom: string;
  fichier: string; // data URL ou blob URL
  type: string; // "image" | "pdf" | "autre"
}

export interface DriveUploadParams {
  facture: FactureUploadPayload;
  immatriculation: string;
  date: string;
  organizationId?: string;
  organizationName?: string;
  garage?: string;
  /** Nom de fichier côté Drive : DD-MM-YYYY - Facture.pdf */
  preferredFilename?: string;
}

/** Formate une date en DD-MM-YYYY pour le nom de fichier des factures */
function formatDateDDMMYYYY(dateStr: string): string {
  if (!dateStr) {
    const now = new Date();
    return `${String(now.getDate()).padStart(2, '0')}-${String(now.getMonth() + 1).padStart(2, '0')}-${now.getFullYear()}`;
  }
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) {
    const now = new Date();
    return `${String(now.getDate()).padStart(2, '0')}-${String(now.getMonth() + 1).padStart(2, '0')}-${now.getFullYear()}`;
  }
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

/**
 * Lance l'upload d'une facture vers Google Drive (OAuth utilisateur) en arrière-plan.
 */
export function uploadFactureToDriveInBackground(params: DriveUploadParams): void {
  const { facture, immatriculation, date, organizationId, organizationName, garage, preferredFilename } = params;

  const run = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        const { toast } = await import('sonner');
        toast.error('Connectez Google Drive dans Mon compte (une fois) pour enregistrer les factures.');
        return;
      }

      const ext = facture.type === 'pdf' ? 'pdf' : 'png';
      const finalName = preferredFilename ?? `${formatDateDDMMYYYY(date)}_facture.${ext}`;
      const mimeType = facture.type === 'pdf' ? 'application/pdf' : 'image/png';

      let fileData = facture.fichier;
      if (facture.fichier.startsWith('blob:')) {
        const response = await fetch(facture.fichier);
        const blob = await response.blob();
        const base64 = await new Promise<string>((res, rej) => {
          const r = new FileReader();
          r.onload = () => res((r.result as string) ?? '');
          r.onerror = rej;
          r.readAsDataURL(blob);
        });
        fileData = base64;
      }
      if (!fileData.startsWith('data:')) return;

      let orgName = organizationName ?? 'Organisation';
      if (!orgName && organizationId) {
        const orgRes = await fetch(
          `https://${projectId}.supabase.co/rest/v1/organizations?id=eq.${encodeURIComponent(organizationId)}&select=name`,
          { headers: { apikey: publicAnonKey, Authorization: `Bearer ${publicAnonKey}` } }
        );
        if (orgRes.ok) {
          const data = await orgRes.json();
          if (data[0]?.name) orgName = data[0].name;
        }
      }

      const res = await fetch(
        `https://${projectId}.supabase.co/functions/v1/vehicle-history-sheet/upload-facture-user`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            apikey: publicAnonKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            organizationName: orgName,
            immatriculation,
            fileName: finalName,
            fileData,
            mimeType,
          }),
        }
      );

      const { toast } = await import('sonner');
      if (res.ok) {
        toast.success(`Facture "${facture.nom}" envoyée vers Google Drive`);
      } else {
        toast.error('Connectez Google Drive dans Mon compte (une fois) pour enregistrer les factures.');
      }
    } catch (error) {
      const { toast } = await import('sonner');
      toast.error(`Erreur upload "${facture.nom}"`);
    }
  };

  queueMicrotask(() => run());
}

/**
 * Lance l'upload de plusieurs factures vers Google Drive en arrière-plan.
 * Chaque fichier est renommé : DD-MM-YYYY - Facture.pdf ou DD-MM-YYYY - Facture_2.pdf, etc.
 */
export function uploadFacturesToDriveInBackground(
  factures: FactureUploadPayload[],
  options: {
    immatriculation: string;
    date: string;
    organizationId?: string;
    organizationName?: string;
    garage?: string;
    /** Type d'intervention pour le nom (ex: "revision") */
    interventionType?: string;
  }
): void {
  if (factures.length === 0) return;
  const baseDate = formatDateDDMMYYYY(options.date);
  const safeGarage = options.garage ? options.garage.replace(/[/\\:*?"<>|]/g, '_').trim() : '';
  factures.forEach((facture, index) => {
    const fileExt = facture.nom?.toLowerCase().endsWith('.pdf') ? 'pdf' : (facture.type === 'pdf' ? 'pdf' : 'png');
    const preferredFilename = safeGarage
      ? (factures.length === 1
          ? `${baseDate} - Facture ${safeGarage}.${fileExt}`
          : `${baseDate} - Facture ${safeGarage}_${index + 1}.${fileExt}`)
      : (factures.length === 1
          ? `${baseDate} - Facture.${fileExt}`
          : `${baseDate} - Facture_${index + 1}.${fileExt}`);
    uploadFactureToDriveInBackground({
      facture,
      immatriculation: options.immatriculation,
      date: options.date,
      organizationId: options.organizationId,
      organizationName: options.organizationName,
      garage: options.garage,
      preferredFilename,
    });
  });
}
