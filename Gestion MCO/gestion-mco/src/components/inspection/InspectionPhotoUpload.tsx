"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Camera, Upload, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  uploadInspectionPhoto,
  type VehicleInspectionPhoto,
} from "@/services/inspectionPhotosService";

interface InspectionPhotoUploadProps {
  vehicleId: string;
  organizationId: string;
  userId?: string;
  onUploaded: (photo: VehicleInspectionPhoto) => void;
}

export function InspectionPhotoUpload({
  vehicleId,
  organizationId,
  userId,
  onUploaded,
}: InspectionPhotoUploadProps) {
  const [open, setOpen] = useState(false);
  const [comment, setComment] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleChooseFile = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) {
      toast.error("Veuillez sélectionner une image.");
      return;
    }
    setUploading(true);
    try {
      const photo = await uploadInspectionPhoto(
        vehicleId,
        organizationId,
        file,
        comment,
        userId
      );
      onUploaded(photo);
      setComment("");
      setOpen(false);
      toast.success("Photo enregistrée.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erreur lors de l'upload.";
      toast.error(msg);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="gap-2"
        onClick={() => setOpen(true)}
      >
        <Camera className="h-4 w-4" />
        Prendre une photo / Upload
      </Button>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileChange}
        disabled={uploading}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ajouter une photo d&apos;inspection</DialogTitle>
            <DialogDescription>
              Prendre une photo ou choisir un fichier. Vous pouvez ajouter un commentaire (ex. &quot;Rayure aile gauche&quot;, &quot;Pneu usé&quot;).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="inspection-comment">Commentaire (optionnel)</Label>
              <Input
                id="inspection-comment"
                placeholder="Ex. Rayure aile gauche, Pneu usé..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </div>
            <Button
              type="button"
              variant="secondary"
              className="w-full gap-2"
              onClick={handleChooseFile}
              disabled={uploading}
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              {uploading ? "Envoi en cours..." : "Choisir une image ou prendre une photo"}
            </Button>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Fermer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
