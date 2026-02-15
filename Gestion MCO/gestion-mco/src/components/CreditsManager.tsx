import { useState, useMemo } from "react";
import { motion } from "motion/react";
import {
  CreditCard,
  Car,
  Calendar,
  Euro,
  Building2,
  TrendingDown,
  Search,
  Filter,
  Download,
} from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { toast } from "sonner";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import { Card3D } from "./Card3D";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { useData } from "../contexts/DataContext";
import { formatDateFr, formatDateTimeFr } from "@/utils/formatters";

export function CreditsManager() {
  const { vehicles } = useData();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterBank, setFilterBank] = useState<string>("all");
  const [filterType, setFilterType] = useState<string>("all");

  // Filtrer les véhicules avec crédit en cours
  const vehiclesWithCredit = useMemo(() => {
    return vehicles.filter(
      (v) => v.hasCredit === true && v.creditEndDate
    );
  }, [vehicles]);

  // Calculer le solde actuel pour chaque crédit
  const creditsWithBalance = useMemo(() => {
    return vehiclesWithCredit.map((vehicle) => {
      let currentBalance = vehicle.creditAmount || 0;

      // Calculer le solde actuel basé sur les mensualités payées
      if (
        vehicle.creditStartDate &&
        vehicle.creditMonthlyPayment &&
        vehicle.creditAmount
      ) {
        const startDate = new Date(vehicle.creditStartDate);
        const today = new Date();
        const monthsElapsed = Math.max(
          0,
          Math.floor(
            (today.getTime() - startDate.getTime()) /
              (1000 * 60 * 60 * 24 * 30.44)
          )
        );

        // Calculer le solde : montant initial - (mensualités payées * mensualité)
        currentBalance = Math.max(
          0,
          vehicle.creditAmount - monthsElapsed * vehicle.creditMonthlyPayment
        );
      }

      return {
        vehicle,
        currentBalance,
      };
    });
  }, [vehiclesWithCredit]);

  // Filtrer selon les critères de recherche
  const filteredCredits = useMemo(() => {
    return creditsWithBalance.filter(({ vehicle }) => {
      const matchesSearch =
        vehicle.immatriculation
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        `${vehicle.marque} ${vehicle.modele}`
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        vehicle.creditBank?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesBank =
        filterBank === "all" || vehicle.creditBank === filterBank;

      const matchesType =
        filterType === "all" || vehicle.creditType === filterType;

      return matchesSearch && matchesBank && matchesType;
    });
  }, [creditsWithBalance, searchTerm, filterBank, filterType]);

  // Obtenir la liste unique des banques
  const uniqueBanks = useMemo(() => {
    const banks = vehiclesWithCredit
      .map((v) => v.creditBank)
      .filter((bank): bank is string => !!bank);
    return Array.from(new Set(banks)).sort();
  }, [vehiclesWithCredit]);

  // Statistiques globales (dont Total HT et Total TVA récupérable)
  const stats = useMemo(() => {
    const totalAmount = creditsWithBalance.reduce(
      (sum, { vehicle }) => sum + (vehicle.creditAmount || 0),
      0
    );
    const totalBalance = creditsWithBalance.reduce(
      (sum, { currentBalance }) => sum + currentBalance,
      0
    );
    const totalPaid = totalAmount - totalBalance;
    const totalMonthly = creditsWithBalance.reduce(
      (sum, { vehicle }) => sum + (vehicle.creditMonthlyPayment || 0),
      0
    );
    const totalHT = creditsWithBalance.reduce((sum, { vehicle }) => {
      const ht = vehicle.creditAmountHT
        ?? (vehicle.creditType === "Crédit Classique" ? vehicle.creditAmount : (vehicle.creditAmount ?? 0) - (vehicle.creditTVA ?? 0))
        ?? vehicle.creditAmount
        ?? 0;
      return sum + ht;
    }, 0);
    const totalTVA = creditsWithBalance.reduce((sum, { vehicle }) => sum + (vehicle.creditTVA ?? 0), 0);

    return {
      totalCredits: creditsWithBalance.length,
      totalAmount,
      totalBalance,
      totalPaid,
      totalMonthly,
      totalHT,
      totalTVA,
    };
  }, [creditsWithBalance]);

  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A";
    try {
      return formatDateFr(dateString);
    } catch {
      return dateString;
    }
  };

  const formatCurrency = (amount?: number) => {
    if (amount === undefined || amount === null) return "N/A";
    // Format français avec virgule pour les décimales et espace pour les milliers
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "EUR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
      .format(amount)
      .replace(/\u202F/g, " "); // Remplacer les espaces insécables par des espaces normaux
  };

  // Formatage pour PDF avec virgule pour les décimales
  const formatCurrencyPDF = (amount?: number) => {
    if (amount === undefined || amount === null) return "N/A";
    // Format français : espace pour milliers, virgule pour décimales
    const formatted = new Intl.NumberFormat("fr-FR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
    // Remplacer les espaces insécables par des espaces normaux et s'assurer de la virgule
    return formatted.replace(/\u202F/g, " ").replace(/\s/g, " ") + " €";
  };

  const getDaysUntilEnd = (endDate?: string) => {
    if (!endDate) return null;
    try {
      const end = new Date(endDate);
      const today = new Date();
      const diffTime = end.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays;
    } catch {
      return null;
    }
  };

  const generatePDF = () => {
    if (filteredCredits.length === 0) {
      toast.error("Aucun crédit à exporter");
      return;
    }

    try {
      // Créer le document en paysage
      const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
      });
      
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      
      // En-tête avec fond vert
      doc.setFillColor(34, 139, 34);
      doc.rect(0, 0, pageWidth, 20, "F");
      
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(18);
      doc.setFont("helvetica", "bold");
      doc.text("Rapport des Crédits en Cours", pageWidth / 2, 12, {
        align: "center",
      });
      
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.text(
        `Généré le ${formatDateTimeFr(new Date())} | Total: ${stats.totalCredits} crédits | Montant initial: ${formatCurrencyPDF(stats.totalAmount)} | Solde restant: ${formatCurrencyPDF(stats.totalBalance)} | Total HT: ${formatCurrencyPDF(stats.totalHT)} | TVA récup.: ${formatCurrencyPDF(stats.totalTVA)}`,
        pageWidth / 2,
        18,
        { align: "center", maxWidth: pageWidth - 20 }
      );

      const getHT = (v: (typeof filteredCredits)[0]["vehicle"]) =>
        v.creditAmountHT
          ?? (v.creditType === "Crédit Classique" ? v.creditAmount : (v.creditAmount ?? 0) - (v.creditTVA ?? 0))
          ?? v.creditAmount
          ?? 0;
      const getTVA = (v: (typeof filteredCredits)[0]["vehicle"]) => v.creditTVA ?? 0;

      // Préparer les données pour le tableau (avec colonnes HT et TVA)
      const tableData = filteredCredits.map(({ vehicle, currentBalance }) => [
        `${vehicle.marque} ${vehicle.modele}`,
        vehicle.immatriculation,
        formatDate(vehicle.creditStartDate),
        formatCurrencyPDF(getHT(vehicle)),
        formatCurrencyPDF(getTVA(vehicle)),
        formatCurrencyPDF(vehicle.creditAmount),
        formatCurrencyPDF(currentBalance),
        formatDate(vehicle.creditEndDate),
        vehicle.creditBank || "N/A",
        vehicle.creditType || "N/A",
        formatCurrencyPDF(vehicle.creditMonthlyPayment),
      ]);

      // Utiliser autoTable pour créer le tableau avec couleurs
      autoTable(doc, {
        startY: 25,
        head: [["Véhicule", "Immat.", "Date début", "HT", "TVA", "Montant", "Solde", "Date fin", "Banque", "Type", "Mensualité"]],
        body: tableData,
        theme: "grid",
        headStyles: {
          fillColor: [46, 125, 50], // Vert pour l'en-tête
          textColor: [255, 255, 255], // Blanc
          halign: "center",
          valign: "middle",
          fontSize: 8,
          fontStyle: "bold",
        },
        bodyStyles: {
          halign: "center",
          valign: "middle",
          fontSize: 7.5,
        },
        alternateRowStyles: {
          fillColor: [232, 245, 233], // Vert très clair pour les lignes paires
        },
        styles: {
          cellPadding: 2,
          lineColor: [200, 200, 200],
          lineWidth: 0.1,
        },
        margin: { top: 25, left: 10, right: 10 },
        tableWidth: "auto",
      });

      // Pied de page
      const totalPages = doc.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(0, 0, 0);
        doc.text(
          `Page ${i} / ${totalPages}`,
          pageWidth / 2,
          pageHeight - 5,
          { align: "center" }
        );
      }

      // Télécharger le PDF
      const fileName = `Credits_en_cours_${new Date().toISOString().split("T")[0]}.pdf`;
      doc.save(fileName);
      toast.success("PDF généré avec succès");
    } catch (error) {
      console.error("Erreur lors de la génération du PDF:", error);
      toast.error("Erreur lors de la génération du PDF");
    }
  };

  return (
    <div className="space-y-6 p-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <CreditCard className="h-8 w-8 text-purple-500" />
            Crédit en cours
          </h2>
          <p className="text-muted-foreground mt-1">
            Gestion des crédits actifs sur les véhicules
          </p>
        </div>
        {filteredCredits.length > 0 && (
          <Button
            onClick={generatePDF}
            className="shadow-3d-strong hover:glow-effect-strong"
          >
            <Download className="mr-2 h-4 w-4" />
            Télécharger en PDF
          </Button>
        )}
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card3D>
          <Card className="p-4 backdrop-blur-xl bg-white/5 border-white/10">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total crédits</p>
                <p className="text-2xl font-bold">{stats.totalCredits}</p>
              </div>
              <CreditCard className="h-8 w-8 text-purple-500/50" />
            </div>
          </Card>
        </Card3D>
        <Card3D>
          <Card className="p-4 backdrop-blur-xl bg-white/5 border-white/10">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Montant initial</p>
                <p className="text-2xl font-bold">{formatCurrency(stats.totalAmount)}</p>
              </div>
              <Euro className="h-8 w-8 text-green-500/50" />
            </div>
          </Card>
        </Card3D>
        <Card3D>
          <Card className="p-4 backdrop-blur-xl bg-white/5 border-white/10">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Solde restant</p>
                <p className="text-2xl font-bold">{formatCurrency(stats.totalBalance)}</p>
              </div>
              <TrendingDown className="h-8 w-8 text-orange-500/50" />
            </div>
          </Card>
        </Card3D>
        <Card3D>
          <Card className="p-4 backdrop-blur-xl bg-white/5 border-white/10">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Mensualités totales</p>
                <p className="text-2xl font-bold">{formatCurrency(stats.totalMonthly)}</p>
              </div>
              <Calendar className="h-8 w-8 text-blue-500/50" />
            </div>
          </Card>
        </Card3D>
      </div>

      {/* Récapitulatif global HT / TVA récupérable */}
      {filteredCredits.length > 0 && (
        <Card3D>
          <Card className="p-4 backdrop-blur-xl bg-white/5 border-white/10 border-2 border-amber-500/20">
            <h3 className="text-sm font-semibold text-amber-400/90 mb-3 flex items-center gap-2">
              <Euro className="h-4 w-4" />
              Récapitulatif global
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-muted-foreground">Total HT (ensemble des crédits)</p>
                <p className="text-xl font-bold">{formatCurrency(stats.totalHT)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total TVA récupérable</p>
                <p className="text-xl font-bold text-green-400">{formatCurrency(stats.totalTVA)}</p>
              </div>
            </div>
          </Card>
        </Card3D>
      )}

      {/* Filtres */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Rechercher un véhicule..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <Select value={filterBank} onValueChange={setFilterBank}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <Filter className="mr-2 h-4 w-4" />
            <SelectValue placeholder="Toutes les banques" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes les banques</SelectItem>
            {Array.from(new Set(filteredCredits.map(({ vehicle }) => vehicle.creditBank).filter(Boolean))).map((bank) => (
              <SelectItem key={bank} value={bank || ""}>
                {bank}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <Filter className="mr-2 h-4 w-4" />
            <SelectValue placeholder="Tous les types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les types</SelectItem>
            <SelectItem value="Crédit Classique">Crédit Classique</SelectItem>
            <SelectItem value="Crédit-bail">Crédit-bail</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Liste des crédits */}
      {filteredCredits.length === 0 ? (
        <Card3D>
          <Card className="p-12 text-center backdrop-blur-xl bg-white/5 border-white/10">
            <CreditCard className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">Aucun crédit trouvé</h3>
            <p className="text-muted-foreground">
              {searchTerm || filterBank !== "all" || filterType !== "all"
                ? "Aucun crédit ne correspond à vos critères de recherche."
                : "Aucun véhicule n'a de crédit actif pour le moment."}
            </p>
          </Card>
        </Card3D>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredCredits.map(({ vehicle, currentBalance }, index) => {
            const daysUntilEnd = getDaysUntilEnd(vehicle.creditEndDate);
            const isExpiringSoon = daysUntilEnd !== null && daysUntilEnd <= 90;

            return (
              <motion.div
                key={vehicle.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card3D>
                  <Card className="p-6 backdrop-blur-xl bg-white/5 border-white/10 hover:shadow-lg transition-all">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                      {/* Informations véhicule */}
                      <div className="lg:col-span-4">
                        <div className="flex items-start gap-4">
                          <div className="p-3 bg-gradient-to-br from-purple-500/20 to-blue-500/20 rounded-lg">
                            <Car className="h-6 w-6 text-purple-400" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg mb-1">
                              {vehicle.marque} {vehicle.modele}
                            </h3>
                            <p className="text-sm text-muted-foreground mb-2">
                              {vehicle.immatriculation}
                            </p>
                            <Badge
                              variant={
                                vehicle.creditType === "Crédit-bail"
                                  ? "default"
                                  : "secondary"
                              }
                              className={
                                vehicle.creditType === "Crédit-bail"
                                  ? "bg-gradient-to-r from-purple-600 via-purple-500 to-blue-600 text-white font-semibold shadow-xl border-2 border-purple-300/60 px-4 py-1.5 flex items-center gap-2"
                                  : "bg-blue-500/20 text-blue-300 border border-blue-400/30 font-medium px-3 py-1"
                              }
                            >
                              {vehicle.creditType === "Crédit-bail" && <CreditCard className="h-4 w-4" />}
                              {vehicle.creditType || "N/A"}
                            </Badge>
                          </div>
                        </div>
                      </div>

                      {/* Informations crédit */}
                      <div className="lg:col-span-8">
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                          <div>
                            <p className="text-xs text-muted-foreground mb-1">
                              Date début
                            </p>
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                              <p className="font-medium">
                                {formatDate(vehicle.creditStartDate)}
                              </p>
                            </div>
                          </div>

                          <div>
                            <p className="text-xs text-muted-foreground mb-1">
                              Montant HT
                            </p>
                            <div className="flex items-center gap-2">
                              <Euro className="h-4 w-4 text-muted-foreground" />
                              <p className="font-medium">
                                {formatCurrency(
                                  vehicle.creditAmountHT
                                    ?? (vehicle.creditType === "Crédit Classique" ? vehicle.creditAmount : (vehicle.creditAmount ?? 0) - (vehicle.creditTVA ?? 0))
                                    ?? vehicle.creditAmount
                                )}
                              </p>
                            </div>
                          </div>
                          {vehicle.creditType === "Crédit-bail" && (vehicle.creditTVA != null || vehicle.creditAmountHT != null) && (
                            <div>
                              <p className="text-xs text-muted-foreground mb-1">TVA récupérable</p>
                              <div className="flex items-center gap-2">
                                <Euro className="h-4 w-4 text-green-500/70" />
                                <p className="font-medium text-green-400">{formatCurrency(vehicle.creditTVA ?? 0)}</p>
                              </div>
                            </div>
                          )}

                          <div>
                            <p className="text-xs text-muted-foreground mb-1">
                              Solde actuel
                            </p>
                            <div className="flex items-center gap-2">
                              <TrendingDown className="h-4 w-4 text-orange-500" />
                              <p className="font-medium text-orange-500">
                                {formatCurrency(currentBalance)}
                              </p>
                            </div>
                          </div>

                          <div>
                            <p className="text-xs text-muted-foreground mb-1">
                              Date fin
                            </p>
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                              <p className="font-medium">
                                {formatDate(vehicle.creditEndDate)}
                              </p>
                              {isExpiringSoon && daysUntilEnd !== null && (
                                <Badge
                                  variant={
                                    daysUntilEnd <= 30 ? "destructive" : "default"
                                  }
                                  className="ml-2"
                                >
                                  {daysUntilEnd > 0
                                    ? `${daysUntilEnd}j restants`
                                    : "Expiré"}
                                </Badge>
                              )}
                            </div>
                          </div>

                          <div>
                            <p className="text-xs text-muted-foreground mb-1">
                              Banque
                            </p>
                            <div className="flex items-center gap-2">
                              <Building2 className="h-4 w-4 text-muted-foreground" />
                              <p className="font-medium">
                                {vehicle.creditBank || "N/A"}
                              </p>
                            </div>
                          </div>

                          <div>
                            <p className="text-xs text-muted-foreground mb-1">
                              Mensualité
                            </p>
                            <div className="flex items-center gap-2">
                              <Euro className="h-4 w-4 text-muted-foreground" />
                              <p className="font-medium">
                                {formatCurrency(vehicle.creditMonthlyPayment)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                </Card3D>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
