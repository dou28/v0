import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Card } from "./ui/card";
import { Card3D } from "./Card3D";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Badge } from "./ui/badge";
import {
  StickyNote,
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  User,
  Calendar,
  X,
  AlertCircle,
  Car,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Label } from "./ui/label";
import { toast } from "sonner";
import { formatDateFr } from "@/utils/formatters";
import { useData, Note } from "../contexts/DataContext";

export function NotesManager() {
  const { vehicles, notes, addNote, updateNote, deleteNote, organizationId } = useData();
  
  const [showAddNote, setShowAddNote] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [newNote, setNewNote] = useState({
    title: "",
    description: "",
    priority: "medium" as Note["priority"],
    vehicleId: "",
    vehiclePlate: "",
  });

  const handleAddNote = async () => {
    if (!newNote.title.trim()) {
      toast.error("Le titre est obligatoire");
      return;
    }

    if (!organizationId) {
      toast.error("Erreur: Organisation non définie. Veuillez sélectionner une organisation.");
      return;
    }

    console.log('📝 Création note avec:', newNote);
    
    const selectedVehicle = vehicles.find((v) => v.id === newNote.vehicleId);

    const note = {
      title: newNote.title,
      description: newNote.description,
      completed: false,
      priority: newNote.priority,
      createdBy: "Utilisateur actuel", // À remplacer par le vrai nom d'utilisateur
      createdAt: new Date().toISOString(),
      vehicleId: newNote.vehicleId || undefined,
      vehiclePlate: selectedVehicle?.immatriculation || undefined,
    };

    console.log('📝 Note à envoyer:', note);
    
    try {
      await addNote(note);
      setNewNote({ title: "", description: "", priority: "medium", vehicleId: "", vehiclePlate: "" });
      setShowAddNote(false);
    } catch (error: any) {
      console.error('❌ Erreur lors de l\'ajout:', error);
      // L'erreur est déjà gérée dans addNote avec un toast
    }
  };

  const handleToggleComplete = (id: string) => {
    const note = notes.find(n => n.id === id);
    if (!note) return;

    if (!note.completed) {
      updateNote(id, {
        completed: true,
        completedAt: new Date().toISOString(),
        completedBy: "Utilisateur actuel",
      });
    } else {
      updateNote(id, {
        completed: false,
        completedAt: undefined,
        completedBy: undefined,
      });
    }
    toast.success("Statut mis à jour");
  };

  const handleDeleteNote = (id: string) => {
    deleteNote(id);
    toast.success("Note supprimée");
  };

  const handleEditNote = () => {
    if (!editingNote || !editingNote.title.trim()) {
      toast.error("Le titre est obligatoire");
      return;
    }

    const selectedVehicle = vehicles.find((v) => v.id === editingNote.vehicleId);

    updateNote(editingNote.id, {
      title: editingNote.title,
      description: editingNote.description,
      priority: editingNote.priority,
      vehicleId: editingNote.vehicleId || undefined,
      vehiclePlate: selectedVehicle?.immatriculation || undefined,
    });
    
    setEditingNote(null);
    toast.success("Note modifiée avec succès");
  };

  const handleOpenEditDialog = (note: Note) => {
    setEditingNote({ ...note });
  };

  const getPriorityColor = (priority: Note["priority"]) => {
    switch (priority) {
      case "urgent":
        return "bg-red-500/10 text-red-600 border-red-500/20";
      case "high":
        return "bg-orange-500/10 text-orange-600 border-orange-500/20";
      case "medium":
        return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      case "low":
        return "bg-gray-500/10 text-gray-600 border-gray-500/20";
      default:
        return "";
    }
  };

  const getPriorityLabel = (priority: Note["priority"]) => {
    switch (priority) {
      case "urgent":
        return "Urgent";
      case "high":
        return "Haute";
      case "medium":
        return "Moyenne";
      case "low":
        return "Basse";
      default:
        return priority;
    }
  };

  const activeNotes = notes.filter((note) => !note.completed);
  const completedNotes = notes.filter((note) => note.completed);
  
  // Pagination
  const [currentPageActive, setCurrentPageActive] = useState(1);
  const [currentPageCompleted, setCurrentPageCompleted] = useState(1);
  const notesPerPage = 10;
  
  const totalPagesActive = Math.ceil(activeNotes.length / notesPerPage);
  const startIndexActive = (currentPageActive - 1) * notesPerPage;
  const endIndexActive = startIndexActive + notesPerPage;
  const paginatedActiveNotes = activeNotes.slice(startIndexActive, endIndexActive);
  
  const totalPagesCompleted = Math.ceil(completedNotes.length / notesPerPage);
  const startIndexCompleted = (currentPageCompleted - 1) * notesPerPage;
  const endIndexCompleted = startIndexCompleted + notesPerPage;
  const paginatedCompletedNotes = completedNotes.slice(startIndexCompleted, endIndexCompleted);

  return (
    <div className="space-y-6 w-full">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl tracking-tight">Notes partagées</h2>
          <p className="text-muted-foreground">
            Tâches et notes visibles par toute l'organisation
          </p>
        </div>
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <Button
            className="shadow-3d-strong hover:glow-effect-strong"
            onClick={() => setShowAddNote(true)}
          >
            <Plus className="mr-2 h-4 w-4" />
            Nouvelle note
          </Button>
        </motion.div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card3D>
            <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
              <p className="text-sm text-muted-foreground mb-2">Total</p>
              <p className="text-3xl tracking-tight">{notes.length}</p>
            </Card>
          </Card3D>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card3D>
            <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
              <p className="text-sm text-muted-foreground mb-2">À faire</p>
              <p className="text-3xl tracking-tight text-orange-600">{activeNotes.length}</p>
            </Card>
          </Card3D>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card3D>
            <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
              <p className="text-sm text-muted-foreground mb-2">Terminées</p>
              <p className="text-3xl tracking-tight text-green-600">{completedNotes.length}</p>
            </Card>
          </Card3D>
        </motion.div>
      </div>

      {/* Notes actives */}
      {activeNotes.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card3D>
            <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
              <h3 className="text-xl mb-4 flex items-center gap-2">
                <Circle className="h-5 w-5 text-orange-600" />
                À faire
              </h3>
              <div className="space-y-3">
                <AnimatePresence>
                  {paginatedActiveNotes.map((note, index) => (
                    <motion.div
                      key={note.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <Card 
                        className="p-4 hover:shadow-3d-strong transition-all group cursor-pointer"
                        onClick={() => handleOpenEditDialog(note)}
                      >
                        <div className="flex items-start gap-4">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleComplete(note.id);
                            }}
                            className="mt-1 text-muted-foreground hover:text-green-600 transition-colors"
                          >
                            <Circle className="h-6 w-6" />
                          </button>

                          <div className="flex-1">
                            <div className="flex items-start justify-between gap-3 mb-2">
                              <h4 className="font-medium">{note.title}</h4>
                              <Badge className={getPriorityColor(note.priority)}>
                                {note.priority === "urgent" && (
                                  <AlertCircle className="h-3 w-3 mr-1" />
                                )}
                                {getPriorityLabel(note.priority)}
                              </Badge>
                            </div>

                            {note.description && (
                              <p className="text-sm text-muted-foreground mb-3">
                                {note.description}
                              </p>
                            )}

                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <User className="h-3 w-3" />
                                {note.createdBy}
                              </div>
                              <div className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {formatDateFr(note.createdAt)}
                              </div>
                              {note.vehiclePlate && (
                                <div className="flex items-center gap-1">
                                  <Car className="h-3 w-3" />
                                  {note.vehiclePlate}
                                </div>
                              )}
                            </div>
                          </div>

                          <Button
                            variant="ghost"
                            size="icon"
                            className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteNote(note.id);
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </Card>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
              
              {/* Pagination pour notes actives */}
              {activeNotes.length > notesPerPage && (
                <div className="flex items-center justify-between mt-4 pt-4 border-t">
                  <div className="text-sm text-muted-foreground">
                    Affichage de {startIndexActive + 1} à {Math.min(endIndexActive, activeNotes.length)} sur {activeNotes.length} note{activeNotes.length > 1 ? 's' : ''}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPageActive(prev => Math.max(1, prev - 1))}
                      disabled={currentPageActive === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Précédent
                    </Button>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: Math.min(5, totalPagesActive) }, (_, i) => {
                        let pageNum;
                        if (totalPagesActive <= 5) {
                          pageNum = i + 1;
                        } else if (currentPageActive <= 3) {
                          pageNum = i + 1;
                        } else if (currentPageActive >= totalPagesActive - 2) {
                          pageNum = totalPagesActive - 4 + i;
                        } else {
                          pageNum = currentPageActive - 2 + i;
                        }
                        return (
                          <Button
                            key={pageNum}
                            variant={currentPageActive === pageNum ? "default" : "outline"}
                            size="sm"
                            onClick={() => setCurrentPageActive(pageNum)}
                            className="min-w-[40px]"
                          >
                            {pageNum}
                          </Button>
                        );
                      })}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPageActive(prev => Math.min(totalPagesActive, prev + 1))}
                      disabled={currentPageActive === totalPagesActive}
                    >
                      Suivant
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          </Card3D>
        </motion.div>
      )}

      {/* Notes terminées */}
      {completedNotes.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card3D>
            <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
              <h3 className="text-xl mb-4 flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
                Terminées
              </h3>
              <div className="space-y-3">
                <AnimatePresence>
                  {paginatedCompletedNotes.map((note, index) => (
                    <motion.div
                      key={note.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <Card 
                        className="p-4 hover:shadow-3d-strong transition-all group opacity-75 cursor-pointer"
                        onClick={() => handleOpenEditDialog(note)}
                      >
                        <div className="flex items-start gap-4">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleComplete(note.id);
                            }}
                            className="mt-1 text-green-600 hover:text-muted-foreground transition-colors"
                          >
                            <CheckCircle2 className="h-6 w-6" />
                          </button>

                          <div className="flex-1">
                            <div className="flex items-start justify-between gap-3 mb-2">
                              <h4 className="font-medium line-through text-muted-foreground">
                                {note.title}
                              </h4>
                              <Badge className="bg-green-500/10 text-green-600 border-green-500/20">
                                Terminé
                              </Badge>
                            </div>

                            {note.description && (
                              <p className="text-sm text-muted-foreground mb-3 line-through">
                                {note.description}
                              </p>
                            )}

                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <User className="h-3 w-3" />
                                Créé par {note.createdBy}
                              </div>
                              {note.completedBy && (
                                <div className="flex items-center gap-1">
                                  <CheckCircle2 className="h-3 w-3" />
                                  Terminé par {note.completedBy}
                                </div>
                              )}
                              {note.completedAt && (
                                <div className="flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  {formatDateFr(note.completedAt)}
                                </div>
                              )}
                              {note.vehiclePlate && (
                                <div className="flex items-center gap-1">
                                  <Car className="h-3 w-3" />
                                  {note.vehiclePlate}
                                </div>
                              )}
                            </div>
                          </div>

                          <Button
                            variant="ghost"
                            size="icon"
                            className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteNote(note.id);
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </Card>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
              
              {/* Pagination pour notes terminées */}
              {completedNotes.length > notesPerPage && (
                <div className="flex items-center justify-between mt-4 pt-4 border-t">
                  <div className="text-sm text-muted-foreground">
                    Affichage de {startIndexCompleted + 1} à {Math.min(endIndexCompleted, completedNotes.length)} sur {completedNotes.length} note{completedNotes.length > 1 ? 's' : ''}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPageCompleted(prev => Math.max(1, prev - 1))}
                      disabled={currentPageCompleted === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Précédent
                    </Button>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: Math.min(5, totalPagesCompleted) }, (_, i) => {
                        let pageNum;
                        if (totalPagesCompleted <= 5) {
                          pageNum = i + 1;
                        } else if (currentPageCompleted <= 3) {
                          pageNum = i + 1;
                        } else if (currentPageCompleted >= totalPagesCompleted - 2) {
                          pageNum = totalPagesCompleted - 4 + i;
                        } else {
                          pageNum = currentPageCompleted - 2 + i;
                        }
                        return (
                          <Button
                            key={pageNum}
                            variant={currentPageCompleted === pageNum ? "default" : "outline"}
                            size="sm"
                            onClick={() => setCurrentPageCompleted(pageNum)}
                            className="min-w-[40px]"
                          >
                            {pageNum}
                          </Button>
                        );
                      })}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPageCompleted(prev => Math.min(totalPagesCompleted, prev + 1))}
                      disabled={currentPageCompleted === totalPagesCompleted}
                    >
                      Suivant
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          </Card3D>
        </motion.div>
      )}

      {/* Empty State */}
      {notes.length === 0 && (
        <Card className="p-12 text-center shadow-3d-strong glass-morphism border-2">
          <StickyNote className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
          <p className="text-muted-foreground mb-4">Aucune note pour le moment</p>
          <Button
            className="shadow-3d-strong hover:glow-effect-strong"
            onClick={() => setShowAddNote(true)}
          >
            <Plus className="mr-2 h-4 w-4" />
            Créer la première note
          </Button>
        </Card>
      )}

      {/* Add Note Dialog */}
      <Dialog open={showAddNote} onOpenChange={setShowAddNote}>
        <DialogContent className="shadow-3d-strong">
          <DialogHeader>
            <DialogTitle>Nouvelle note</DialogTitle>
            <DialogDescription>
              Créez une note visible par tous les membres de l'organisation
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="title">Titre *</Label>
              <Input
                id="title"
                placeholder="Ex: Renouveler l'assurance"
                value={newNote.title}
                onChange={(e) => setNewNote({ ...newNote, title: e.target.value })}
                className="shadow-3d-strong"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Ajoutez des détails sur cette tâche..."
                value={newNote.description}
                onChange={(e) => setNewNote({ ...newNote, description: e.target.value })}
                className="shadow-3d-strong min-h-[100px]"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="priority">Priorité</Label>
              <div className="grid grid-cols-4 gap-2">
                {(["low", "medium", "high", "urgent"] as const).map((priority) => (
                  <button
                    key={priority}
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setNewNote({ ...newNote, priority });
                    }}
                    className={`p-3 rounded-lg border-2 transition-all cursor-pointer ${
                      newNote.priority === priority
                        ? "border-primary bg-primary/10 ring-2 ring-primary"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    <Badge className={`${getPriorityColor(priority)} w-full justify-center pointer-events-none`}>
                      {getPriorityLabel(priority)}
                    </Badge>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="vehicleId">Véhicule concerné (optionnel)</Label>
              <select
                id="vehicleId"
                value={newNote.vehicleId}
                onChange={(e) => setNewNote({ ...newNote, vehicleId: e.target.value })}
                className="w-full h-12 px-4 py-2 text-base rounded-lg border-2 border-input bg-background text-foreground hover:border-primary focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all shadow-3d-strong"
              >
                <option value="">🚗 Sélectionnez un véhicule</option>
                {vehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>
                    {vehicle.immatriculation} - {vehicle.marque} {vehicle.modele}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddNote(false)}>
              Annuler
            </Button>
            <Button onClick={handleAddNote} disabled={!newNote.title.trim()}>
              <Plus className="mr-2 h-4 w-4" />
              Ajouter
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Note Dialog */}
      <Dialog open={!!editingNote} onOpenChange={(open) => !open && setEditingNote(null)}>
        <DialogContent className="shadow-3d-strong">
          <DialogHeader>
            <DialogTitle>Modifier la note</DialogTitle>
            <DialogDescription>
              Modifiez une note visible par tous les membres de l'organisation
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="title">Titre *</Label>
              <Input
                id="title"
                placeholder="Ex: Renouveler l'assurance"
                value={editingNote?.title || ""}
                onChange={(e) => setEditingNote({ ...editingNote!, title: e.target.value })}
                className="shadow-3d-strong"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Ajoutez des détails sur cette tâche..."
                value={editingNote?.description || ""}
                onChange={(e) => setEditingNote({ ...editingNote!, description: e.target.value })}
                className="shadow-3d-strong min-h-[100px]"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="priority">Priorité</Label>
              <div className="grid grid-cols-4 gap-2">
                {(["low", "medium", "high", "urgent"] as const).map((priority) => (
                  <button
                    key={priority}
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setEditingNote({ ...editingNote!, priority });
                    }}
                    className={`p-3 rounded-lg border-2 transition-all cursor-pointer ${
                      editingNote?.priority === priority
                        ? "border-primary bg-primary/10 ring-2 ring-primary"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    <Badge className={`${getPriorityColor(priority)} w-full justify-center pointer-events-none`}>
                      {getPriorityLabel(priority)}
                    </Badge>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="vehicleId-edit">Véhicule concerné (optionnel)</Label>
              <select
                id="vehicleId-edit"
                value={editingNote?.vehicleId || ""}
                onChange={(e) => setEditingNote({ ...editingNote!, vehicleId: e.target.value })}
                className="w-full h-12 px-4 py-2 text-base rounded-lg border-2 border-input bg-background text-foreground hover:border-primary focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all shadow-3d-strong"
              >
                <option value="">🚗 Sélectionnez un véhicule</option>
                {vehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>
                    {vehicle.immatriculation} - {vehicle.marque} {vehicle.modele}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingNote(null)}>
              Annuler
            </Button>
            <Button onClick={handleEditNote} disabled={!editingNote?.title?.trim()}>
              <Plus className="mr-2 h-4 w-4" />
              Modifier
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}