# OmniFlow — Next.js 15 + Supabase (Vitrine + App + WhatsApp Cloud API + Nova IA)

Projet complet prêt à déployer en HTTPS sur **Netlify** ou **Vercel** pour tester réellement vos réseaux et **Nova IA**.

## Ce qui est inclus

- **`/`** : Page d'accueil publique & tarifs (modèle Chatwoot) avec bouton flottant **Discuter avec nous** relié à `/api/nova/chat`.
- **`/login` & `/signup`** : Authentification réelle **Supabase Auth** (+ `/auth/callback`).
- **`/dashboard`, `/inbox`, `/nova`, `/integrations`** : Espace connecté multi-tenant protégé par middleware et RLS Supabase.
- **`/api/webhooks/whatsapp`** : Webhook officiel **Meta WhatsApp Cloud API** (`GET` vérification + `POST` réception dans Supabase).
- **`/api/messages/send`** : Envoi sortant réel via **WhatsApp Cloud API** + sauvegarde Supabase.
- **`/api/nova/chat`** : Route serveur **Nova IA** compatible **Gemini API** (`GEMINI_API_KEY`) ou **OpenAI** (`OPENAI_API_KEY`), avec fallback propre si aucune clé n'est encore renseignée.

## Déploiement rapide (10 minutes)

1. **Base de données Supabase** :
   - Créez un projet gratuit sur [supabase.com](https://supabase.com).
   - Ouvrez le **SQL Editor** et exécutez `supabase/migrations/0001_phase1_init.sql`.
   - Récupérez `Project URL`, `anon key` et `service_role key`.
2. **Variables d'environnement** :
   - Copiez `.env.example` vers `.env.local` (en local) ou ajoutez ces variables dans **Netlify / Vercel**.
   - Pour **Nova IA**, renseignez `GEMINI_API_KEY` (recommandé) ou `OPENAI_API_KEY`.
3. **Lancer en local** :
   ```bash
   npm install
   npm run dev
   ```
4. **Connecter WhatsApp Cloud API (test gratuit Meta)** :
   - Déployez d'abord le projet en **HTTPS** sur Netlify (`netlify.toml` déjà inclus) ou Vercel.
   - Dans **Meta Developers** → *WhatsApp* → *Configuration*, renseignez :
     - **Callback URL** : `https://VOTRE-DOMAINE/api/webhooks/whatsapp`
     - **Verify Token** : la valeur de `WHATSAPP_VERIFY_TOKEN`
   - Ajoutez `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` et `DEFAULT_ORGANIZATION_ID` dans vos variables d'environnement puis redéployez.
