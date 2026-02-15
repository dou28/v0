import { useState, useRef, useEffect } from "react";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { ThemeToggle } from "./ThemeToggle";
import * as Portal from "@radix-ui/react-portal";
import { useNavigation } from "../contexts/NavigationContext";
import { useEditMode } from "../contexts/EditModeContext";
import {
  Bell,
  User,
  Edit3,
  Users,
  Settings,
  Building2,
  LogOut,
  History,
  Shield,
  Wifi,
  Sparkles,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface UserMenuProps {
  onChangeCompany?: () => void;
  onLogout?: () => void;
  userName?: string;
  userEmail?: string;
  notificationCount?: number;
  userRole?: "admin" | "manager" | "user";
  // Ces props sont maintenant optionnelles car le contexte est utilisé
  onMyAccount?: () => void;
  onEditMode?: () => void;
  onUserManagement?: () => void;
  onSettings?: () => void;
  onHistory?: () => void;
  onAccess?: () => void;
  onOnlineUsers?: () => void;
}

export function UserMenu({
  onChangeCompany,
  onLogout,
  userName = "Duncan Cordier",
  userEmail = "duncan.cordier1@gmail.com",
  notificationCount = 3,
  userRole = "user",
  // Fallback sur les props si le contexte n'est pas disponible
  onMyAccount,
  onEditMode,
  onUserManagement,
  onSettings,
  onHistory,
  onAccess,
  onOnlineUsers,
}: UserMenuProps) {
  // Utiliser le contexte de navigation
  const { setCurrentView } = useNavigation();
  const { isEditMode } = useEditMode();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, right: 0, left: 'auto' as string | number });

  // Calculer la position Safe Zone
  useEffect(() => {
    if (isMenuOpen && buttonRef.current) {
      const buttonRect = buttonRef.current.getBoundingClientRect();
      const windowWidth = window.innerWidth;
      const windowHeight = window.innerHeight;

      const SAFE_ZONE = 80;
      const menuWidth = 320;

      let top = buttonRect.bottom + 12; // Un peu plus d'espace
      let right = windowWidth - buttonRect.right;
      let left: string | number = 'auto';

      if (buttonRect.right > windowWidth - SAFE_ZONE) {
        right = 20; // Marge fixe si trop près du bord
      }

      if (top + 450 > windowHeight) {
        top = buttonRect.top - 460;
      }

      if (windowWidth - right - menuWidth < 0) {
        right = 20;
        left = 'auto';
      }

      setMenuPosition({ top, right, left });
    }
  }, [isMenuOpen]);

  // Fermer le menu si on clique en dehors
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // On ignore les clics dans le portail (menuRef) et sur le bouton déclencheur
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        setIsMenuOpen(false);
      }
    };

    if (isMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isMenuOpen]);



  const menuItems = [
    {
      icon: User,
      label: "Mon compte",
      onClick: () => { 
        (onMyAccount || (() => setCurrentView('my-account')))(); 
        setIsMenuOpen(false); 
      },
    },
    {
      icon: Edit3,
      label: "Mode édition",
      onClick: () => { 
        (onEditMode || (() => setCurrentView('edit-mode')))(); 
        setIsMenuOpen(false); 
      },
      badge: isEditMode ? "✓" : undefined,
    },
    ...(userRole === "admin" ? [
      {
        icon: Users,
        label: "Gestion utilisateurs",
        onClick: () => { 
          (onUserManagement || (() => setCurrentView('user-management')))(); 
          setIsMenuOpen(false); 
        },

        isAdmin: true,
      },
      {
        icon: History,
        label: "Historique",
        onClick: () => { 
          (onHistory || (() => setCurrentView('history')))(); 
          setIsMenuOpen(false); 
        },
        isAdmin: true,
      },
      {
        icon: Shield,
        label: "Gérer les accès",
        onClick: () => { 
          (onAccess || (() => setCurrentView('access')))(); 
          setIsMenuOpen(false); 
        },
        isAdmin: true,
      },
    ] : []),
    {
      icon: Settings,
      label: "Paramètres",
      onClick: () => { 
        (onSettings || (() => setCurrentView('settings')))(); 
        setIsMenuOpen(false); 
      },
    },
    {
      icon: Building2,
      label: "Changer d'entreprise",
      onClick: () => { 
        onChangeCompany?.(); 
        setIsMenuOpen(false); 
      },
    },
    ...(userRole === "admin" ? [
      {
        icon: Wifi,
        label: "Utilisateurs en ligne",
        onClick: () => { 
          (onOnlineUsers || (() => setCurrentView('online-users')))(); 
          setIsMenuOpen(false); 
        },

isAdmin: true,

},

] : []),

] as MenuItem[];



return (

<div className="flex items-center gap-3 relative z-50">

{/* Theme Toggle */}

<ThemeToggle />



{/* User Avatar Button */}

<Button

ref={buttonRef}

variant="ghost"

className={`rounded-full pl-2 pr-4 py-6 hover:bg-accent/50 transition-all flex items-center gap-3 border border-transparent ${isMenuOpen ? 'bg-accent/50 border-border/50' : ''}`}

onClick={() => setIsMenuOpen(!isMenuOpen)}

aria-label={`Menu utilisateur - ${userName}`}

>

<div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border-2 border-white/10 bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 p-0.5 shadow-lg">

<div className="flex h-full w-full items-center justify-center rounded-full bg-white/10 font-bold text-white text-sm">

{userName

.split(" ")

.map((n) => n[0])

.join("")

.toUpperCase()}

</div>

{/* Le petit point vert en ligne */}

<div className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-slate-900 bg-green-500" />

</div>

<div className="hidden md:flex flex-col items-start text-left">

<span className="text-sm font-semibold leading-none">{userName}</span>

<span className="text-[10px] text-muted-foreground mt-1 font-medium bg-primary/10 text-primary px-1.5 py-0.5 rounded-md uppercase tracking-wider">

{userRole}

</span>

</div>

</Button>



{/* Portal Menu */}

<Portal.Root>

<AnimatePresence>

{isMenuOpen && (

<>

{/* Overlay sombre pour bloquer les interactions */}

<motion.div

initial={{ opacity: 0 }}

animate={{ opacity: 1 }}

exit={{ opacity: 0 }}

className="fixed inset-0 z-[999998] bg-transparent"

style={{ pointerEvents: 'auto' }}

onClick={() => setIsMenuOpen(false)}

/>

{/* Menu */}

<motion.div

ref={menuRef}

initial={{ opacity: 0, y: -8, scale: 0.96, filter: "blur(4px)" }}

animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}

exit={{ opacity: 0, y: -8, scale: 0.96, filter: "blur(4px)" }}

transition={{ type: "spring", stiffness: 400, damping: 25 }}

className="fixed z-[999999] pointer-events-auto" // Z-INDEX TRÈS ÉLEVÉ + pointer-events

style={{

top: menuPosition.top,

right: menuPosition.right !== 'auto' ? menuPosition.right : undefined,

left: menuPosition.left !== 'auto' ? menuPosition.left : undefined,

pointerEvents: 'auto',

zIndex: 999999,

}}

onClick={(e) => e.stopPropagation()}

>

<div className="w-80 overflow-hidden rounded-2xl border border-white/10 bg-white/10 p-2 text-slate-200 shadow-2xl ring-1 ring-black/5 dark:bg-white/10">{/* FOND OPAQUE */}


{/* Header avec effet Glare */}

<div className="relative mb-2 overflow-hidden rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 p-4 border border-white/5">

<div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/5 blur-2xl" />


<div className="relative z-10 flex items-center gap-3">

<div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center text-white font-bold shadow-inner">

{userName.charAt(0)}

</div>

<div className="flex-1 overflow-hidden">

<p className="truncate font-semibold text-white">{userName}</p>

<p className="truncate text-xs text-slate-400">{userEmail}</p>

</div>

</div>

<div className="mt-3 flex items-center gap-2">

<Badge variant="outline" className="border-green-500/30 bg-green-500/10 text-green-400 text-[10px] px-2 h-5">

<span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-green-400 animate-pulse" />

En ligne

</Badge>

<Badge variant="outline" className="border-white/10 bg-white/5 text-slate-300 text-[10px] px-2 h-5">

<Sparkles className="mr-1 h-3 w-3 text-yellow-400" />

Pro

</Badge>

</div>

</div>



{/* Items List */}

<div className="max-h-[60vh] overflow-y-auto space-y-1 py-1 custom-scrollbar pr-1">

{menuItems.map((item, index) => (

<button

key={index}

onClick={(e) => {

console.log("🔵 Menu item clicked:", item.label);

e.stopPropagation();

e.preventDefault();

item.onClick();

}}

style={{ cursor: 'pointer', pointerEvents: 'auto', position: 'relative', zIndex: 10 }}

className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200

${item.isDanger

? "text-red-400 hover:bg-red-500/10 hover:text-red-300"

: "text-slate-300 hover:bg-white/10 hover:text-white"

}

`}

>

<item.icon className={`h-4 w-4 transition-transform group-hover:scale-110 ${item.isDanger ? "opacity-100" : "opacity-70 group-hover:opacity-100"}`} />

<span className="flex-1 text-left">{item.label}</span>

{item.isAdmin && (

<span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] text-indigo-300 border border-indigo-500/30">

Admin

</span>

)}

</button>

))}



{/* Separator & Logout */}

<div className="my-2 h-px bg-white/10 mx-2" />


<button

onClick={(e) => {

e.stopPropagation();

e.preventDefault();

onLogout?.();

setIsMenuOpen(false);

}}

style={{ cursor: 'pointer', pointerEvents: 'auto', position: 'relative', zIndex: 10 }}

className="group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-400 transition-all hover:bg-red-500/10 hover:text-red-300"

>

<LogOut className="h-4 w-4 transition-transform group-hover:-translate-x-1" />

Déconnexion

</button>

</div>

</div>

</motion.div>

</>

)}

</AnimatePresence>

</Portal.Root>

</div>

);

}

