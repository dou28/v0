import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { publicAnonKey } from '../utils/supabase/info';
import { robustSignOut } from '../utils/auth';

interface AuthErrorBoundaryProps {
  children: React.ReactNode;
}

export function AuthErrorBoundary({ children }: AuthErrorBoundaryProps) {
  const [authError, setAuthError] = useState<string | null>(null);
  const [showDiagnostic, setShowDiagnostic] = useState(false);

  useEffect(() => {
    // Vérifier périodiquement l'état de la session
    const checkAuth = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          setAuthError(`Session error: ${error.message}`);
          return;
        }

        if (session && session.access_token === publicAnonKey) {
          setAuthError('CRITICAL: Your session token is the ANON KEY instead of a user JWT. Please re-login.');
          setShowDiagnostic(true);
        } else {
          setAuthError(null);
          setShowDiagnostic(false);
        }
      } catch (error: any) {
        console.error('Auth check error:', error);
      }
    };

    // Vérifier immédiatement
    checkAuth();

    // Vérifier toutes les 30 secondes
    const interval = setInterval(checkAuth, 30000);

    return () => clearInterval(interval);
  }, []);

  const handleForceRelogin = async () => {
    await robustSignOut();
    localStorage.clear();
    sessionStorage.clear();
    window.location.href = '/';
  };

  const handleOpenDiagnostic = () => {
    (window as any).openTokenDiagnostic?.();
  };

  if (authError && showDiagnostic) {
    return (
      <div className="min-h-screen bg-red-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-xl p-8 max-w-2xl w-full border-2 border-red-500">
          <div className="text-center mb-6">
            <div className="text-6xl mb-4">🚨</div>
            <h1 className="text-3xl font-bold text-red-900 mb-3">
              Critical Authentication Error
            </h1>
            <p className="text-lg text-red-700 mb-4">
              {authError}
            </p>
          </div>

          <div className="bg-red-100 border border-red-300 rounded-lg p-4 mb-6">
            <h2 className="font-semibold text-red-900 mb-2">What happened?</h2>
            <p className="text-red-800 text-sm mb-2">
              Your authentication session is corrupted. The system detected that your session token 
              is the public anonymous key instead of a user-specific JWT.
            </p>
            <p className="text-red-800 text-sm">
              This prevents you from accessing protected resources and causes 401 errors.
            </p>
          </div>

          <div className="space-y-3">
            <button
              onClick={handleForceRelogin}
              className="w-full px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold text-lg transition-colors"
            >
              🔧 Force Re-login (Recommended)
            </button>
            
            <button
              onClick={handleOpenDiagnostic}
              className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold transition-colors"
            >
              🔍 Open Diagnostic Tool
            </button>
          </div>

          <div className="mt-6 p-4 bg-gray-100 rounded-lg">
            <h3 className="font-semibold text-gray-900 mb-2 text-sm">Quick Fix:</h3>
            <ol className="list-decimal list-inside text-gray-700 text-sm space-y-1">
              <li>Click "Force Re-login" above</li>
              <li>Enter your credentials again</li>
              <li>The error will be fixed</li>
            </ol>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
