import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";
import { Plus, Clock, DollarSign } from "lucide-react";

interface Prestation {
  id: string;
  nom: string;
  duree?: number;
  prix?: number;
  description?: string;
  statut?: string;
}

interface PrestationsPageProps {
  organizationId?: string;
}

export function PrestationsPage({ organizationId }: PrestationsPageProps) {
  const [prestations, setPrestations] = useState<Prestation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Charger les prestations depuis Supabase ou une API
    loadPrestations();
  }, [organizationId]);

  const loadPrestations = async () => {
    try {
      setLoading(true);
      // TODO: Charger depuis Supabase
      // Pour l'instant, données d'exemple
      setPrestations([
        {
          id: "1",
          nom: "Révision complète",
          duree: 120,
          prix: 150.00,
          description: "Révision complète du véhicule",
          statut: "actif"
        },
        {
          id: "2",
          nom: "Vidange",
          duree: 30,
          prix: 50.00,
          description: "Vidange d'huile moteur",
          statut: "actif"
        },
        {
          id: "3",
          nom: "Changement pneus",
          duree: 60,
          prix: 80.00,
          description: "Changement de 4 pneus",
          statut: "actif"
        }
      ]);
    } catch (error) {
      console.error("Erreur chargement prestations:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-muted-foreground">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 space-y-4">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Prestations</h1>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Ajouter une prestation
        </Button>
      </div>

      {/* Tableau - Desktop (>= 768px) */}
      <div className="hidden md:block">
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nom</TableHead>
                  <TableHead>Durée</TableHead>
                  <TableHead>Prix</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Statut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {prestations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                      Aucune prestation disponible
                    </TableCell>
                  </TableRow>
                ) : (
                  prestations.map((prestation) => (
                    <TableRow key={prestation.id}>
                      <TableCell className="font-medium">{prestation.nom}</TableCell>
                      <TableCell>
                        {prestation.duree ? (
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4 text-muted-foreground" />
                            <span>{prestation.duree} min</span>
                          </div>
                        ) : (
                          "-"
                        )}
                      </TableCell>
                      <TableCell>
                        {prestation.prix ? (
                          <div className="flex items-center gap-1">
                            <DollarSign className="h-4 w-4 text-muted-foreground" />
                            <span>{prestation.prix.toFixed(2)} €</span>
                          </div>
                        ) : (
                          "-"
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {prestation.description || "-"}
                      </TableCell>
                      <TableCell>
                        {prestation.statut ? (
                          <Badge variant={prestation.statut === "actif" ? "default" : "secondary"}>
                            {prestation.statut}
                          </Badge>
                        ) : (
                          "-"
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Cartes - Mobile (< 768px) */}
      <div className="block md:hidden space-y-4">
        {prestations.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center text-muted-foreground">
              Aucune prestation disponible
            </CardContent>
          </Card>
        ) : (
          prestations.map((prestation) => (
            <Card key={prestation.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <CardTitle className="text-lg">{prestation.nom}</CardTitle>
                  {prestation.statut && (
                    <Badge variant={prestation.statut === "actif" ? "default" : "secondary"}>
                      {prestation.statut}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {prestation.description && (
                  <p className="text-sm text-muted-foreground">{prestation.description}</p>
                )}
                <div className="flex items-center justify-between gap-4 pt-2 border-t">
                  {prestation.duree && (
                    <div className="flex items-center gap-1 text-sm">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span>{prestation.duree} min</span>
                    </div>
                  )}
                  {prestation.prix && (
                    <div className="flex items-center gap-1 text-sm font-semibold">
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                      <span>{prestation.prix.toFixed(2)} €</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
