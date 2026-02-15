# 📧 GUIDE - Envoi d'Emails pour les Notifications

## 🎯 Vue d'ensemble

Ce guide explique comment configurer l'envoi automatique d'emails pour les notifications de maintenance (vidange, contrôle technique, etc.).

---

## ✅ Fonctionnalités implémentées

### 1. Interface Admin de Configuration

**Accès** : Menu utilisateur (en haut à droite) → **Gestion des notifications**

**Fonctionnalités** :
- ✅ Activer/désactiver chaque type d'alerte
- ✅ Configurer les seuils (jours/km avant échéance)
- ✅ Activer/désactiver l'envoi d'emails
- ✅ Ajouter/retirer des destinataires d'emails
- ✅ Sauvegarder la configuration par organisation

### 2. Types d'alertes configurables

#### **Véhicules** :
- Contrôle Technique (défaut: 30 jours avant)
- Visite Périodique Taxi (défaut: 30 jours avant)
- Vidange (défaut: 5000 km avant)
- Distribution (défaut: 40000 km avant)
- Courroie Accessoires (défaut: 20000 km avant)

#### **Chauffeurs** :
- Anniversaires (défaut: 7 jours avant)
- Visite Médicale (défaut: 30 jours avant)
- SISTEL (défaut: 30 jours avant)
- FCO (défaut: 30 jours avant)
- Carte Professionnelle (défaut: 30 jours avant)

---

## 📊 Structure de données

### Table `organization_settings`

```sql
notification_config: {
  // Alertes véhicules
  ct_enabled: boolean,
  ct_days_before: number,
  vidange_enabled: boolean,
  vidange_km_before: number,
  // ... autres configurations
  
  // Configuration emails
  email_enabled: boolean,
  email_recipients: string[] // ["admin@exemple.fr", "manager@exemple.fr"]
}
```

### Table `notification_emails`

```sql
CREATE TABLE notification_emails (
  id uuid PRIMARY KEY,
  created_at timestamp,
  organization_id uuid,
  notification_type text, -- 'ct', 'vidange', 'birthday'
  entity_type text, -- 'vehicle' ou 'driver'
  entity_id uuid,
  entity_name text, -- Immatriculation ou nom du chauffeur
  recipient_email text,
  email_subject text,
  email_body text,
  sent_successfully boolean,
  error_message text
)
```

---

## 🚀 Configuration de l'envoi d'emails (À FAIRE)

### Option 1 : Supabase Edge Functions (Recommandé)

**Avantages** :
- Intégré à Supabase
- Facile à déployer
- Gratuit jusqu'à 500K requêtes/mois

**Étapes** :

1. **Installer Supabase CLI** :
```bash
npm install -g supabase
```

2. **Créer une Edge Function** :
```bash
cd "Gestion MCO/gestion-mco"
supabase functions new send-notification-email
```

3. **Code de la fonction** (`supabase/functions/send-notification-email/index.ts`) :
```typescript
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

serve(async (req) => {
  try {
    const { 
      organizationId, 
      notificationType, 
      entityType, 
      entityId, 
      entityName, 
      recipients,
      dueDate,
      daysRemaining
    } = await req.json()

    // Configuration SMTP (ex: SendGrid, Mailgun, Resend.com)
    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')
    
    // Construire le sujet et le corps de l'email
    const subject = `⚠️ Alerte : ${notificationType.toUpperCase()} - ${entityName}`
    const body = `
      <html>
        <body style="font-family: Arial, sans-serif;">
          <h2>Alerte de Maintenance</h2>
          <p>Bonjour,</p>
          <p>Une alerte a été déclenchée pour :</p>
          <ul>
            <li><strong>Type</strong> : ${notificationType}</li>
            <li><strong>${entityType === 'vehicle' ? 'Véhicule' : 'Chauffeur'}</strong> : ${entityName}</li>
            <li><strong>Échéance</strong> : ${dueDate}</li>
            <li><strong>Jours restants</strong> : ${daysRemaining}</li>
          </ul>
          <p>Merci de prendre les mesures nécessaires.</p>
          <p>Cordialement,<br>Gestion D'entreprises</p>
        </body>
      </html>
    `

    // Envoyer l'email via Resend (exemple)
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${RESEND_API_KEY}`
      },
      body: JSON.stringify({
        from: 'noreply@votredomaine.fr',
        to: recipients,
        subject: subject,
        html: body
      })
    })

    if (!res.ok) throw new Error('Erreur envoi email')

    // Enregistrer dans l'historique
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    for (const email of recipients) {
      await supabase.from('notification_emails').insert({
        organization_id: organizationId,
        notification_type: notificationType,
        entity_type: entityType,
        entity_id: entityId,
        entity_name: entityName,
        recipient_email: email,
        email_subject: subject,
        email_body: body,
        sent_successfully: true
      })
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    })
  }
})
```

4. **Déployer la fonction** :
```bash
supabase functions deploy send-notification-email --project-ref VOTRE_PROJECT_REF
```

5. **Configurer les secrets** :
```bash
supabase secrets set RESEND_API_KEY=votre_cle_api_resend
```

### Option 2 : Service externe (SendGrid, Mailgun, etc.)

Intégrer directement dans `useNotifications.ts` :

```typescript
// Ajouter dans useNotifications.ts
const sendEmailNotification = async (notification: Notification, config: NotificationConfig) => {
  if (!config.email_enabled || config.email_recipients.length === 0) return;

  try {
    const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SENDGRID_API_KEY}`
      },
      body: JSON.stringify({
        personalizations: [{
          to: config.email_recipients.map(email => ({ email })),
          subject: notification.title
        }],
        from: { email: 'noreply@votredomaine.fr' },
        content: [{
          type: 'text/html',
          value: notification.message
        }]
      })
    });

    if (response.ok) {
      console.log('✅ Email envoyé avec succès');
    }
  } catch (error) {
    console.error('❌ Erreur envoi email:', error);
  }
};
```

---

## 🧪 Tests

### 1. Activer les notifications

1. Connectez-vous en tant qu'**admin**
2. Menu utilisateur → **Gestion des notifications**
3. Activez les alertes souhaitées
4. Configurez les seuils
5. Activez l'envoi d'emails
6. Ajoutez votre adresse email
7. Cliquez sur **Sauvegarder**

### 2. Créer des données de test

```sql
-- Véhicule avec vidange proche
UPDATE vehicles
SET 
  kilometrage = 48000,
  dernier_vidange_km = 45000,
  intervalle_vidange = 5000
WHERE immatriculation = 'AB-123-CD';

-- Chauffeur avec FCO expirant bientôt
UPDATE drivers
SET fco_expiry_date = CURRENT_DATE + INTERVAL '15 days'
WHERE nom = 'Dupont';
```

### 3. Vérifier les notifications

- Retournez au **Tableau de bord**
- Cliquez sur l'icône 🔔 en haut à droite
- Vous devriez voir les nouvelles alertes

---

## 📝 Notes importantes

1. **Configuration SMTP** : Vous devez configurer un service d'envoi d'emails (SendGrid, Mailgun, Resend, etc.)
2. **Limites gratuites** :
   - Resend : 100 emails/jour gratuit
   - SendGrid : 100 emails/jour gratuit
   - Mailgun : 1000 emails/mois gratuit
3. **SPF/DKIM** : Configurez correctement votre domaine pour éviter que les emails soient marqués comme spam
4. **Test** : Testez toujours avec une adresse email de test avant d'activer en production

---

## ✅ Checklist de déploiement

- [ ] Exécuter le script SQL `add-notification-config-column.sql`
- [ ] Créer un compte sur Resend.com ou SendGrid
- [ ] Créer et déployer la Supabase Edge Function
- [ ] Configurer les secrets (API keys)
- [ ] Tester avec des données de test
- [ ] Configurer les alertes dans l'interface admin
- [ ] Ajouter les destinataires d'emails
- [ ] Activer l'envoi d'emails
- [ ] Surveiller les logs pour détecter les erreurs

---

## 🆘 Support

Si vous rencontrez des problèmes, vérifiez :
1. Les logs de la console (F12)
2. Les logs de Supabase Edge Function
3. La configuration SMTP (clés API valides)
4. Les données de test (dates/km correctes)
