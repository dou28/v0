import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { publicAnonKey } from '../utils/supabase/info';
import { getValidAccessToken } from '../utils/auth';

export function TokenDiagnosticPage() {
  const [info, setInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    runDiagnostic();
  }, []);

  const runDiagnostic = async () => {
    setLoading(true);
    const diagnosticInfo: any = {
      timestamp: new Date().toISOString(),
      checks: {}
    };

    try {
      // 1. Vérifier l'ANON_KEY
      diagnosticInfo.anonKey = {
        first50: publicAnonKey.substring(0, 50),
        last30: publicAnonKey.substring(publicAnonKey.length - 30),
        length: publicAnonKey.length,
        isJWT: publicAnonKey.split('.').length === 3
      };

      // 2. Vérifier la session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      diagnosticInfo.session = {
        exists: !!session,
        error: sessionError?.message || null,
        user: session?.user ? {
          id: session.user.id,
          email: session.user.email,
          role: session.user.user_metadata?.role
        } : null,
        hasAccessToken: !!session?.access_token,
        tokenLength: session?.access_token?.length || 0
      };

      if (session?.access_token) {
        const token = session.access_token;
        
        diagnosticInfo.sessionToken = {
          first50: token.substring(0, 50),
          last30: token.substring(token.length - 30),
          length: token.length,
          isJWT: token.split('.').length === 3,
          isAnonKey: token === publicAnonKey,
          matchesAnonKeyFirst50: token.substring(0, 50) === publicAnonKey.substring(0, 50)
        };

        // Décoder le token
        try {
          const parts = token.split('.');
          if (parts.length === 3) {
            // Ajouter du padding si nécessaire pour base64
            let payload = parts[1];
            // Le padding base64 doit être un multiple de 4
            while (payload.length % 4 !== 0) {
              payload += '=';
            }
            
            const decodedPayload = JSON.parse(atob(payload));
            
            const expiresAt = decodedPayload.exp * 1000;
            const now = Date.now();
            const timeUntilExpiry = expiresAt - now;
            
            diagnosticInfo.tokenPayload = {
              sub: decodedPayload.sub,
              email: decodedPayload.email,
              role: decodedPayload.role,
              user_metadata: decodedPayload.user_metadata,
              exp: decodedPayload.exp,
              expiryDate: new Date(expiresAt).toISOString(),
              iat: decodedPayload.iat,
              issuedDate: new Date(decodedPayload.iat * 1000).toISOString(),
              expiresInSeconds: Math.floor(timeUntilExpiry / 1000),
              expiresInMinutes: Math.floor(timeUntilExpiry / 1000 / 60),
              isExpired: timeUntilExpiry < 0
            };
          } else {
            diagnosticInfo.tokenPayload = {
              error: 'Token is not a valid JWT (should have 3 parts)'
            };
          }
        } catch (e: any) {
          diagnosticInfo.tokenPayload = {
            error: `Failed to decode token: ${e.message}`
          };
        }
      }

      // 3. Tester getValidAccessToken()
      const validToken = await getValidAccessToken();
      
      diagnosticInfo.getValidAccessToken = {
        success: !!validToken,
        tokenLength: validToken?.length || 0,
        isAnonKey: validToken === publicAnonKey,
        first50: validToken?.substring(0, 50) || null,
        last30: validToken?.substring(validToken?.length - 30) || null
      };

      // 4. Comparer tous les tokens
      diagnosticInfo.comparison = {
        sessionTokenMatchesAnonKey: session?.access_token === publicAnonKey,
        validTokenMatchesAnonKey: validToken === publicAnonKey,
        sessionTokenMatchesValidToken: session?.access_token === validToken
      };

      setInfo(diagnosticInfo);
    } catch (error: any) {
      console.error('Diagnostic error:', error);
      diagnosticInfo.error = error.message;
      setInfo(diagnosticInfo);
    } finally {
      setLoading(false);
    }
  };

  const forceRefresh = async () => {
    try {
      console.log('🔄 Forcing token refresh...');
      const { data, error } = await supabase.auth.refreshSession();
      
      if (error) {
        alert(`Refresh error: ${error.message}`);
      } else {
        alert('Token refreshed! Running diagnostic again...');
        await runDiagnostic();
      }
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    }
  };

  const forceRelogin = async () => {
    await supabase.auth.signOut();
    localStorage.clear();
    sessionStorage.clear();
    window.location.href = '/';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Running token diagnostic...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-3xl font-bold mb-6 text-gray-900">🔐 Token Diagnostic</h1>
          
          <div className="mb-6 flex gap-4">
            <button
              onClick={runDiagnostic}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              🔄 Run Diagnostic Again
            </button>
            <button
              onClick={forceRefresh}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              ♻️ Force Token Refresh
            </button>
            <button
              onClick={forceRelogin}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              🚪 Force Re-login
            </button>
          </div>

          <div className="space-y-6">
            {/* Critical Issue Alert */}
            {info?.comparison?.sessionTokenMatchesAnonKey && (
              <div className="p-6 bg-red-50 border-2 border-red-500 rounded-lg">
                <h2 className="text-2xl font-bold text-red-900 mb-3 flex items-center gap-2">
                  🚨 CRITICAL ISSUE DETECTED
                </h2>
                <p className="text-red-800 font-semibold mb-2">
                  Your session token IS the ANON KEY! This is wrong.
                </p>
                <p className="text-red-700">
                  The session should contain a user-specific JWT, not the public anon key.
                  This means authentication is not working correctly.
                </p>
                <button
                  onClick={forceRelogin}
                  className="mt-4 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold"
                >
                  🔧 Force Re-login to Fix
                </button>
              </div>
            )}

            {/* Session Token OK */}
            {info?.session?.exists && !info?.comparison?.sessionTokenMatchesAnonKey && (
              <div className="p-6 bg-green-50 border-2 border-green-500 rounded-lg">
                <h2 className="text-2xl font-bold text-green-900 mb-3 flex items-center gap-2">
                  ✅ Session Token Looks Good
                </h2>
                <p className="text-green-800">
                  You have a valid user session with a proper JWT token.
                </p>
              </div>
            )}

            {/* Anon Key Info */}
            <div className="border rounded-lg p-4">
              <h2 className="text-xl font-semibold mb-3">📋 Public Anon Key</h2>
              <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
                {JSON.stringify(info?.anonKey, null, 2)}
              </pre>
            </div>

            {/* Session Info */}
            <div className="border rounded-lg p-4">
              <h2 className="text-xl font-semibold mb-3 flex items-center gap-2">
                {info?.session?.exists ? '✅' : '❌'} Session Info
              </h2>
              <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
                {JSON.stringify(info?.session, null, 2)}
              </pre>
            </div>

            {/* Session Token Details */}
            {info?.sessionToken && (
              <div className="border rounded-lg p-4">
                <h2 className="text-xl font-semibold mb-3 flex items-center gap-2">
                  {info?.sessionToken?.isAnonKey ? '❌' : '✅'} Session Token Details
                </h2>
                <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
                  {JSON.stringify(info?.sessionToken, null, 2)}
                </pre>
              </div>
            )}

            {/* Token Payload */}
            {info?.tokenPayload && (
              <div className="border rounded-lg p-4">
                <h2 className="text-xl font-semibold mb-3 flex items-center gap-2">
                  {info?.tokenPayload?.error ? '❌' : '✅'} Token Payload (Decoded)
                </h2>
                <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
                  {JSON.stringify(info?.tokenPayload, null, 2)}
                </pre>
              </div>
            )}

            {/* getValidAccessToken Result */}
            <div className="border rounded-lg p-4">
              <h2 className="text-xl font-semibold mb-3 flex items-center gap-2">
                {info?.getValidAccessToken?.success ? '✅' : '❌'} getValidAccessToken() Result
              </h2>
              <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
                {JSON.stringify(info?.getValidAccessToken, null, 2)}
              </pre>
            </div>

            {/* Comparison */}
            <div className="border rounded-lg p-4">
              <h2 className="text-xl font-semibold mb-3">🔍 Token Comparison</h2>
              <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
                {JSON.stringify(info?.comparison, null, 2)}
              </pre>
            </div>

            {/* Full Diagnostic */}
            <div className="border rounded-lg p-4">
              <h2 className="text-xl font-semibold mb-3">📋 Complete Diagnostic</h2>
              <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto max-h-96">
                {JSON.stringify(info, null, 2)}
              </pre>
            </div>
          </div>

          <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h3 className="font-semibold text-blue-900 mb-2">💡 What to Look For:</h3>
            <ul className="list-disc list-inside text-blue-800 space-y-1 text-sm">
              <li><strong>sessionToken.isAnonKey</strong> should be <code>false</code></li>
              <li><strong>sessionToken.isJWT</strong> should be <code>true</code></li>
              <li><strong>comparison.sessionTokenMatchesAnonKey</strong> should be <code>false</code></li>
              <li><strong>tokenPayload.sub</strong> should be your user ID (UUID format)</li>
              <li><strong>tokenPayload.isExpired</strong> should be <code>false</code></li>
              <li>If sessionToken.isAnonKey is <code>true</code>, click "Force Re-login"</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}