# Kiraya

Broker-free flats, PGs and rooms for rent in Chandigarh Tricity (Chandigarh, Mohali, Panchkula, Zirakpur, Kharar, New Chandigarh).

One Nuxt 4 codebase gives you:

- **Website** with search pages Google can index
- **Web app** for owners to post and manage listings
- **Mobile app** as an installable PWA (Android and iPhone: open the site → "Add to Home screen" / "Install app")

Stack: Nuxt 4 · Nuxt UI 4 · Tailwind 4 · Supabase (database, login, photo storage) · Leaflet + OpenStreetMap maps · Vercel hosting. Everything starts on free plans.

- **Live site:** https://kiraya.live (`www.kiraya.live` redirects there; the old https://kiraya-one.vercel.app still works)
- **Code:** https://github.com/Abhikd18/Kiraya (every push to `main` redeploys on Vercel)
- **My profile:** `/profile` (see section 6) · **Owner and broker dashboard:** `/dashboard` (see section 6b)
- **Super admin dashboard:** `/admin` (see section 7)

---

## 1. Run it on your computer

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000.

Without Supabase keys, Kiraya runs in **demo mode**: 12 sample Tricity listings, a name-only demo login, and new listings saved in your browser. Use it to try every screen.

## 2. Connect Supabase (real database and login), about 5 minutes

1. Create a free project at https://supabase.com (choose the **Mumbai** region).
2. Go to **SQL Editor → New query**, paste everything from `supabase/schema.sql` and click **Run**. The file is safe to run again whenever it changes; it never deletes your data.
3. Go to **Project Settings → API Keys** and copy the **Project URL** and the **Publishable key** (`sb_publishable_…`, or the legacy **anon public** key `eyJ…`). Never use the secret / `service_role` key in the app.
4. Copy `.env.example` to `.env` and fill them in:
   ```
   NUXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NUXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...
   NUXT_PUBLIC_SITE_URL=http://localhost:3000
   ```
5. **Authentication → URL Configuration:** set the Site URL to `https://kiraya.live`, and add `https://www.kiraya.live/**`, `https://kiraya.live/**`, `https://kiraya-one.vercel.app/**` and `http://localhost:3000/**` to Redirect URLs.
6. Restart `pnpm dev`. The yellow demo banner disappears.

### Email login

Users type their email and get a **"Sign in" link**. The link works once, in any browser or phone, and each new email cancels the older ones. If a link is expired or already used, the app shows a clear message and asks for a new one.

- **Free email limit:** Supabase's built-in email sends only about **2 login emails per hour** for the whole project. That's fine for testing, but not for real users.
- **Before launch, connect your own email service** in **Authentication → Emails → SMTP Settings**. This removes the 2-per-hour limit and unlocks the email templates.

#### Email with Resend (free: 3,000 emails/month, 100/day)

Resend only sends to other people from a **domain you own** (e.g. `kiraya.in`). Without a domain it can only send to your own Resend account email.

1. Sign up at https://resend.com → **Domains → Add domain** → enter your domain (region: Tokyo or Singapore is closest to India).
2. Add the DNS records Resend shows (MX, TXT for SPF/DKIM) at your domain registrar, then click **Verify** (usually minutes, can take a few hours).
3. **API Keys → Create API key** (permission: **Sending access**, domain: yours). Copy it once; Resend never shows it again. Never put it in the app or `.env`.
4. Supabase → **Authentication → Emails → SMTP Settings** → turn on **Enable custom SMTP**:
   - Sender email: `noreply@your-domain` · Sender name: `Kiraya`
   - Host: `smtp.resend.com` · Port: `465` · Username: `resend` · Password: the API key
5. **Authentication → Rate Limits:** raise **Rate limit for sending emails** (e.g. 60 per hour; Resend's free plan allows 100 emails a day).
6. **Authentication → Emails → Templates → Magic Link:** put the code in the subject and body, e.g. subject `Your Kiraya login code: {{ .Token }}` and `<p>Your login code: <strong>{{ .Token }}</strong></p>` plus a button to `{{ .ConfirmationURL }}`. The code length (6–10 digits) is set in **Sign In / Providers → Email → Email OTP Length**; the app accepts any of them.
7. **Templates → Confirm signup:** the same, e.g. subject `Your Kiraya sign-up code: {{ .Token }}`. The Sign up page asks for the code.
8. **URL Configuration:** Site URL `https://kiraya.live`; Redirect URLs must include `https://kiraya.live/**`, otherwise email and Google logins land on the home page instead of where the person was going.

### Sign up (`/signup`)

People can create an account in two ways:

- **Sign up with Google**: one tap, no email needed (Google must be switched on).
- **Email + password**: name, email, password (8+ characters, letters and numbers), "I am a…" (Tenant / Student / Owner / Broker) and an optional mobile number. Supabase sends a confirmation email; the person enters the code on the page or taps the link. Name, role and mobile go into their profile automatically.

Supabase settings: **Authentication → Sign In / Providers → Email**: keep **Confirm email** on and set **Minimum password length** to 8. The code only appears in the email after step 7 above (which needs custom SMTP); until then people tap the link.

Signing in with an email link still works too and creates an account if the email is new.

**SMS / mobile OTP is not included** because it isn't free: every SMS provider (MSG91, Twilio, etc.) charges per message, and business SMS in India also needs DLT registration. Supabase supports it later under **Authentication → Sign In / Providers → Phone**.

### Password login

Any logged-in user can set a password in **My profile → Password** (at least 8 characters, letters and numbers) and then use **Log in with email and password** on the login page. There's no separate "forgot password" email: users log in with Google or an email link and set a new password in My profile. This needs the **Email** provider switched on in **Authentication → Sign In / Providers** (it is by default).

### Google login (optional, recommended)

Go to **Authentication → Sign In / Providers → Google**, turn it on and paste a Client ID and Secret from Google Cloud Console (OAuth client, type "Web application"). Add the redirect URL that Supabase shows you to the Google OAuth client. Google login has no email limits.

**Free plan notes:** Supabase pauses a free project after about a week with no database activity (open the dashboard to wake it). Free storage is 1 GB, so photos are compressed in the browser before upload.

**Privacy built into the database:** the "House no. / full address" field is never readable from the app, and owner phone numbers are only shown to logged-in users.

## 3. GitHub

The code is at https://github.com/Abhikd18/Kiraya. To publish changes:

```bash
git add .
git commit -m "Describe the change"
git push
```

`.env` is in `.gitignore` and is never committed.

## 4. Vercel

The project `kiraya` on the `abhikd18` Hobby account is connected to the GitHub repo, so every `git push` to `main` deploys https://kiraya.live automatically (about 1 minute).

**Domain:** `kiraya.live` was bought at Hostinger. Its DNS stays at Hostinger (**hPanel → Domains → kiraya.live → DNS / Nameservers**) with two records: **A** `@` → `216.198.79.1` and **CNAME** `www` → `15a9393fc3974aed.vercel-dns-017.com` (values from Vercel → kiraya → Settings → Domains). Vercel serves the site on `kiraya.live`, redirects `www.kiraya.live` to it (308, set in Vercel → Settings → Domains → www.kiraya.live → Edit), and renews the HTTPS certificate automatically.

The three `NUXT_PUBLIC_…` values are set in **Vercel → kiraya → Settings → Environment Variables** (`NUXT_PUBLIC_SITE_URL` = `https://kiraya.live` for Production). If you change one there, redeploy (**Deployments → ⋯ → Redeploy**) for it to take effect.

The old address `kiraya-one.vercel.app` redirects to `kiraya.live` (Vercel → Settings → Domains → kiraya-one.vercel.app → Edit).

**Important:** Vercel's free Hobby plan is for personal, non-commercial use. It's fine while you build and test. Move to Vercel Pro (or another host) before you start charging for anything.

### Google search and sharing

- **Sitemap:** https://kiraya.live/sitemap.xml lists the main pages, a search page per city and every live listing (refreshed hourly, `server/routes/sitemap.xml.ts`). Submit it once in **Google Search Console** (https://search.google.com/search-console → add `kiraya.live` → verify with a TXT record at Hostinger → Sitemaps).
- **robots.txt** (`public/robots.txt`) keeps private pages (admin, dashboard, profile, login, sign up, saved, alerts) out of Google.
- **Structured data** (`app/utils/structuredData.ts`) tells Google what each page is: the home page describes Kiraya (Organization and WebSite), search pages list their homes with breadcrumbs, and each listing gives its rent, area, rooms, location and whether an owner or broker posted it. Check a page with Google's Rich Results Test (https://search.google.com/test/rich-results).
- **City pages** (`/rent?city=Mohali` etc.) open with a short guide to renting in that city, its usual rents and links to popular sectors. The text is in `CITY_INFO` in `app/utils/localities.ts`.
- Every page has a canonical link to its `kiraya.live` address. Shares on WhatsApp/Facebook/X show `public/og-image.png`; a listing shows its own title and first photo.
- Security headers (no sniffing, no framing by other sites, limited browser permissions) are set in `routeRules` in `nuxt.config.ts`.

## 5. Mobile app

- **Now (free):** Kiraya is a PWA. On Android Chrome, users get an "Install app" prompt. On iPhone Safari: Share → Add to Home Screen.
- **Play Store later:** paste your live URL into https://www.pwabuilder.com to generate an Android package (Trusted Web Activity) and upload it with a Google Play developer account. Or wrap the site with Capacitor if you need native features such as push notifications.

## 6. My profile (`/profile`)

Every logged-in user can set or change their **password** and edit their **name**, **mobile number** (filled in automatically when they post), **I am a…** (Tenant, Student, Owner or Broker / agent) and **city**. Open it by clicking your name in the header or **My profile** on the dashboard; it also has **Log out**. Users whose role is Broker get "Broker / agent" pre-selected when posting. The login email can't be changed there, and users can't unblock themselves (the database prevents it). Admins see each user's role, city and phone in **Admin → Users** and can filter by role.

## 6b. Owner and broker dashboard (`/dashboard`)

Owners and brokers use the same account type; when posting, they choose **Owner** or **Broker / agent**, and broker listings show a "Broker" label. In **My listings** each listing has:

- **Edit:** opens the same 6-step form filled in with the listing. Change anything (type, location and map pin, details, rent, photos, phone), jump between steps at the top, then tap **Save changes** on the last step. The "House no. / full address" box starts empty because it's stored privately; leave it empty to keep the saved address. Editing doesn't change the status or the 30-day expiry.
- **Mark as rented**, **Pause**, **Make live (30 days)** and **Delete**.
- In a listing's last 7 days it shows **"Leaves search in N days"** and a **Renew (30 days)** button. The database never lets a listing stay up more than 30 days at a time.

An **Edit listing** button also appears on the property page for its owner (and for admins).

### Posting rules

- **Sector / area** is chosen from a list for each city (`LOCALITIES` in `app/utils/localities.ts`). Typing "22" finds "Sector 22" and "ph 7" finds "Phase 7". An area that isn't listed can still be typed in, and it's tidied up the same way ("sec 9c" becomes "Sector 9C").
- **Broker fee:** brokers must state what tenants pay them (15 days' rent, 1 month's rent, a fixed amount, no fee, or their own wording). It's shown on the listing as **Brokerage**. The database refuses a broker listing without a fee, so older broker listings need a fee added through **Edit**.
- **Views** count once per browser per day. Visits by the listing's owner and by admins aren't counted.

## 6c. Saved homes and home alerts

- **Saved homes** (the heart) are kept in the user's account, so they show on every device they log in on. Homes saved before logging in move into the account at the next login. Without an account they stay on that device.
- **Home alerts** (`/alerts`): on a search page, **Alert me** saves the current city, type and budget. When a matching home is posted, the user gets one email with the listing and a link to stop that alert. Each user can keep up to 10 alerts, and they manage them at `/alerts`. The person who posted the home isn't emailed about it.

**Switch on alert emails (one time, free):**

1. Run the latest `supabase/schema.sql` in **SQL Editor**. It adds the tables and turns on the `pg_net` extension that sends the emails. If it can't turn it on, switch on **pg_net** in **Database → Extensions**.
2. In Resend: **API Keys → Create API key**, name `kiraya-alerts`, permission **Sending access**, domain `kiraya.live`. Copy it.
3. In Supabase **SQL Editor**, run this with your key (it's stored encrypted in Supabase Vault and never reaches the app or GitHub):
   ```sql
   select vault.create_secret('re_your_key_here', 'resend_api_key');
   ```
   To replace it later: `select vault.update_secret((select id from vault.secrets where name = 'resend_api_key'), 're_new_key');`

Until a key is stored, alerts are still saved but no emails go out. Emails come from `alerts@kiraya.live`. They share Resend's free limit with login emails (100 a day, 3,000 a month), and each new listing emails at most 100 people. To see Resend's latest replies, run `select status_code, content from net._http_response order by created desc limit 5;`.

## 7. Super admin dashboard (`/admin`)

Super admins manage everything from one page. Everyone else is refused by the database itself, not just hidden in the app.

**Make someone a super admin** (they must have logged in once). In Supabase **SQL Editor**, run:

```sql
insert into public.admins (user_id)
select id from auth.users where email = 'their@email.com';
```

To remove an admin: `delete from public.admins where user_id = (select id from auth.users where email = 'their@email.com');`

Admins see an **Admin** link in the header and an **Admin panel** button on their dashboard.

| Tab | What you can do |
|---|---|
| **Overview** | Counts of live, paused, rented and expired listings, users, open reports and unverified listings. Tap a count to open that list. |
| **Listings** | Every listing in any status, with search and filters. **Edit** any listing, **Publish** (live for 30 days), **Pause** (hidden from search), **Mark rented**, **Verify / Remove verified** (the green badge), **Delete**. |
| **Users** | Every account (tenants, students and owners all use the same kind of account). **Block** stops the user from posting or editing and pauses their live listings (they can't put them back up); **Unblock** lets them post again. **Listings** shows that user's listings. |
| **Reports** | Reports sent with "Report this listing". **Pause listing**, **Resolved**, **Dismiss**. |

Deleting an account completely is done in Supabase: **Authentication → Users** (this also deletes their listings).

## Project structure

```
app/
  pages/            index (home), rent (search), property/[id], post (6-step form, also edits), profile,
                    login, dashboard (my listings), admin (super admin), saved, alerts, terms, privacy
  components/       header, mobile tab bar, listing card, filters, map, etc.
  composables/      useSupabase, useAuth, useListings (Supabase or demo mode), useAlerts, useAdmin, useLeaflet
  data/             demo listings
  utils/labels.ts   cities, property types, amenities, formatting helpers
  utils/localities.ts  sectors and areas per city, city guides
  utils/structuredData.ts  Google structured data (JSON-LD)
shared/types/       Listing types used everywhere
supabase/schema.sql database tables, security rules, admins, photo storage, saved homes and alerts
public/             PWA manifest, service worker, app icons
```

## Next features (from the blueprint)

- Paid SMS OTP login (MSG91 or Firebase) once you have budget
- In-app chat and visit booking
- Verified owner badge with DigiLocker / eKYC
- Featured listings with Razorpay
- Sector rent guide pages for SEO
