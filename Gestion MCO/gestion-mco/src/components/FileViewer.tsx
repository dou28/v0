import { useState, useEffect } from "react";
import { motion } from "motion/react";
import {
  FileText,
  FileSpreadsheet,
  FileImage,
  File,
  Download,
  X,
  Loader2,
  ZoomIn,
  ZoomOut,
  Edit,
} from "lucide-react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { toast } from "sonner";
import { ExcelEditor } from "./ExcelEditor";
import * as XLSX from "xlsx";
import { projectId, publicAnonKey } from "../utils/supabase/info";

interface FileViewerProps {
  fileName: string;
  fileType: string;
  fileUrl?: string;
  signedUrl?: string;
  fileKey?: string;
  onClose: () => void;
  onDownload?: () => void;
  onSaveExcel?: (data: any) => void;
}

export function FileViewer({
  fileName,
  fileType,
  fileUrl,
  signedUrl,
  fileKey,
  onClose,
  onDownload,
  onSaveExcel,
}: FileViewerProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [zoom, setZoom] = useState(100);
  const [showExcelEditor, setShowExcelEditor] = useState(false);
  const [excelData, setExcelData] = useState<any>(null);
  const [textContent, setTextContent] = useState("");
  const [isEditingText, setIsEditingText] = useState(false);

  const lowerType = fileType.toLowerCase();
  const lowerName = fileName.toLowerCase();
  const isPdf = lowerType.includes("pdf");
  const isExcel = lowerType.includes("xls") || lowerType.includes("excel") || lowerType.includes("spreadsheet") || lowerType.includes("sheet") || lowerName.endsWith(".xlsx") || lowerName.endsWith(".xls");
  const isWord = lowerType.includes("doc") || lowerType.includes("word");
  const isImage = lowerType.includes("jpg") || lowerType.includes("jpeg") || lowerType.includes("png") || lowerType.includes("gif") || lowerType.includes("webp") || lowerType.includes("image");
  const isText = lowerType.includes("txt") || lowerType.includes("text") || lowerType === "text/plain";

  useEffect(() => {
    // Simuler le chargement du fichier
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 500);

    // Si fichier texte, charger le contenu
    if (isText) {
      let textUrl = signedUrl;
      
      // Utiliser l'URL publique R2 si disponible
      if (fileKey) {
        textUrl = `https://pub-4da738c4db5c40169e50a7c4b18ffa06.r2.dev/${fileKey}`;
      }
      
      if (textUrl) {
        fetch(textUrl)
          .then(res => res.text())
          .then(text => setTextContent(text))
          .catch(err => console.error("Erreur chargement texte:", err));
      }
    }

    return () => clearTimeout(timer);
  }, [signedUrl, fileKey, isText]);

  const handleEditExcel = async () => {
    console.log("=== Chargement fichier Excel ===");
    console.log("FileName:", fileName);
    console.log("FileType:", fileType);
    console.log("FileKey:", fileKey);
    console.log("SignedUrl:", signedUrl);
    
    // Construire l'URL pour télécharger le fichier
    let downloadUrl = signedUrl;
    
    // Si on a une fileKey, construire l'URL publique R2
    if (fileKey) {
      // L'URL publique R2 est : https://pub-{id}.r2.dev/{fileKey}
      // On extrait l'ID du bucket depuis projectId ou on utilise l'URL complète
      const r2PublicUrl = `https://pub-4da738c4db5c40169e50a7c4b18ffa06.r2.dev/${fileKey}`;
      downloadUrl = r2PublicUrl;
      console.log("📡 Using R2 public URL:", downloadUrl);
    }
    
    if (!downloadUrl) {
      console.error("❌ URL du fichier non disponible");
      toast.error("URL du fichier non disponible");
      return;
    }
    
    try {
      console.log("📥 Téléchargement du fichier depuis R2...");
      
      // Charger le fichier depuis R2 (pas besoin d'auth avec URL publique)
      const response = await fetch(downloadUrl, {
        method: 'GET',
        mode: 'cors',
      });
      
      if (!response.ok) {
        console.error("❌ Erreur HTTP:", response.status, response.statusText);
        throw new Error(`Erreur HTTP ${response.status}: ${response.statusText}`);
      }
      
      const contentType = response.headers.get('content-type');
      console.log("📄 Content-Type:", contentType);
      console.log("📊 Content-Length:", response.headers.get('content-length'));
      
      let data;
      
      // Vérifier si c'est un fichier JSON (sauvegardé par notre éditeur)
      if (contentType?.includes('application/json')) {
        console.log("🔍 Détection: Fichier JSON");
        const text = await response.text();
        try {
          data = JSON.parse(text);
          console.log("✅ Données JSON chargées, lignes:", data.length);
        } catch (e) {
          console.error("❌ Erreur parsing JSON:", e);
          throw new Error("Fichier JSON invalide");
        }
      }
      // Vérifier si c'est un vrai fichier Excel binaire
      else if (
        contentType?.includes('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') ||
        contentType?.includes('application/vnd.ms-excel') ||
        contentType?.includes('application/octet-stream') ||
        lowerName.endsWith('.xlsx') ||
        lowerName.endsWith('.xls')
      ) {
        console.log("🔍 Détection: Fichier Excel binaire (.xlsx/.xls)");
        
        try {
          // Lire le fichier en tant qu'ArrayBuffer
          const arrayBuffer = await response.arrayBuffer();
          console.log("📦 ArrayBuffer size:", arrayBuffer.byteLength, "bytes");
          
          // Parser le fichier Excel avec XLSX
          const workbook = XLSX.read(arrayBuffer, { type: 'array' });
          console.log("📚 Workbook chargé, sheets:", workbook.SheetNames);
          
          // Prendre la première feuille
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          
          // Convertir en JSON
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });
          console.log("✅ Excel parsé, lignes:", jsonData.length);
          
          // Convertir au format de notre éditeur (avec value et style)
          data = jsonData.map((row: any) => {
            // S'assurer qu'on a au moins 10 colonnes
            const fullRow = [...row];
            while (fullRow.length < 10) {
              fullRow.push('');
            }
            return fullRow.map((cell: any) => ({
              value: cell !== null && cell !== undefined ? String(cell) : '',
              style: {}
            }));
          });
          
          // S'assurer qu'on a au moins 20 lignes
          while (data.length < 20) {
            data.push(Array(10).fill(null).map(() => ({ value: '', style: {} })));
          }
          
          console.log("✅ Données converties au format éditeur");
          toast.success(`Fichier Excel chargé: ${jsonData.length} lignes`);
        } catch (error) {
          console.error("❌ Erreur parsing Excel:", error);
          throw new Error(`Erreur lors de la lecture du fichier Excel: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
        }
      }
      // Fichier texte ou autre
      else {
        console.log("🔍 Détection: Autre type de fichier, création grille vide");
        toast.info("Type de fichier non reconnu - Grille vide créée pour édition");
        data = Array(20).fill(null).map(() => 
          Array(10).fill(null).map(() => ({ value: "", style: {} }))
        );
      }
      
      console.log("✅ Ouverture de l'éditeur Excel");
      setExcelData(data);
      setShowExcelEditor(true);
      
    } catch (error) {
      console.error("❌ Erreur fatale chargement Excel:", error);
      const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
      toast.error(`Erreur: ${errorMessage}`);
      
      // En cas d'erreur, proposer quand même une grille vide
      console.log("⚠️ Fallback: Création grille vide");
      const defaultData = Array(20).fill(null).map(() => 
        Array(10).fill(null).map(() => ({ value: "", style: {} }))
      );
      setExcelData(defaultData);
      setShowExcelEditor(true);
    }
  };

  const handleSaveExcel = (data: any) => {
    console.log("=== FileViewer handleSaveExcel ===");
    console.log("Data reçue:", data);
    console.log("onSaveExcel existe?", typeof onSaveExcel);
    setExcelData(data);
    setShowExcelEditor(false);
    if (onSaveExcel) {
      console.log("Appel de onSaveExcel");
      onSaveExcel(data);
    } else {
      console.log("⚠️ onSaveExcel n'existe pas!");
    }
    toast.success("Modifications sauvegardées");
  };

  const handleSaveText = () => {
    setIsEditingText(false);
    toast.success("Texte sauvegardé");
  };

  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev + 25, 200));
  };

  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev - 25, 50));
  };

  if (showExcelEditor) {
    return (
      <ExcelEditor
        fileName={fileName}
        initialData={excelData}
        onSave={handleSaveExcel}
        onClose={() => setShowExcelEditor(false)}
      />
    );
  }

  // Construire l'URL d'affichage (publique R2 si disponible, sinon signedUrl)
  const displayUrl = fileKey 
    ? `https://pub-4da738c4db5c40169e50a7c4b18ffa06.r2.dev/${fileKey}`
    : signedUrl;

  return (
    <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm">
      <div className="h-full flex flex-col">
        {/* Header */}
        <div className="border-b bg-card">
          <div className="container mx-auto p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {isPdf && <FileText className="h-6 w-6 text-red-600" />}
                {isExcel && <FileSpreadsheet className="h-6 w-6 text-green-600" />}
                {isWord && <FileText className="h-6 w-6 text-blue-600" />}
                {isImage && <FileImage className="h-6 w-6 text-purple-600" />}
                {isText && <File className="h-6 w-6 text-gray-600" />}
                {!isPdf && !isExcel && !isWord && !isImage && !isText && (
                  <File className="h-6 w-6 text-gray-600" />
                )}
                <div>
                  <h2 className="text-xl font-medium">{fileName}</h2>
                  <p className="text-sm text-muted-foreground">
                    {isPdf && "Document PDF"}
                    {isExcel && "Feuille de calcul Excel"}
                    {isWord && "Document Word"}
                    {isImage && "Image"}
                    {isText && "Fichier texte"}
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                {/* Zoom controls for images and PDFs */}
                {(isImage || isPdf) && (
                  <>
                    <Button variant="outline" size="sm" onClick={handleZoomOut}>
                      <ZoomOut className="h-4 w-4" />
                    </Button>
                    <span className="flex items-center px-3 text-sm text-muted-foreground">
                      {zoom}%
                    </span>
                    <Button variant="outline" size="sm" onClick={handleZoomIn}>
                      <ZoomIn className="h-4 w-4" />
                    </Button>
                  </>
                )}

                {/* Edit button for Excel */}
                {isExcel && (
                  <Button variant="outline" onClick={handleEditExcel}>
                    <Edit className="mr-2 h-4 w-4" />
                    Modifier
                  </Button>
                )}

                {/* Edit/Save button for text */}
                {isText && (
                  <Button
                    variant="outline"
                    onClick={() => isEditingText ? handleSaveText() : setIsEditingText(true)}
                  >
                    {isEditingText ? (
                      <>
                        <Download className="mr-2 h-4 w-4" />
                        Sauvegarder
                      </>
                    ) : (
                      <>
                        <Edit className="mr-2 h-4 w-4" />
                        Modifier
                      </>
                    )}
                  </Button>
                )}

                {onDownload && (
                  <Button variant="outline" onClick={onDownload}>
                    <Download className="mr-2 h-4 w-4" />
                    Télécharger
                  </Button>
                )}
                <Button variant="outline" onClick={onClose}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-4 bg-secondary/20">
          {isLoading ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <Loader2 className="h-12 w-12 mx-auto mb-4 animate-spin text-primary" />
                <p className="text-muted-foreground">Chargement du fichier...</p>
              </div>
            </div>
          ) : (
            <div className="container mx-auto max-w-6xl">
              <Card className="shadow-3d-strong border-2">
                {/* PDF Viewer */}
                {isPdf && displayUrl && (
                  <div className="bg-white rounded-lg overflow-hidden" style={{ height: "calc(100vh - 200px)" }}>
                    <iframe
                      src={displayUrl}
                      className="w-full h-full"
                      style={{ transform: `scale(${zoom / 100})`, transformOrigin: "top left" }}
                      title={fileName}
                    />
                  </div>
                )}

                {/* Excel Viewer (Preview mode) */}
                {isExcel && !showExcelEditor && (
                  <div className="p-8 text-center">
                    <FileSpreadsheet className="h-24 w-24 mx-auto mb-6 text-green-600" />
                    <h3 className="text-xl font-medium mb-2">Feuille de calcul Excel</h3>
                    <p className="text-muted-foreground mb-6">
                      Cliquez sur "Modifier" pour ouvrir l'éditeur Excel intégré
                    </p>
                    <Button onClick={handleEditExcel} className="shadow-3d-strong">
                      <Edit className="mr-2 h-4 w-4" />
                      Ouvrir l'éditeur Excel
                    </Button>
                  </div>
                )}

                {/* Word Viewer */}
                {isWord && (
                  <div className="p-8 text-center">
                    <FileText className="h-24 w-24 mx-auto mb-6 text-blue-600" />
                    <h3 className="text-xl font-medium mb-2">Document Word</h3>
                    <p className="text-muted-foreground mb-6">
                      L'aperçu des documents Word sera disponible prochainement
                    </p>
                    {displayUrl && (
                      <div className="mt-4">
                        <Button variant="outline" onClick={onDownload}>
                          <Download className="mr-2 h-4 w-4" />
                          Télécharger pour ouvrir dans Word
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {/* Image Viewer */}
                {isImage && displayUrl && (
                  <div className="p-8 flex justify-center">
                    <img
                      src={displayUrl}
                      alt={fileName}
                      className="max-w-full rounded-lg shadow-lg"
                      style={{ transform: `scale(${zoom / 100})` }}
                    />
                  </div>
                )}

                {/* Text Viewer/Editor */}
                {isText && (
                  <div className="p-8">
                    {isEditingText ? (
                      <textarea
                        value={textContent}
                        onChange={(e) => setTextContent(e.target.value)}
                        className="w-full h-[500px] p-4 font-mono text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    ) : (
                      <pre className="p-4 bg-secondary/50 rounded-lg overflow-auto max-h-[500px] text-sm font-mono whitespace-pre-wrap">
                        {textContent || "Fichier texte vide"}
                      </pre>
                    )}
                  </div>
                )}

                {/* Generic File */}
                {!isPdf && !isExcel && !isWord && !isImage && !isText && (
                  <div className="p-8 text-center">
                    <File className="h-24 w-24 mx-auto mb-6 text-gray-600" />
                    <h3 className="text-xl font-medium mb-2">Fichier {fileType}</h3>
                    <p className="text-muted-foreground mb-6">
                      L'aperçu pour ce type de fichier n'est pas encore disponible
                    </p>
                    {onDownload && (
                      <Button onClick={onDownload}>
                        <Download className="mr-2 h-4 w-4" />
                        Télécharger le fichier
                      </Button>
                    )}
                  </div>
                )}
              </Card>
            </div>
          )}
        </div>
      </div>
      
      {/* Excel Editor (Full Screen) */}
      {showExcelEditor && (
        <ExcelEditor
          fileName={fileName}
          initialData={excelData}
          onSave={handleSaveExcel}
          onClose={() => setShowExcelEditor(false)}
        />
      )}
    </div>
  );
}