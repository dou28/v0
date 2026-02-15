import { useState, useEffect } from 'react';
import { CheckCircle2, AlertCircle, XCircle, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { projectId } from '../utils/supabase/info';
import { formatDateTimeFr } from '@/utils/formatters';

interface HealthStatus {
  session: boolean;
  token: boolean;
  server: boolean;
  timestamp: string;
}

export function SystemHealthIndicator() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);

  const checkHealth = async () => {
    setLoading(true);
    const newHealth: HealthStatus = {
      session: false,
      token: false,
      server: false,
      timestamp: new Date().toISOString(),
    };

    // 1. Vérifier la session
    try {
      const { data: { session } } = await supabase.auth.getSession();
      newHealth.session = !!session;
      newHealth.token = !!session?.access_token;
    } catch (e) {
      console.error('Health check - session error:', e);
    }

    // 2. Vérifier le serveur (DB connection)
    try {
      const { error } = await supabase.from('profiles').select('count', { count: 'exact', head: true });
      newHealth.server = !error;
    } catch (e) {
      console.error('Health check - server error:', e);
      newHealth.server = false;
    }

    setHealth(newHealth);
    setLoading(false);
  };

  useEffect(() => {
    checkHealth();
    
    // Vérifier toutes les 30 secondes
    const interval = setInterval(checkHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading && !health) {
    return (
      <div className="fixed bottom-4 right-4 bg-background/80 backdrop-blur-sm border rounded-lg p-3 shadow-lg">
        <div className="flex items-center gap-2">
          <Loader2 className="size-4 animate-spin text-muted-foreground" />
          <span className="text-sm text-muted-foreground">Vérification...</span>
        </div>
      </div>
    );
  }

  if (!health) return null;

  const allGood = health.session && health.token && health.server;
  const hasIssue = !health.session || !health.token || !health.server;

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <button
        onClick={() => setExpanded(!expanded)}
        className={`
          bg-background/80 backdrop-blur-sm border rounded-lg p-3 shadow-lg
          hover:bg-background/90 transition-all cursor-pointer
          ${allGood ? 'border-green-500/20' : 'border-yellow-500/20'}
        `}
      >
        <div className="flex items-center gap-2">
          {allGood ? (
            <CheckCircle2 className="size-5 text-green-500" />
          ) : hasIssue ? (
            <AlertCircle className="size-5 text-yellow-500 animate-pulse" />
          ) : (
            <XCircle className="size-5 text-red-500" />
          )}
          <span className="text-sm font-medium">
            {allGood ? 'Système OK' : 'Problème détecté'}
          </span>
        </div>

        {expanded && (
          <div className="mt-3 pt-3 border-t space-y-2" onClick={(e) => e.stopPropagation()}>
            <HealthItem
              label="Session"
              status={health.session}
              description="Utilisateur connecté"
            />
            <HealthItem
              label="Token JWT"
              status={health.token}
              description="Token d'authentification"
            />
            <HealthItem
              label="Serveur"
              status={health.server}
              description="Backend accessible"
            />
            
            <div className="mt-3 pt-3 border-t">
              <button
                onClick={() => {
                  console.log('🔍 Running system check...');
                  if (typeof (window as any).systemCheck === 'function') {
                    (window as any).systemCheck();
                  }
                  setExpanded(false);
                }}
                className="w-full text-xs bg-primary/10 hover:bg-primary/20 text-primary px-3 py-2 rounded transition-colors"
              >
                Diagnostic Complet
              </button>
              
              {hasIssue && (
                <button
                  onClick={() => {
                    console.log('🔧 Running repair...');
                    if (typeof (window as any).repairSession === 'function') {
                      (window as any).repairSession();
                    }
                    setExpanded(false);
                  }}
                  className="w-full mt-2 text-xs bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-600 dark:text-yellow-400 px-3 py-2 rounded transition-colors"
                >
                  Réparer Automatiquement
                </button>
              )}
            </div>

            <div className="text-[10px] text-muted-foreground text-center mt-2">
              Dernière vérif: {formatDateTimeFr(health.timestamp).split(' ')[1] || ''}
            </div>
          </div>
        )}
      </button>
    </div>
  );
}

function HealthItem({ label, status, description }: { label: string; status: boolean; description: string }) {
  return (
    <div className="flex items-center justify-between gap-3 text-xs">
      <div className="flex-1">
        <div className="font-medium">{label}</div>
        <div className="text-[10px] text-muted-foreground">{description}</div>
      </div>
      {status ? (
        <CheckCircle2 className="size-4 text-green-500 flex-shrink-0" />
      ) : (
        <XCircle className="size-4 text-red-500 flex-shrink-0" />
      )}
    </div>
  );
}
