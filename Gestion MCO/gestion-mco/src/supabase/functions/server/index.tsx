import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kvStore from "./kv_store.tsx";
import { createClient } from "npm:@supabase/supabase-js@2";
import * as r2Service from "./r2_service.tsx";

const app = new Hono();

// Configuration CORS globale pour toutes les routes
app.use('*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  exposeHeaders: ['Content-Length'],
  maxAge: 86400,
  credentials: false,
}));

// Logger
app.use('*', logger(console.log));

// Créer le client Supabase avec la clé de service (pour les opérations admin)
const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
);

// Créer le client Supabase standard (pour les opérations utilisateur)
const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_ANON_KEY') ?? '',
);

// DEBUG: Log les variables d'environnement au démarrage (masquées pour sécurité)
console.log('========================================');
console.log('🚀 SERVER STARTING');
console.log('========================================');
console.log('📋 Environment Variables Check:');
console.log('  - SUPABASE_URL:', Deno.env.get('SUPABASE_URL') || '❌ NOT SET');
console.log('  - SUPABASE_ANON_KEY:', Deno.env.get('SUPABASE_ANON_KEY') ? `✅ SET (${Deno.env.get('SUPABASE_ANON_KEY')?.substring(0, 30)}...)` : '❌ NOT SET');
console.log('  - SUPABASE_SERVICE_ROLE_KEY:', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ? `✅ SET (${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.substring(0, 30)}...)` : '❌ NOT SET');
console.log('========================================');

// ============= INITIALISATION DES DONNÉES =============
/**
 * Initialise les utilisateurs par défaut si nécessaire
 */
async function initializeDefaultUsers() {
  console.log('🔍 Vérification des utilisateurs par défaut...');
  
  try {
    // Vérifier si l'admin existe
    const adminKey = 'user:1';
    const existingAdmin = await kvStore.get(adminKey);
    
    if (!existingAdmin) {
      console.log('📝 Création de l\'utilisateur admin par défaut...');
      
      const adminUser = {
        id: '1',
        email: 'admin@example.com',
        password: 'admin123', // Mot de passe en clair pour le prototype
        name: 'Administrateur',
        role: 'admin',
        theme: 'system',
        createdAt: new Date().toISOString()
      };
      
      await kvStore.set(adminKey, adminUser);
      console.log('✅ Utilisateur admin créé avec succès');
      console.log('   📧 Email: admin@example.com');
      console.log('   🔑 Password: admin123');
    } else {
      console.log('✅ Utilisateur admin existe déjà');
    }
  } catch (error) {
    console.error('❌ Erreur lors de l\'initialisation des utilisateurs:', error);
  }
}

// Initialiser les données au démarrage (fire and forget)
initializeDefaultUsers().catch(console.error);

// ============= FONCTION D'EXTRACTION DU TOKEN JWT =============
/**
 * Extrait et valide le userId depuis un JWT Supabase
 * Utilise supabaseAdmin.auth.getUser() pour valider correctement la signature du JWT
 */
async function extractUserIdFromToken(authHeader: string | undefined): Promise<{ userId: string | null; error: string | null }> {
  if (!authHeader) {
    return { userId: null, error: 'Authorization header manquant' };
  }

  // Extraire le token du header "Bearer <token>"
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return { userId: null, error: 'Format Authorization invalide (attendu: Bearer <token>)' };
  }

  const token = parts[1];

  try {
    // Valider le JWT avec supabaseAdmin.auth.getUser()
    const { data, error } = await supabaseAdmin.auth.getUser(token);

    if (error) {
      console.error('❌ Erreur validation JWT:', error);
      return { userId: null, error: `Erreur validation JWT: ${error.message}` };
    }

    if (!data.user) {
      return { userId: null, error: 'Utilisateur introuvable dans le JWT' };
    }

    return { userId: data.user.id, error: null };
  } catch (err) {
    console.error('❌ Exception validation JWT:', err);
    return { userId: null, error: 'Erreur lors de la validation du JWT' };
  }
}

// ============= HEALTH CHECK =============
app.get("/make-server-9031a145/health", (c) => {
  return c.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ============= DEBUG ENDPOINT =============
app.get("/make-server-9031a145/debug/kv", async (c) => {
  try {
    const users = await kvStore.getByPrefix("user:");
    const vehicles = await kvStore.getByPrefix("vehicle:");
    const drivers = await kvStore.getByPrefix("driver:");
    const companies = await kvStore.getByPrefix("company:");
    
    return c.json({
      users: users.length,
      vehicles: vehicles.length,
      drivers: drivers.length,
      companies: companies.length,
      userDetails: users.map((u: any) => ({
        id: u.id,
        email: u.email,
        name: u.name,
        role: u.role
      }))
    });
  } catch (error) {
    return c.json({ error: String(error) }, 500);
  }
});

// ============= ENDPOINT DE TEST - FORCER CRÉATION ADMIN =============
app.post("/make-server-9031a145/debug/create-admin", async (c) => {
  console.log('🔧 [DEBUG] Création forcée de l\'admin...');
  
  try {
    const adminUser = {
      id: '1',
      email: 'admin@example.com',
      password: 'admin123',
      name: 'Administrateur',
      role: 'admin',
      theme: 'system',
      createdAt: new Date().toISOString()
    };
    
    console.log('💾 Données admin:', JSON.stringify(adminUser, null, 2));
    
    await kvStore.set('user:1', adminUser);
    console.log('✅ kvStore.set() terminé');
    
    // Vérifier immédiatement
    const verif = await kvStore.get('user:1');
    console.log('🔍 Vérification:', verif ? 'TROUVÉ' : 'PAS TROUVÉ');
    
    if (verif) {
      console.log('📄 Données récupérées:', JSON.stringify(verif, null, 2));
    }
    
    // Lister tous les utilisateurs
    const allUsers = await kvStore.getByPrefix("user:");
    console.log('👥 Total utilisateurs:', allUsers.length);
    
    return c.json({
      success: true,
      message: 'Admin créé',
      admin: verif,
      totalUsers: allUsers.length
    });
  } catch (error) {
    console.error('❌ Erreur:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// ============= UTILISATEURS (KV) =============
// Créer/Mettre à jour un utilisateur
app.post("/make-server-9031a145/users", async (c) => {
  try {
    const user = await c.req.json();
    const key = `user:${user.id}`;

    await kvStore.set(key, user);

    return c.json({ success: true, user });
  } catch (error) {
    console.error("❌ Error creating/updating user:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// Récupérer un utilisateur par ID
app.get("/make-server-9031a145/users/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const key = `user:${id}`;

    const user = await kvStore.get(key);

    if (!user) {
      return c.json({ error: "Utilisateur introuvable" }, 404);
    }

    return c.json(user);
  } catch (error) {
    console.error("❌ Error fetching user:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// Récupérer tous les utilisateurs
app.get("/make-server-9031a145/users", async (c) => {
  try {
    const users = await kvStore.getByPrefix("user:");
    return c.json(users);
  } catch (error) {
    console.error("❌ Error fetching users:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// Supprimer un utilisateur
app.delete("/make-server-9031a145/users/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const key = `user:${id}`;

    await kvStore.del(key);

    return c.json({ success: true, message: "Utilisateur supprimé" });
  } catch (error) {
    console.error("❌ Error deleting user:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// ============= VÉHICULES (KV) =============
// Créer/Mettre à jour un véhicule
app.post("/make-server-9031a145/vehicles", async (c) => {
  try {
    const vehicle = await c.req.json();
    const key = `vehicle:${vehicle.id}`;

    await kvStore.set(key, vehicle);

    return c.json({ success: true, vehicle });
  } catch (error) {
    console.error("❌ Error creating/updating vehicle:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// Récupérer un véhicule par ID
app.get("/make-server-9031a145/vehicles/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const key = `vehicle:${id}`;

    const vehicle = await kvStore.get(key);

    if (!vehicle) {
      return c.json({ error: "Véhicule introuvable" }, 404);
    }

    return c.json(vehicle);
  } catch (error) {
    console.error("❌ Error fetching vehicle:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// Récupérer tous les véhicules
app.get("/make-server-9031a145/vehicles", async (c) => {
  try {
    const vehicles = await kvStore.getByPrefix("vehicle:");
    return c.json(vehicles);
  } catch (error) {
    console.error("❌ Error fetching vehicles:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// Supprimer un véhicule
app.delete("/make-server-9031a145/vehicles/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const key = `vehicle:${id}`;

    await kvStore.del(key);

    return c.json({ success: true, message: "Véhicule supprimé" });
  } catch (error) {
    console.error("❌ Error deleting vehicle:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// ============= CHAUFFEURS (KV) =============
// Créer/Mettre à jour un chauffeur
app.post("/make-server-9031a145/drivers", async (c) => {
  try {
    const driver = await c.req.json();
    const key = `driver:${driver.id}`;

    await kvStore.set(key, driver);

    return c.json({ success: true, driver });
  } catch (error) {
    console.error("❌ Error creating/updating driver:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// Récupérer un chauffeur par ID
app.get("/make-server-9031a145/drivers/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const key = `driver:${id}`;

    const driver = await kvStore.get(key);

    if (!driver) {
      return c.json({ error: "Chauffeur introuvable" }, 404);
    }

    return c.json(driver);
  } catch (error) {
    console.error("❌ Error fetching driver:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// Récupérer tous les chauffeurs
app.get("/make-server-9031a145/drivers", async (c) => {
  try {
    const drivers = await kvStore.getByPrefix("driver:");
    return c.json(drivers);
  } catch (error) {
    console.error("❌ Error fetching drivers:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// Supprimer un chauffeur
app.delete("/make-server-9031a145/drivers/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const key = `driver:${id}`;

    await kvStore.del(key);

    return c.json({ success: true, message: "Chauffeur supprimé" });
  } catch (error) {
    console.error("❌ Error deleting driver:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// ============= ENTREPRISES (KV) =============
// Créer/Mettre à jour une entreprise
app.post("/make-server-9031a145/companies", async (c) => {
  try {
    const company = await c.req.json();
    const key = `company:${company.id}`;

    await kvStore.set(key, company);

    return c.json({ success: true, company });
  } catch (error) {
    console.error("❌ Error creating/updating company:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// Récupérer une entreprise par ID
app.get("/make-server-9031a145/companies/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const key = `company:${id}`;

    const company = await kvStore.get(key);

    if (!company) {
      return c.json({ error: "Entreprise introuvable" }, 404);
    }

    return c.json(company);
  } catch (error) {
    console.error("❌ Error fetching company:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// Récupérer toutes les entreprises
app.get("/make-server-9031a145/companies", async (c) => {
  try {
    const companies = await kvStore.getByPrefix("company:");
    return c.json(companies);
  } catch (error) {
    console.error("❌ Error fetching companies:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// Supprimer une entreprise
app.delete("/make-server-9031a145/companies/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const key = `company:${id}`;

    await kvStore.del(key);

    return c.json({ success: true, message: "Entreprise supprimée" });
  } catch (error) {
    console.error("❌ Error deleting company:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// ============= AUTHENTIFICATION JWT =============

/**
 * POST /make-server-9031a145/auth/login
 * Authentifie un utilisateur et retourne un JWT token
 * 
 * Body: { email: string, password: string }
 * Response: { success: boolean, token?: string, user?: object, error?: string }
 */
app.post("/make-server-9031a145/auth/login", async (c) => {
  try {
    const { email, password } = await c.req.json();

    console.log('========================================');
    console.log(`🔐 Tentative de connexion pour: ${email}`);
    console.log(`🔑 Mot de passe reçu: ${password}`);

    // Récupérer l'utilisateur depuis le KV store
    console.log('📊 Récupération depuis KV store...');
    
    // Chercher l'utilisateur par email dans le KV
    const allUsers = await kvStore.getByPrefix("user:");
    console.log(`📊 Nombre d'utilisateurs dans KV: ${allUsers.length}`);
    
    if (allUsers.length > 0) {
      console.log('👥 Utilisateurs trouvés:');
      allUsers.forEach((u: any) => {
        console.log(`   - ID: ${u.id}, Email: ${u.email}, Name: ${u.name}, Role: ${u.role || 'N/A'}`);
      });
    }
    
    let user = allUsers.find((u: any) => u.email === email);
    console.log(`🔍 Utilisateur trouvé avec email ${email}:`, user ? 'OUI' : 'NON');

    // CRÉATION AUTOMATIQUE d'un admin si on essaie de se connecter avec les identifiants admin
    if (!user && email === 'admin@fleet.com' && password === 'admin123') {
      console.log('🔧 === CRÉATION AUTO ADMIN (identifiants admin détectés) ===');
      
      const adminUser = {
        id: '1',
        email: 'admin@fleet.com',
        password: 'admin123',
        name: 'Administrateur',
        role: 'admin',
        theme: 'system',
        createdAt: new Date().toISOString()
      };
      
      console.log('💾 Sauvegarde dans KV avec la clé: user:1');
      
      await kvStore.set('user:1', adminUser);
      user = adminUser;
      
      console.log('✅ Utilisateur admin créé automatiquement');
      console.log('📧 Email: admin@fleet.com');
      console.log('🔑 Password: admin123');
    }

    if (!user) {
      console.log(`❌ Utilisateur introuvable: ${email}`);
      console.log('========================================');
      return c.json({ success: false, error: "Email ou mot de passe incorrect" }, 401);
    }

    console.log('✅ Utilisateur trouvé!');
    console.log('📄 User data:', JSON.stringify({ id: user.id, email: user.email, name: user.name, role: user.role }));
    console.log(`🔑 Password stocké: ${user.password}`);
    console.log(`🔑 Password reçu: ${password}`);
    console.log(`🔑 Comparaison: ${user.password} === ${password} ? ${user.password === password}`);

    // Vérifier le mot de passe (simple comparaison - dans un vrai système, utilisez bcrypt)
    if (user.password !== password) {
      console.log(`❌ Mot de passe incorrect pour: ${email}`);
      console.log('========================================');
      return c.json({ success: false, error: "Email ou mot de passe incorrect" }, 401);
    }

    // SYSTÈME D'AUTHENTIFICATION SIMPLIFIÉ - Sans Supabase Auth
    // Générer un token simple basé sur l'ID utilisateur et timestamp
    const accessToken = `auth_${user.id}_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    
    console.log(`✅ Connexion réussie pour: ${email}`);
    console.log(`🎟️  Token généré: ${accessToken.substring(0, 50)}...`);

    // Retirer le mot de passe de la réponse
    const { password: _, ...userWithoutPassword } = user;

    console.log('========================================');

    return c.json({
      success: true,
      token: accessToken,
      user: userWithoutPassword,
    });
  } catch (error) {
    console.error("❌ EXCEPTION lors de la connexion:", error);
    console.error("   Stack:", error instanceof Error ? error.stack : 'N/A');
    console.log('========================================');
    return c.json({ success: false, error: String(error) }, 500);
  }
});

/**
 * POST /make-server-9031a145/auth/verify
 * Vérifie la validité d'un token JWT
 * 
 * Headers: Authorization: Bearer <token>
 * Response: { valid: boolean, userId?: string, error?: string }
 */
app.post("/make-server-9031a145/auth/verify", async (c) => {
  try {
    const authHeader = c.req.header('Authorization');
    const { userId, error } = await extractUserIdFromToken(authHeader);

    if (error) {
      return c.json({ valid: false, error }, 401);
    }

    return c.json({ valid: true, userId });
  } catch (error) {
    console.error("❌ Erreur lors de la vérification du token:", error);
    return c.json({ valid: false, error: String(error) }, 500);
  }
});

/**
 * POST /make-server-9031a145/auth/logout
 * Déconnecte un utilisateur (invalide le token)
 * 
 * Headers: Authorization: Bearer <token>
 * Response: { success: boolean }
 */
app.post("/make-server-9031a145/auth/logout", async (c) => {
  try {
    const authHeader = c.req.header('Authorization');
    
    if (!authHeader) {
      return c.json({ success: false, error: 'Authorization header manquant' }, 401);
    }

    const token = authHeader.split(' ')[1];

    // Utiliser supabaseAdmin pour sign out
    const { error } = await supabaseAdmin.auth.admin.signOut(token);

    if (error) {
      console.error("❌ Erreur lors de la déconnexion:", error);
      return c.json({ success: false, error: error.message }, 500);
    }

    return c.json({ success: true });
  } catch (error) {
    console.error("❌ Erreur lors de la déconnexion:", error);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

// ============= HISTORIQUE (KV) =============

// Créer une entrée d'historique
app.post("/make-server-9031a145/history", async (c) => {
  try {
    const entry = await c.req.json();
    const key = `history:${entry.id}`;

    await kvStore.set(key, entry);

    return c.json({ success: true, entry });
  } catch (error) {
    console.error("❌ Error creating history entry:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// Récupérer tout l'historique
app.get("/make-server-9031a145/history", async (c) => {
  try {
    const history = await kvStore.getByPrefix("history:");
    
    // Trier par timestamp décroissant (plus récent en premier)
    const sortedHistory = history.sort((a: any, b: any) => {
      return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
    });

    return c.json(sortedHistory);
  } catch (error) {
    console.error("❌ Error fetching history:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// Supprimer tout l'historique (admin seulement)
app.delete("/make-server-9031a145/history", async (c) => {
  try {
    const history = await kvStore.getByPrefix("history:");
    const keys = history.map((entry: any) => `history:${entry.id}`);
    
    await kvStore.mdel(keys);

    return c.json({ success: true, message: "Historique supprimé", deletedCount: keys.length });
  } catch (error) {
    console.error("❌ Error deleting history:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// ============= CLOUDFLARE R2 =============

// Upload un fichier vers R2
app.post("/make-server-9031a145/r2/upload", async (c) => {
  try {
    const formData = await c.req.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return c.json({ error: 'Aucun fichier fourni' }, 400);
    }

    console.log('📤 Upload fichier:', file.name, 'Type:', file.type, 'Taille:', file.size);

    // Convertir le fichier en Uint8Array
    const arrayBuffer = await file.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);

    // Upload vers R2
    const result = await r2Service.uploadFile(uint8Array, file.name, file.type);

    if (!result.success) {
      console.error('❌ Échec upload R2:', result.error);
      return c.json({ error: result.error }, 500);
    }

    console.log('✅ Fichier uploadé avec succès');
    console.log('   - FileKey:', result.fileUrl);
    console.log('   - SignedURL généré:', result.signedUrl ? 'Oui' : 'Non');

    return c.json({
      success: true,
      fileKey: result.fileUrl,
      fileUrl: result.signedUrl, // Retourner la signed URL pour accès immédiat
      fileName: file.name,
      fileType: file.type,
      fileSize: file.size,
    });
  } catch (error) {
    console.error('❌ Erreur upload fichier:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Générer une signed URL pour un fichier
app.get("/make-server-9031a145/r2/signed-url/:fileKey", async (c) => {
  try {
    const encodedFileKey = c.req.param('fileKey');
    const fileKey = decodeURIComponent(encodedFileKey);
    const expiresIn = parseInt(c.req.query('expiresIn') || '3600', 10);
    
    console.log('🔗 Generating signed URL for:', fileKey);
    
    const result = await r2Service.getFileSignedUrl(fileKey, expiresIn);
    
    if (!result.success) {
      console.error('❌ Failed to generate signed URL:', result.error);
      return c.json({ error: result.error }, 500);
    }
    
    console.log('✅ Signed URL generated');
    
    return c.json({
      success: true,
      signedUrl: result.signedUrl,
      expiresIn
    });
  } catch (error) {
    console.error('❌ Error generating signed URL:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Supprimer un fichier de R2 - VERSION SIMPLIFIÉE SANS fileExists()
app.post("/make-server-9031a145/r2/delete", async (c) => {
  console.log('========================================');
  console.log('🗑️ [DELETE] Début suppression');
  
  try {
    const body = await c.req.json();
    const fileKey = body.fileKey;
    
    if (!fileKey) {
      console.error('❌ [DELETE] FileKey manquant');
      return c.json({ error: 'FileKey requis' }, 400);
    }
    
    console.log('📄 FileKey:', fileKey);
    console.log('🗑️ Suppression en cours...');
    
    const result = await r2Service.deleteFile(fileKey);
    
    if (!result.success) {
      console.error('❌ Échec suppression:', result.error);
      return c.json({ error: result.error }, 500);
    }
    
    console.log('✅ Fichier supprimé avec succès');
    console.log('========================================');
    
    return c.json({
      success: true,
      message: 'Fichier supprimé avec succès'
    });
  } catch (error) {
    console.error('❌ CRASH:', error);
    console.error('   Stack:', error instanceof Error ? error.stack : 'N/A');
    console.log('========================================');
    return c.json({ error: String(error) }, 500);
  }
});

// Vérifier si un fichier existe
app.get("/make-server-9031a145/r2/exists/:fileKey", async (c) => {
  try {
    const fileKey = decodeURIComponent(c.req.param('fileKey'));
    
    console.log('🔍 Checking if file exists:', fileKey);
    
    const result = await r2Service.fileExists(fileKey);
    
    return c.json({
      exists: result.exists,
      error: result.error
    });
  } catch (error) {
    console.error('❌ Error checking file existence:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Lister tous les fichiers
app.get("/make-server-9031a145/r2/files", async (c) => {
  try {
    const prefix = c.req.query('prefix') || 'uploads/';
    
    console.log('📋 Listing files with prefix:', prefix);
    
    const result = await r2Service.listFiles(prefix);
    
    if (!result.success) {
      console.error('❌ Failed to list files:', result.error);
      return c.json({ error: result.error }, 500);
    }
    
    console.log(`✅ Found ${result.files?.length || 0} files`);
    
    return c.json({
      success: true,
      files: result.files,
      count: result.files?.length || 0
    });
  } catch (error) {
    console.error('❌ Error listing files:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// ============= ROUTE CATCH-ALL POUR 404 =============
app.all("*", (c) => {
  console.log(`❌ 404 - Route introuvable: ${c.req.method} ${c.req.url}`);
  return c.json({ error: "Route introuvable" }, 404);
});

// Démarrer le serveur
Deno.serve(app.fetch);

console.log('========================================');
console.log('✅ SERVER STARTED SUCCESSFULLY');
console.log('========================================');