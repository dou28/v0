import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { projectId } from '../utils/supabase/info';
import { getValidAccessToken, authenticatedFetch } from '../utils/auth';

export function DiagnosticPage() {
  const [diagnosticInfo, setDiagnosticInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    runDiagnostic();
  }, []);

  const runDiagnostic = async () => {
    setLoading(true);
    const info: any = {
      timestamp: new Date().toISOString(),
      checks: {}
    };

    try {
      // 1. Tester la récupération d'un token valide
      console.log('🔍 Testing token retrieval...');
      const token = await getValidAccessToken();
      
      info.checks.tokenRetrieval = {
        success: !!token,
        tokenLength: token?.length || 0,
        tokenFirst30: token?.substring(0, 30) || null
      };

      if (token) {
        // Décoder le token
        try {
          const parts = token.split('.');
          const payload = JSON.parse(atob(parts[1]));
          
          const expiresAt = payload.exp * 1000;
          const now = Date.now();
          const timeUntilExpiry = expiresAt - now;
          
          info.checks.tokenDecode = {
            success: true,
            payload: {
              sub: payload.sub,
              email: payload.email,
              role: payload.role,
              user_metadata: payload.user_metadata,
              exp: payload.exp,
              expiryDate: new Date(expiresAt).toISOString(),
              iat: payload.iat,
              issuedDate: new Date(payload.iat * 1000).toISOString(),
              expiresIn: `${Math.floor(timeUntilExpiry / 1000)} seconds`,
              isExpired: timeUntilExpiry < 0
            }
          };
        } catch (e: any) {
          info.checks.tokenDecode = {
            success: false,
            error: e.message
          };
        }
      }

      // 2. Vérifier la session Supabase
      console.log('🔍 Checking Supabase session...');
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      info.checks.session = {
        exists: !!session,
        error: sessionError?.message || null,
        user: session?.user ? {
          id: session.user.id,
          email: session.user.email,
          role: session.user.user_metadata?.role
        } : null
      };

      // 3. Essayer d'appeler l'API avec authenticatedFetch
      if (token) {
        console.log('🔍 Testing authenticated API call...');
        try {
          const response = await authenticatedFetch(
            `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/organizations/my-organizations`
          );

          const responseText = await response.text();
          let responseData;
          try {
            responseData = JSON.parse(responseText);
          } catch {
            responseData = responseText;
          }

          info.checks.apiCall = {
            status: response.status,
            ok: response.ok,
            response: responseData
          };
        } catch (e: any) {
          info.checks.apiCall = {
            error: e.message
          };
        }
      }

      setDiagnosticInfo(info);
    } catch (error: any) {
      console.error('Diagnostic error:', error);
      info.error = error.message;
      setDiagnosticInfo(info);
    } finally {
      setLoading(false);
    }
  };

  const forceRelogin = async () => {
    await supabase.auth.signOut();
    localStorage.clear();
    window.location.href = '/';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Running diagnostics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-3xl font-bold mb-6 text-gray-900">🔍 Authentication Diagnostic</h1>
          
          <div className="mb-6 flex gap-4">
            <button
              onClick={runDiagnostic}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              🔄 Run Diagnostic Again
            </button>
            <button
              onClick={forceRelogin}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              🚪 Force Re-login
            </button>
          </div>

          <div className="space-y-6">
            {/* Token Retrieval Check */}
            <div className="border rounded-lg p-4">
              <h2 className="text-xl font-semibold mb-3 flex items-center gap-2">
                {diagnosticInfo?.checks?.tokenRetrieval?.success ? '✅' : '❌'} Token Retrieval Check
              </h2>
              <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
                {JSON.stringify(diagnosticInfo?.checks?.tokenRetrieval, null, 2)}
              </pre>
            </div>

            {/* Token Decode Check */}
            {diagnosticInfo?.checks?.tokenDecode && (
              <div className="border rounded-lg p-4">
                <h2 className="text-xl font-semibold mb-3 flex items-center gap-2">
                  {diagnosticInfo?.checks?.tokenDecode?.success ? '✅' : '❌'} Token Decode Check
                </h2>
                <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
                  {JSON.stringify(diagnosticInfo?.checks?.tokenDecode, null, 2)}
                </pre>
              </div>
            )}

            {/* Session Check */}
            <div className="border rounded-lg p-4">
              <h2 className="text-xl font-semibold mb-3 flex items-center gap-2">
                {diagnosticInfo?.checks?.session?.exists ? '✅' : '❌'} Session Check
              </h2>
              <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
                {JSON.stringify(diagnosticInfo?.checks?.session, null, 2)}
              </pre>
            </div>

            {/* API Call Check */}
            {diagnosticInfo?.checks?.apiCall && (
              <div className="border rounded-lg p-4">
                <h2 className="text-xl font-semibold mb-3 flex items-center gap-2">
                  {diagnosticInfo?.checks?.apiCall?.ok ? '✅' : '❌'} API Call Check
                </h2>
                <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
                  {JSON.stringify(diagnosticInfo?.checks?.apiCall, null, 2)}
                </pre>
              </div>
            )}

            {/* Full Diagnostic Info */}
            <div className="border rounded-lg p-4">
              <h2 className="text-xl font-semibold mb-3">📋 Complete Diagnostic</h2>
              <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto max-h-96">
                {JSON.stringify(diagnosticInfo, null, 2)}
              </pre>
            </div>
          </div>

          <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h3 className="font-semibold text-blue-900 mb-2">💡 Next Steps:</h3>
            <ul className="list-disc list-inside text-blue-800 space-y-1">
              <li>If session exists but API call fails: Check server logs</li>
              <li>If session doesn't exist: Click "Force Re-login" button</li>
              <li>If token decode fails: Token might be corrupted</li>
              <li>Copy the complete diagnostic and share with support</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}