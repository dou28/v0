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
import { formatDateFr } from "@/utils/formatters";
import { FileViewer } from "./FileViewer";

interface Document {
  id: string;
  name: string;
  category: string;
  type: string;
  size: string;
  uploadDate: string;
  uploadedBy: string;
  url?: string;
  fileKey?: string; // Clé R2 pour le fichier
  signedUrl?: string; // URL signée pour accéder au fichier
  entityType?: string; // Type d'entité (pour les documents liés à une entité spécifique)
  entityId?: string; // ID de l'entité (pour les documents liés à une entité spécifique)
}

interface DocumentManagerProps {
  organizationType?: "fleet" | "garage" | "budget" | "taxi-fleet";
}

export function DocumentManager({ organizationType }: DocumentManagerProps) {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("all");

  const [uploadForm, setUploadForm] = useState({
    name: "",
    category: "",
    file: null as File | null,
  });

  const [isUploading, setIsUploading] = useState(false);

  // Catégories universelles pour tous les types d'organisations
  const categories = [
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
  ];

  const loadDocuments = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        // Si la table n'existe pas encore (erreur 404 ou 42P01), on ignore silencieusement ou on utilise un fallback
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
          uploadedBy: "Admin", // TODO: join with users table if needed
          fileKey: d.file_key,
          signedUrl: d.signed_url,
          entityType: 'organization',
          entityId: d.organization_id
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
      // 1. Upload vers R2 via Edge Function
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

      // 2. Sauvegarde en base de données Supabase
      const { data: userData } = await supabase.auth.getUser();
      
      // Récupérer l'ID de l'organisation (optionnel, sinon null)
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
        file_key: result.fileUrl,
        signed_url: result.signedUrl,
        organization_id: orgMember?.organization_id,
        uploaded_by: userData.user?.id
      };

      const { data: insertedDoc, error: dbError } = await supabase
        .from('documents')
        .insert(docPayload)
        .select()
        .single();

      if (dbError) throw dbError;

      // 3. Mise à jour de l'UI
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
      };

      setDocuments([newDoc, ...documents]);
      toast.success("Document uploadé avec succès");
      setShowUploadDialog(false);
      setUploadForm({ name: "", category: "", file: null });
    } catch (error: any) {
      console.error("Erreur upload:", error);
      toast.error(error.message || "Erreur lors de l'upload du fichier");
    } finally {
      setIsUploading(false);
    }
  };

  // Fonction pour formater la taille du fichier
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
      // 1. Si le document a une clé R2, le supprimer de R2
      if (doc?.fileKey) {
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

      // 2. Supprimer de la base Supabase
      const { error } = await supabase.from('documents').delete().eq('id', id);
      if (error) throw error;

      // 3. Mise à jour UI
      setDocuments(documents.filter((d) => d.id !== id));
      toast.success("Document supprimé avec succès");
    } catch (error: any) {
      console.error("Erreur suppression:", error);
      toast.error(error.message || "Erreur lors de la suppression du document");
    }
  };

  const handleView = async (doc: Document) => {
    // Si le document a une signed URL valide, l'utiliser
    if (doc.signedUrl) {
      setSelectedDocument(doc);
      return;
    }

    // Sinon, générer une nouvelle signed URL si le document a une fileKey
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

          // Mettre à jour le document dans la liste locale (pas besoin de DB update juste pour ça, sauf si on veut cacher l'URL)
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
    
    // Si pas de signedUrl, en générer une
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
          
          // Update local state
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

  const filteredDocuments = documents.filter((doc) => {
    const matchesSearch = doc.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = filterCategory === "all" || doc.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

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

        <div className="flex gap-2">
          <Button 
            onClick={() => setShowUploadDialog(true)} 
            className="shadow-3d-strong"
          >
            <Upload className="mr-2 h-4 w-4" />
            Ajouter un document
          </Button>
        </div>
      </div>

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
              d.uploadDate.includes(new Date().toISOString().slice(0, 7)) // Simple check YYYY-MM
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
            value: "---", // Difficile à calculer sans tout sommer, ou on peut le faire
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
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {/* Category Filter */}
              <div className="w-48">
                <Select value={filterCategory} onValueChange={setFilterCategory}>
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
                  ✓ Fichier sélectionné: {uploadForm.file.name}
                </p>
              )}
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

      {/* File Viewer (Full Screen) */}
      {selectedDocument && (
        <FileViewer
          fileName={selectedDocument.name}
          fileType={selectedDocument.type}
          signedUrl={selectedDocument.signedUrl}
          fileKey={selectedDocument.fileKey}
          onClose={() => setSelectedDocument(null)}
          onDownload={() => handleDownload(selectedDocument)}
          onSaveExcel={async (data) => {
            console.log("=== DocumentManager onSaveExcel ===");
            console.log("Données Excel à sauvegarder:", data);
            
            try {
              // Convertir les données en JSON
              const jsonData = JSON.stringify(data);
              const blob = new Blob([jsonData], { type: 'application/json' });
              
              console.log("Upload du fichier Excel mis à jour...");
              
              // Upload vers R2 avec FormData
              const formData = new FormData();
              // Utiliser append avec un Blob et un nom de fichier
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
              console.log("✅ Sauvegarde Excel réussie:", result);
              
              // Mise à jour en base de données (optionnel si la clé R2 ne change pas, mais signedUrl peut changer)
              // Ici on ne met pas à jour la table 'documents' car la clé reste la même souvent
              
              // Mettre à jour le document dans la liste locale
              const updatedDoc = {
                ...selectedDocument,
                fileKey: result.fileUrl,
                signedUrl: result.signedUrl,
              };
              
              setDocuments(documents.map(d => d.id === selectedDocument.id ? updatedDoc : d));
              setSelectedDocument(updatedDoc);
              
              toast.success("Modifications Excel sauvegardées avec succès");
            } catch (error) {
              console.error("❌ Erreur sauvegarde Excel:", error);
              toast.error(`Erreur lors de la sauvegarde: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
            }
          }}
        />
      )}
    </div>
  );
}
