import { useEffect, useRef, useState } from "react";
import { Card } from "./ui/card";
import { Card3D } from "./Card3D";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { MapPin, Car, Building2, Eye, Plus, Minus, Maximize2 } from "lucide-react";
import { TaxiCompany } from "./TaxiFleetDashboard";
import { motion } from "motion/react";
import { InteractiveFranceMap } from "./InteractiveFranceMap";

interface TaxiFleetMapProps {
  companies: TaxiCompany[];
}

// Coordonnées des principales villes françaises
const cityCoordinates: { [key: string]: { lat: number; lng: number } } = {
  Paris: { lat: 48.8566, lng: 2.3522 },
  Lyon: { lat: 45.764, lng: 4.8357 },
  Marseille: { lat: 43.2965, lng: 5.3698 },
  Toulouse: { lat: 43.6047, lng: 1.4442 },
  Nice: { lat: 43.7102, lng: 7.262 },
  Nantes: { lat: 47.2184, lng: -1.5536 },
  Strasbourg: { lat: 48.5734, lng: 7.7521 },
  Montpellier: { lat: 43.6108, lng: 3.8767 },
  Bordeaux: { lat: 44.8378, lng: -0.5792 },
  Lille: { lat: 50.6292, lng: 3.0573 },
  Rennes: { lat: 48.1173, lng: -1.6778 },
  Reims: { lat: 49.2583, lng: 4.0317 },
  Le_Havre: { lat: 49.4944, lng: 0.1079 },
  Saint_Étienne: { lat: 45.4397, lng: 4.3872 },
  Toulon: { lat: 43.1242, lng: 5.928 },
};

export function TaxiFleetMap({ companies }: TaxiFleetMapProps) {
  // Récupérer les coordonnées d'une ville
  const getCityCoordinates = (cityName: string) => {
    const normalized = cityName.replace(/\s+/g, "_");
    return (
      cityCoordinates[normalized] ||
      cityCoordinates[cityName] || { lat: 46.603354, lng: 1.888334 } // Centre de la France par défaut
    );
  };

  // Préparer les données pour la carte
  const mapData = companies.flatMap((company) =>
    company.vehicles.map((vehicle) => {
      const coords = getCityCoordinates(vehicle.departureCity);
      return {
        company,
        vehicle,
        lat: vehicle.departureLat || coords.lat,
        lng: vehicle.departureLng || coords.lng,
      };
    })
  );

  const getTitleTypeColor = (type: string) => {
    switch (type) {
      case "taxi":
        return "bg-blue-500";
      case "relais":
        return "bg-purple-500";
      case "loti":
        return "bg-green-500";
      default:
        return "bg-gray-500";
    }
  };

  return (
    <div className="w-full h-full">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full"
      >
        <Card3D>
          <Card className="p-3 shadow-3d-strong border-2 glass-morphism">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-3d-strong">
                  <MapPin className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Carte des véhicules</h3>
                  <p className="text-xs text-muted-foreground">
                    Visualisation géographique de votre flotte
                  </p>
                </div>
              </div>
              
              {/* Legend inline */}
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-blue-500" />
                  <span className="text-xs">Taxi</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-purple-500" />
                  <span className="text-xs">Relais</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                  <span className="text-xs">LOTI</span>
                </div>
              </div>
            </div>

            {/* Interactive France Map with Leaflet */}
            <InteractiveFranceMap companies={companies} />

            {/* Stats inline - removed bottom legend */}
            <div className="mt-3 flex items-center justify-between hidden">
              <div className="flex items-center gap-4">
                <p className="text-sm font-medium">Légende:</p>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-blue-500" />
                  <span className="text-xs">Taxi</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-purple-500" />
                  <span className="text-xs">Relais</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-green-500" />
                  <span className="text-xs">LOTI</span>
                </div>
                <div className="h-4 w-px bg-border mx-2" />
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-sm bg-green-500 border-2 border-white" />
                  <span className="text-xs">Zone ADS</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-px border-t-2 border-green-500 border-dashed" />
                  <span className="text-xs">Rayon stationnement</span>
                </div>
              </div>

              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Entreprises:</span>
                  <span className="font-medium">{companies.length}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Véhicules:</span>
                  <span className="font-medium">{mapData.length}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">TPMR:</span>
                  <span className="font-medium">
                    {mapData.filter((d) => d.vehicle.isTpmr).length}
                  </span>
                </div>
              </div>
            </div>
          </Card>
        </Card3D>
      </motion.div>

      {/* Cities List - Hidden */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="hidden"
      >
        <Card3D>
          <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
            <h3 className="text-xl mb-4">Villes couvertes</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {Array.from(
                new Set(mapData.map((d) => d.vehicle.departureCity))
              ).map((city) => {
                const vehiclesInCity = mapData.filter(
                  (d) => d.vehicle.departureCity === city
                );
                return (
                  <div
                    key={city}
                    className="p-3 rounded-lg bg-accent/50 hover:bg-accent transition-colors"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <MapPin className="h-4 w-4 text-blue-600" />
                      <span className="font-medium">{city}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {vehiclesInCity.length} véhicule
                      {vehiclesInCity.length > 1 ? "s" : ""}
                    </p>
                  </div>
                );
              })}
            </div>
          </Card>
        </Card3D>
      </motion.div>
    </div>
  );
}