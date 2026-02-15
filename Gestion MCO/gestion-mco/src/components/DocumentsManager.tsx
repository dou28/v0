import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Card } from "./ui/card";
import { Card3D } from "./Card3D";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  FileText,
  Upload,
  Download,
  Trash2,
  Eye,
  Search,
  Filter,
  FolderOpen,
  File,
  FileSpreadsheet,
  FileImage,
  Plus,
  X,
  Loader2,
  Edit,
  FolderPlus,
  ExternalLink,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "./ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { toast } from "sonner";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import { supabase } from "@/utils/supabase/client";
import { FileViewer } from "./FileViewer";
import { ExcelEditor } from "./ExcelEditor";
import {
  uploadToGoogleDrive,
  deleteFromGoogleDrive,
  getGoogleDriveViewLink,
  isGoogleDriveConfigured,
} from "@/services/googleDrive";
import {
  getOrCreateOrganizationSheet,
  updateOrganizationSheet,
  getOrganizationSheetFromDB,
  getSheetDownloadLink,
  getSheetViewLink,
  type OrganizationSheet,
} from "@/services/googleSheets";
import { useAutoSyncSheet } from "@/hooks/useAutoSyncSheet";
import { formatDateFr, formatDateTimeFr } from "@/utils/formatters";

interface Document {
  id: string;
  name: string;
  category: string;
  type: string;
  size: string;
  uploadDate: string;
  uploadedBy: string;
  url?: string;
  fileKey?: string;
  signedUrl?: string;
  entityType?: string;
  entityId?: string;
  googleDriveUrl?: string;
  googleDriveFileId?: string;
  googleDriveFolderId?: string;
  storageProvider?: 'r2' | 'google_drive' | 'local';
}

interface DocumentManagerProps {
  organizationType?: "fleet" | "garage" | "budget" | "taxi-fleet";
}

export function DocumentsManager({ organizationType = "fleet" }: DocumentManagerProps) {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [filteredDocuments, setFilteredDocuments] = useState<Document[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const [organizationName, setOrganizationName] = useState<string>("");
  const [organizationSheet, setOrganizationSheet] = useState<OrganizationSheet | null>(null);
  const [isSyncingSheet, setIsSyncingSheet] = useState(false);

  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const [uploadForm, setUploadForm] = useState({
    name: "",
    category: "",
    file: null as File | null,
    googleDriveUrl: "",
    googleDriveFolderId: "",
    storageProvider: 'google_drive' as 'r2' | 'google_drive',
  });

  const [isUploading, setIsUploading] = useState(false);

  // Gestion des catégories
  const [categories, setCategories] = useState<string[]>([
    "Cartes grises",
    "Assurances",
    "Contrôles techniques",
    "Contrats chauffeurs",
    "Factures",
    "Devis",
    "Fiches d'intervention",
    "Bons de commande",
    "Garanties",
    "Licences taxi",
    "Cartes professionnelles",
    "ADS",
    "Visites médicales",
    "Justificatifs",
    "Relevés bancaires",
    "Bulletins de salaire",
    "Déclarations fiscales",
    "Autres",
  ]);
  const [showCategoryDialog, setShowCategoryDialog] = useState(false);
  const [categoryAction, setCategoryAction] = useState<"create" | "rename" | "delete">("create");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [selectedCategoryForEdit, setSelectedCategoryForEdit] = useState("");

  // Nouveau document Excel
  const [showNewExcelDialog, setShowNewExcelDialog] = useState(false);
  const [newExcelForm, setNewExcelForm] = useState({
    name: "",
    category: "",
    googleDriveUrl: "",
  });

  // Filtrage actif avec useEffect
  useEffect(() => {
    let filtered = documents;

    if (searchQuery) {
      filtered = filtered.filter(doc =>
        doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.category?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (selectedCategory && selectedCategory !== 'all') {
      filtered = filtered.filter(doc => doc.category === selectedCategory);
    }

    setFilteredDocuments(filtered);
  }, [searchQuery, documents, selectedCategory]);

  const loadDocuments = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        if (error.code === '42P01') {
           console.warn("Table 'documents' introuvable. Veuillez exécuter le script SQL.");
           setDocuments([]);
           return;
        }
        throw error;
      }

      if (data) {
        const mapped = data.map((d: any) => ({
          id: d.id,
          name: d.name,
          category: d.category,
          type: d.type,
          size: d.size,
          uploadDate: formatDateFr(d.created_at),
          uploadedBy: "Admin",
          fileKey: d.file_key,
          signedUrl: d.signed_url,
          entityType: 'organization',
          entityId: d.organization_id,
          googleDriveUrl: d.google_drive_url,
          googleDriveFileId: d.google_drive_file_id,
          googleDriveFolderId: d.google_drive_folder_id,
          storageProvider: d.storage_provider || 'r2',
        }));
        setDocuments(mapped);
      }
    } catch (error) {
      console.error("Erreur chargement documents:", error);
      toast.error("Impossible de charger les documents");
    } finally {
      setIsLoading(false);
    }
  };

  // Récupérer l'organizationId depuis localStorage
  useEffect(() => {
    const storedOrg = localStorage.getItem('selectedOrg');
    if (storedOrg) {
      try {
        const org = JSON.parse(storedOrg);
        setOrganizationId(org.id);
        setOrganizationName(org.name);
      } catch (e) {
        console.error("Erreur parsing selectedOrg:", e);
      }
    }
  }, []);

  // Charger le Sheets de l'organisation
  useEffect(() => {
    if (organizationId) {
      loadOrganizationSheet();
    }
  }, [organizationId]);

  // Synchronisation automatique (seulement si un sheet existe)
  useAutoSyncSheet({ 
    organizationId, 
    enabled: !!organizationSheet 
  });

  const loadOrganizationSheet = async () => {
    if (!organizationId) return;
    
    try {
      const sheet = await getOrganizationSheetFromDB(organizationId);
      setOrganizationSheet(sheet);
    } catch (error) {
      console.error("Erreur chargement sheet:", error);
    }
  };

  const handleCreateOrSyncSheet = async () => {
    if (!organizationId || !organizationName) {
      toast.error("Organisation non trouvée");
      return;
    }

    setIsSyncingSheet(true);
    try {
      // Récupérer les données depuis Supabase
      const { data: vehicles } = await supabase
        .from('vehicles')
        .select('*')
        .eq('organization_id', organizationId);

      const { data: drivers } = await supabase
        .from('drivers')
        .select('*')
        .eq('organization_id', organizationId);

      // Calculer les crédits (véhicules avec crédit actif)
      const vehiclesWithCredits = (vehicles || []).filter(v => 
        v.creditAmount && v.creditStartDate
      ).map(v => {
        // Calculer le solde actuel
        const startDate = new Date(v.creditStartDate);
        const now = new Date();
        const monthsDiff = Math.max(0, 
          (now.getFullYear() - startDate.getFullYear()) * 12 + 
          (now.getMonth() - startDate.getMonth())
        );
        const currentBalance = Math.max(0, 
          (v.creditAmount || 0) - (monthsDiff * (v.creditMonthlyPayment || 0))
        );
        
        return {
          ...v,
          vehicle_id: v.id,
          currentBalance,
        };
      });

      // Créer ou récupérer le Sheets
      const sheet = await getOrCreateOrganizationSheet(organizationId, organizationName);
      setOrganizationSheet(sheet);

      // Mettre à jour le Sheets avec les données
      await updateOrganizationSheet(organizationId, {
        vehicles: vehicles || [],
        drivers: drivers || [],
        credits: vehiclesWithCredits,
      });

      toast.success("Sheet synchronisé avec succès !");
      await loadOrganizationSheet(); // Recharger pour avoir last_sync_at à jour
    } catch (error: any) {
      console.error("Erreur sync sheet:", error);
      toast.error(error.message || "Erreur lors de la synchronisation");
    } finally {
      setIsSyncingSheet(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const handleUpload = async () => {
    if (!uploadForm.name || !uploadForm.category) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }

    if (!uploadForm.file) {
      toast.error("Veuillez sélectionner un fichier");
      return;
    }

    setIsUploading(true);

    try {
      let fileUrl = "";
      let signedUrl = "";
      let googleDriveFileId = "";
      let webViewLink = "";

      // Upload vers Google Drive ou R2 selon le choix
      if (uploadForm.storageProvider === 'google_drive') {
        console.log('📤 Upload vers Google Drive...');
        const driveResult = await uploadToGoogleDrive(
          uploadForm.file,
          uploadForm.googleDriveFolderId || undefined,
          uploadForm.name
        );
        googleDriveFileId = driveResult.fileId;
        webViewLink = driveResult.webViewLink;
        toast.success("Document uploadé sur Google Drive !");
      } else {
        // Upload vers R2 (méthode existante)
        console.log('📤 Upload vers R2...');
        const formData = new FormData();
        formData.append("file", uploadForm.file);

        const response = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/r2/upload`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${publicAnonKey}`,
            },
            body: formData,
          }
        );

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || "Erreur lors de l'upload");
        }

        const result = await response.json();
        fileUrl = result.fileUrl;
        signedUrl = result.signedUrl;
        toast.success("Document uploadé sur R2 !");
      }

      const { data: userData } = await supabase.auth.getUser();

      const { data: orgMember } = await supabase
        .from('organization_members')
        .select('organization_id')
        .eq('user_id', userData.user?.id)
        .maybeSingle();

      const docPayload = {
        name: uploadForm.name,
        category: uploadForm.category,
        type: uploadForm.file.type || uploadForm.name.split(".").pop() || "file",
        size: formatFileSize(uploadForm.file.size),
        file_key: fileUrl || null,
        signed_url: signedUrl || null,
        google_drive_url: uploadForm.googleDriveUrl || webViewLink || null,
        google_drive_file_id: googleDriveFileId || null,
        google_drive_folder_id: uploadForm.googleDriveFolderId || null,
        storage_provider: uploadForm.storageProvider,
        organization_id: orgMember?.organization_id,
        uploaded_by: userData.user?.id
      };

      const { data: insertedDoc, error: dbError } = await supabase
        .from('documents')
        .insert(docPayload)
        .select()
        .single();

      if (dbError) throw dbError;

      const newDoc: Document = {
        id: insertedDoc.id,
        name: insertedDoc.name,
        category: insertedDoc.category,
        type: insertedDoc.type,
        size: insertedDoc.size,
        uploadDate: formatDateFr(insertedDoc.created_at),
        uploadedBy: "Vous",
        fileKey: insertedDoc.file_key,
        signedUrl: insertedDoc.signed_url,
        googleDriveUrl: insertedDoc.google_drive_url,
        googleDriveFileId: insertedDoc.google_drive_file_id,
        googleDriveFolderId: insertedDoc.google_drive_folder_id,
        storageProvider: insertedDoc.storage_provider,
      };

      setDocuments([newDoc, ...documents]);
      toast.success("Document ajouté avec succès");
      setShowUploadDialog(false);
      setUploadForm({ name: "", category: "", file: null, googleDriveUrl: "", googleDriveFolderId: "", storageProvider: 'google_drive' });
    } catch (error: any) {
      console.error("Erreur upload:", error);
      toast.error(error.message || "Erreur lors de l'upload du fichier");
    } finally {
      setIsUploading(false);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 octets";
    const k = 1024;
    const sizes = ["octets", "Ko", "Mo", "Go"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  const handleDelete = async (id: string) => {
    const doc = documents.find((d) => d.id === id);

    if (!confirm("Êtes-vous sûr de vouloir supprimer ce document ?")) {
      return;
    }

    try {
      // Supprimer selon le storage provider
      if (doc?.storageProvider === 'google_drive' && doc.googleDriveFileId) {
        console.log('🗑️ Suppression de Google Drive...');
        await deleteFromGoogleDrive(doc.googleDriveFileId);
      } else if (doc?.fileKey) {
        console.log('🗑️ Suppression de R2...');
        const response = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/r2/delete`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${publicAnonKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ fileKey: doc.fileKey }),
          }
        );

        if (!response.ok) {
           console.warn("Erreur suppression R2 (peut-être déjà supprimé ou erreur réseau)");
        }
      }

      const { error } = await supabase.from('documents').delete().eq('id', id);
      if (error) throw error;

      setDocuments(documents.filter((d) => d.id !== id));
      toast.success("Document supprimé avec succès");
    } catch (error: any) {
      console.error("Erreur suppression:", error);
      toast.error(error.message || "Erreur lors de la suppression du document");
    }
  };

  const handleView = async (doc: Document) => {
    // Si c'est un fichier Google Drive, ouvrir dans un nouvel onglet
    if (doc.storageProvider === 'google_drive' && doc.googleDriveFileId) {
      const viewLink = getGoogleDriveViewLink(doc.googleDriveFileId);
      window.open(viewLink, '_blank');
      return;
    }

    // Sinon, comportement existant pour R2
    if (doc.signedUrl) {
      setSelectedDocument(doc);
      return;
    }

    if (doc.fileKey) {
      try {
        const encodedKey = encodeURIComponent(doc.fileKey);
        const response = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/r2/signed-url/${encodedKey}`,
          {
            headers: {
              Authorization: `Bearer ${publicAnonKey}`,
            },
          }
        );

        if (response.ok) {
          const result = await response.json();
          const updatedDoc = { ...doc, signedUrl: result.signedUrl };
          setSelectedDocument(updatedDoc);
          setDocuments(
            documents.map((d) => (d.id === doc.id ? updatedDoc : d))
          );
          return;
        }
      } catch (error) {
        console.error("Erreur génération signed URL:", error);
      }
    }

    setSelectedDocument(doc);
  };

  const handleDownload = async (doc: Document) => {
    let downloadUrl = doc.signedUrl;

    if (!downloadUrl && doc.fileKey) {
      try {
        const encodedKey = encodeURIComponent(doc.fileKey);
        const response = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/r2/signed-url/${encodedKey}`,
          {
            headers: { Authorization: `Bearer ${publicAnonKey}` },
          }
        );

        if (response.ok) {
          const result = await response.json();
          downloadUrl = result.signedUrl;

          const updatedDoc = { ...doc, signedUrl: downloadUrl };
          setDocuments(documents.map((d) => (d.id === doc.id ? updatedDoc : d)));
        }
      } catch (error) {
        toast.error("Erreur lors de la génération du lien de téléchargement");
        return;
      }
    }

    if (downloadUrl) {
      try {
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = doc.name;
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success("Téléchargement démarré");
      } catch (error) {
        toast.error("Erreur lors du téléchargement");
      }
    } else {
      toast.error("Impossible de télécharger le fichier");
    }
  };

  const getFileIcon = (type: string) => {
    const lowerType = type.toLowerCase();
    if (lowerType.includes("pdf")) return FileText;
    if (lowerType.includes("xls") || lowerType.includes("excel"))
      return FileSpreadsheet;
    if (
      lowerType.includes("jpg") ||
      lowerType.includes("png") ||
      lowerType.includes("image")
    )
      return FileImage;
    return File;
  };

  const getFileColor = (type: string) => {
    const lowerType = type.toLowerCase();
    if (lowerType.includes("pdf")) return "text-red-600";
    if (lowerType.includes("xls") || lowerType.includes("excel"))
      return "text-green-600";
    if (
      lowerType.includes("jpg") ||
      lowerType.includes("png") ||
      lowerType.includes("image")
    )
      return "text-blue-600";
    return "text-gray-600";
  };

  // Gestion des catégories
  const handleCreateCategory = () => {
    if (!newCategoryName.trim()) {
      toast.error("Veuillez entrer un nom de catégorie");
      return;
    }

    if (categories.includes(newCategoryName.trim())) {
      toast.error("Cette catégorie existe déjà");
      return;
    }

    setCategories([...categories, newCategoryName.trim()]);
    toast.success("Catégorie créée avec succès");
    setNewCategoryName("");
    setShowCategoryDialog(false);
  };

  const handleRenameCategory = () => {
    if (!newCategoryName.trim() || !selectedCategoryForEdit) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }

    if (categories.includes(newCategoryName.trim()) && newCategoryName.trim() !== selectedCategoryForEdit) {
      toast.error("Cette catégorie existe déjà");
      return;
    }

    const updatedCategories = categories.map(cat =>
      cat === selectedCategoryForEdit ? newCategoryName.trim() : cat
    );
    setCategories(updatedCategories);

    // Mettre à jour les documents avec l'ancienne catégorie
    const updatedDocuments = documents.map(doc =>
      doc.category === selectedCategoryForEdit
        ? { ...doc, category: newCategoryName.trim() }
        : doc
    );
    setDocuments(updatedDocuments);

    toast.success("Catégorie renommée avec succès");
    setNewCategoryName("");
    setSelectedCategoryForEdit("");
    setShowCategoryDialog(false);
  };

  const handleDeleteCategory = () => {
    if (!selectedCategoryForEdit) {
      toast.error("Veuillez sélectionner une catégorie");
      return;
    }

    const docsInCategory = documents.filter(doc => doc.category === selectedCategoryForEdit);

    if (docsInCategory.length > 0) {
      toast.error(`Impossible de supprimer: ${docsInCategory.length} document(s) utilisent cette catégorie`);
      return;
    }

    setCategories(categories.filter(cat => cat !== selectedCategoryForEdit));
    toast.success("Catégorie supprimée avec succès");
    setSelectedCategoryForEdit("");
    setShowCategoryDialog(false);
  };

  const openCategoryDialog = (action: "create" | "rename" | "delete") => {
    setCategoryAction(action);
    setNewCategoryName("");
    setSelectedCategoryForEdit("");
    setShowCategoryDialog(true);
  };

  // Création de nouveau document Excel
  const handleCreateNewExcel = async () => {
    if (!newExcelForm.name || !newExcelForm.category) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }

    setIsUploading(true);

    try {
      // Créer un fichier Excel vide (structure de base)
      const emptyExcelData = {
        sheets: [
          {
            name: "Feuille1",
            data: [
              ["", "", ""],
              ["", "", ""],
              ["", "", ""],
            ]
          }
        ]
      };

      const jsonData = JSON.stringify(emptyExcelData);
      const blob = new Blob([jsonData], { type: 'application/json' });
      const fileName = newExcelForm.name.endsWith('.xlsx')
        ? newExcelForm.name
        : `${newExcelForm.name}.xlsx`;

      // Upload vers R2
      const formData = new FormData();
      formData.append('file', blob, fileName);

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/r2/upload`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
          },
          body: formData,
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Erreur lors de la création");
      }

      const result = await response.json();

      // Sauvegarder en base de données
      const { data: userData } = await supabase.auth.getUser();

      const { data: orgMember } = await supabase
        .from('organization_members')
        .select('organization_id')
        .eq('user_id', userData.user?.id)
        .maybeSingle();

      const docPayload = {
        name: fileName,
        category: newExcelForm.category,
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        size: formatFileSize(blob.size),
        file_key: result.fileUrl,
        signed_url: result.signedUrl,
        google_drive_url: newExcelForm.googleDriveUrl || null,
        organization_id: orgMember?.organization_id,
        uploaded_by: userData.user?.id
      };

      const { data: insertedDoc, error: dbError } = await supabase
        .from('documents')
        .insert(docPayload)
        .select()
        .single();

      if (dbError) throw dbError;

      const newDoc: Document = {
        id: insertedDoc.id,
        name: insertedDoc.name,
        category: insertedDoc.category,
        type: insertedDoc.type,
        size: insertedDoc.size,
        uploadDate: formatDateFr(insertedDoc.created_at),
        uploadedBy: "Vous",
        fileKey: insertedDoc.file_key,
        signedUrl: insertedDoc.signed_url,
        googleDriveUrl: insertedDoc.google_drive_url,
      };

      setDocuments([newDoc, ...documents]);
      toast.success("Document Excel créé avec succès");
      setShowNewExcelDialog(false);
      setNewExcelForm({ name: "", category: "", googleDriveUrl: "" });

      // Ouvrir directement le document dans l'éditeur
      setSelectedDocument(newDoc);
    } catch (error: any) {
      console.error("Erreur création Excel:", error);
      toast.error(error.message || "Erreur lors de la création du fichier");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl tracking-tight">Gestion des documents</h2>
          <p className="text-muted-foreground">
            Organisez et gérez vos documents importants
          </p>
        </div>

        <div className="flex gap-2 flex-wrap">
          <Button
            onClick={() => setShowNewExcelDialog(true)}
            className="shadow-3d-strong"
            variant="outline"
          >
            <FileSpreadsheet className="mr-2 h-4 w-4" />
            Nouveau Document
          </Button>
          <Button
            onClick={() => setShowUploadDialog(true)}
            className="shadow-3d-strong"
          >
            <Upload className="mr-2 h-4 w-4" />
            Ajouter un document
          </Button>
        </div>
      </div>

      {/* Google Sheets Section */}
      {organizationId && (
        <Card className="p-6 bg-gradient-to-r from-green-500/10 to-blue-500/10 border-2 border-green-500/20">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className="bg-green-500/20 p-3 rounded-lg">
              <FileSpreadsheet className="h-6 w-6 text-green-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold flex items-center gap-2">
                Sheet de l'entreprise
                {organizationSheet && (
                  <Badge variant="outline" className="bg-green-500/20 text-green-400 border-green-500/30">
                    ✓ Actif
                  </Badge>
                )}
              </h3>
              <p className="text-sm text-muted-foreground">
                {organizationSheet 
                  ? `Dernière synchronisation: ${organizationSheet.last_sync_at ? formatDateTimeFr(organizationSheet.last_sync_at) : "Jamais"}`
                  : "Créez un Sheet synchronisé automatiquement avec vos données"}
              </p>
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            {organizationSheet ? (
              <>
                <Button
                  onClick={handleCreateOrSyncSheet}
                  disabled={isSyncingSheet}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {isSyncingSheet ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Synchronisation...
                    </>
                  ) : (
                    <>
                      <FileSpreadsheet className="mr-2 h-4 w-4" />
                      Synchroniser
                    </>
                  )}
                </Button>
                <Button
                  onClick={() => window.open(getSheetViewLink(organizationSheet.sheet_id), '_blank')}
                  variant="outline"
                >
                  <ExternalLink className="mr-2 h-4 w-4" />
                  Ouvrir dans Google Sheets
                </Button>
                <Button
                  onClick={() => window.open(getSheetDownloadLink(organizationSheet.sheet_id), '_blank')}
                  variant="outline"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Télécharger (Excel)
                </Button>
              </>
            ) : (
              <Button
                onClick={handleCreateOrSyncSheet}
                disabled={isSyncingSheet}
                className="bg-green-600 hover:bg-green-700"
              >
                {isSyncingSheet ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Création...
                  </>
                ) : (
                  <>
                    <FileSpreadsheet className="mr-2 h-4 w-4" />
                    Créer le Sheet
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </Card>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          {
            label: "Total documents",
            value: documents.length.toString(),
            icon: FileText,
            color: "from-blue-500 to-blue-600",
          },
          {
            label: "Ajoutés ce mois",
            value: documents.filter((d) =>
              d.uploadDate.includes(new Date().toISOString().slice(0, 7))
            ).length.toString(),
            icon: Plus,
            color: "from-green-500 to-green-600",
          },
          {
            label: "Catégories",
            value: categories.length.toString(),
            icon: FolderOpen,
            color: "from-purple-500 to-purple-600",
          },
          {
            label: "Stockage utilisé",
            value: "---",
            icon: FileSpreadsheet,
            color: "from-orange-500 to-orange-600",
          },
        ].map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card3D>
              <Card className="p-4 shadow-3d-strong border-2 glass-morphism">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">{stat.label}</p>
                    <p className="text-2xl tracking-tight">{stat.value}</p>
                  </div>
                  <div
                    className={`p-3 rounded-xl bg-gradient-to-br ${stat.color} shadow-3d-strong`}
                  >
                    <stat.icon className="h-5 w-5 text-white" />
                  </div>
                </div>
              </Card>
            </Card3D>
          </motion.div>
        ))}
      </div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <Card3D>
          <Card className="p-4 shadow-3d-strong border-2 glass-morphism">
            <div className="flex items-center gap-4 flex-wrap">
              {/* Search */}
              <div className="flex-1 min-w-[200px]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Rechercher un document..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {/* Category Filter */}
              <div className="w-48">
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="shadow-3d-strong">
                    <Filter className="mr-2 h-4 w-4" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Toutes les catégories</SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Category Management Buttons */}
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openCategoryDialog("create")}
                  className="shadow-3d-strong"
                >
                  <FolderPlus className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openCategoryDialog("rename")}
                  className="shadow-3d-strong"
                >
                  <Edit className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openCategoryDialog("delete")}
                  className="shadow-3d-strong"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        </Card3D>
      </motion.div>

      {/* Documents List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <Card3D>
          <Card className="shadow-3d-strong border-2 glass-morphism">
            {isLoading ? (
               <div className="p-12 text-center">
                 <Loader2 className="h-8 w-8 mx-auto animate-spin text-primary" />
                 <p className="mt-2 text-muted-foreground">Chargement des documents...</p>
               </div>
            ) : filteredDocuments.length > 0 ? (
              <div className="divide-y">
                {filteredDocuments.map((doc, index) => {
                  const FileIcon = getFileIcon(doc.type);
                  const fileColor = getFileColor(doc.type);

                  return (
                    <motion.div
                      key={doc.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.6 + index * 0.05 }}
                      className="p-4 hover:bg-accent/50 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        {/* Icon */}
                        <div
                          className={`p-3 rounded-lg bg-accent/50 ${fileColor}`}
                        >
                          <FileIcon className="h-6 w-6" />
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{doc.name}</p>
                          <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                            <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20">
                              {doc.category}
                            </Badge>
                            <span>{doc.size}</span>
                            <span>{doc.uploadDate}</span>
                            <span>Par {doc.uploadedBy}</span>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2">
                          {/* Badge pour indiquer le storage provider */}
                          {doc.storageProvider === 'google_drive' && (
                            <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20 text-xs">
                              Google Drive
                            </Badge>
                          )}
                          {doc.storageProvider === 'r2' && (
                            <Badge className="bg-orange-500/10 text-orange-600 border-orange-500/20 text-xs">
                              R2
                            </Badge>
                          )}
                          {(doc.googleDriveUrl || doc.googleDriveFileId) && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                const link = doc.googleDriveFileId 
                                  ? getGoogleDriveViewLink(doc.googleDriveFileId)
                                  : doc.googleDriveUrl;
                                window.open(link, '_blank');
                              }}
                              className="shadow-3d-strong bg-blue-500/10 text-blue-600 border-blue-500/20 hover:bg-blue-500/20"
                              title="Ouvrir dans Google Drive"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleView(doc)}
                            className="shadow-3d-strong"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDownload(doc)}
                            className="shadow-3d-strong"
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDelete(doc.id)}
                            className="shadow-3d-strong"
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="p-12 text-center">
                <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground mb-4">Aucun document trouvé</p>
                <Button onClick={() => setShowUploadDialog(true)}>
                  <Upload className="mr-2 h-4 w-4" />
                  Ajouter votre premier document
                </Button>
              </div>
            )}
          </Card>
        </Card3D>
      </motion.div>

      {/* Upload Dialog */}
      <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
        <DialogContent className="shadow-3d-strong">
          <DialogHeader>
            <DialogTitle>Ajouter un document</DialogTitle>
            <DialogDescription>
              Remplissez les informations ci-dessous pour ajouter un nouveau document
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="storage-provider">Stockage *</Label>
              <Select
                value={uploadForm.storageProvider}
                onValueChange={(value: 'r2' | 'google_drive') =>
                  setUploadForm({ ...uploadForm, storageProvider: value })
                }
              >
                <SelectTrigger id="storage-provider">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="google_drive">
                    📁 Google Drive {isGoogleDriveConfigured() ? '' : '(Non configuré)'}
                  </SelectItem>
                  <SelectItem value="r2">☁️ Cloudflare R2</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Choisissez où stocker votre fichier
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="doc-name">Nom du document *</Label>
              <Input
                id="doc-name"
                value={uploadForm.name}
                onChange={(e) =>
                  setUploadForm({ ...uploadForm, name: e.target.value })
                }
                placeholder="Exemple: Facture-2026-01.pdf"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="doc-category">Catégorie *</Label>
              <Select
                value={uploadForm.category}
                onValueChange={(value) =>
                  setUploadForm({ ...uploadForm, category: value })
                }
              >
                <SelectTrigger id="doc-category">
                  <SelectValue placeholder="Sélectionnez une catégorie" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="doc-file">Fichier *</Label>
              <label
                htmlFor="doc-file"
                className="block border-2 border-dashed rounded-lg p-8 text-center hover:bg-accent/50 transition-colors cursor-pointer"
              >
                <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm text-muted-foreground mb-1">
                  Cliquez ou glissez-déposez votre fichier ici
                </p>
                <p className="text-xs text-muted-foreground">
                  PDF, Excel, Word, Images, Texte
                </p>
              </label>
              <input
                type="file"
                className="hidden"
                id="doc-file"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setUploadForm({ ...uploadForm, file });
                  }
                }}
              />
              {uploadForm.file && (
                <p className="text-sm text-green-600">
                  Fichier sélectionné: {uploadForm.file.name}
                </p>
              )}
            </div>

            {uploadForm.storageProvider === 'google_drive' && (
              <div className="space-y-2">
                <Label htmlFor="google-drive-folder" className="flex items-center gap-2">
                  <FolderOpen className="h-4 w-4 text-blue-600" />
                  ID du dossier Google Drive (optionnel)
                </Label>
                <Input
                  id="google-drive-folder"
                  value={uploadForm.googleDriveFolderId}
                  onChange={(e) =>
                    setUploadForm({ ...uploadForm, googleDriveFolderId: e.target.value })
                  }
                  placeholder="1ABC...XYZ (laisser vide pour le dossier par défaut)"
                  className="text-sm"
                />
                <p className="text-xs text-muted-foreground">
                  Copiez l'ID du dossier depuis l'URL Google Drive
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="google-drive-url" className="flex items-center gap-2">
                <ExternalLink className="h-4 w-4 text-blue-600" />
                Lien rapide Google Drive (optionnel)
              </Label>
              <Input
                id="google-drive-url"
                type="url"
                value={uploadForm.googleDriveUrl}
                onChange={(e) =>
                  setUploadForm({ ...uploadForm, googleDriveUrl: e.target.value })
                }
                placeholder="https://drive.google.com/drive/folders/..."
                className="text-sm"
              />
              <p className="text-xs text-muted-foreground">
                Lien additionnel vers un dossier Drive (référence uniquement)
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowUploadDialog(false)}>
              Annuler
            </Button>
            <Button onClick={handleUpload} disabled={isUploading}>
              {isUploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Ajouter"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Excel Dialog */}
      <Dialog open={showNewExcelDialog} onOpenChange={setShowNewExcelDialog}>
        <DialogContent className="shadow-3d-strong">
          <DialogHeader>
            <DialogTitle>Créer un nouveau document Excel</DialogTitle>
            <DialogDescription>
              Créez un nouveau fichier Excel vierge
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="excel-name">Nom du document *</Label>
              <Input
                id="excel-name"
                value={newExcelForm.name}
                onChange={(e) =>
                  setNewExcelForm({ ...newExcelForm, name: e.target.value })
                }
                placeholder="Exemple: Planning-2026"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="excel-category">Catégorie *</Label>
              <Select
                value={newExcelForm.category}
                onValueChange={(value) =>
                  setNewExcelForm({ ...newExcelForm, category: value })
                }
              >
                <SelectTrigger id="excel-category">
                  <SelectValue placeholder="Sélectionnez une catégorie" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="excel-google-drive-url" className="flex items-center gap-2">
                <ExternalLink className="h-4 w-4 text-blue-600" />
                Lien Google Drive (optionnel)
              </Label>
              <Input
                id="excel-google-drive-url"
                type="url"
                value={newExcelForm.googleDriveUrl}
                onChange={(e) =>
                  setNewExcelForm({ ...newExcelForm, googleDriveUrl: e.target.value })
                }
                placeholder="https://drive.google.com/drive/folders/..."
                className="text-sm"
              />
              <p className="text-xs text-muted-foreground">
                Collez l'URL d'un dossier Google Drive pour y accéder rapidement
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNewExcelDialog(false)}>
              Annuler
            </Button>
            <Button onClick={handleCreateNewExcel} disabled={isUploading}>
              {isUploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Créer"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Category Management Dialog */}
      <Dialog open={showCategoryDialog} onOpenChange={setShowCategoryDialog}>
        <DialogContent className="shadow-3d-strong">
          <DialogHeader>
            <DialogTitle>
              {categoryAction === "create" && "Créer une catégorie"}
              {categoryAction === "rename" && "Renommer une catégorie"}
              {categoryAction === "delete" && "Supprimer une catégorie"}
            </DialogTitle>
            <DialogDescription>
              {categoryAction === "create" && "Ajoutez une nouvelle catégorie pour organiser vos documents"}
              {categoryAction === "rename" && "Sélectionnez et renommez une catégorie existante"}
              {categoryAction === "delete" && "Supprimez une catégorie vide (sans documents)"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {(categoryAction === "rename" || categoryAction === "delete") && (
              <div className="space-y-2">
                <Label htmlFor="select-category">Catégorie</Label>
                <Select
                  value={selectedCategoryForEdit}
                  onValueChange={setSelectedCategoryForEdit}
                >
                  <SelectTrigger id="select-category">
                    <SelectValue placeholder="Sélectionnez une catégorie" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {categoryAction !== "delete" && (
              <div className="space-y-2">
                <Label htmlFor="category-name">
                  {categoryAction === "create" ? "Nom de la catégorie" : "Nouveau nom"}
                </Label>
                <Input
                  id="category-name"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Exemple: Contrats de location"
                />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCategoryDialog(false)}>
              Annuler
            </Button>
            {categoryAction === "create" && (
              <Button onClick={handleCreateCategory}>
                Créer
              </Button>
            )}
            {categoryAction === "rename" && (
              <Button onClick={handleRenameCategory}>
                Renommer
              </Button>
            )}
            {categoryAction === "delete" && (
              <Button onClick={handleDeleteCategory} variant="destructive">
                Supprimer
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* File Viewer */}
      {selectedDocument && (
        <FileViewer
          fileName={selectedDocument.name}
          fileType={selectedDocument.type}
          signedUrl={selectedDocument.signedUrl}
          fileKey={selectedDocument.fileKey}
          onClose={() => setSelectedDocument(null)}
          onDownload={() => handleDownload(selectedDocument)}
          onSaveExcel={async (data) => {
            console.log("=== DocumentsManager onSaveExcel ===");
            console.log("Données Excel à sauvegarder:", data);

            try {
              const jsonData = JSON.stringify(data);
              const blob = new Blob([jsonData], { type: 'application/json' });

              console.log("Upload du fichier Excel mis à jour...");

              const formData = new FormData();
              formData.append('file', blob, selectedDocument.name);

              const response = await fetch(
                `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/r2/upload`,
                {
                  method: 'POST',
                  headers: {
                    'Authorization': `Bearer ${publicAnonKey}`,
                  },
                  body: formData,
                }
              );

              if (!response.ok) {
                const error = await response.json();
                console.error("Erreur upload:", error);
                throw new Error(error.error || "Erreur lors de la sauvegarde");
              }

              const result = await response.json();
              console.log("Sauvegarde Excel réussie:", result);

              const updatedDoc = {
                ...selectedDocument,
                fileKey: result.fileUrl,
                signedUrl: result.signedUrl,
              };

              setDocuments(documents.map(d => d.id === selectedDocument.id ? updatedDoc : d));
              setSelectedDocument(updatedDoc);

              toast.success("Modifications Excel sauvegardées avec succès");
            } catch (error) {
              console.error("Erreur sauvegarde Excel:", error);
              toast.error(`Erreur lors de la sauvegarde: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
            }
          }}
        />
      )}
    </div>
  );
}
