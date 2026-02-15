import { supabase } from '../lib/supabase';
import { publicAnonKey } from './supabase/info';

export async function debugToken() {
  console.log('🔍 ========== TOKEN DEBUG START ==========');
  
  // 1. Obtenir la session
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  
  console.log('1️⃣ SESSION CHECK:');
  console.log('   - Session exists?', !!session);
  console.log('   - Session error?', sessionError);
  
  if (!session) {
    console.error('❌ NO SESSION FOUND!');
    console.log('   - You need to login again');
    console.log('🔍 ========== TOKEN DEBUG END ==========');
    return { error: 'No session', needsLogin: true };
  }
  
  console.log('   - User ID:', session.user?.id);
  console.log('   - Email:', session.user?.email);
  
  // 2. Vérifier le token
  const token = session.access_token;
  console.log('2️⃣ TOKEN CHECK:');
  console.log('   - Token exists?', !!token);
  console.log('   - Token length:', token?.length);
  console.log('   - Token first 50 chars:', token?.substring(0, 50));
  console.log('   - Token last 20 chars:', token?.substring(token.length - 20));
  
  // 3. Vérifier si c'est l'ANON_KEY
  const isAnonKey = token === publicAnonKey;
  console.log('3️⃣ ANON KEY CHECK:');
  console.log('   - Is ANON_KEY?', isAnonKey);
  console.log('   - ANON_KEY first 50:', publicAnonKey.substring(0, 50));
  
  if (isAnonKey) {
    console.error('❌ CRITICAL: Token is the ANON_KEY, not a user JWT!');
    console.log('   - This means the session is corrupted');
    console.log('   - You MUST logout and login again');
    console.log('🔍 ========== TOKEN DEBUG END ==========');
    return { error: 'Token is ANON_KEY', needsLogin: true, critical: true };
  }
  
  // 4. Vérifier le format JWT
  const parts = token.split('.');
  const isJWT = parts.length === 3;
  console.log('4️⃣ JWT FORMAT CHECK:');
  console.log('   - Is JWT format?', isJWT);
  console.log('   - Parts count:', parts.length);
  
  if (!isJWT) {
    console.error('❌ Token is not a valid JWT (should have 3 parts)');
    console.log('🔍 ========== TOKEN DEBUG END ==========');
    return { error: 'Invalid JWT format', needsLogin: true };
  }
  
  // 5. Décoder le payload
  try {
    let payload = parts[1];
    while (payload.length % 4 !== 0) {
      payload += '=';
    }
    const decoded = JSON.parse(atob(payload));
    
    console.log('5️⃣ TOKEN PAYLOAD:');
    console.log('   - sub (userId):', decoded.sub);
    console.log('   - email:', decoded.email);
    console.log('   - role:', decoded.role);
    console.log('   - user_metadata:', decoded.user_metadata);
    console.log('   - iss (issuer):', decoded.iss);
    console.log('   - aud (audience):', decoded.aud);
    console.log('   - exp (expiry timestamp):', decoded.exp);
    console.log('   - iat (issued timestamp):', decoded.iat);
    
    // 6. Vérifier l'expiration
    const now = Math.floor(Date.now() / 1000);
    const expiresIn = decoded.exp - now;
    const isExpired = expiresIn < 0;
    
    console.log('6️⃣ EXPIRATION CHECK:');
    console.log('   - Current timestamp:', now);
    console.log('   - Token expiry:', decoded.exp);
    console.log('   - Expires in (seconds):', expiresIn);
    console.log('   - Expires in (minutes):', Math.floor(expiresIn / 60));
    console.log('   - Is expired?', isExpired);
    
    if (isExpired) {
      console.error('❌ TOKEN IS EXPIRED!');
      console.log('   - You need to refresh or login again');
      console.log('🔍 ========== TOKEN DEBUG END ==========');
      return { error: 'Token expired', needsRefresh: true };
    }
    
    // 7. Vérifier l'issuer
    // @ts-ignore
    const expectedIssuer = (window as any).__SUPABASE_URL__ || (typeof Deno !== 'undefined' ? Deno.env.get('SUPABASE_URL') : undefined);
    console.log('7️⃣ ISSUER CHECK:');
    console.log('   - Expected issuer:', expectedIssuer);
    console.log('   - Token issuer:', decoded.iss);
    console.log('   - Match?', decoded.iss?.includes('supabase'));
    
    console.log('✅ TOKEN IS VALID!');
    console.log('🔍 ========== TOKEN DEBUG END ==========');
    
    return {
      valid: true,
      userId: decoded.sub,
      email: decoded.email,
      role: decoded.user_metadata?.role || decoded.role || 'user',
      expiresIn,
      token: token.substring(0, 50) + '...'
    };
    
  } catch (e: any) {
    console.error('❌ ERROR DECODING TOKEN:', e.message);
    console.log('🔍 ========== TOKEN DEBUG END ==========');
    return { error: 'Cannot decode token', needsLogin: true };
  }
}

export async function forceRefreshToken() {
  console.log('🔄 FORCING TOKEN REFRESH...');
  
  const { data, error } = await supabase.auth.refreshSession();
  
  if (error) {
    console.error('❌ Refresh failed:', error.message);
    return { success: false, error: error.message };
  }
  
  if (data.session) {
    console.log('✅ Token refreshed successfully!');
    console.log('   - New token first 50 chars:', data.session.access_token.substring(0, 50));
    return { success: true, session: data.session };
  }
  
  console.error('❌ Refresh succeeded but no session returned');
  return { success: false, error: 'No session after refresh' };
}

export async function forceLogout() {
  console.log('🚪 FORCING LOGOUT...');
  
  await supabase.auth.signOut();
  
  // Nettoyer le localStorage
  localStorage.clear();
  sessionStorage.clear();
  
  console.log('✅ Logout complete');
  console.log('   - Reloading page...');
  
  window.location.reload();
}

// Les fonctions sont maintenant disponibles via initDebugTools.ts
// Plus besoin de les rendre globales ici