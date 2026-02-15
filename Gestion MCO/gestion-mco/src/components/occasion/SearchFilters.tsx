"use client";

import { useState } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Switch } from "../ui/switch";
import { Search, Save } from "lucide-react";
import type { OccasionFilters } from "@/types/occasion";

interface SearchFiltersProps {
  filters: OccasionFilters;
  onChange: (f: OccasionFilters) => void;
  onSearch: () => void;
  onSaveSearch?: () => void;
  fuelDiesel?: boolean;
}

export function SearchFilters({
  filters,
  onChange,
  onSearch,
  onSaveSearch,
  fuelDiesel = true,
}: SearchFiltersProps) {
  const [localMake, setLocalMake] = useState(filters.make ?? "");
  const [localModel, setLocalModel] = useState(filters.model ?? "");
  const [localPriceMin, setLocalPriceMin] = useState(String(filters.priceMin ?? ""));
  const [localPriceMax, setLocalPriceMax] = useState(String(filters.priceMax ?? ""));
  const [localMileageMin, setLocalMileageMin] = useState(String(filters.mileageMin ?? ""));
  const [localMileageMax, setLocalMileageMax] = useState(String(filters.mileageMax ?? ""));
  const yearMinDefault = fuelDiesel ? 2011 : undefined;
  const [localYearMin, setLocalYearMin] = useState(String(filters.yearMin ?? yearMinDefault ?? ""));
  const [localYearMax, setLocalYearMax] = useState(String(filters.yearMax ?? ""));
  const [expertFiabilite, setExpertFiabilite] = useState(filters.expertFiabilite ?? false);
  const [critAir1, setCritAir1] = useState(filters.critAir1 ?? false);

  const applyFilters = () => {
    const f: OccasionFilters = {
      make: localMake.trim() || undefined,
      model: localModel.trim() || undefined,
      priceMin: localPriceMin ? parseInt(localPriceMin, 10) : undefined,
      priceMax: localPriceMax ? parseInt(localPriceMax, 10) : undefined,
      mileageMin: localMileageMin ? parseInt(localMileageMin, 10) : undefined,
      mileageMax: localMileageMax ? parseInt(localMileageMax, 10) : undefined,
      yearMin: localYearMin ? parseInt(localYearMin, 10) : undefined,
      yearMax: localYearMax ? parseInt(localYearMax, 10) : undefined,
      expertFiabilite: expertFiabilite || undefined,
      critAir1: critAir1 || undefined,
    };
    onChange(f);
    onSearch();
  };

  return (
    <div className="rounded-xl border border-white/10 bg-card/50 p-4 space-y-4">
      <div className="flex items-center gap-2 text-lg font-semibold">
        <Search className="h-5 w-5" />
        Filtres de recherche
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <Label className="text-muted-foreground">Marque</Label>
          <Input placeholder="ex. Renault" value={localMake} onChange={(e) => setLocalMake(e.target.value)} className="mt-1 bg-white/5 border-white/10" />
        </div>
        <div>
          <Label className="text-muted-foreground">Modèle</Label>
          <Input placeholder="ex. Megane" value={localModel} onChange={(e) => setLocalModel(e.target.value)} className="mt-1 bg-white/5 border-white/10" />
        </div>
        <div>
          <Label className="text-muted-foreground">Prix min (€)</Label>
          <Input type="number" placeholder="0" value={localPriceMin} onChange={(e) => setLocalPriceMin(e.target.value)} className="mt-1 bg-white/5 border-white/10" />
        </div>
        <div>
          <Label className="text-muted-foreground">Prix max (€)</Label>
          <Input type="number" placeholder="25000" value={localPriceMax} onChange={(e) => setLocalPriceMax(e.target.value)} className="mt-1 bg-white/5 border-white/10" />
        </div>
        <div>
          <Label className="text-muted-foreground">Km min</Label>
          <Input type="number" placeholder="0" value={localMileageMin} onChange={(e) => setLocalMileageMin(e.target.value)} className="mt-1 bg-white/5 border-white/10" />
        </div>
        <div>
          <Label className="text-muted-foreground">Km max</Label>
          <Input type="number" placeholder="150000" value={localMileageMax} onChange={(e) => setLocalMileageMax(e.target.value)} className="mt-1 bg-white/5 border-white/10" />
        </div>
        <div>
          <Label className="text-muted-foreground">Année min</Label>
          <Input type="number" placeholder={fuelDiesel ? "2011" : "1990"} value={localYearMin} onChange={(e) => setLocalYearMin(e.target.value)} className="mt-1 bg-white/5 border-white/10" />
        </div>
        <div>
          <Label className="text-muted-foreground">Année max</Label>
          <Input type="number" placeholder="2025" value={localYearMax} onChange={(e) => setLocalYearMax(e.target.value)} className="mt-1 bg-white/5 border-white/10" />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4 pt-2">
        <label className="flex items-center gap-2 cursor-pointer">
          <Switch checked={expertFiabilite} onCheckedChange={setExpertFiabilite} />
          <span className="text-sm">Expert Fiabilité (score ≥ 80)</span>
        </label>
        {fuelDiesel && (
          <label className="flex items-center gap-2 cursor-pointer">
            <Switch checked={critAir1} onCheckedChange={setCritAir1} />
            <span className="text-sm">Crit'Air 1 (Diesel ≥ 2021)</span>
          </label>
        )}
      </div>
      <div className="flex gap-2 pt-2">
        <Button onClick={applyFilters} className="gap-2">
          <Search className="h-4 w-4" />
          Rechercher
        </Button>
        {onSaveSearch && (
          <Button variant="outline" onClick={onSaveSearch} className="gap-2">
            <Save className="h-4 w-4" />
            Enregistrer la recherche
          </Button>
        )}
      </div>
    </div>
  );
}
