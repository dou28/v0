import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { FileIcon, LinkIcon, CheckCircleIcon, LoaderIcon, XIcon } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { toast } from 'sonner';

interface DriveFile {
  id: string;
  name: string;
  webContentLink?: string;
  webViewLink?: string;
  mimeType: string;
  iconLink?: string;
  size?: number;
}

interface DrivePickerProps {
  accessToken: string;
  onFileSelected: (file: DriveFile) => void;
  onClose: () => void;
}

export function DrivePicker({ accessToken, onFileSelected, onClose }: DrivePickerProps) {
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFile, setSelectedFile] = useState<DriveFile | null>(null);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);

  useEffect(() => {
    loadFiles();
  }, []);

  const loadFiles = async (pageToken?: string) => {
    try {
      setLoading(true);
      
      // Construire l'URL de l'API Google Drive
      let url = 'https://www.googleapis.com/drive/v3/files?';
      url += 'pageSize=20&';
      url += 'fields=nextPageToken,files(id,name,mimeType,webContentLink,webViewLink,iconLink,size)&';
      url += 'orderBy=modifiedTime desc';
      
      if (pageToken) {
        url += `&pageToken=${pageToken}`;
      }

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Erreur lors de la récupération des fichiers');
      }

      const data = await response.json();
      
      if (pageToken) {
        setFiles(prev => [...prev, ...data.files]);
      } else {
        setFiles(data.files || []);
      }
      
      setNextPageToken(data.nextPageToken || null);
    } catch (error) {
      console.error('Erreur Drive API:', error);
      toast.error('Impossible de charger les fichiers Drive');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectFile = (file: DriveFile) => {
    setSelectedFile(file);
  };

  const handleConfirm = () => {
    if (selectedFile) {
      onFileSelected(selectedFile);
      toast.success(`Fichier "${selectedFile.name}" sélectionné`);
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return 'N/A';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const getFileIcon = (mimeType: string) => {
    if (mimeType.includes('folder')) return '📁';
    if (mimeType.includes('image')) return '🖼️';
    if (mimeType.includes('video')) return '🎥';
    if (mimeType.includes('audio')) return '🎵';
    if (mimeType.includes('pdf')) return '📄';
    if (mimeType.includes('document')) return '📝';
    if (mimeType.includes('spreadsheet')) return '📊';
    if (mimeType.includes('presentation')) return '📽️';
    return '📄';
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[99999] flex items-center justify-center bg-transparent backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[80vh] bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-violet-600 to-blue-600 p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-3 rounded-lg backdrop-blur-sm">
              <FileIcon className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">
                Sélectionnez un fichier Google Drive
              </h2>
              <p className="text-white/80 text-sm">
                Choisissez un fichier à lier à votre compte
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-white hover:bg-white/20"
          >
            <XIcon className="w-5 h-5" />
          </Button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(80vh-180px)]">
          {loading && files.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <LoaderIcon className="w-12 h-12 text-violet-500 animate-spin mb-4" />
              <p className="text-slate-400">Chargement des fichiers...</p>
            </div>
          ) : files.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <FileIcon className="w-16 h-16 text-slate-600 mb-4" />
              <p className="text-slate-400">Aucun fichier trouvé</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {files.map((file) => (
                <Card
                  key={file.id}
                  onClick={() => handleSelectFile(file)}
                  className={`p-4 cursor-pointer transition-all duration-300 ${
                    selectedFile?.id === file.id
                      ? 'bg-gradient-to-r from-violet-600/20 to-blue-600/20 border-violet-500 ring-2 ring-violet-500'
                      : 'bg-slate-800/50 border-slate-700 hover:bg-slate-700/50 hover:border-violet-500'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="text-3xl">{getFileIcon(file.mimeType)}</div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-white truncate">
                        {file.name}
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">
                        {formatFileSize(file.size)}
                      </p>
                    </div>
                    {selectedFile?.id === file.id && (
                      <CheckCircleIcon className="w-5 h-5 text-violet-500 flex-shrink-0" />
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}

          {nextPageToken && (
            <div className="flex justify-center mt-6">
              <Button
                onClick={() => loadFiles(nextPageToken)}
                disabled={loading}
                className="bg-gradient-to-r from-violet-600 to-blue-600"
              >
                {loading ? (
                  <>
                    <LoaderIcon className="w-4 h-4 mr-2 animate-spin" />
                    Chargement...
                  </>
                ) : (
                  'Charger plus de fichiers'
                )}
              </Button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-800/80 backdrop-blur-sm p-6 border-t border-slate-700 flex items-center justify-between">
          <div className="text-sm text-slate-400">
            {selectedFile ? (
              <span className="flex items-center gap-2">
                <CheckCircleIcon className="w-4 h-4 text-green-500" />
                Fichier sélectionné : <span className="text-white font-medium">{selectedFile.name}</span>
              </span>
            ) : (
              'Aucun fichier sélectionné'
            )}
          </div>
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={onClose}
              className="border-slate-600 hover:bg-slate-700"
            >
              Annuler
            </Button>
            <Button
              onClick={handleConfirm}
              disabled={!selectedFile}
              className="bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-700 hover:to-blue-700"
            >
              <LinkIcon className="w-4 h-4 mr-2" />
              Lier ce fichier
            </Button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
