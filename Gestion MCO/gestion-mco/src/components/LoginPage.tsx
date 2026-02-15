import { useState, useEffect } from "react"; 
import { motion, AnimatePresence } from "motion/react"; 
import { Input } from "./ui/input"; 
import { Checkbox } from "./ui/checkbox";
import { Loader2, AlertCircle, User, Lock, Trash2 } from "lucide-react"; 
import { Card3D } from "./Card3D"; 
import { VortexBackground } from "./VortexBackground";
import { clearSiteData } from "../utils/cache";
import { toast } from "sonner";
// Version injectée au build (vite.config) = une seule source de vérité avec version.json
const APP_VERSION = typeof import.meta.env.VITE_APP_VERSION === "string" ? import.meta.env.VITE_APP_VERSION : "0.1.0"; 

const STORAGE_EMAIL = "login_remember_email";
const STORAGE_PASSWORD = "login_remember_password";
const STORAGE_REMEMBER = "login_remember_checked";

interface LoginPageProps { 
  onLogin: (email: string, password: string) => void; 
  onForgotPassword: () => void; 
} 

export function LoginPage({ onLogin, onForgotPassword }: LoginPageProps) { 
  const [email, setEmail] = useState(""); 
  const [password, setPassword] = useState(""); 
  const [isLoading, setIsLoading] = useState(false); 
  const [error, setError] = useState<string | null>(null); 
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [clearingCache, setClearingCache] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_REMEMBER);
      if (stored !== "1") return;
      const e = localStorage.getItem(STORAGE_EMAIL);
      const p = localStorage.getItem(STORAGE_PASSWORD);
      if (e) setEmail(e);
      if (p) setPassword(p);
      setRememberMe(true);
    } catch {
      /* ignore */
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => { 
    e.preventDefault(); 
    setIsLoading(true); 
    setError(null); 

    if (!email || !password) { 
      setError("Champs requis"); 
      setIsLoading(false); 
      return; 
    } 

    try { 
      await onLogin(email, password);
      try {
        if (rememberMe) {
          localStorage.setItem(STORAGE_EMAIL, email);
          localStorage.setItem(STORAGE_PASSWORD, password);
          localStorage.setItem(STORAGE_REMEMBER, "1");
        } else {
          localStorage.removeItem(STORAGE_EMAIL);
          localStorage.removeItem(STORAGE_PASSWORD);
          localStorage.removeItem(STORAGE_REMEMBER);
        }
      } catch {
        /* ignore */
      }
    } catch (err) { 
      setError("Accès refusé"); 
    } finally { 
      setIsLoading(false); 
    } 
  }; 

  const handleClearCache = async () => {
    if (clearingCache) return;
    setClearingCache(true);
    toast.info('Vidage des données du site…');
    try {
      await clearSiteData();
      // Rechargement complet vers la racine avec cache-bust
      window.location.replace(window.location.origin + '/?cleared=' + Date.now());
    } catch (e) {
      setClearingCache(false);
      toast.error('Erreur lors du vidage');
      window.location.replace(window.location.origin + '/');
    }
  };

  // Polygon shape definition 
  const polygonClipPath = "polygon(5% 0%, 95% 5%, 100% 85%, 50% 100%, 0% 90%)"; 

  // Détecter Android pour ajuster le layout
  const isAndroid = typeof window !== 'undefined' && (
    (window as any).Capacitor?.getPlatform() === 'android' ||
    /android/i.test(navigator.userAgent)
  );

  return (
    <div
      className={`flex items-center justify-center relative overflow-x-hidden font-sans text-white ${isAndroid ? '' : 'overflow-hidden'}`}
      style={{ 
        position: isAndroid ? 'relative' : 'fixed',
        top: isAndroid ? 'auto' : 0,
        left: isAndroid ? 'auto' : 0,
        width: '100%',
        height: isAndroid ? 'auto' : '100vh',
        minHeight: isAndroid ? '100vh' : '100vh',
        margin: 0,
        padding: 0,
        overflowX: 'hidden',
        overflowY: isAndroid ? 'visible' : 'hidden',
        WebkitOverflowScrolling: 'touch',
        touchAction: 'pan-y',
        background: 'linear-gradient(135deg, #1a0b2e 0%, #4c1d95 15%, #312e81 30%, #1e3a8a 50%, #164e63 75%, #0c4a6e 100%)'
      }}
    >
      <VortexBackground />
      
      {/* Version badge - STATIQUE (sans animations) */}
      <div className="fixed top-4 left-4 z-50">
        <div className="relative bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 border-2 rounded-2xl px-6 py-3 shadow-2xl"
          style={{
            backgroundImage: 'linear-gradient(135deg, rgba(30, 27, 75, 0.95) 0%, rgba(15, 23, 42, 0.95) 50%, rgba(30, 27, 75, 0.95) 100%)',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6), inset 0 1px 2px rgba(255, 255, 255, 0.1), 0 0 30px rgba(6, 182, 212, 0.3)',
            borderImage: 'linear-gradient(135deg, #06b6d4, #8b5cf6, #ec4899) 1'
          }}
        >
          <div className="flex items-center gap-4">
            {/* Indicator statique */}
            <div className="w-4 h-4 rounded-full bg-gradient-to-r from-green-400 to-cyan-500"
              style={{
                boxShadow: '0 0 20px rgba(6, 182, 212, 0.8), 0 0 40px rgba(6, 182, 212, 0.4)'
              }}
            />
            
            {/* Version text statique */}
            <div className="flex flex-col">
              <span
                className="text-[10px] font-bold uppercase tracking-[0.2em]"
                style={{
                  background: 'linear-gradient(90deg, #06b6d4, #8b5cf6, #ec4899)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  textShadow: '0 2px 10px rgba(6, 182, 212, 0.5)'
                }}
              >
                Version
              </span>
              
              <span
                className="text-2xl font-black tracking-tight leading-none"
                style={{
                  background: 'linear-gradient(135deg, #06b6d4 0%, #8b5cf6 50%, #ec4899 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  filter: 'drop-shadow(0 2px 4px rgba(0, 0, 0, 0.5))',
                  textShadow: '0 0 20px rgba(6, 182, 212, 0.8), 0 0 40px rgba(139, 92, 246, 0.6), 0 0 60px rgba(236, 72, 153, 0.4)'
                }}
              >
                {APP_VERSION}
              </span>
            </div>
          </div>
          
          {/* Depth effect statique */}
          <div className="absolute -bottom-1 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent rounded-full blur-sm" />
        </div>
      </div>

      {/* Bouton Vider le cache - en haut à droite */}
      <div className="fixed top-4 right-4 z-50">
        <button
          type="button"
          onClick={handleClearCache}
          disabled={clearingCache}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-cyan-500/50 bg-slate-900/90 backdrop-blur-sm text-cyan-300 hover:bg-cyan-500/20 hover:border-cyan-400 transition-colors shadow-lg text-sm font-medium disabled:opacity-70 disabled:cursor-not-allowed"
        >
          <Trash2 className="h-4 w-4" />
          {clearingCache ? 'Vidage…' : 'Vider le cache'}
        </button>
      </div>

      <div className="w-full max-w-lg px-4 relative z-10 flex flex-col items-center justify-center min-h-0 flex-1 py-4">
        <Card3D intensity="medium" floatingEffect> 
          {/* Main Polygon Container */} 
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, type: "spring", bounce: 0.3 }}
            className="relative"
            style={{ filter: "drop-shadow(0 0 50px rgba(6, 182, 212, 0.6)) drop-shadow(0 0 80px rgba(6, 182, 212, 0.3))" }}
          >
            {/* Gradient Border Layer */}
            <div
              className="p-[3px] min-h-0"
              style={{
                clipPath: polygonClipPath,
                background: 'linear-gradient(to bottom, #22d3ee, #06b6d4, #22d3ee)'
              }}
            >
              {/* Inner Content Layer */}
              <div
                className="backdrop-blur-xl h-full w-full relative overflow-hidden min-h-0"
                style={{
                  clipPath: polygonClipPath,
                  background: 'rgba(0, 0, 0, 0.8)'
                }}
              >
                {/* Background effects inside the card */}
                <div
                  className="absolute inset-0"
                  style={{
                    background: 'linear-gradient(to bottom, rgba(88, 28, 135, 0.2), rgba(6, 182, 212, 0.2))'
                  }}
                /> 
                
                {/* Content */} 
                <div className="p-6 pt-6 pb-8 flex flex-col items-center justify-center text-center relative z-10"> 
                  
                  {/* Header Text */} 
                  <motion.div 
                    initial={{ y: -20, opacity: 0 }} 
                    animate={{ y: 0, opacity: 1 }} 
                    transition={{ delay: 0.3 }} 
                    className="mb-3" 
                  > 
                    <h2 className="text-cyan-400 text-xs font-bold tracking-[0.3em] uppercase mb-1 drop-shadow-md"> 
                      Accès Protocole Alpha 
                    </h2> 
                    <h1
                      className="text-3xl md:text-4xl font-black italic tracking-tighter drop-shadow-[0_2px_10px_rgba(6,182,212,0.5)]"
                      style={{
                        background: 'linear-gradient(to bottom, #ffffff, #a5f3fc)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        backgroundClip: 'text'
                      }}
                    >
                      BIENVENUE
                    </h1> 
                  </motion.div> 

                  {/* Icône taxi — redescendue, animation flottante comme la carte */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, ease: "easeOut" }}
                    className="mb-4 flex justify-center floating-animation"
                  >
                    <img
                      src="/icone-appli-gestion.png"
                      alt="Gestion flotte"
                      className="h-20 w-auto max-w-[200px] object-contain drop-shadow-[0_0_30px_rgba(139,92,246,0.4)]"
                      style={{ imageRendering: "auto" }}
                    />
                  </motion.div>

                  <form onSubmit={handleLogin} className="w-full max-w-xs space-y-4"> 
                    <AnimatePresence> 
                      {error && ( 
                        <motion.div 
                          initial={{ opacity: 0, height: 0 }} 
                          animate={{ opacity: 1, height: "auto" }} 
                          exit={{ opacity: 0, height: 0 }} 
                          className="text-red-300 text-sm bg-red-900/30 border border-red-500/30 rounded px-2 py-1" 
                        > 
                          <div className="flex items-center justify-center gap-2"> 
                            <AlertCircle className="h-3 w-3" /> 
                            <span>{error}</span> 
                          </div> 
                        </motion.div> 
                      )} 
                    </AnimatePresence> 

                    <motion.div 
                      className="space-y-4" 
                      initial={{ opacity: 0 }} 
                      animate={{ opacity: 1 }} 
                      transition={{ delay: 0.5 }} 
                    > 
                      <div className="relative group">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-cyan-200/50 group-focus-within:text-cyan-400 transition-colors" />
                        <Input
                          type="email"
                          placeholder="Identifiant"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="bg-white/5 border-white/10 text-center text-white placeholder:text-white/20 focus:bg-white/10 focus:border-cyan-400/50 focus:ring-0 rounded-lg h-12 pl-10 pr-4 transition-all"
                        />
                      </div>

                      <div className="relative group">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-cyan-200/50 group-focus-within:text-cyan-400 transition-colors" />
                        <Input
                          type="password"
                          placeholder="Mot de passe"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="bg-white/5 border-white/10 text-center text-white placeholder:text-white/20 focus:bg-white/10 focus:border-cyan-400/50 focus:ring-0 rounded-lg h-12 pl-10 pr-4 transition-all"
                        />
                      </div> 
                    </motion.div> 

                    <motion.div 
                      initial={{ y: 10, opacity: 0 }} 
                      animate={{ y: 0, opacity: 1 }} 
                      transition={{ delay: 0.6 }} 
                      className="flex items-center justify-center gap-2"
                    >
                      <Checkbox
                        id="remember-me"
                        checked={rememberMe}
                        onCheckedChange={(v) => setRememberMe(v === true)}
                        className="border-white/30 data-[state=checked]:bg-cyan-500/80 data-[state=checked]:border-cyan-400"
                      />
                      <label
                        htmlFor="remember-me"
                        className="text-sm text-white/70 hover:text-white/90 cursor-pointer select-none"
                      >
                        Mémoriser l'identifiant et le mot de passe
                      </label>
                    </motion.div>

                    <motion.div 
                      initial={{ y: 20, opacity: 0 }} 
                      animate={{ y: 0, opacity: 1 }} 
                      transition={{ delay: 0.7 }} 
                    > 
                      <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full relative group cursor-pointer overflow-hidden rounded-full p-[1px]"
                      >
                         <span className="absolute inset-[-1000%] animate-[spin_2s_linear_infinite]" style={{ background: 'conic-gradient(from 90deg at 50% 50%, #06b6d4 0%, #a855f7 50%, #06b6d4 100%)' }} />
                         <span className="inline-flex h-full w-full items-center justify-center rounded-full px-8 py-3 text-sm font-bold uppercase tracking-widest text-white backdrop-blur-3xl transition-all group-hover:bg-opacity-90 group-hover:scale-[1.02]" style={{ background: 'linear-gradient(to right, #06b6d4, #2563eb)' }}>
                            {isLoading ? (
                              <Loader2 className="h-5 w-5 animate-spin" />
                            ) : (
                              "ENTRER DANS LE FLUX"
                            )}
                         </span>
                      </button> 
                    </motion.div> 

                    <div className="pt-2">
                        <a
                          href="mailto:duncan.cordier1@gmail.com?subject=Demande%20de%20r%C3%A9initialisation%20de%20code%20-%20Gestion%20MCO"
                          className="text-[10px] uppercase tracking-widest text-cyan-300/50 hover:text-cyan-300 transition-colors inline-block cursor-pointer"
                        >
                          Code d'accès oublié ?
                        </a>
                    </div> 
                  </form> 
                </div> 
              </div> 
            </div> 
          </motion.div> 
        </Card3D> 
      </div> 
    </div> 
  ); 
}