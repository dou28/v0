import { useEffect, useRef, useState } from "react";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { MapPin, Car, Building2, Eye } from "lucide-react";
import { TaxiCompany } from "./TaxiFleetDashboard";

interface InteractiveFranceMapProps {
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

export function InteractiveFranceMap({ companies }: InteractiveFranceMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);

  const getCityCoordinates = (cityName: string) => {
    const normalized = cityName.replace(/\s+/g, "_");
    return (
      cityCoordinates[normalized] ||
      cityCoordinates[cityName] || { lat: 46.603354, lng: 1.888334 }
    );
  };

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

  useEffect(() => {
    if (!mapRef.current) return;

    // Charger Leaflet dynamiquement
    const loadLeaflet = async () => {
      // @ts-ignore
      const L = (await import("leaflet@1.9.4")).default;

      // Nettoyer et réinitialiser la carte
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }

      // Initialiser la carte centrée sur la France
      leafletMapRef.current = L.map(mapRef.current, {
        center: [46.603354, 2.227451],
        zoom: 6,
        zoomControl: true,
        scrollWheelZoom: true,
      });

      // Forcer le centrage sur la France
      leafletMapRef.current.setView([46.603354, 2.227451], 6);

      // Ajouter la couche de tuiles OpenStreetMap
      L.tileLayer("https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
        minZoom: 5,
      }).addTo(leafletMapRef.current);

      // Attendre que les tuiles se chargent
      setTimeout(() => {
        if (leafletMapRef.current) {
          leafletMapRef.current.invalidateSize();
          leafletMapRef.current.setView([46.603354, 2.227451], 6);
        }
      }, 100);

      // Nettoyer les anciens marqueurs
      markersRef.current.forEach((marker) => {
        try {
          marker.remove();
        } catch (e) {
          // Ignorer les erreurs de nettoyage
        }
      });
      markersRef.current = [];

      // Créer des icônes personnalisées pour chaque type
      const createIcon = (type: string) => {
        const colors: { [key: string]: string } = {
          taxi: "#3b82f6",
          relais: "#a855f7",
          loti: "#22c55e",
        };
        const color = colors[type] || "#6b7280";

        return L.divIcon({
          html: `
            <div style="position: relative;">
              <div style="
                width: 32px;
                height: 32px;
                background-color: ${color};
                border-radius: 50%;
                border: 3px solid white;
                box-shadow: 0 4px 6px rgba(0,0,0,0.3);
                display: flex;
                align-items: center;
                justify-content: center;
              ">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/>
                  <circle cx="7" cy="17" r="2"/>
                  <path d="M9 17h6"/>
                  <circle cx="17" cy="17" r="2"/>
                </svg>
              </div>
              <div style="
                position: absolute;
                top: 0;
                left: 0;
                width: 32px;
                height: 32px;
                background-color: ${color};
                border-radius: 50%;
                opacity: 0.5;
                animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;
              "></div>\n            </div>
            <style>
              @keyframes ping {
                75%, 100% {
                  transform: scale(2);
                  opacity: 0;
                }
              }
            </style>
          `,
          className: "",
          iconSize: [32, 32],
          iconAnchor: [16, 16],
          popupAnchor: [0, -16],
        });
      };

      // Créer une icône de cluster
      const createClusterIcon = (count: number) => {
        return L.divIcon({
          html: `
            <div style="
              width: 48px;
              height: 48px;
              background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%);
              border-radius: 50%;
              border: 4px solid white;
              box-shadow: 0 6px 12px rgba(0,0,0,0.4);
              display: flex;
              align-items: center;
              justify-content: center;
              color: white;
              font-weight: bold;
              font-size: 16px;
            ">
              ${count}
            </div>
          `,
          className: "",
          iconSize: [48, 48],
          iconAnchor: [24, 24],
          popupAnchor: [0, -24],
        });
      };

      // Grouper les véhicules par coordonnées
      const groupedData: { [key: string]: typeof mapData } = {};
      mapData.forEach((data) => {
        const key = `${data.lat.toFixed(4)},${data.lng.toFixed(4)}`;
        if (!groupedData[key]) {
          groupedData[key] = [];
        }
        groupedData[key].push(data);
      });

      // Récupérer toutes les communes ADS uniques
      const adsCommunes = new Set<string>();
      const adsCommunesCoords: { [key: string]: { lat: number; lng: number; vehicles: typeof mapData; companies: Set<string> } } = {};
      
      mapData.forEach((data) => {
        if (data.vehicle.adsCommune) {
          adsCommunes.add(data.vehicle.adsCommune);
          const coords = getCityCoordinates(data.vehicle.adsCommune);
          if (!adsCommunesCoords[data.vehicle.adsCommune]) {
            adsCommunesCoords[data.vehicle.adsCommune] = {
              lat: coords.lat,
              lng: coords.lng,
              vehicles: [],
              companies: new Set<string>()
            };
          }
          adsCommunesCoords[data.vehicle.adsCommune].vehicles.push(data);
          adsCommunesCoords[data.vehicle.adsCommune].companies.add(data.company.name);
        }
      });

      // Grouper véhicules par entreprise pour chaque commune ADS
      const groupVehiclesByCompany = (vehicles: typeof mapData) => {
        const grouped: { [companyName: string]: typeof mapData } = {};
        vehicles.forEach((v) => {
          if (!grouped[v.company.name]) {
            grouped[v.company.name] = [];
          }
          grouped[v.company.name].push(v);
        });
        return grouped;
      };

      // Ajouter des cercles pour les zones ADS
      Object.entries(adsCommunesCoords).forEach(([commune, data]) => {
        const companiesList = Array.from(data.companies);
        
        // Cercle pour la zone de stationnement
        L.circle([data.lat, data.lng], {
          color: '#10b981',
          fillColor: '#10b981',
          fillOpacity: 0.1,
          radius: 15000, // 15km de rayon
          weight: 2,
          dashArray: '5, 10'
        }).addTo(leafletMapRef.current).bindPopup(`
          <div style="min-width: 200px;">
            <h3 style="margin: 0 0 8px 0; font-size: 14px; font-weight: 600; color: #111827;">
              Zone ADS - ${commune}
            </h3>
            <div style="margin: 8px 0; padding: 8px; background-color: #f0fdf4; border-radius: 4px; border-left: 3px solid #10b981;">
              <p style="margin: 0; font-size: 12px; font-weight: 500; color: #111827;">
                ${companiesList.length} entreprise${companiesList.length > 1 ? 's' : ''} :
              </p>
              <p style="margin: 4px 0 0 0; font-size: 11px; color: #6b7280;">
                ${companiesList.join(', ')}
              </p>
            </div>
            <p style="margin: 8px 0 0 0; font-size: 12px; color: #6b7280;">
              ${data.vehicles.length} véhicule${data.vehicles.length > 1 ? 's' : ''} • Rayon: ~15km
            </p>
          </div>
        `);

        // Marqueur pour la commune ADS avec nom des entreprises
        const adsIcon = L.divIcon({
          html: `
            <div style="position: relative; display: flex; flex-direction: column; align-items: center;">
              <div style="
                width: 28px;
                height: 28px;
                background: linear-gradient(135deg, #10b981 0%, #059669 100%);
                border-radius: 6px;
                border: 3px solid white;
                box-shadow: 0 4px 8px rgba(0,0,0,0.3);
                display: flex;
                align-items: center;
                justify-content: center;
              ">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="2">
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
                  <circle cx="12" cy="10" r="3" fill="#10b981"/>
                </svg>
              </div>
              <div style="
                margin-top: 4px;
                padding: 2px 6px;
                background: white;
                border: 2px solid #10b981;
                border-radius: 4px;
                box-shadow: 0 2px 4px rgba(0,0,0,0.2);
                white-space: nowrap;
                font-size: 10px;
                font-weight: 600;
                color: #10b981;
              ">
                ${commune}
              </div>
            </div>
          `,
          className: "",
          iconSize: [80, 50],
          iconAnchor: [40, 50],
          popupAnchor: [0, -50],
        });

        const groupedByCompany = groupVehiclesByCompany(data.vehicles);

        L.marker([data.lat, data.lng], { icon: adsIcon })
          .addTo(leafletMapRef.current)
          .bindPopup(`
            <div style="min-width: 280px; max-height: 450px; overflow-y: auto;">
              <div style="margin-bottom: 16px; padding-bottom: 12px; border-bottom: 2px solid #10b981;">
                <h3 style="margin: 0 0 4px 0; font-size: 16px; font-weight: 700; color: #111827;">
                  📍 Commune ADS - ${commune}
                </h3>
                <p style="margin: 0; font-size: 11px; color: #6b7280;">
                  Zone de stationnement autorisé (rayon ~15km)
                </p>
              </div>
              
              <div style="margin-bottom: 12px; padding: 10px; background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%); border-radius: 8px; border: 1px solid #86efac;">
                <div style="font-size: 12px; font-weight: 600; color: #111827; margin-bottom: 4px;">
                  ${data.vehicles.length} véhicule${data.vehicles.length > 1 ? 's' : ''} de ${companiesList.length} entreprise${companiesList.length > 1 ? 's' : ''}
                </div>
              </div>

              ${Object.entries(groupedByCompany).map(([companyName, vehicles]) => `
                <div style="margin-bottom: 16px; padding: 12px; background-color: #ffffff; border-radius: 8px; border: 2px solid #e5e7eb; box-shadow: 0 2px 4px rgba(0,0,0,0.05);">
                  <div style="display: flex; items-center: gap: 8px; margin-bottom: 10px; padding-bottom: 8px; border-bottom: 2px solid #10b981;">
                    <div style="width: 6px; height: 6px; background: linear-gradient(135deg, #10b981 0%, #059669 100%); border-radius: 50%;"></div>
                    <h4 style="margin: 0; font-size: 14px; font-weight: 600; color: #111827;">
                      ${companyName}
                    </h4>
                    <span style="
                      margin-left: auto;
                      padding: 2px 8px;
                      background-color: #10b981;
                      color: white;
                      border-radius: 12px;
                      font-size: 11px;
                      font-weight: 600;
                    ">
                      ${vehicles.length} véhicule${vehicles.length > 1 ? 's' : ''}
                    </span>
                  </div>
                  <div style="display: flex; flex-direction: column; gap: 8px;">
                    ${vehicles.map(v => `
                      <div style="padding: 8px; background-color: #f9fafb; border-radius: 6px; border-left: 3px solid ${
                        v.vehicle.titleType === 'taxi' ? '#3b82f6' : 
                        v.vehicle.titleType === 'relais' ? '#a855f7' : '#22c55e'
                      };">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                          <span style="font-weight: 600; font-size: 12px; color: #111827;">
                            ${v.vehicle.registration}
                          </span>
                          <span style="
                            padding: 2px 6px;
                            border-radius: 4px;
                            font-size: 10px;
                            font-weight: 600;
                            ${
                              v.vehicle.titleType === 'taxi' 
                                ? 'background-color: rgba(59, 130, 246, 0.15); color: #3b82f6;'
                                : v.vehicle.titleType === 'relais'
                                ? 'background-color: rgba(168, 85, 247, 0.15); color: #a855f7;'
                                : 'background-color: rgba(34, 197, 94, 0.15); color: #22c55e;'
                            }
                          ">
                            ${v.vehicle.titleType.toUpperCase()}
                          </span>
                        </div>
                        <div style="font-size: 11px; color: #6b7280;">
                          ${v.vehicle.model} • ${v.vehicle.seats} places${v.vehicle.isTpmr ? ' • TPMR' : ''}
                        </div>
                      </div>
                    `).join('')}
                  </div>
                </div>
              `).join('')}
            </div>
          `, { maxWidth: 350 });
      });

      // Ajouter les marqueurs (simples ou groupés)
      Object.entries(groupedData).forEach(([key, vehicles]) => {
        const [lat, lng] = key.split(",").map(Number);

        if (vehicles.length === 1) {
          // Un seul véhicule: marqueur simple
          const data = vehicles[0];
          const marker = L.marker([lat, lng], {
            icon: createIcon(data.vehicle.titleType),
          }).addTo(leafletMapRef.current);

          // Créer le popup pour un seul véhicule
          const popupContent = `
            <div style="min-width: 250px;">
              <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #e5e7eb;">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect width="18" height="18" x="3" y="4" rx="2" ry="2"/>
                  <line x1="16" x2="16" y1="2" y2="6"/>
                  <line x1="8" x2="8" y1="2" y2="6"/>
                  <line x1="3" x2="21" y1="10" y2="10"/>
                </svg>
                <p style="font-weight: 600; margin: 0; color: #111827;">${data.company.name}</p>
              </div>
              <div style="display: flex; flex-direction: column; gap: 8px; font-size: 14px;">
                <div style="display: flex; justify-content: space-between;">
                  <span style="color: #6b7280;">Véhicule:</span>
                  <span style="font-weight: 500; color: #111827;">${data.vehicle.model}</span>
                </div>
                <div style="display: flex; justify-content: space-between;">
                  <span style="color: #6b7280;">Immatriculation:</span>
                  <span style="font-weight: 500; color: #111827;">${data.vehicle.registration}</span>
                </div>
                <div style="display: flex; justify-content: space-between;">
                  <span style="color: #6b7280;">Type:</span>
                  <span style="
                    display: inline-block;
                    padding: 2px 8px;
                    border-radius: 4px;
                    font-size: 12px;
                    font-weight: 500;
                    ${
                      data.vehicle.titleType === "taxi"
                        ? "background-color: rgba(59, 130, 246, 0.1); color: #3b82f6; border: 1px solid rgba(59, 130, 246, 0.2);"
                        : data.vehicle.titleType === "relais"
                        ? "background-color: rgba(168, 85, 247, 0.1); color: #a855f7; border: 1px solid rgba(168, 85, 247, 0.2);"
                        : "background-color: rgba(34, 197, 94, 0.1); color: #22c55e; border: 1px solid rgba(34, 197, 94, 0.2);"
                    }
                  ">${data.vehicle.titleType.toUpperCase()}</span>
                </div>
                <div style="display: flex; justify-content: space-between;">
                  <span style="color: #6b7280;">Ville de départ:</span>
                  <span style="font-weight: 500; color: #111827;">${data.vehicle.departureCity}</span>
                </div>
                ${
                  data.vehicle.adsCommune
                    ? `
                <div style="display: flex; justify-content: space-between;">
                  <span style="color: #6b7280;">ADS:</span>
                  <span style="font-weight: 500; color: #111827;">${data.vehicle.adsCommune}</span>
                </div>`
                    : ""
                }
                <div style="display: flex; justify-content: space-between;">
                  <span style="color: #6b7280;">Places:</span>
                  <span style="font-weight: 500; color: #111827;">${data.vehicle.seats}</span>
                </div>
                ${
                  data.vehicle.isTpmr
                    ? `
                <div>
                  <span style="
                    display: inline-block;
                    padding: 2px 8px;
                    border-radius: 4px;
                    font-size: 12px;
                    font-weight: 500;
                    background-color: rgba(168, 85, 247, 0.1);
                    color: #a855f7;
                    border: 1px solid rgba(168, 85, 247, 0.2);
                  ">TPMR</span>
                </div>`
                    : ""
                }
              </div>
            </div>
          `;

          marker.bindPopup(popupContent);
          markersRef.current.push(marker);
        } else {
          // Plusieurs véhicules: marqueur de cluster
          const marker = L.marker([lat, lng], {
            icon: createClusterIcon(vehicles.length),
          }).addTo(leafletMapRef.current);

          // Créer le popup pour plusieurs véhicules
          const popupContent = `
            <div style="min-width: 300px; max-height: 400px; overflow-y: auto;">
              <div style="margin-bottom: 12px; padding-bottom: 8px; border-bottom: 2px solid #e5e7eb;">
                <h3 style="margin: 0; font-size: 16px; font-weight: 600; color: #111827;">
                  ${vehicles.length} véhicules à cet emplacement
                </h3>
                <p style="margin: 4px 0 0 0; font-size: 12px; color: #6b7280;">
                  ${vehicles[0].vehicle.departureCity}
                </p>
              </div>
              <div style="display: flex; flex-direction: column; gap: 12px;">
                ${vehicles
                  .map(
                    (data) => `
                  <div style="padding: 12px; border-radius: 8px; border: 1px solid #e5e7eb; background-color: #f9fafb;">
                    <div style="display: flex; items-center: gap: 8px; margin-bottom: 8px;">
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2">
                        <rect width="18" height="18" x="3" y="4" rx="2" ry="2"/>
                      </svg>
                      <p style="font-weight: 600; margin: 0; font-size: 13px; color: #111827;">${data.company.name}</p>
                    </div>
                    <div style="font-size: 12px; display: flex; flex-direction: column; gap: 4px;">
                      <div style="display: flex; justify-content: space-between;">
                        <span style="color: #6b7280;">Véhicule:</span>
                        <span style="font-weight: 500; color: #111827;">${data.vehicle.model}</span>
                      </div>
                      <div style="display: flex; justify-content: space-between;">
                        <span style="color: #6b7280;">Immat.:</span>
                        <span style="font-weight: 500; color: #111827;">${data.vehicle.registration}</span>
                      </div>
                      <div style="display: flex; justify-content: space-between; align-items: center;">
                        <span style="color: #6b7280;">Type:</span>
                        <span style="
                          display: inline-block;
                          padding: 2px 6px;
                          border-radius: 3px;
                          font-size: 10px;
                          font-weight: 500;
                          ${
                            data.vehicle.titleType === "taxi"
                              ? "background-color: rgba(59, 130, 246, 0.1); color: #3b82f6;"
                              : data.vehicle.titleType === "relais"
                              ? "background-color: rgba(168, 85, 247, 0.1); color: #a855f7;"
                              : "background-color: rgba(34, 197, 94, 0.1); color: #22c55e;"
                          }
                        ">${data.vehicle.titleType.toUpperCase()}</span>
                      </div>
                      <div style="display: flex; justify-content: space-between;">
                        <span style="color: #6b7280;">Places:</span>
                        <span style="font-weight: 500; color: #111827;">${data.vehicle.seats}${
                      data.vehicle.isTpmr ? " • TPMR" : ""
                    }</span>
                      </div>
                    </div>
                  </div>
                `
                  )
                  .join("")}
              </div>
            </div>
          `;

          marker.bindPopup(popupContent, { maxWidth: 350 });
          markersRef.current.push(marker);
        }
      });
    };

    loadLeaflet();

    // Cleanup
    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, [companies]);

  return (
    <>
      {/* Leaflet CSS */}
      <link
        rel="stylesheet"
        href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
        integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="
        crossOrigin=""
      />
      <div
        ref={mapRef}
        style={{
          height: "calc(100vh - 220px)",
          minHeight: "750px",
          width: "100%",
          borderRadius: "12px",
          overflow: "hidden",
          border: "2px solid hsl(var(--border))",
          boxShadow: "0 8px 32px rgba(0, 0, 0, 0.15)",
        }}
      />
    </>
  );
}