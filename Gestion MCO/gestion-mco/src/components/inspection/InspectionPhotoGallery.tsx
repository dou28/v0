"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ImageIcon, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatDateFr } from "@/utils/formatters";
import {
  listInspectionPhotos,
  getSignedPhotoUrl,
  deleteInspectionPhoto,
  type VehicleInspectionPhoto,
} from "@/services/inspectionPhotosService";

interface InspectionPhotoGalleryProps {
  vehicleId: string;
  onDeleted?: () => void;
}

export function InspectionPhotoGallery({ vehicleId, onDeleted }: InspectionPhotoGalleryProps) {
  const [photos, setPhotos] = useState<VehicleInspectionPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [lightboxPhoto, setLightboxPhoto] = useState<VehicleInspectionPhoto | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const list = await listInspectionPhotos(vehicleId);
        if (cancelled) return;
        setPhotos(list);
        const next: Record<string, string> = {};
        for (const p of list) {
          try {
            const url = await getSignedPhotoUrl(p.storage_path);
            if (cancelled) return;
            next[p.id] = url;
          } catch {
            // ignore single failure
          }
        }
        if (!cancelled) setUrls(next);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Erreur chargement photos.";
        toast.error(msg);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [vehicleId]);

  const openLightbox = async (photo: VehicleInspectionPhoto) => {
    setLightboxPhoto(photo);
    try {
      const url = await getSignedPhotoUrl(photo.storage_path);
      setLightboxUrl(url);
    } catch {
      toast.error("Impossible d'afficher l'image.");
    }
  };

  const handleDelete = async (photo: VehicleInspectionPhoto) => {
    if (!confirm("Supprimer cette photo ?")) return;
    setDeletingId(photo.id);
    try {
      await deleteInspectionPhoto(photo.id, photo.storage_path);
      setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
      const next = { ...urls };
      delete next[photo.id];
      setUrls(next);
      if (lightboxPhoto?.id === photo.id) setLightboxPhoto(null);
      onDeleted?.();
      toast.success("Photo supprimée.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erreur suppression.";
      toast.error(msg);
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        <span>Chargement des photos...</span>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        {photos.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucune photo d&apos;inspection.</p>
        ) : (
          photos.map((photo) => (
            <div
              key={photo.id}
              className="group relative flex-shrink-0 overflow-hidden rounded-lg border bg-muted/50"
              style={{ width: 120, height: 120 }}
            >
              <button
                type="button"
                className="absolute inset-0 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-primary"
                onClick={() => openLightbox(photo)}
              >
                {urls[photo.id] ? (
                  <img
                    src={urls[photo.id]}
                    alt={photo.comment || "Photo d'inspection"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImageIcon className="h-8 w-8 text-muted-foreground" />
                )}
              </button>
              <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-2 py-1 text-[10px] text-white truncate">
                {photo.comment || formatDateFr(photo.taken_at)}
              </div>
              <Button
                type="button"
                variant="destructive"
                size="icon"
                className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(photo);
                }}
                disabled={deletingId === photo.id}
              >
                {deletingId === photo.id ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Trash2 className="h-3 w-3" />
                )}
              </Button>
            </div>
          ))
        )}
      </div>

      <Dialog open={!!lightboxPhoto} onOpenChange={(open) => !open && setLightboxPhoto(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>
              {lightboxPhoto?.comment || "Photo d'inspection"}
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 min-h-0 flex items-center justify-center bg-muted/30 rounded-lg p-4">
            {lightboxUrl ? (
              <img
                src={lightboxUrl}
                alt={lightboxPhoto?.comment || "Agrandissement"}
                className="max-w-full max-h-[70vh] object-contain rounded"
              />
            ) : (
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            )}
          </div>
          {lightboxPhoto && (
            <p className="text-sm text-muted-foreground">
              {lightboxPhoto.comment && <span>{lightboxPhoto.comment} — </span>}
              {formatDateFr(lightboxPhoto.taken_at)}
            </p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
