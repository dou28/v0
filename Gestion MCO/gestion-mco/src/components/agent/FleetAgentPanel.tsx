/**
 * Agent Autonome Flotte — Règle 1400-agent-autonomous-mind
 * - Identification de l'expéditeur : avant toute action, l'IA identifie l'utilisateur (session = email ; extension = téléphone/WhatsApp).
 * - Réconciliation contextuelle : si un km est envoyé, l'IA cherche dans Supabase le véhicule assigné à ce chauffeur et met à jour le bon véhicule.
 * - Actions silencieuses : utilisation des tools (Supabase, Drive, Sheet) sans demander confirmation à chaque étape.
 * - Autonomie Drive : rangement par immatriculation (racine 1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32).
 * - Vision : OCR ticket d'essence → km → enregistrement automatique.
 */

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Bot, X, Send, ImagePlus, Loader2, Car, User, FolderPlus, Copy, Check, CheckSquare, Square } from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "../ui/sheet";
import { ScrollArea } from "../ui/scroll-area";
import { toast } from "sonner";
import {
  getCurrentDriverAndVehicle,
  reconcileKmAndSync,
  reconcileKmAndSyncForDriver,
  extractKmFromText,
  extractDriverNameFromText,
  extractDriverNameFromQuestion,
  findDriversByName,
  ensureDriveFolderByImmat,
  isTechnicalQuestion,
  getVehiclesListForOrganization,
  getVehicleTechnicalData,
  type CurrentDriverVehicle,
  type VehicleTechnicalData,
} from "@/lib/agentTools";
import * as dataService from "@/services/dataService";

/** Formate la fiche technique pour copie WhatsApp (emojis, lisible sur mobile). */
function formatTechnicalSheetForClipboard(
  data: VehicleTechnicalData,
  driverName?: string
): string {
  const immat = data.immatriculation ?? "—";
  const chauffeur = driverName?.trim() ? ` (${driverName})` : "";
  const type = data.engineOilType ?? "—";
  const cap = data.engineOilCapacity ?? "—";
  const av = data.frontTireSize ?? "—";
  const ar = data.rearTireSize ?? "—";
  const liquide = data.coolant_type ?? "—";
  const km = data.intervalle_vidange_km != null ? data.intervalle_vidange_km.toLocaleString("fr-FR") : "—";
  return [
    `🔧 Fiche Technique - ${immat}${chauffeur}`,
    `🛢️ Huile : ${type} (${cap})`,
    `🛞 Pneus : AV ${av} / AR ${ar}`,
    `❄️ Liquide : ${liquide}`,
    `📅 Prochaine vidange : tous les ${km} km`,
  ].join("\n");
}

function TechnicalSheetCard({
  data,
  driverName,
  onCopy,
}: {
  data: VehicleTechnicalData;
  driverName?: string;
  onCopy?: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const rows = [
    { label: "Type d'huile moteur", value: data.engineOilType ?? "—" },
    { label: "Capacité huile moteur", value: data.engineOilCapacity ?? "—" },
    { label: "Pneus avant", value: data.frontTireSize ?? "—" },
    { label: "Pneus arrière", value: data.rearTireSize ?? "—" },
    { label: "Liquide refroidissement", value: data.coolant_type ?? "—" },
    { label: "Intervalle vidange (km)", value: data.intervalle_vidange_km != null ? data.intervalle_vidange_km.toLocaleString("fr-FR") : "—" },
  ];

  const copyToClipboard = async () => {
    const text = formatTechnicalSheetForClipboard(data, driverName);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onCopy?.();
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onCopy?.();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-2 rounded-xl border border-slate-600/80 bg-slate-800/90 overflow-hidden"
    >
      <div className="px-3 py-2 border-b border-slate-600/80 bg-slate-700/50 text-xs font-semibold text-slate-200 flex items-center justify-between gap-2">
        <span>
          Fiche technique — {data.immatriculation ?? "—"} {data.marque || data.modele ? ` · ${[data.marque, data.modele].filter(Boolean).join(" ")}` : ""}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7 shrink-0 text-slate-400 hover:text-violet-400 hover:bg-slate-600/50"
          onClick={copyToClipboard}
          title="Copier pour WhatsApp"
          aria-label="Copier la fiche technique pour WhatsApp"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-400" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
        </Button>
      </div>
      <div className="p-3 grid grid-cols-1 gap-2 text-xs">
        {rows.map(({ label, value }) => (
          <div key={label} className="flex justify-between gap-2">
            <span className="text-slate-500 shrink-0">{label}</span>
            <span className="text-slate-200 font-mono text-right break-all">{value}</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

const MOTION_VARIANTS = {
  sheet: {
    closed: { x: "100%", opacity: 0 },
    open: { x: 0, opacity: 1 },
    exit: { x: "100%", opacity: 0 },
  },
  messageUser: {
    initial: { opacity: 0, x: 20, scale: 0.96 },
    animate: { opacity: 1, x: 0, scale: 1 },
    exit: { opacity: 0, x: -10 },
  },
  messageBot: {
    initial: { opacity: 0, x: -20, scale: 0.96 },
    animate: { opacity: 1, x: 0, scale: 1 },
    exit: { opacity: 0, x: 10 },
  },
};

/** Extrait le texte après le dernier @ (mention) pour résolution chauffeur/véhicule. */
function extractMentionFromMessage(text: string): string | null {
  const idx = text.lastIndexOf("@");
  if (idx === -1) return null;
  const raw = text.slice(idx + 1).replace(/\s*[?!.,;:]+$/g, "").trim();
  return raw.length > 0 ? raw : null;
}

/** Extrait toutes les mentions @ du message (ex: "@HE-090-YD @EA-768-LW donne moi les huiles" → ["HE-090-YD", "EA-768-LW"]). */
function extractAllMentionsFromMessage(text: string): string[] {
  const re = /@([^@]+?)(?=\s@|$)/g;
  const mentions: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const raw = m[1].trim();
    if (!raw) continue;
    const words = raw.split(/\s+/);
    const firstWord = words[0] ?? "";
    const immatLike = /^[A-Z0-9\-]+$/i.test(firstWord);
    const mention = immatLike ? firstWord : words.slice(0, 2).join(" ").trim();
    if (mention.length > 0) mentions.push(mention);
  }
  return mentions;
}

type TechnicalSheetPayload = { type: "technical_sheet"; data: VehicleTechnicalData; driverName?: string };
type VehicleButtonsPayload = { type: "vehicle_buttons"; vehicles: { id: string; immatriculation: string; marque: string; modele: string }[] };

interface AgentMessage {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
  status?: "success" | "error" | "info";
  payload?: TechnicalSheetPayload | VehicleButtonsPayload;
}

interface FleetAgentPanelProps {
  organizationId: string;
  organizationName?: string;
  userEmail: string | null;
}

export function FleetAgentPanel({
  organizationId,
  organizationName = "Organisation",
  userEmail,
}: FleetAgentPanelProps) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<AgentMessage[]>([
    {
      id: "0",
      text: "Bonjour. Envoyez un kilométrage (ex: 125000 ou km 125 000) pour mettre à jour votre véhicule assigné. Une ligne sera ajoutée dans l’historique Google Sheet du véhicule.",
      isUser: false,
      timestamp: new Date(),
    },
  ]);
  const [identityMessageShown, setIdentityMessageShown] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [context, setContext] = useState<CurrentDriverVehicle | null>(null);
  const [pendingOcr, setPendingOcr] = useState<{
    km: number;
    vehicleImmat: string;
    driverName?: string;
    adminContext?: CurrentDriverVehicle;
  } | null>(null);
  const [pendingDriverForNextPhoto, setPendingDriverForNextPhoto] = useState<CurrentDriverVehicle | null>(null);
  const [pendingOcrNeedsDriver, setPendingOcrNeedsDriver] = useState<{ km: number } | null>(null);
  const [pendingDriverChoice, setPendingDriverChoice] = useState<CurrentDriverVehicle[] | null>(null);
  const [pendingOcrChooseDriver, setPendingOcrChooseDriver] = useState<{ km: number; candidates: CurrentDriverVehicle[] } | null>(null);
  const [pendingTechnicalChoice, setPendingTechnicalChoice] = useState<CurrentDriverVehicle[] | null>(null);
  const [showMentionPopover, setShowMentionPopover] = useState(false);
  const [mentionFilter, setMentionFilter] = useState("");
  const [mentionTab, setMentionTab] = useState<"vehicles" | "drivers">("drivers");
  const [mentionStartIndex, setMentionStartIndex] = useState(0);
  const [vehiclesForMention, setVehiclesForMention] = useState<{ id: string; immatriculation: string; marque: string; modele: string }[]>([]);
  const [driversForMention, setDriversForMention] = useState<{ id: string; nom: string | null; prenom: string | null }[]>([]);
  const [selectedMentionLabels, setSelectedMentionLabels] = useState<string[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const mentionPopoverRef = useRef<HTMLDivElement>(null);

  const buildTechnicalDataFromVehicle = (v: CurrentDriverVehicle["vehicle"]): VehicleTechnicalData => ({
    id: v.id,
    immatriculation: v.immatriculation ?? (v as { plate_number?: string }).plate_number ?? null,
    marque: v.marque ?? null,
    modele: v.modele ?? null,
    engineOilType: (v as { engineOilType?: string }).engineOilType ?? (v as { engine_oil_type?: string }).engine_oil_type ?? null,
    engineOilCapacity: (v as { engineOilCapacity?: string }).engineOilCapacity ?? (v as { engine_oil_capacity?: string }).engine_oil_capacity ?? null,
    frontTireSize: (v as { frontTireSize?: string }).frontTireSize ?? (v as { dimension_pneu_avant?: string }).dimension_pneu_avant ?? null,
    rearTireSize: (v as { rearTireSize?: string }).rearTireSize ?? (v as { dimension_pneu_arriere?: string }).dimension_pneu_arriere ?? null,
    coolant_type: (v as { coolant_type?: string }).coolant_type ?? null,
    intervalle_vidange_km: (v as { intervalle_vidange_km?: number }).intervalle_vidange_km ?? null,
  });

  useEffect(() => {
    if (open && organizationId && userEmail) {
      getCurrentDriverAndVehicle(organizationId, userEmail).then((ctx) => {
        setContext(ctx);
        if (ctx && !identityMessageShown) {
          const immat = ctx.vehicle.immatriculation ?? (ctx.vehicle as { plate_number?: string }).plate_number ?? "—";
          const driverName = `${ctx.driver.prenom} ${ctx.driver.nom}`.trim() || "Chauffeur";
          setMessages((prev) => {
            if (prev.some((m) => m.text.includes("Vous êtes identifié"))) return prev;
            return [
              ...prev,
              {
                id: "identity-" + Date.now(),
                text: `Vous êtes identifié : ${driverName} — Véhicule ${immat}. Les mises à jour (km, dossier Drive, Sheet) seront appliquées automatiquement à ce véhicule.`,
                isUser: false,
                timestamp: new Date(),
                status: "info",
              },
            ];
          });
          setIdentityMessageShown(true);
        }
      });
    }
    if (!open) setIdentityMessageShown(false);
  }, [open, organizationId, userEmail, identityMessageShown]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (showMentionPopover && organizationId) {
      getVehiclesListForOrganization(organizationId).then(setVehiclesForMention);
      dataService.getDriversByOrganization(organizationId, 0, 50).then((r) =>
        setDriversForMention((r.data ?? []).map((d) => ({ id: d.id, nom: d.nom ?? null, prenom: d.prenom ?? null })))
      );
    }
  }, [showMentionPopover, organizationId]);

  useEffect(() => {
    if (!showMentionPopover) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowMentionPopover(false);
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [showMentionPopover]);

  useEffect(() => {
    if (!showMentionPopover) return;
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target instanceof Node ? e.target : null;
      if (
        target &&
        !mentionPopoverRef.current?.contains(target) &&
        !inputRef.current?.contains(target)
      ) {
        setShowMentionPopover(false);
      }
    };
    document.addEventListener("mousedown", onMouseDown, true);
    return () => document.removeEventListener("mousedown", onMouseDown, true);
  }, [showMentionPopover]);

  const addMessage = (msg: Omit<AgentMessage, "id" | "timestamp">) => {
    setMessages((prev) => [
      ...prev,
      {
        ...msg,
        id: Date.now().toString(),
        timestamp: new Date(),
      },
    ]);
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text) return;

    setInput("");
    addMessage({ text, isUser: true });

    const allMentions = extractAllMentionsFromMessage(text);
    let mentionVehicleIds: string[] = [];
    let mentionDriverContexts: CurrentDriverVehicle[] = [];
    if (allMentions.length > 0) {
      const vehiclesList = await getVehiclesListForOrganization(organizationId);
      for (const m of allMentions) {
        const v = vehiclesList.find((x) => x.immatriculation.toUpperCase() === m.toUpperCase());
        if (v) {
          mentionVehicleIds.push(v.id);
        } else {
          const drivers = await findDriversByName(organizationId, m);
          if (drivers.length === 1) mentionDriverContexts.push(drivers[0]);
          if (drivers.length > 1) {
            setPendingTechnicalChoice(drivers);
            const which = drivers
              .map((c) => `${c.driver.prenom ?? ""} ${c.driver.nom ?? ""} (${c.vehicle.immatriculation ?? (c.vehicle as { plate_number?: string }).plate_number ?? "—"})`)
              .join(" ou ");
            addMessage({ text: `Plusieurs chauffeurs pour « ${m} ». Lequel ? ${which} ?`, isUser: false, status: "info" });
            return;
          }
        }
      }
    }
    const mentionDriverContext = mentionDriverContexts[0] ?? null;
    const mentionVehicleId = mentionVehicleIds[0] ?? null;
    const mention = extractMentionFromMessage(text);

    if (mentionDriverContext && !pendingOcrNeedsDriver && !pendingDriverChoice && !pendingTechnicalChoice) {
      const msgNorm = text.replace(/\s+/g, " ").trim().toLowerCase();
      const mentionNorm = mention?.replace(/\s+/g, " ").trim().toLowerCase() ?? "";
      if (msgNorm === "@" + mentionNorm || msgNorm.endsWith(" @" + mentionNorm)) {
        const ctx = mentionDriverContext;
        const immat = ctx.vehicle.immatriculation ?? (ctx.vehicle as { plate_number?: string }).plate_number ?? "—";
        const name = `${ctx.driver.prenom ?? ""} ${ctx.driver.nom ?? ""}`.trim();
        setPendingDriverForNextPhoto(ctx);
        addMessage({
          text: `Prêt pour ${name} (véhicule ${immat}). Envoie la photo du relevé ou pose ta question technique.`,
          isUser: false,
          status: "info",
        });
        return;
      }
    }

    if (pendingOcrNeedsDriver) {
      setLoading(true);
      setPendingOcrNeedsDriver(null);
      try {
        const candidates = await findDriversByName(organizationId, text);
        if (candidates.length === 0) {
          addMessage({
            text: `Aucun chauffeur trouvé pour « ${text} ». Vérifiez le nom ou réessayez.`,
            isUser: false,
            status: "error",
          });
        } else if (candidates.length === 1) {
          const ctx = candidates[0];
          const immat = ctx.vehicle.immatriculation ?? (ctx.vehicle as { plate_number?: string }).plate_number ?? "—";
          const driverName = `${ctx.driver.prenom ?? ""} ${ctx.driver.nom ?? ""}`.trim();
          setPendingOcr({
            km: pendingOcrNeedsDriver.km,
            vehicleImmat: immat,
            driverName,
            adminContext: ctx,
          });
          addMessage({
            text: `Kilométrage détecté : ${pendingOcrNeedsDriver.km.toLocaleString("fr-FR")} km. Mettre à jour le véhicule ${immat} (${driverName}) et l'historique Google Sheet ?`,
            isUser: false,
            status: "info",
          });
        } else {
          const which = candidates
            .map((c, i) => `${i + 1}. ${c.driver.prenom ?? ""} ${c.driver.nom ?? ""} (${c.vehicle.immatriculation ?? (c.vehicle as { plate_number?: string }).plate_number ?? "—"})`)
            .join(" ou ");
          setPendingOcrChooseDriver({ km: pendingOcrNeedsDriver.km, candidates });
          addMessage({
            text: `Lequel ? ${which} ?`,
            isUser: false,
            status: "info",
          });
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Erreur";
        addMessage({ text: msg, isUser: false, status: "error" });
      } finally {
        setLoading(false);
      }
      return;
    }

    if (pendingOcrChooseDriver) {
      const choice = text.trim().toLowerCase();
      const byIndex = /^[12]$/.test(choice) ? pendingOcrChooseDriver.candidates[parseInt(choice, 10) - 1] : null;
      const byName = pendingOcrChooseDriver.candidates.find((c) => {
        const full = `${c.driver.prenom ?? ""} ${c.driver.nom ?? ""}`.trim().toLowerCase();
        return full.includes(choice) || choice.includes(full);
      });
      const ctx = byIndex ?? byName ?? pendingOcrChooseDriver.candidates[0];
      const immat = ctx.vehicle.immatriculation ?? (ctx.vehicle as { plate_number?: string }).plate_number ?? "—";
      const driverName = `${ctx.driver.prenom ?? ""} ${ctx.driver.nom ?? ""}`.trim();
      setPendingOcr({
        km: pendingOcrChooseDriver.km,
        vehicleImmat: immat,
        driverName,
        adminContext: ctx,
      });
      setPendingOcrChooseDriver(null);
      addMessage({
        text: `Mettre à jour le véhicule ${immat} (${driverName}) avec ${pendingOcrChooseDriver.km.toLocaleString("fr-FR")} km et l'historique Google Sheet ?`,
        isUser: false,
        status: "info",
      });
      return;
    }

    if (pendingDriverChoice) {
      const choice = text.trim().toLowerCase();
      const byIndex = /^[12]$/.test(choice) ? pendingDriverChoice[parseInt(choice, 10) - 1] : null;
      const byName = pendingDriverChoice.find((c) => {
        const full = `${c.driver.prenom ?? ""} ${c.driver.nom ?? ""}`.trim().toLowerCase();
        return full.includes(choice) || choice.includes(full);
      });
      const ctx = byIndex ?? byName ?? pendingDriverChoice[0];
      const immat = ctx.vehicle.immatriculation ?? (ctx.vehicle as { plate_number?: string }).plate_number ?? "—";
      const driverName = `${ctx.driver.prenom ?? ""} ${ctx.driver.nom ?? ""}`.trim();
      setPendingDriverForNextPhoto(ctx);
      setPendingDriverChoice(null);
      addMessage({
        text: `Prêt pour ${driverName} (véhicule ${immat}). Envoie la photo du relevé.`,
        isUser: false,
        status: "info",
      });
      return;
    }

    if (pendingTechnicalChoice) {
      const choice = text.trim().toLowerCase();
      const byIndex = /^[12]$/.test(choice) ? pendingTechnicalChoice[parseInt(choice, 10) - 1] : null;
      const byName = pendingTechnicalChoice.find((c) => {
        const full = `${c.driver.prenom ?? ""} ${c.driver.nom ?? ""}`.trim().toLowerCase();
        return full.includes(choice) || choice.includes(full);
      });
      const ctx = byIndex ?? byName ?? pendingTechnicalChoice[0];
      setPendingTechnicalChoice(null);
      const data = buildTechnicalDataFromVehicle(ctx.vehicle);
      const label = `${ctx.vehicle.immatriculation ?? (ctx.vehicle as { plate_number?: string }).plate_number ?? "—"} — ${ctx.vehicle.marque ?? ""} ${ctx.vehicle.modele ?? ""}`.trim();
      addMessage({
        text: `Fiche technique : ${label}`,
        isUser: false,
        status: "info",
        payload: {
          type: "technical_sheet",
          data,
          driverName: `${ctx.driver.prenom ?? ""} ${ctx.driver.nom ?? ""}`.trim(),
        },
      });
      return;
    }

    if (isTechnicalQuestion(text)) {
      if (mentionVehicleIds.length > 0 || mentionDriverContexts.length > 0) {
        setLoading(true);
        try {
          for (const vid of mentionVehicleIds) {
            const data = await getVehicleTechnicalData(vid);
            if (data) {
              const label = `${data.immatriculation ?? "—"} — ${data.marque ?? ""} ${data.modele ?? ""}`.trim();
              addMessage({
                text: `Fiche technique : ${label}`,
                isUser: false,
                status: "info",
                payload: { type: "technical_sheet", data },
              });
            }
          }
          for (const ctx of mentionDriverContexts) {
            const data = buildTechnicalDataFromVehicle(ctx.vehicle);
            const label = `${ctx.vehicle.immatriculation ?? (ctx.vehicle as { plate_number?: string }).plate_number ?? "—"} — ${ctx.vehicle.marque ?? ""} ${ctx.vehicle.modele ?? ""}`.trim();
            addMessage({
              text: `Fiche technique : ${label}`,
              isUser: false,
              status: "info",
              payload: {
                type: "technical_sheet",
                data,
                driverName: `${ctx.driver.prenom ?? ""} ${ctx.driver.nom ?? ""}`.trim(),
              },
            });
          }
        } catch (e) {
          addMessage({ text: e instanceof Error ? e.message : "Erreur", isUser: false, status: "error" });
        } finally {
          setLoading(false);
        }
        return;
      }
      if (mentionVehicleId) {
        setLoading(true);
        try {
          const data = await getVehicleTechnicalData(mentionVehicleId);
          if (data) {
            const label = `${data.immatriculation ?? "—"} — ${data.marque ?? ""} ${data.modele ?? ""}`.trim();
            addMessage({
              text: `Fiche technique : ${label}`,
              isUser: false,
              status: "info",
              payload: { type: "technical_sheet", data },
            });
          } else {
            addMessage({ text: "Véhicule introuvable.", isUser: false, status: "error" });
          }
        } catch (e) {
          addMessage({ text: e instanceof Error ? e.message : "Erreur", isUser: false, status: "error" });
        } finally {
          setLoading(false);
        }
        return;
      }
      const driverName = extractDriverNameFromQuestion(text) || (mentionDriverContext ? `${mentionDriverContext.driver.prenom ?? ""} ${mentionDriverContext.driver.nom ?? ""}`.trim() : null);
      if (driverName) {
        setLoading(true);
        try {
          const candidates = mentionDriverContext ? [mentionDriverContext] : await findDriversByName(organizationId, driverName);
          if (candidates.length === 0) {
            addMessage({
              text: `Aucun chauffeur trouvé pour « ${driverName} ». Indiquez le véhicule ou le nom du chauffeur.`,
              isUser: false,
              status: "error",
            });
          } else if (candidates.length === 1) {
            const data = buildTechnicalDataFromVehicle(candidates[0].vehicle);
            const label = `${candidates[0].driver.prenom ?? ""} ${candidates[0].driver.nom ?? ""} — ${candidates[0].vehicle.immatriculation ?? (candidates[0].vehicle as { plate_number?: string }).plate_number ?? "—"}`.trim();
            addMessage({
              text: `Fiche technique : ${label}`,
              isUser: false,
              status: "info",
              payload: {
                type: "technical_sheet",
                data,
                driverName: `${candidates[0].driver.prenom ?? ""} ${candidates[0].driver.nom ?? ""}`.trim(),
              },
            });
          } else {
            const which = candidates
              .map((c, i) => `${c.driver.prenom ?? ""} ${c.driver.nom ?? ""} (${c.vehicle.immatriculation ?? (c.vehicle as { plate_number?: string }).plate_number ?? "—"})`)
              .join(" ou ");
            setPendingTechnicalChoice(candidates);
            addMessage({
              text: `Lequel ? ${which} ?`,
              isUser: false,
              status: "info",
            });
          }
        } catch (e) {
          const msg = e instanceof Error ? e.message : "Erreur";
          addMessage({ text: msg, isUser: false, status: "error" });
        } finally {
          setLoading(false);
        }
        return;
      }
      setLoading(true);
      try {
        const vehicles = await getVehiclesListForOrganization(organizationId);
        if (vehicles.length === 0) {
          addMessage({
            text: "Aucun véhicule dans la flotte.",
            isUser: false,
            status: "info",
          });
        } else {
          addMessage({
            text: "Pour quel véhicule ?",
            isUser: false,
            status: "info",
            payload: { type: "vehicle_buttons", vehicles },
          });
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Erreur";
        addMessage({ text: msg, isUser: false, status: "error" });
      } finally {
        setLoading(false);
      }
      return;
    }

    const driverNameFromText = extractDriverNameFromText(text);
    if (driverNameFromText) {
      setLoading(true);
      try {
        const candidates = await findDriversByName(organizationId, driverNameFromText);
        if (candidates.length === 0) {
          addMessage({
            text: `Aucun chauffeur trouvé pour « ${driverNameFromText} ». Vérifiez le nom ou réessayez.`,
            isUser: false,
            status: "error",
          });
        } else if (candidates.length === 1) {
          const ctx = candidates[0];
          const immat = ctx.vehicle.immatriculation ?? (ctx.vehicle as { plate_number?: string }).plate_number ?? "—";
          const name = `${ctx.driver.prenom ?? ""} ${ctx.driver.nom ?? ""}`.trim();
          setPendingDriverForNextPhoto(ctx);
          addMessage({
            text: `Prêt pour ${name} (véhicule ${immat}). Envoie la photo du relevé.`,
            isUser: false,
            status: "info",
          });
        } else {
          const which = candidates
            .map((c) => `${c.driver.prenom ?? ""} ${c.driver.nom ?? ""} (${c.vehicle.immatriculation ?? (c.vehicle as { plate_number?: string }).plate_number ?? "—"})`)
            .join(" ou ");
          setPendingDriverChoice(candidates);
          addMessage({
            text: `Lequel ? ${which} ?`,
            isUser: false,
            status: "info",
          });
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Erreur";
        addMessage({ text: msg, isUser: false, status: "error" });
      } finally {
        setLoading(false);
      }
      return;
    }

    const km = extractKmFromText(text);
    if (km !== null) {
      setLoading(true);
      try {
        const result = await reconcileKmAndSync(
          organizationId,
          userEmail,
          km,
          organizationName
        );
        if (result.success) {
          addMessage({
            text: `Kilométrage ${km.toLocaleString("fr-FR")} km enregistré pour ${result.vehicleImmat ?? "votre véhicule"}. Ligne ajoutée dans l’historique Google Sheet.`,
            isUser: false,
            status: "success",
          });
          toast.success("Relevé km enregistré et Sheet mis à jour");
        } else {
          addMessage({
            text: result.error ?? "Erreur lors de l’enregistrement.",
            isUser: false,
            status: "error",
          });
          toast.error(result.error);
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Erreur";
        addMessage({ text: msg, isUser: false, status: "error" });
        toast.error(msg);
      } finally {
        setLoading(false);
      }
      return;
    }

    addMessage({
      text: "Envoyez un kilométrage (ex: 125000 ou km 125 000) pour mettre à jour votre véhicule et l’historique Sheet.",
      isUser: false,
      status: "info",
    });
  };

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    if (fileInputRef.current) fileInputRef.current.value = "";

    addMessage({ text: "[Photo envoyée]", isUser: true });
    setLoading(true);
    setPendingOcr(null);

    try {
      const Tesseract = await import("tesseract.js");
      const { data } = await Tesseract.recognize(file, "fra+eng");
      const km = extractKmFromText(data.text);
      if (km !== null) {
        if (pendingDriverForNextPhoto) {
          const ctx = pendingDriverForNextPhoto;
          const immat = ctx.vehicle.immatriculation ?? (ctx.vehicle as { plate_number?: string }).plate_number ?? "—";
          const driverName = `${ctx.driver.prenom ?? ""} ${ctx.driver.nom ?? ""}`.trim();
          setPendingOcr({ km, vehicleImmat: immat, driverName, adminContext: ctx });
          setPendingDriverForNextPhoto(null);
          addMessage({
            text: `Kilométrage détecté : ${km.toLocaleString("fr-FR")} km. Mettre à jour le véhicule ${immat} (${driverName}) et l'historique Google Sheet ?`,
            isUser: false,
            status: "info",
          });
        } else {
          setPendingOcrNeedsDriver({ km });
          addMessage({
            text: "C'est pour quel chauffeur ?",
            isUser: false,
            status: "info",
          });
        }
      } else {
        addMessage({
          text: "Aucun kilométrage détecté sur la photo. Vous pouvez taper le km (ex: 125000).",
          isUser: false,
          status: "info",
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erreur analyse photo";
      addMessage({ text: msg, isUser: false, status: "error" });
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmOcr = async () => {
    if (!pendingOcr) return;
    const { km, adminContext } = pendingOcr;
    setLoading(true);
    setPendingOcr(null);
    try {
      const result = adminContext
        ? await reconcileKmAndSyncForDriver(adminContext, km, organizationId, organizationName)
        : await reconcileKmAndSync(organizationId, userEmail, km, organizationName);
      if (result.success) {
        const confirmMsg = result.driverName
          ? `Synchro Google Sheet et Supabase effectuée pour ${result.driverName} / véhicule ${result.vehicleImmat ?? "—"}.`
          : `Ticket enregistré : ${km.toLocaleString("fr-FR")} km pour ${result.vehicleImmat ?? "votre véhicule"}. Ligne ajoutée dans l'historique Google Sheet.`;
        addMessage({
          text: confirmMsg,
          isUser: false,
          status: "success",
        });
        toast.success(result.driverName ? "Synchro effectuée pour le chauffeur" : "Véhicule et Sheet mis à jour");
      } else {
        addMessage({
          text: result.error ?? "Erreur lors de la mise à jour.",
          isUser: false,
          status: "error",
        });
        toast.error(result.error);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erreur";
      addMessage({ text: msg, isUser: false, status: "error" });
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOcr = () => {
    setPendingOcr(null);
    addMessage({
      text: "Mise à jour annulée.",
      isUser: false,
      status: "info",
    });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setInput(v);
    const start = e.target.selectionStart ?? v.length;
    const lastAt = v.lastIndexOf("@", start);
    if (lastAt !== -1) {
      setShowMentionPopover(true);
      setMentionFilter(v.slice(lastAt + 1, start));
      setMentionStartIndex(lastAt);
      setSelectedMentionLabels([]);
    } else {
      setShowMentionPopover(false);
    }
  };

  const toggleMentionSelection = (label: string) => {
    setSelectedMentionLabels((prev) =>
      prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]
    );
  };

  const confirmMentions = () => {
    if (selectedMentionLabels.length === 0) {
      setShowMentionPopover(false);
      setMentionFilter("");
      setSelectedMentionLabels([]);
      inputRef.current?.focus();
      return;
    }
    const before = input.slice(0, mentionStartIndex);
    const after = input.slice(mentionStartIndex + 1 + mentionFilter.length);
    const inserted = selectedMentionLabels.map((l) => "@" + l).join(" ") + " ";
    const newValue = before + inserted + after;
    setInput(newValue);
    setShowMentionPopover(false);
    setMentionFilter("");
    setSelectedMentionLabels([]);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(newValue.length, newValue.length);
    });
  };

  const handleSelectVehicleForTechnical = async (vehicleId: string) => {
    setLoading(true);
    try {
      const data = await getVehicleTechnicalData(vehicleId);
      if (data) {
        const label = `${data.immatriculation ?? "—"} — ${data.marque ?? ""} ${data.modele ?? ""}`.trim();
        addMessage({
          text: `Fiche technique : ${label}`,
          isUser: false,
          status: "info",
          payload: { type: "technical_sheet", data },
        });
      } else {
        addMessage({
          text: "Véhicule introuvable.",
          isUser: false,
          status: "error",
        });
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Erreur";
      addMessage({ text: msg, isUser: false, status: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleEnsureFolder = async () => {
    if (!context) return;
    const immat = context.vehicle.immatriculation ?? (context.vehicle as { plate_number?: string }).plate_number;
    if (!immat) return;
    const res = await ensureDriveFolderByImmat(organizationName, immat);
    if (res) toast.success("Dossier Drive créé ou déjà existant");
    else toast.error("Impossible de créer le dossier Drive");
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <motion.div
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          transition={{ type: "spring", stiffness: 400, damping: 17 }}
        >
          <Button
            variant="outline"
            size="icon"
            className="relative h-10 w-10 rounded-full bg-gradient-to-br from-violet-500 to-cyan-500 hover:from-violet-600 hover:to-cyan-600 text-white border-0 shadow-lg"
          >
            <Bot className="h-5 w-5" />
          </Button>
        </motion.div>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="w-full sm:w-[480px] p-0 overflow-hidden bg-slate-900/95 backdrop-blur-xl border-slate-700"
      >
        <motion.div
          className="h-full flex flex-col"
          initial="closed"
          animate="open"
          exit="exit"
          variants={{ open: { transition: { staggerChildren: 0.04 } } }}
        >
          <SheetHeader className="px-5 pt-5 pb-3 border-b border-slate-700/80 shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <motion.div
                  className="h-11 w-11 rounded-xl bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center shadow-lg"
                  animate={{ rotate: [0, 2, -2, 0] }}
                  transition={{ duration: 4, repeat: Infinity, repeatDelay: 3 }}
                >
                  <Bot className="h-6 w-6 text-white" />
                </motion.div>
                <div>
                  <SheetTitle className="text-white text-lg font-bold">
                    Agent Flotte
                  </SheetTitle>
                  <SheetDescription className="text-slate-400 text-xs">
                    Réconciliation auto · Fiche technique · Drive · Sheet
                  </SheetDescription>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setOpen(false)}
                className="text-slate-400 hover:text-white hover:bg-slate-700 rounded-full"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            {context && (
              <motion.div
                className="mt-3 flex items-center gap-2 rounded-lg bg-slate-800/80 px-3 py-2 text-xs text-slate-300"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <User className="h-3.5 w-3.5" />
                <span>
                  {context.driver.prenom} {context.driver.nom}
                </span>
                <Car className="h-3.5 w-3.5 ml-1" />
                <span>{context.vehicle.immatriculation ?? (context.vehicle as { plate_number?: string }).plate_number ?? "—"}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 ml-auto text-slate-500 hover:text-violet-400"
                  onClick={handleEnsureFolder}
                  title="Créer dossier Drive par immatriculation"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                </Button>
              </motion.div>
            )}
          </SheetHeader>

          <ScrollArea className="flex-1 px-4 py-3">
            <div className="space-y-3 pb-4" ref={scrollRef}>
              <AnimatePresence mode="popLayout">
                {messages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    className={`flex ${msg.isUser ? "justify-end" : "justify-start"}`}
                    variants={msg.isUser ? MOTION_VARIANTS.messageUser : MOTION_VARIANTS.messageBot}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  >
                    <motion.div
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                        msg.isUser
                          ? "bg-violet-600 text-white rounded-br-md"
                          : msg.status === "error"
                          ? "bg-red-900/40 text-red-200 border border-red-800/50"
                          : msg.status === "success"
                          ? "bg-emerald-900/40 text-emerald-200 border border-emerald-800/50"
                          : "bg-slate-800/90 text-slate-200 border border-slate-700/80 rounded-bl-md"
                      }`}
                      whileHover={{ scale: 1.01 }}
                      transition={{ type: "spring", stiffness: 400, damping: 25 }}
                    >
                      <div className="space-y-2">
                        <span>{msg.text}</span>
                        {msg.payload?.type === "technical_sheet" && (
                          <TechnicalSheetCard
                            data={msg.payload.data}
                            driverName={msg.payload.driverName}
                            onCopy={() => toast.success("Fiche copiée pour WhatsApp")}
                          />
                        )}
                        {msg.payload?.type === "vehicle_buttons" && (
                          <div className="mt-2 flex flex-wrap gap-2">
                            {msg.payload.vehicles.map((v) => (
                              <Button
                                key={v.id}
                                type="button"
                                size="sm"
                                variant="outline"
                                className="text-xs border-slate-600 text-slate-200 hover:bg-slate-700 hover:text-white"
                                onClick={() => handleSelectVehicleForTechnical(v.id)}
                              >
                                {v.immatriculation}
                                {(v.marque || v.modele) && ` · ${[v.marque, v.modele].filter(Boolean).join(" ")}`}
                              </Button>
                            ))}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {loading && (
                <motion.div
                  className="flex justify-start"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <div className="rounded-2xl rounded-bl-md bg-slate-800/90 border border-slate-700/80 px-4 py-2.5 flex items-center gap-2 text-slate-400 text-sm">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Enregistrement…
                  </div>
                </motion.div>
              )}
            </div>
          </ScrollArea>

          <div className="p-4 border-t border-slate-700/80 shrink-0 space-y-2">
            {pendingOcr && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl bg-violet-900/30 border border-violet-700/50 p-3 space-y-3"
              >
                <p className="text-sm text-slate-200">
                  Kilométrage détecté : <strong>{pendingOcr.km.toLocaleString("fr-FR")} km</strong>. Mettre à jour le véhicule <strong>{pendingOcr.vehicleImmat}</strong>
                  {pendingOcr.driverName ? ` (${pendingOcr.driverName})` : ""} et l'historique Google Sheet ?
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    className="flex-1 bg-violet-600 hover:bg-violet-700 text-white"
                    onClick={handleConfirmOcr}
                    disabled={loading}
                  >
                    Mettre à jour
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="border-slate-600 text-slate-300 hover:bg-slate-700"
                    onClick={handleCancelOcr}
                    disabled={loading}
                  >
                    Annuler
                  </Button>
                </div>
              </motion.div>
            )}
            <div className="flex gap-2">
              <Input
                ref={inputRef}
                value={input}
                onChange={handleInputChange}
                onKeyDown={(e) => {
                  if (e.key === "Escape" && showMentionPopover) {
                    setShowMentionPopover(false);
                    e.preventDefault();
                    return;
                  }
                  if (e.key === "Enter" && !e.shiftKey) {
                    if (showMentionPopover) {
                      e.preventDefault();
                      confirmMentions();
                      return;
                    }
                    handleSend();
                  }
                }}
                placeholder="Km, photo, ou @ pour mentionner un véhicule/chauffeur…"
                className="flex-1 rounded-xl bg-slate-800/80 border-slate-700 text-white placeholder:text-slate-500 focus-visible:ring-violet-500"
                disabled={loading}
              />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePhoto}
              />
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="rounded-xl border-slate-600 text-slate-400 hover:bg-slate-700 hover:text-white"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={loading}
                >
                  <ImagePlus className="h-5 w-5" />
                </Button>
              </motion.div>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button
                  type="button"
                  onClick={handleSend}
                  disabled={loading}
                  className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white px-4"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </motion.div>
            </div>
            <p className="text-[10px] text-slate-500 px-1">
              Envoyez un km ou une photo → mise à jour véhicule ; question technique (huile, pneus) → fiche véhicule et l’historique Sheet.
            </p>
          </div>

          <AnimatePresence>
            {showMentionPopover && (
              <motion.div
                className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                onClick={(e) => {
                  if (e.target === e.currentTarget) setShowMentionPopover(false);
                }}
              >
                <motion.div
                  ref={mentionPopoverRef}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-sm rounded-xl border border-slate-600/80 bg-slate-800/95 backdrop-blur-md shadow-xl overflow-hidden"
                >
                  <div className="flex border-b border-slate-600/80">
                    <button
                      type="button"
                      onClick={() => setMentionTab("vehicles")}
                      className={`flex-1 px-3 py-2 text-xs font-medium transition-colors ${mentionTab === "vehicles" ? "bg-violet-600/30 text-violet-200 border-b-2 border-violet-500" : "text-slate-400 hover:text-slate-200 hover:bg-slate-700/50"}`}
                    >
                      Véhicules
                    </button>
                    <button
                      type="button"
                      onClick={() => setMentionTab("drivers")}
                      className={`flex-1 px-3 py-2 text-xs font-medium transition-colors ${mentionTab === "drivers" ? "bg-violet-600/30 text-violet-200 border-b-2 border-violet-500" : "text-slate-400 hover:text-slate-200 hover:bg-slate-700/50"}`}
                    >
                      Chauffeurs
                    </button>
                  </div>
                  <div className="max-h-[220px] overflow-y-auto p-1">
                    {mentionTab === "vehicles" &&
                      vehiclesForMention
                        .filter((v) => v.immatriculation.toLowerCase().includes(mentionFilter.toLowerCase()))
                        .map((v) => {
                          const selected = selectedMentionLabels.includes(v.immatriculation);
                          return (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => toggleMentionSelection(v.immatriculation)}
                              className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center gap-2 ${selected ? "bg-violet-600/50 text-white" : "text-slate-200 hover:bg-violet-600/30 hover:text-white"}`}
                            >
                              {selected ? (
                                <CheckSquare className="h-4 w-4 text-violet-200 shrink-0" />
                              ) : (
                                <Square className="h-4 w-4 text-slate-500 shrink-0" />
                              )}
                              <Car className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                              <span className="font-mono">{v.immatriculation}</span>
                              {(v.marque || v.modele) && (
                                <span className="text-slate-500 text-xs truncate">
                                  {[v.marque, v.modele].filter(Boolean).join(" ")}
                                </span>
                              )}
                            </button>
                          );
                        })}
                    {mentionTab === "drivers" &&
                      driversForMention
                        .filter((d) => {
                          const full = `${d.prenom ?? ""} ${d.nom ?? ""}`.trim().toLowerCase();
                          return full.includes(mentionFilter.toLowerCase());
                        })
                        .map((d) => {
                          const label = `${d.prenom ?? ""} ${d.nom ?? ""}`.trim();
                          const selected = selectedMentionLabels.includes(label);
                          return (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() => toggleMentionSelection(label)}
                              className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center gap-2 ${selected ? "bg-violet-600/50 text-white" : "text-slate-200 hover:bg-violet-600/30 hover:text-white"}`}
                            >
                              {selected ? (
                                <CheckSquare className="h-4 w-4 text-violet-200 shrink-0" />
                              ) : (
                                <Square className="h-4 w-4 text-slate-500 shrink-0" />
                              )}
                              <User className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                              <span>{label}</span>
                            </button>
                          );
                        })}
                    {mentionTab === "vehicles" && vehiclesForMention.filter((v) => v.immatriculation.toLowerCase().includes(mentionFilter.toLowerCase())).length === 0 && (
                      <p className="px-3 py-4 text-xs text-slate-500">Aucun véhicule</p>
                    )}
                    {mentionTab === "drivers" && driversForMention.filter((d) => `${d.prenom ?? ""} ${d.nom ?? ""}`.trim().toLowerCase().includes(mentionFilter.toLowerCase())).length === 0 && (
                      <p className="px-3 py-4 text-xs text-slate-500">Aucun chauffeur</p>
                    )}
                  </div>
                  <div className="border-t border-slate-600/80 px-3 py-2 flex items-center justify-between gap-2 bg-slate-800/80">
                    <span className="text-xs text-slate-400">
                      {selectedMentionLabels.length > 0
                        ? `${selectedMentionLabels.length} sélectionné(s)`
                        : "Cliquez pour sélectionner plusieurs"}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      className="shrink-0 bg-violet-600 hover:bg-violet-700 text-white text-xs"
                      onClick={confirmMentions}
                      disabled={selectedMentionLabels.length === 0}
                    >
                      <Check className="h-3.5 w-3.5 mr-1" />
                      Confirmer et continuer
                    </Button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </SheetContent>
    </Sheet>
  );
}
