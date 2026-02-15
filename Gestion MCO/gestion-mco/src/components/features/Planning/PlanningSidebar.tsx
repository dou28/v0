import { useState } from "react";
import { motion } from "motion/react";
import { Calendar as CalendarIcon, Search, Users, Settings, Folder } from "lucide-react";
import { Calendar } from "../../ui/calendar";
import { Input } from "../../ui/input";
import { Button } from "../../ui/button";
import { Card } from "../../ui/card";
import { Driver, Vivier } from "./types";
import { cn } from "../../ui/utils";
import { formatNomFamille, formatTitleCase } from "@/utils/formatters";

interface PlanningSidebarProps {
  currentDate: Date;
  onDateChange: (date: Date) => void;
  drivers: Driver[];
  viviers: Vivier[];
  selectedDriverIds: Set<string>;
  selectedVivierIds: Set<string>;
  onDriverToggle: (driverId: string) => void;
  onVivierToggle: (vivierId: string) => void;
  onDisplaySettingsClick: () => void;
}

export function PlanningSidebar({
  currentDate,
  onDateChange,
  drivers,
  viviers,
  selectedDriverIds,
  selectedVivierIds,
  onDriverToggle,
  onVivierToggle,
  onDisplaySettingsClick,
}: PlanningSidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchVivierQuery, setSearchVivierQuery] = useState("");

  // Filtrer les chauffeurs selon la recherche
  const filteredDrivers = drivers.filter((driver) => {
    const searchLower = searchQuery.toLowerCase();
    const fullName = `${driver.prenom || ""} ${driver.nom || ""}`.toLowerCase();
    const email = (driver.email || "").toLowerCase();
    return fullName.includes(searchLower) || email.includes(searchLower);
  });

  const selectedCount = selectedDriverIds.size;
  const allSelected = selectedDriverIds.size === drivers.length && drivers.length > 0;
  const noneSelected = selectedDriverIds.size === 0;

  const toggleAllDrivers = () => {
    if (allSelected) {
      // Tout désélectionner
      drivers.forEach((driver) => {
        if (selectedDriverIds.has(driver.id)) {
          onDriverToggle(driver.id);
        }
      });
    } else {
      // Tout sélectionner
      drivers.forEach((driver) => {
        if (!selectedDriverIds.has(driver.id)) {
          onDriverToggle(driver.id);
        }
      });
    }
  };

  return (
    <div 
      className="flex-shrink-0 flex flex-col overflow-hidden"
      style={{
        width: '220px',
        backgroundColor: '#ffffff',
        fontFamily: 'Arial, sans-serif',
        fontSize: '13px',
      }}
    >
      {/* DatePicker - Style ClicRDV 2010 */}
      <div style={{ padding: '20px', borderBottom: '1px solid #e0e0e0' }}>
        <h3 style={{ fontSize: '13px', fontWeight: 'bold', color: '#000000', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px', fontFamily: 'Arial, sans-serif' }}>
          <CalendarIcon className="h-4 w-4" style={{ color: '#000000' }} />
          Calendrier
        </h3>
        <Calendar
          mode="single"
          selected={currentDate}
          onSelect={(date) => date && onDateChange(date)}
          className="rounded-none border border-gray-300 bg-white"
          style={{ fontFamily: 'Arial, sans-serif', fontSize: '13px' }}
          classNames={{
            months: "flex flex-col space-y-4",
            month: "space-y-4",
            caption: "flex justify-center pt-1 relative items-center",
            caption_label: "text-sm font-medium text-black",
            nav: "space-x-1 flex items-center",
            nav_button: "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100 text-black hover:bg-gray-100",
            table: "w-full border-collapse space-y-1",
            head_row: "flex",
            head_cell: "text-gray-700 rounded-none w-9 font-normal text-[0.8rem]",
            row: "flex w-full mt-2",
            cell: "text-center text-sm p-0 relative [&:has([aria-selected])]:bg-gray-100 first:[&:has([aria-selected])]:rounded-none last:[&:has([aria-selected])]:rounded-none focus-within:relative focus-within:z-20",
            day: "h-9 w-9 p-0 font-normal aria-selected:opacity-100 hover:bg-gray-100 text-black aria-selected:bg-blue-600 aria-selected:text-white rounded-none",
            day_selected: "bg-blue-600 text-white hover:bg-blue-700 focus:bg-blue-700 rounded-none",
            day_today: "bg-gray-200 text-black font-semibold rounded-none",
            day_outside: "text-gray-400 opacity-50",
            day_disabled: "text-gray-400 opacity-50",
            day_range_middle: "aria-selected:bg-gray-100 aria-selected:text-black",
            day_hidden: "invisible",
          }}
        />
      </div>

      {/* Section MES AGENDAS - Style ClicRDV 2010 */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div style={{ padding: '20px', borderBottom: '1px solid #e0e0e0' }}>
          <div className="flex items-center justify-between" style={{ marginBottom: '12px' }}>
            <h3 style={{ fontSize: '13px', fontWeight: 'bold', color: '#000000', display: 'flex', alignItems: 'center', gap: '8px', fontFamily: 'Arial, sans-serif' }}>
              <Users className="h-4 w-4" style={{ color: '#000000' }} />
              MES AGENDAS
            </h3>
            <button
              onClick={onDisplaySettingsClick}
              style={{
                padding: '4px',
                border: 'none',
                backgroundColor: 'transparent',
                color: '#000000',
                cursor: 'pointer',
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f5f5f5'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
              title="Paramètres d'affichage"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>

          {/* Barre de recherche - Style ClicRDV 2010 */}
          <div className="relative" style={{ marginBottom: '12px' }}>
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4" style={{ color: '#666666' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher un chauffeur..."
              style={{
                width: '100%',
                padding: '6px 8px 6px 32px',
                fontSize: '13px',
                border: '1px solid #e0e0e0',
                backgroundColor: '#ffffff',
                color: '#000000',
                fontFamily: 'Arial, sans-serif',
              }}
            />
          </div>

          {/* Boutons Tout sélectionner / Tout désélectionner - Style ClicRDV 2010 */}
          {drivers.length > 0 && (
            <div className="flex gap-2" style={{ marginBottom: '12px' }}>
              <button
                onClick={toggleAllDrivers}
                style={{
                  flex: 1,
                  padding: '6px 12px',
                  fontSize: '13px',
                  border: '1px solid #e0e0e0',
                  backgroundColor: '#ffffff',
                  color: '#000000',
                  cursor: 'pointer',
                  fontFamily: 'Arial, sans-serif',
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f5f5f5'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#ffffff'}
              >
                {allSelected ? "Tout désélectionner" : "Tout sélectionner"}
              </button>
            </div>
          )}

          {/* Compteur - Style ClicRDV 2010 */}
          <div style={{ fontSize: '11px', color: '#666666', marginBottom: '8px', fontFamily: 'Arial, sans-serif' }}>
            {selectedCount} / {drivers.length} sélectionné{selectedCount > 1 ? "s" : ""}
          </div>
        </div>

        {/* Liste des chauffeurs avec checkboxes - Style ClicRDV 2010 */}
        <div className="flex-1 overflow-y-auto" style={{ padding: '8px' }}>
          {filteredDrivers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px 0', color: '#666666', fontSize: '13px', fontFamily: 'Arial, sans-serif' }}>
              {searchQuery ? "Aucun chauffeur trouvé" : "Aucun chauffeur"}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {filteredDrivers.map((driver) => {
                const isSelected = selectedDriverIds.has(driver.id);
                return (
                  <div
                    key={driver.id}
                    onClick={() => onDriverToggle(driver.id)}
                    style={{
                      padding: '12px',
                      cursor: 'pointer',
                      border: '1px solid #e0e0e0',
                      backgroundColor: isSelected ? '#EBF5FF' : '#ffffff',
                      borderLeft: `4px solid ${isSelected ? '#0A68F1' : '#e0e0e0'}`,
                      fontFamily: 'Arial, sans-serif',
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) e.currentTarget.style.backgroundColor = '#f5f5f5';
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) e.currentTarget.style.backgroundColor = '#ffffff';
                    }}
                  >
                    <div className="flex items-center gap-3">
                      {/* Checkbox - Style ClicRDV 2010 */}
                      <div
                        style={{
                          width: '16px',
                          height: '16px',
                          border: '1px solid #e0e0e0',
                          backgroundColor: isSelected ? '#0A68F1' : '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {isSelected && (
                          <svg
                            width="12"
                            height="12"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="white"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>

                      {/* Info chauffeur */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <div
                            style={{
                              width: '24px',
                              height: '24px',
                              borderRadius: '0',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#000000',
                              fontSize: '11px',
                              fontWeight: 'bold',
                              backgroundColor: '#EBF5FF',
                              border: '1px solid #e0e0e0',
                              flexShrink: 0,
                            }}
                          >
                            {(driver.prenom?.[0] || driver.nom?.[0] || driver.email?.[0] || "?").toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#000000', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'Arial, sans-serif' }}>
                                {driver.prenom && driver.nom
                                  ? `${formatTitleCase(driver.prenom)} ${formatNomFamille(driver.nom)}`
                                  : driver.email?.split("@")[0] || "Chauffeur"}
                              </div>
                              {driver.email && (
                                <div style={{ fontSize: '11px', color: '#666666', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'Arial, sans-serif' }}>
                                  {driver.email}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Section VIVIERS - Style ClicRDV 2010 */}
      <div className="flex-1 flex flex-col overflow-hidden" style={{ borderTop: '1px solid #e0e0e0' }}>
        <div style={{ padding: '20px', borderBottom: '1px solid #e0e0e0' }}>
          <h3 style={{ fontSize: '13px', fontWeight: 'bold', color: '#000000', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', fontFamily: 'Arial, sans-serif' }}>
            <Folder className="h-4 w-4" style={{ color: '#000000' }} />
            VIVIERS
          </h3>

          {/* Barre de recherche viviers - Style ClicRDV 2010 */}
          <div className="relative" style={{ marginBottom: '12px' }}>
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4" style={{ color: '#666666' }} />
            <input
              type="text"
              value={searchVivierQuery}
              onChange={(e) => setSearchVivierQuery(e.target.value)}
              placeholder="Rechercher un vivier..."
              style={{
                width: '100%',
                padding: '6px 8px 6px 32px',
                fontSize: '13px',
                border: '1px solid #e0e0e0',
                backgroundColor: '#ffffff',
                color: '#000000',
                fontFamily: 'Arial, sans-serif',
              }}
            />
          </div>

          {/* Compteur viviers - Style ClicRDV 2010 */}
          <div style={{ fontSize: '11px', color: '#666666', marginBottom: '8px', fontFamily: 'Arial, sans-serif' }}>
            {selectedVivierIds.size} / {viviers.length} sélectionné{selectedVivierIds.size > 1 ? "s" : ""}
          </div>
        </div>

        {/* Liste des viviers avec checkboxes - Style ClicRDV 2010 */}
        <div className="flex-1 overflow-y-auto" style={{ padding: '8px' }}>
          {viviers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px 0', color: '#666666', fontSize: '13px', fontFamily: 'Arial, sans-serif' }}>
              Aucun vivier
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {viviers
                .filter(v => v.name.toLowerCase().includes(searchVivierQuery.toLowerCase()))
                .map((vivier) => {
                const isSelected = selectedVivierIds.has(vivier.id);
                return (
                  <div
                    key={vivier.id}
                    onClick={() => onVivierToggle(vivier.id)}
                    style={{
                      padding: '12px',
                      cursor: 'pointer',
                      border: '1px solid #e0e0e0',
                      backgroundColor: isSelected ? vivier.color || '#EBF5FF' : '#ffffff',
                      borderLeft: `4px solid ${isSelected ? vivier.color || '#0A68F1' : '#e0e0e0'}`,
                      fontFamily: 'Arial, sans-serif',
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) e.currentTarget.style.backgroundColor = '#f5f5f5';
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) e.currentTarget.style.backgroundColor = '#ffffff';
                    }}
                  >
                    <div className="flex items-center gap-3">
                      {/* Checkbox - Style ClicRDV 2010 */}
                      <div
                        style={{
                          width: '16px',
                          height: '16px',
                          border: '1px solid #e0e0e0',
                          backgroundColor: isSelected ? '#0A68F1' : '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {isSelected && (
                          <svg
                            width="12"
                            height="12"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="white"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>

                        {/* Info vivier */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            {vivier.icon && (
                              <span style={{ fontSize: '16px', flexShrink: 0 }}>{vivier.icon}</span>
                            )}
                            <div className="flex-1 min-w-0">
                              <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#000000', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'Arial, sans-serif' }}>
                                {vivier.name}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
