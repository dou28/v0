"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Search, Heart, Loader2, SlidersHorizontal, Sparkles, BookmarkPlus } from "lucide-react";
import { UserMenu } from "../UserMenu";
import { SearchFilters } from "./SearchFilters";
import { CarCard } from "./CarCard";
import { OccasionCarDetail } from "./OccasionCarDetail";
import { ComparisonOverlay } from "./ComparisonOverlay";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "../ui/sheet";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../ui/dialog";
import { Textarea } from "../ui/textarea";
import { Badge } from "../ui/badge";
import { useIsMobile } from "@/hooks/useIsMobile";
import {
  fetchOccasionCars,
  fetchOccasionCarsByIds,
  getFavoriteIds,
  toggleFavorite,
  saveSearchAlert,
  getPriceHistory,
  createOccasionCar,
  addPriceToHistory,
} from "@/services/occasionService";
import { extractFromAdText } from "@/lib/expressAnalysis";
import { calculateScore } from "@/lib/reliabilityEngine";
import { getScoreBadgeColor } from "@/lib/reliabilityEngine";
import type { OccasionCar, OccasionFilters } from "@/types/occasion";
import type { ExtractedAdData } from "@/lib/expressAnalysis";
import { supabase } from "@/utils/supabase/client";
import { toast } from "sonner";

interface OccasionSearchDashboardProps {
  organizationId: string;
  organizationName: string;
  userEmail?: string;
  userName?: string;
  userRole?: "admin" | "manager" | "user";
  onLogout?: () => void;
  onBackToOrgs?: () => void;
  userTheme?: "light" | "dark" | "system";
  onThemeChange?: (theme: "light" | "dark" | "system") => void;
}

type View = "list" | "favoris";

export function OccasionSearchDashboard({
  organizationId,
  organizationName,
  userEmail,
  userName,
  userRole = "user",
  onLogout,
  onBackToOrgs,
  userTheme,
  onThemeChange,
}: OccasionSearchDashboardProps) {
  const [view, setView] = useState<View>("list");
  const [cars, setCars] = useState<OccasionCar[]>([]);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [filters, setFilters] = useState<OccasionFilters>({});
  const [loading, setLoading] = useState(true);
  const [selectedCar, setSelectedCar] = useState<OccasionCar | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [priceDrops, setPriceDrops] = useState<Record<string, number>>({});
  const [favorisCars, setFavorisCars] = useState<OccasionCar[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [expressInput, setExpressInput] = useState("");
  const [diagnosticOpen, setDiagnosticOpen] = useState(false);
  const [diagnosticData, setDiagnosticData] = useState<ExtractedAdData | null>(null);
  const [diagnosticScore, setDiagnosticScore] = useState<number | null>(null);
  const [savingTrack, setSavingTrack] = useState(false);
  const [selectionForComparison, setSelectionForComparison] = useState<string[]>([]);
  const [comparisonCars, setComparisonCars] = useState<[OccasionCar, OccasionCar] | null>(null);
  const isMobile = useIsMobile();

  const loadCars = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchOccasionCars(organizationId, filters);
      setCars(list);
    } catch (e) {
      toast.error("Erreur chargement véhicules");
      setCars([]);
    } finally {
      setLoading(false);
    }
  }, [organizationId, filters]);

  useEffect(() => {
    loadCars();
  }, [loadCars]);

  useEffect(() => {
    const getUserId = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUserId(user?.id ?? null);
    };
    getUserId();
  }, []);

  useEffect(() => {
    if (!userId) return;
    getFavoriteIds(userId).then(setFavorites);
  }, [userId]);

  const favoriteIdsKey = useMemo(() => [...favorites].sort().join(","), [favorites]);

  useEffect(() => {
    if (view !== "favoris" || !userId || favorites.size === 0) {
      setFavorisCars([]);
      return;
    }
    setLoading(true);
    fetchOccasionCarsByIds(organizationId, Array.from(favorites))
      .then(setFavorisCars)
      .catch(() => setFavorisCars([]))
      .finally(() => setLoading(false));
  }, [view, userId, organizationId, favoriteIdsKey]);

  const handleToggleFavorite = async (carId: string) => {
    if (!userId) {
      toast.info("Connectez-vous pour ajouter aux favoris");
      return;
    }
    try {
      const added = await toggleFavorite(userId, carId);
      setFavorites((prev) => {
        const next = new Set(prev);
        if (added) next.add(carId);
        else next.delete(carId);
        return next;
      });
      toast.success(added ? "Ajouté aux favoris" : "Retiré des favoris");
    } catch {
      toast.error("Erreur favori");
    }
  };

  const runExpressAnalysis = useCallback(() => {
    const extracted = extractFromAdText(expressInput);
    const hasMin = (extracted.year != null && extracted.mileage != null) || (extracted.make && extracted.model);
    if (!hasMin) {
      toast.error("Texte trop court : indiquez au moins année et kilométrage, ou marque et modèle.");
      return;
    }
    const year = extracted.year ?? new Date().getFullYear() - 5;
    const mileage = extracted.mileage ?? 100000;
    const score = calculateScore({
      year,
      mileage,
      engine_label: extracted.engine_label ?? null,
      is_first_hand: extracted.is_first_hand ?? false,
      maintenance_book: extracted.maintenance_book ?? false,
      is_france_origin: true,
    });
    setDiagnosticData(extracted);
    setDiagnosticScore(score);
    setDiagnosticOpen(true);
  }, [expressInput]);

  const handleSuivreCeVehicule = useCallback(async () => {
    if (!userId || !diagnosticData || diagnosticScore == null) return;
    setSavingTrack(true);
    try {
      const make = diagnosticData.make ?? "À renseigner";
      const model = diagnosticData.model ?? "—";
      const year = diagnosticData.year ?? new Date().getFullYear() - 5;
      const mileage = diagnosticData.mileage ?? 0;
      const price = diagnosticData.price ?? 0;
      const car = await createOccasionCar(organizationId, {
        make,
        model,
        year,
        mileage,
        price,
        engine_label: diagnosticData.engine_label ?? null,
        fuel: "Diesel",
        reliability_score: diagnosticScore,
        is_first_hand: diagnosticData.is_first_hand ?? false,
        maintenance_book: diagnosticData.maintenance_book ?? false,
      });
      if (car) {
        await toggleFavorite(userId, car.id);
        if (price > 0) await addPriceToHistory(car.id, price);
        setFavorites((prev) => new Set(prev).add(car.id));
        toast.success("Véhicule ajouté aux favoris. Vous serez alerté des baisses de prix.");
        setDiagnosticOpen(false);
        setExpressInput("");
      }
    } catch (e) {
      toast.error("Impossible d'ajouter le véhicule.");
    } finally {
      setSavingTrack(false);
    }
  }, [userId, organizationId, diagnosticData, diagnosticScore]);

  const handleCompareToggle = useCallback(
    (carId: string) => {
      setSelectionForComparison((prev) => {
        const idx = prev.indexOf(carId);
        if (idx >= 0) {
          const next = prev.filter((id) => id !== carId);
          if (next.length < 2) setComparisonCars(null);
          return next;
        }
        if (prev.length >= 2) return [...prev.slice(1), carId];
        return [...prev, carId];
      });
    },
    []
  );

  useEffect(() => {
    if (selectionForComparison.length !== 2) {
      setComparisonCars(null);
      return;
    }
    const [idA, idB] = selectionForComparison;
    fetchOccasionCarsByIds(organizationId, [idA, idB]).then((list) => {
      const a = list.find((c) => c.id === idA);
      const b = list.find((c) => c.id === idB);
      if (a && b) setComparisonCars([a, b]);
    });
  }, [selectionForComparison, organizationId]);

  const handleCloseComparison = useCallback(() => {
    setComparisonCars(null);
    setSelectionForComparison([]);
  }, []);

  const handleSaveSearch = async () => {
    if (!userId) {
      toast.info("Connectez-vous pour enregistrer une recherche");
      return;
    }
    try {
      await saveSearchAlert(userId, organizationId, filters);
      toast.success("Recherche enregistrée");
    } catch {
      toast.error("Erreur enregistrement");
    }
  };

  const displayList = view === "favoris" ? favorisCars : cars;
  const displayListKey = useMemo(
    () => displayList.map((c) => c.id).sort().join(","),
    [view, view === "favoris" ? favorisCars : cars]
  );

  useEffect(() => {
    if (displayList.length === 0) return;
    const map: Record<string, number> = {};
    Promise.all(
      displayList.map(async (car) => {
        const history = await getPriceHistory(car.id);
        if (history.length > 0 && history[0].price > car.price) {
          map[car.id] = history[0].price - car.price;
        }
      })
    ).then(() => setPriceDrops(map));
  }, [displayListKey]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-primary/5">
      <header
        className="sticky top-0 z-40 border-b border-white/10 bg-background/80 backdrop-blur-md"
        style={{ paddingTop: "var(--safe-area-inset-top)", paddingLeft: "var(--safe-area-inset-left)", paddingRight: "var(--safe-area-inset-right)" }}
      >
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2 sm:gap-4">
            {onBackToOrgs && (
              <Button variant="ghost" size="sm" onClick={onBackToOrgs} className="touch-press min-h-[44px]">
                Organisations
              </Button>
            )}
            <h1 className="text-lg font-semibold truncate">{organizationName}</h1>
            <div className="flex gap-2">
              <Button
                variant={view === "list" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setView("list")}
                className="gap-1 touch-press min-h-[44px]"
              >
                <Search className="h-4 w-4" />
                Recherche
              </Button>
              <Button
                variant={view === "favoris" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setView("favoris")}
                className="gap-1 touch-press min-h-[44px]"
              >
                <Heart className="h-4 w-4" />
                Favoris
              </Button>
            </div>
          </div>
          <UserMenu
            userName={userName ?? userEmail?.split("@")[0]}
            userEmail={userEmail}
            userRole={userRole}
            notificationCount={0}
            onChangeCompany={onBackToOrgs}
            onLogout={onLogout}
          />
        </div>
      </header>

      <main
        className="p-4 max-w-6xl mx-auto w-full min-w-0 pb-[env(safe-area-inset-bottom)]"
        style={{ paddingBottom: "calc(1rem + var(--safe-area-inset-bottom))" }}
      >
        {selectedCar ? (
          <OccasionCarDetail car={selectedCar} onBack={() => setSelectedCar(null)} isMobile={isMobile} />
        ) : (
          <>
            {/* Analyse Express : collage d'annonce → extraction + score */}
            <Card className="mb-6 rounded-xl border-white/10 bg-card/50 p-4">
              <div className="flex items-center gap-2 text-lg font-semibold mb-2">
                <Sparkles className="h-5 w-5 text-primary" />
                Analyse Express
              </div>
              <p className="text-sm text-muted-foreground mb-2">
                Collez le texte d&apos;une annonce ou une description (marque, modèle, année, km, moteur) pour obtenir le score de fiabilité.
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <Textarea
                  placeholder="Ex. : Renault Megane 2018, 95 000 km, 1.5 dCi, 1ère main, carnet à jour..."
                  value={expressInput}
                  onChange={(e) => setExpressInput(e.target.value)}
                  className="min-h-[80px] flex-1 bg-white/5 border-white/10 resize-y"
                  rows={3}
                />
                <Button
                  onClick={runExpressAnalysis}
                  className="gap-2 touch-press active:scale-95 transition-transform duration-100 min-h-[44px] shrink-0"
                >
                  <Sparkles className="h-4 w-4" />
                  Analyser
                </Button>
              </div>
            </Card>

            {/* Filtres : Drawer sur mobile, inline sur desktop (Mobile First) */}
            <div className="mb-6">
              {isMobile ? (
                <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
                  <SheetTrigger asChild>
                    <Button variant="outline" className="w-full sm:w-auto gap-2 touch-press min-h-[44px]" style={{ marginBottom: "var(--safe-area-inset-bottom)" }}>
                      <SlidersHorizontal className="h-4 w-4" />
                      Filtres
                    </Button>
                  </SheetTrigger>
                  <SheetContent
                    side="left"
                    className="w-full max-w-[min(85vw,400px)] overflow-y-auto pb-[env(safe-area-inset-bottom)]"
                    style={{
                      paddingTop: "calc(1rem + var(--safe-area-inset-top))",
                      paddingBottom: "calc(1rem + var(--safe-area-inset-bottom))",
                      paddingLeft: "var(--safe-area-inset-left)",
                    }}
                  >
                    <SheetHeader>
                      <SheetTitle>Filtres de recherche</SheetTitle>
                    </SheetHeader>
                    <div className="mt-4">
                      <SearchFilters
                        filters={filters}
                        onChange={setFilters}
                        onSearch={() => {
                          loadCars();
                          setFiltersOpen(false);
                        }}
                        onSaveSearch={handleSaveSearch}
                        fuelDiesel
                      />
                    </div>
                  </SheetContent>
                </Sheet>
              ) : (
                <SearchFilters
                  filters={filters}
                  onChange={setFilters}
                  onSearch={loadCars}
                  onSaveSearch={handleSaveSearch}
                  fuelDiesel
                />
              )}
            </div>
            {view === "favoris" && (
              <p className="text-muted-foreground mb-4">
                {displayList.length} véhicule(s) en favoris
              </p>
            )}
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : displayList.length === 0 ? (
              <Card className="p-8 text-center text-muted-foreground">
                {view === "favoris"
                  ? "Aucun favori. Ajoutez des véhicules avec le cœur."
                  : "Aucun véhicule ne correspond aux critères. Ajoutez des annonces ou modifiez les filtres."}
              </Card>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
              >
                {displayList.map((car) => (
                  <CarCard
                    key={car.id}
                    car={car}
                    isFavorite={favorites.has(car.id)}
                    onToggleFavorite={() => handleToggleFavorite(car.id)}
                    onSelect={() => setSelectedCar(car)}
                    onCompare={() => handleCompareToggle(car.id)}
                    isSelectedForComparison={selectionForComparison.includes(car.id)}
                    priceDrop={priceDrops[car.id]}
                    isMobile={isMobile}
                  />
                ))}
              </motion.div>
            )}
          </>
        )}
      </main>

      {/* Modale Diagnostic Expert (après Analyse Express) */}
      <Dialog open={diagnosticOpen} onOpenChange={setDiagnosticOpen}>
        <DialogContent className="max-w-md pb-[env(safe-area-inset-bottom)]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Diagnostic Expert
            </DialogTitle>
          </DialogHeader>
          {diagnosticData && diagnosticScore != null && (
            <div className="space-y-4 py-2">
              <div className="rounded-lg border border-white/10 bg-muted/30 p-3 space-y-1 text-sm">
                {diagnosticData.make && <p><span className="text-muted-foreground">Marque :</span> {diagnosticData.make}</p>}
                {diagnosticData.model && <p><span className="text-muted-foreground">Modèle :</span> {diagnosticData.model}</p>}
                {diagnosticData.year != null && <p><span className="text-muted-foreground">Année :</span> {diagnosticData.year}</p>}
                {diagnosticData.mileage != null && <p><span className="text-muted-foreground">Kilométrage :</span> {diagnosticData.mileage.toLocaleString("fr-FR")} km</p>}
                {diagnosticData.engine_label && <p><span className="text-muted-foreground">Moteur :</span> {diagnosticData.engine_label}</p>}
                {diagnosticData.price != null && diagnosticData.price > 0 && <p><span className="text-muted-foreground">Prix :</span> {diagnosticData.price.toLocaleString("fr-FR")} €</p>}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">Score de fiabilité :</span>
                <Badge
                  className={
                    getScoreBadgeColor(diagnosticScore) === "green"
                      ? "bg-green-500/20 text-green-400 border-green-500/40"
                      : getScoreBadgeColor(diagnosticScore) === "orange"
                        ? "bg-orange-500/20 text-orange-400 border-orange-500/40"
                        : "bg-red-500/20 text-red-400 border-red-500/40"
                  }
                >
                  {diagnosticScore}/100
                </Badge>
              </div>
              {diagnosticScore > 80 && userId && (
                <p className="text-sm text-muted-foreground">
                  Ce véhicule présente un bon score. Ajoutez-le à vos favoris pour suivre les baisses de prix.
                </p>
              )}
            </div>
          )}
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setDiagnosticOpen(false)} className="touch-press active:scale-95 transition-transform duration-100">
              Fermer
            </Button>
            {diagnosticScore != null && diagnosticScore > 80 && userId && (
              <Button
                onClick={handleSuivreCeVehicule}
                disabled={savingTrack}
                className="gap-2 touch-press active:scale-95 transition-transform duration-100"
              >
                {savingTrack ? <Loader2 className="h-4 w-4 animate-spin" /> : <BookmarkPlus className="h-4 w-4" />}
                Suivre ce véhicule
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Comparateur de fiabilité (2 véhicules favoris/suivis) */}
      <AnimatePresence mode="wait">
        {comparisonCars && comparisonCars[0] && comparisonCars[1] && (
          <ComparisonOverlay
            key="comparison-overlay"
            carA={comparisonCars[0]}
            carB={comparisonCars[1]}
            priceDropA={priceDrops[comparisonCars[0].id]}
            priceDropB={priceDrops[comparisonCars[1].id]}
            onClose={handleCloseComparison}
            isMobile={isMobile}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
