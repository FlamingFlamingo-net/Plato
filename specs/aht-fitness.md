# AHT Fitness

Formerly "Plato" (working name); renamed to the client's brand on 2026-10-27.

A nutritionist gives each patient a weekly diet. The patient follows it on the phone and sends a photo of each meal.

**Status:** built (v1) + security fixes + patient export + print weekly diet + close account. Patient activity dashboard: all 3 slices built (activity log, progress photos, nutritionist home with feeds); Pendientes confirmed by the client. Parked: Online plan, Legal.
**Offline:** off.
**Source:** triage of nutrimind.net features, rows 1–10 (P0).

## v1 (floor)

Time to demo: 10 minutes. Two devices: a laptop (nutritionist) and a phone (patient).

1. On the laptop, open the site. Sign up as a nutritionist with email and password.
2. Click **New patient**. Type the name, sex, birth date, and height. Save.
3. Add a measurement: weight, body fat %, waist. Save.
4. Open the **Diet** tab. Type the meals for Monday to Sunday. Save.
5. Click **Copy invite link**. Send the link to the phone (WhatsApp or any chat).
6. On the phone, open the link. Set a password. Tap **Install app**.
7. The installed app shows **Today**: the meals for today, in order.
8. Tap **Log** on lunch. Take a photo. Add a short note. Send.
9. The plate on **Today** fills one slice.
10. On the laptop, open the patient. The **Meal log** tab shows the photo with the date and meal.
11. Click **Seen**. On the phone, the meal shows "Seen by your nutritionist" after a refresh.
12. The patient opens **Progress**. The weight chart shows the first point.

## Offline

Off. The app needs a connection to save.
The installed app opens with no signal. It shows "No connection. Try again when you are online."
A photo is not lost: the patient can retake it when the connection is back. v1 does not keep it on the phone.

## Look & feel

- Three words: fresh, warm, encouraging.
- Must not look like: a hospital record system or a spreadsheet.
- Signature: **the plate**. On Today, a round plate has one slice per meal. A slice fills when the patient logs that meal. Only this product has it.
- UI language: Spanish (Mexico). Spec and code comments: English.
- Voice: short and kind. "¡Bien! Comida registrada." Not "Registro creado exitosamente."

## Later (ceiling)

| Item | Why it can wait | What v1 must not block |
|---|---|---|
| Print / PDF of the weekly diet (P1) | Patients can read it in the app. | Keep diet meals as structured rows, not one text blob. **Now specced:** see "Feature: Print the weekly diet". |
| Exercise log (P1) | Not in the core loop. | Logs are per patient and per date. A second log type fits the same shape. **Now specced** inside "Feature: Patient activity dashboard". |
| Goals and mood check-in (P1) | Nice for motivation. Not needed to demo. | Patient owns their own records. |
| Patient rates the day (P1) | Photos already show compliance. | Logs have a date field. |
| Appointments and "next appointment" (P1) | The nutritionist uses their own calendar today. | None. |
| Comments on a meal photo (P1) | "Seen" closes the loop in v1. | Each log has an id. Comments attach to it later. **Now specced** as "Feature: Photo feedback" (comment + 1-3 stars, meal and progress photos). |
| Saved diet templates (P1) | Typing one diet is enough to demo. | Diets are their own records, not fields on the patient. A template is a diet with no patient. |
| Clinic logo (P1) | Looks are fine without it. | One nutritionist record holds clinic details. |
| Recipes, macros, food exchange tables, visual diets (P2) | They need a licensed food database. That is a content project. | Meals stay free text in v1. A later version links a meal to foods. |
| Clinical, lab, and body-photo records (P2) | Health data needs stricter rules and a privacy notice. | Private notes already live apart from shared data. **Body (progress) photos now specced** inside "Feature: Patient activity dashboard"; clinical and lab records stay P2. |
| Sports and pediatric tools (P2) | Specialist users. | Measurements are one row per date. More fields fit later. |
| AI features (P2) | They cost money per use, and the nutritionist must check every result. | None. |

## Who

| Role | Can see | Can do |
|---|---|---|
| Visitor | Sign-in page. Join page from an invite link. | Sign up as a nutritionist. Accept an invite. |
| Nutritionist | Only their own patients and all of their data. | Add and edit patients, measurements, diets, and private notes. Copy and reset invite links. Mark meal logs as seen. |
| Patient | Only their own diet, measurements, and meal logs. Never private notes. Never other patients. | Log a meal with a photo and a note. Delete their own log within the same day. |
| Staff (you) | Admin screen. | Fix data and accounts. |

Patients do not sign up alone. A patient account starts from a nutritionist's invite link.

## Happy path

1. The nutritionist signs up.
2. The nutritionist adds a patient.
3. The nutritionist records the first measurement.
4. The nutritionist types the weekly diet.
5. The nutritionist sends the invite link.
6. The patient sets a password and installs the app.
7. The patient sees today's meals.
8. The patient logs a meal with a photo.
9. The nutritionist sees the photo and marks it seen.
10. The patient sees "seen" and their weight chart.

## Not now

- App Store and Play Store listings. The Install button does this job.
- Email. Invites and password resets go by link, sent by the nutritionist.
- Payments and licences.
- Clinics with many nutritionists.
- Chat.
- Food database, recipes, and nutrient math.
- AI.

## Risks

- **Health data.** Use fake patients until a privacy notice (aviso de privacidad) exists. Real patient data needs it under Mexican law.
- **Lost password.** v1 has no email. The nutritionist clicks **Reset access** and sends a new link. The old link stops working.
- **A leaked invite link** lets someone else claim the patient. Links work once and expire after 7 days.
- If the server is off, nobody can save. Photos taken then must be retaken.
- Photos live on the server disk. If the disk is lost without a backup, the photos are lost.
- A refused save shows the old value and a short reason. Typed text is not dropped.

## Acceptance

Run on the current release. Mark each step pass or fail. Last run: 2026-10-19, headless Chrome (laptop 1280 px + phone 390 px emulation), `tools/e2e.mjs` 22/22 and `tools/api_check.py` 42/42.

1. Do the v1 steps 1–12 on a laptop and a phone. **Pass** (phone emulated in Chrome). Real phone: not checked yet.
2. Refresh both devices. Expect every change to still show. **Pass.**
3. Sign up a second nutritionist in a private window. Expect an empty patient list. Open the first patient's page address directly. Expect "not found". **Pass** ("No encontrado").
4. Sign in as the patient. Open the private notes address directly. Expect "not found". **Pass** (API returns nothing; the nutritionist screen sends the patient away).
5. Use the invite link a second time. Expect "This link was already used." **Pass** ("Este enlace ya se usó").
6. Turn the phone network off. Open the installed app. Expect it to open and show the no-connection message. **Pass** with the server stopped in Chrome. Installed app on a real phone in airplane mode: not checked yet (needs HTTPS).

## Open questions

1. Product name? **Recommended:** keep "Plato" as the working name. Rename before launch. *(Answered 2026-10-27: renamed to the client's brand, "AHT Fitness".)*
2. UI language? **Recommended:** Spanish (Mexico) only in v1. English later.
3. Fixed meal slots? **Recommended:** yes, five: breakfast, morning snack, lunch, afternoon snack, dinner. The nutritionist can leave a slot empty.
4. Does a diet repeat every week? **Recommended:** yes. One active diet per patient. A new diet replaces it.
5. Can a patient see their measurements? **Recommended:** yes, all of them. Private things go in notes.

---

## Direction (owner, 2026-10-26)

**Both:** the live MVP launches with **the direct client only**, run as if AHT Fitness were their own platform; the code keeps the **multi-nutritionist platform** shape (data per nutritionist, shared catalogue later) so it can scale if it succeeds. Narrowing to a single-client app only if that proves to bring large value. Consequence: client-specific looks and texts are a theme/setting, never hard-coded.

## Decisions (made during build)

- Open questions 1–5: the recommended answers apply (AHT Fitness, Spanish UI, five fixed slots, one weekly diet that repeats, patient sees all measurements).
- The diet is one record per patient with the week in a structured `meals` field (day → meal → text), not 35 separate rows. One save, no half-saved weeks. A later version can still link a meal to foods.
- Patients pick their own email when they accept the invite. The nutritionist never sees or types a patient password.
- Meal photos are private files: only the patient and their nutritionist can open them.
- A patient can delete their own photo on the same day (UTC). Small extra: the overview shows BMI when height is known.
- PocketBase JS SDK not used (not on the approved library list). Screens use plain `fetch` in `js/api.js`.
- Basecoat CSS 1.0.2 is a local copy in `pb_public/vendor/` so the installed app opens with no signal. No Tailwind, no Basecoat JS.

---

## Security (audit 2026-10-23, fixed)

`pb-audit` found five things. All are fixed in `pb_migrations/1761264000_plato_security.js` and `docker-compose.yml`. Checks: `tools/api_check.py` 49/49.

| # | Was | Now |
|---|---|---|
| 1 | A nutritionist could pick a patient's email and password, then sign in as that patient. | Only the invite link sets a patient's email. The patient picks it. |
| 2 | No limit on wrong passwords. | 10 sign-in tries per minute per address. Then: "Demasiados intentos. Espera un minuto." |
| 3 | A nutritionist could switch on "show email" for a patient. | Blocked. The nutritionist never sees the patient's email. |
| 4 | Invite links could be guessed without limit (very hard anyway: 40 random characters). | 20 invite-link requests per minute per address. |
| 5 | Anyone on the same Wi-Fi could open the server over plain HTTP. | Only this PC can open it. For a phone test, open it to the network for that session only. |

Risk to remember when it goes online: limits count per address. Behind a proxy, every user can look like one address. `pb-deploy` must set the trusted proxy header.

---

## Online (live since 2026-10-29)

**Host:** Fly.io, one always-on machine in Dallas (`dfw`, closest to Mexico) with one 3 GB disk.
**Address:** `https://aht-fitness.fly.dev` (Fly app `aht-fitness`, HTTPS included; Fly app names can't be renamed). An own domain later means everyone reinstalls and signs in again, so decide it before many users join. **Owner, 2026-10-30: stay on `aht-fitness.fly.dev` until further notice.**
**Cost:** about US$4–5 a month (Fly pricing page, checked 2026-10-28: 512 MB machine $3.69/month in the cheapest regions, Dallas not checked; disk $0.15/GB/month ≈ $0.45; traffic $0.02/GB). No free tier: a card is on the account. Backups free (Cloudflare R2, 10 GB free) — not set up yet.
**Never delete:** the Fly volume `pb_data`. It holds every account, diet, and photo.

| Topic | Decision |
|---|---|
| Sleep | Off. The machine never stops (sign-in breaks if it sleeps). |
| Servers | Exactly one. Never scale out. |
| Install button | Works: HTTPS is included. |
| Photos | On the server disk (fine to a few GB). Cloud bucket later. |
| Backups | **Deferred (owner, 2026-10-29: "way further down the line").** Only Fly's daily volume snapshots exist (kept **7 days**, owner 2026-10-30; same provider as the app, so not a real backup). Later: nightly PocketBase backup to a **separate** R2 bucket, keep 7; keys typed by the owner in the admin screen. |
| Rate limits | Count the real user address from Fly's `Fly-Client-IP` header, only on Fly (migration `1762214400`; checked live: the 11th wrong sign-in from one address is refused). |
| Accounts | Nutritionist accounts are created by the admin in `/_/` (owner, 2026-10-29); public sign-up is closed (migration `1762214460`). Patients join with their nutritionist's invite link. |
| Deploy | `fly deploy --app aht-fitness --ha=false` from the repo (`fly.toml`, `Dockerfile` bakes in `pb_public`, `pb_hooks`, `pb_migrations`; `.dockerignore` keeps local data, demo logins and tests out). Disk snapshots: daily, kept 5 days (Fly default). |
| Admin | Owner creates the admin account over `fly ssh console`. The agent never sees the password. |
| Email | Not needed in v1 (invites and resets are links). Needed before password-reset or admin 2-step codes. |
| Data | Starts empty. No demo data online. The owner chose to go live for real patients (no test copy) and to **skip the privacy notice and consent for now** (2026-10-29). Legal L1/L2 stay open: the notice and express consent are legally required for health data. |

Risks:
- Health data is "sensitive" under Mexican law (LFPDPPP). Real patients need a privacy notice and their express consent. The notice must say the data is stored in the USA.
- One machine: if it restarts, the app is gone for about a minute.
- A host outage takes the app down until it returns. Backups protect data, not uptime.

Acceptance (online): open the address on a real phone, tap Instalar app, do the v1 demo, refresh; airplane mode opens the app; a backup file exists in the bucket.

Alternatives checked (2026-10-23): PocketHost (managed PocketBase, $9.99/mo or ~$5/mo yearly; 250 MB database cap) — simpler, costs more, less control. Hetzner US VPS — now about $20/mo after its June 2026 price rise. A small VPS (DigitalOcean etc., price not checked) — we would patch and secure the server ourselves.

---

## Legal (parked — no action until before real patients)

Not legal advice. A map of what to ask a lawyer. Checked 2026-10-23.
**Rule until then:** fake data only. Invite no real patients.

### Must clear before real patients

| # | Topic | What it means for AHT Fitness | Ask the lawyer |
|---|---|---|---|
| L1 | Data protection law: LFPDPPP 2025 (in force 2025-03-21; authority SABG, ex-INAI) | Health data is sensitive. It needs a privacy notice and express consent. The notice says data is stored in the USA (Fly.io, Dallas). | What form of consent? Is a checkbox at join enough? |
| L2 | Roles | The nutritionist is the controller (*responsable*). AHT Fitness is the processor (*encargado*). | Terms of use and a processing contract with each nutritionist. A privacy notice for nutritionists' own data. |
| L3 | ARCO rights (access, correction, deletion, objection) | Patients can ask for their data or its deletion. AHT Fitness needs export and close-account (features below). | Response deadlines. Who answers: the nutritionist or us? How does the nutritionist check the requester's identity before handing over data? How should the file be delivered securely (in person, paper, WhatsApp, email)? |
| L4 | Clinical record retention (NOM-004-SSA3-2012) | Records are kept at least 5 years after the last consultation. This conflicts with deletion. | Are a nutritionist's notes and measurements a clinical record? Archive instead of delete? |
| L5 | Breaches | A leak brings notice duties and fines. | What to do and whom to tell if data leaks. |

### Lower urgency

| # | Topic | Note |
|---|---|---|
| L6 | Electronic health record certification (NOM-024-SSA3-2012, DGIS) | AHT Fitness is a diet tool, not a full record system. Ask if certification applies, mainly before selling to clinics or government. |
| L7 | Trademark | "AHT Fitness" is the client's brand: confirm the client owns it (IMPI) before buying a domain; the app name follows it. |
| L8 | Nutrimind | Use features as ideas only. Never copy their text, images, recipes, or food tables. |
| L9 | Minors | Pediatric patients need a parent or guardian's consent. Keep minors out until then. **Specced:** "Feature: Age limits" (no progress photos under 18, enforced by the server; no guardian unlock). |
| L10 | Charging money | Taxes and invoices (SAT, CFDI). PROFECO if selling to consumers. |
| L11 | AI features | Health advice from AI carries liability. The nutritionist always decides. |
| L12 | Users in Spain | GDPR applies. Separate project. |

Already fine: MIT license for our code; Basecoat keeps its own MIT license.

---

## Feature: Export a patient's data (built)

**What:** the nutritionist downloads everything AHT Fitness holds about one patient. Use it when the patient asks for their data (L3), or when the patient moves to another nutritionist.

**Who:** the nutritionist of that patient only. Patients do not export by themselves in this version (the nutritionist is the controller, L2).

**Demo loop (2 minutes):**
1. Open a patient. Open the **Acceso** tab.
2. Click **Exportar datos**.
3. A printable page opens: profile, measurements with the weight chart, the weekly diet, and every meal log with its photo, date, meal and note.
4. Click **Guardar PDF**. The browser saves an A4 PDF.
5. Click **Descargar datos (JSON)**. The browser saves one `.json` file with the same data, readable by other software.

**Rules:**
- The export uses the same access rules as the patient page. Another nutritionist gets "No encontrado".
- Private notes are left out by default. A checkbox **Incluir notas privadas** adds them in their own section, "Notas privadas de la nutrióloga/o". The nutritionist decides per export (open question 1).
- The patient's email is **not** in the export. Since the security fix the nutritionist cannot see it, and the patient already knows it. Passwords and invite links are never in it. (Changed during build.)
- Photos are in the PDF. The JSON lists each photo by date, meal and file name; the photos stay in the PDF.
- Nothing is changed by an export.

**Screens and files:** `pb_public/export.html` + `js/export.js` (A4 print styles, the profile's PDF rules). A button on the Acceso tab. No new collection, no hook: the page reads the APIs the nutritionist can already read.

**Acceptance:**
1. Export the demo patient Ana. Expect 4 measurements, the chart, 7 days of diet, 2 photos and no private notes. Tick **Incluir notas privadas**: expect 1 note. Expect the same counts in the JSON.
2. The PDF is A4 (595 × 842 pt), and no photo is cut across two pages.
3. As a second nutritionist, open Ana's export address. Expect "No encontrado".
4. Signed in as Ana, open the export address. Expect to be sent back to Today.

**Result (2026-10-24, `tools/docs_check.mjs`, throwaway server):** acceptance 1–4 pass. PDF: A4 portrait on every page; each photo whole on one page; no notes unless ticked; no email in PDF or JSON.

**Later:** the patient exports from their own app; one ZIP with full-size photos; a log of who exported and when.

**Not now:** automatic emails with the file (no email in v1).

---

## Feature: Close a patient's account (built)

**What:** the nutritionist closes a patient's account when the patient asks (L3) or stops treatment. Default is **archive**, not delete, because clinical records may need to stay 5 years (L4). Permanent deletion is a second, separate step.

**Who:** the nutritionist of that patient only.

**Demo loop (3 minutes):**
1. Open a patient. Open the **Acceso** tab. Click **Cerrar cuenta**.
2. A dialog explains in one paragraph: the patient can no longer sign in; the data is kept, read-only, for the retention period; nothing is deleted.
3. Type the patient's first name to confirm. Click **Cerrar cuenta**.
4. The patient leaves the main list. A **Archivados** filter shows them, with the closing date.
5. On the phone, the patient's app goes to the sign-in page with "Tu sesión terminó. … Si tu cuenta se cerró o cambiaste de teléfono, habla con tu nutrióloga o nutriólogo." The old email and password no longer work. (Changed during build: closing clears the email, so the server cannot tell a closed account from a wrong password at sign-in.)
6. To undo: open the archived patient, click **Reactivar**, then make a new invite link. The old password does not come back.
7. To delete for good: open the archived patient, click **Borrar definitivamente**, read the 5-year warning, type the full name. All data and photos are deleted. This cannot be undone.

**Rules:**
- Closing: the server clears the patient's email, sets a random password, ends every session (new token key), and voids open invite links. A hook does this; rules cannot.
- Archived patient: nobody can add measurements, diet changes, meal logs or notes. The nutritionist can still read and export.
- No invite link for an archived patient.
- Permanent delete works only on an archived patient. It removes the patient, measurements, diet, meal logs, photos, notes and invites (they already delete together).
- Closing and deleting need the typed name, so one wrong click does nothing.

**Data:** `patients` gets `archived_at` (date, empty = active). Write rules on measurements, diets, meal_logs and patient_notes add `patient.archived_at = ""`. Patient delete rule adds `archived_at != ""`.

**Screens and files:** dialogs on the Acceso tab; an Archivados filter on the patient list; a closed-account message in the patient app; `pb_hooks/plato.pb.js` gets `POST /api/plato/patients/{id}/close` and `/reopen`; one new migration.

**Acceptance:**
1. Close Carlos. Expect him gone from the list and present under Archivados.
2. Try his old session and his old password. Expect both to fail.
3. Try to add a measurement to him (screen and API). Expect refusal.
4. Try to make an invite link for him. Expect refusal.
5. Reactivate him, make a link, join again. Expect it to work.
6. Archive and delete permanently. Expect his photos' addresses to return "not found".
7. As a second nutritionist, try close, reopen and delete on Carlos. Expect "No encontrado".
8. Try to delete an active patient directly through the API. Expect refusal.

**Result (2026-10-25, throwaway server):** acceptance 1–8 pass at the API (`tools/api_check.py`, 24 checks) and on screen (`tools/close_check.mjs`, 12 checks). Archived patients: own list (**Archivados**), every tab read-only, export still works.

**Later:** the patient asks to close from their own app (the nutritionist approves); automatic deletion 5 years after the last consultation; a log of closings and deletions.

**Not now:** closing a nutritionist's own account.

### Decisions (both features, accepted 2026-10-23)

1. Private notes in the export: the nutritionist decides per export (checkbox, off by default). Confirm with the lawyer later (L3, L4).
2. Retention: warn about 5 years; do not block permanent deletion. Confirm with the lawyer later (L4).
3. Closing needs no reason. One confirm step: type the patient's name.
4. Reactivation keeps old meal logs. Nothing is deleted on close.

---

## Feature: Print the weekly diet (built)

**What:** one A4 sheet with the whole week's diet, to print or save as PDF. Patients put it on the fridge. Nutritionists hand it over at the visit. From the Later list (P1).

**Who:** the nutritionist (for their patient) and the patient (their own diet). Same read rules as today: nobody else.

**Demo loop (2 minutes):**
1. Nutritionist: open Ana. Open the **Dieta** tab. Click **Imprimir semana**.
2. A print page opens: one A4 sheet, landscape. Days are columns (Lunes … Domingo). Meals are rows (Desayuno … Cena), each with its plate colour.
3. The top shows: plan name, patient name, "Plan de Laura Méndez · Consultorio Demo", and the date printed.
4. Click **Imprimir / Guardar PDF**. The browser print dialog opens.
5. Patient: on the phone, open **Hoy**. Tap **Imprimir mi semana**. The same sheet opens. On the phone it shows as a scrollable preview with the same print button.

**Rules:**
- Landscape A4, 12 mm margins. One sheet for a normal diet.
- A very long diet flows to a second sheet. The day names repeat at the top of each sheet. A meal cell never splits across sheets.
- An empty meal shows "—". A day with no meals still shows its column.
- No diet yet: the page says "Aún no hay dieta" and the print button is off.
- Only the diet. No measurements, no photos, no private notes.
- Unsaved changes in the Diet tab: the button asks "Guarda la dieta antes de imprimir" and does not open the page.
- Colours print (print-color-adjust: exact). The sheet stays readable in black and white: meal names are text, not only colour.
- Needs a connection (Offline: off). Offline, the page shows the no-connection message.

**Screens and files:** `pb_public/diet-print.html` + `js/diet-print.js` (`?id=` for the nutritionist; the patient's own id when signed in as a patient). A button on the Diet tab and on Hoy. The weekly-diet block is written once and reused later by the patient export.

**Acceptance:**
1. Print Ana's diet as the nutritionist. Expect 1 page, A4 landscape (842 × 595 pt), 7 columns, 5 rows, her plan name and the nutritionist's name.
2. Print the same diet as Ana from the phone. Expect the same content.
3. A test diet with long text in every meal. Expect 2 pages, day names on both, no meal cut across pages.
4. A patient with no diet. Expect "Aún no hay dieta" and no print button.
5. As a second nutritionist, open Ana's print address. Expect "No encontrado".
6. Black-and-white check: print preview in grey still shows every meal name.

**Result (2026-10-24, `tools/docs_check.mjs`, throwaway server):** acceptance 1–6 pass, plus "save before printing". Normal diet: 1 page, A4 landscape. Long diet: 2 pages, day names on both, no meal split. On a phone the sheet scrolls sideways with a hint. Owner tested print preview in the browser (2026-10-24): looks fine. Real printer: not available. Real phone print dialog: not checked yet.

**Later:** clinic logo on the sheet; the nutritionist's phone and next appointment; a portrait "one day per page" option; a shopping list from the week.

**Not now:** sending the PDF by email or WhatsApp from the app.

### Decisions (accepted 2026-10-23 with "build export + print")

1. Landscape: 7 days side by side on one sheet.
2. Both the nutritionist and the patient can print.
3. No week dates. Show only "Impreso el …" (the diet repeats every week).
4. A small plate drawing in the top corner as the sheet's signature.

---

## Feature: Patient activity dashboard (built — 3 slices)

**What:** one screen where the nutritionist sees the latest events from all their patients, newest first. Three event types:
1. **Meal photo** (exists today).
2. **Physical activity** (new). Example: "Corrí 30 min en terreno plano", with optional details such as distance and speed.
3. **Progress photo** (new). A body photo to follow the visual progress over time.

It replaces opening each patient one by one to look for new photos. It absorbs the Later items "Exercise log (P1)" and "body photos (P2)".

**Who:**
- The patient logs activity and progress photos from the phone, like meal photos.
- The nutritionist sees the dashboard (all patients) and each patient's own feed. Nobody else sees anything.

**Demo loop (8 minutes, laptop + phone):**
1. Phone (Ana): **Registrar** now asks "¿Qué quieres registrar?": **Comida · Actividad · Foto de progreso**.
2. **Actividad:** pick **Correr**, type 30 min, pick terrain **Plano**. Tap **Más detalles**: distance 5 km. The app shows the speed: 10 km/h (6:00 min/km). Add a note. Send.
3. **Foto de progreso:** pick the pose **Frente**, take the photo, send. A hint says what to wear and to use the same place and light each time.
4. Laptop: after sign-in, the nutritionist lands on **Actividad**: a list of events from all patients, newest first, grouped by day. Each event shows the patient, the type, the time, and its content: photo, activity summary ("Correr · 30 min · 5 km · 10 km/h · plano"), or progress photo.
5. Filters: by type (Todo · Comidas · Actividad · Fotos de progreso), by patient, and **Solo sin ver**.
6. Click **Marcar vista** on one event, or **Marcar todo como visto** for the list on screen. The "sin ver" counter goes down.
7. Click a patient's name: their page opens on a new **Registros** tab with the same feed for that patient only.
8. Phone: **Progreso** now shows progress photos side by side by date, next to the weight chart.

**Physical activity — fields:**
| Field | Required | Values |
|---|---|---|
| Activity | yes | Caminar, Correr, Bicicleta, Nadar, Gimnasio / pesas, Yoga / estiramiento, Baile, Deporte en equipo, Otra (type a name) |
| Duration | yes | minutes, 1–600 |
| Date | yes | today by default; up to 7 days back |
| Intensity | no | Ligera · Moderada · Intensa |
| Terrain | no | Plano · Subidas · Mixto · Caminadora / bici fija (only for walk, run, bike) |
| Distance | no | km (walk, run, bike, swim) |
| Speed | shown, not typed | from distance and duration: km/h; for running and walking also pace (min/km) |
| Note | no | free text, 300 characters |

**Progress photo — fields:** photo (required, 5 MB max, shrunk on the phone like meal photos), pose (Frente · Perfil · Espalda · Otra), date (today), note (optional).

**Rules:**
- Same lock as meal photos: a patient creates and sees only their own events; the nutritionist sees only their own patients' events; files are private (protected) and open only with a file token.
- The nutritionist changes nothing in an event except "seen".
- The patient can delete their own activity on the same day (like meals).
- Progress photos: by default the patient **cannot** delete them. The nutritionist has a setting **Permitir que mis pacientes borren sus fotos de progreso** (off by default); when on, the patient can delete them at any time. The nutritionist can always delete a progress photo, e.g. when the patient asks or uploads the wrong one.
- Closed accounts: no new events; existing events stay readable (same as the close-account rules).
- The dashboard shows the latest 50 events and a **Cargar más** button. It refreshes when the nutritionist comes back to the tab, and with an **Actualizar** button. (Not live; see open question 1.)
- Export (patient data): adds activity and progress photos. Progress photos have their own checkbox **Incluir fotos de progreso**, off by default (open question 3).
- The weekly diet print does not change.

**Screens and files:**
- Patient: `log.html` gets the type picker and the two new forms (or `activity.html` and `progress-photo.html`, decided at build). `progress.html` gets the photo strip. `today.html` shows today's activity under the meals.
- Nutritionist: new `activity.html` (the dashboard, the new home after sign-in), a **Registros** tab on `patient.html` (replaces **Comidas**), the patient list keeps its "sin ver" badge and counts all types.
- Data: new collections `activity_logs` and `progress_photos`, same shape and rules as `meal_logs`. One shared feed module merges the three by time.

**Acceptance:**
1. Ana logs "Correr, 30 min, plano, 5 km". The dashboard shows "Correr · 30 min · 5 km · 10 km/h · 6:00 min/km · plano" under her name.
2. Ana logs a progress photo (Frente). The dashboard shows it; her **Progreso** screen shows it with its date.
3. Filters: "Actividad" shows only activity; "Ana" shows only Ana; "Solo sin ver" hides seen events.
4. "Marcar todo como visto" sets seen on every event on screen; the counters go to 0; Ana's phone shows "Vista por tu nutrióloga/o" on each.
5. A second nutritionist's dashboard is empty. Opening Ana's progress photo address with their file token: not found.
6. Carlos cannot see Ana's events. Ana cannot mark her own events seen.
7. Setting off (default): Ana cannot delete her progress photo (no button; the server refuses). The nutritionist deletes it: it disappears from the dashboard and its file address returns not found. Setting on: Ana deletes one a week later, same result.
8. Close Ana's account: she can log nothing new; the dashboard still shows her old events.
9. 60 events: the first page shows 50, **Cargar más** shows the rest, newest first, no duplicates.

**Risks:**
- Progress photos are the most sensitive data in AHT Fitness (bodies, sometimes in underwear). Legal L1 applies before real patients; the join screen should mention them in the privacy notice. Until then: fake photos only.
- Storage: photos are the main cost driver online (about 0.3–0.6 MB each after shrinking). 100 patients × 3 photos a day ≈ 1–2 GB a month. Fine on a 3 GB disk for a pilot; a cloud bucket later.

**Later (order agreed by the owner, 2026-10-26):**
1. **Weekly goal (minutes a day × days a week) + weekly totals**: "Feature: Weekly activity goal" (specced).
2. Comments on any event (activities too; reuses the feedback dialog, text only).
3. Side-by-side before/after comparison of progress photos (same pose, a date picker each).
4. Live updates on Inicio (PocketBase realtime).
5. Reminders to log: needs AHT Fitness online (push notifications need HTTPS + the installed app); until then only an in-app nudge.
- **Dropped:** calories burned from activity (owner, 2026-10-26). Estimates are rough and invite "I can eat more" thinking; revisit with the food catalogue, decided by the nutritionist.

**Not now:** step counters, smartwatch or Google Fit / Apple Health import; GPS routes; automatic body measurements from photos.

### Decisions (owner, 2026-10-25)

1. **Not live.** The feeds refresh when the nutritionist comes back to the tab, plus an **Actualizar** button.
2. **The dashboard is the nutritionist's home** after sign-in, shaped by the owner's vision below.
3. **Export:** progress photos only when **Incluir fotos de progreso** is ticked (off by default).
4. **Deleting progress photos:** a nutritionist setting, off by default (patients cannot delete). The client decides per clinic.
5. **Three slices**, each built, tested and committed on its own: (1) activity log, (2) progress photos, (3) home with feeds.

### Home screen (owner's vision — slice 3)

- **Big banner** at the top with a picture submitted by the user.
- **A grid of buttons**, each opening a "feed": **Catálogo**, **Agenda**, **Actividades**, **Fotos**, **Recientes**, and **"Pending dashboard"** (untitled for now).
- **Below the grid:** card items, loaded by the feed selected.
- **Banner picture:** the nutritionist's own (owner, 2026-10-25).
- **Agenda:** shown but disabled until appointments exist. It must look disabled without relying on text: greyed out, a lock icon, not clickable, `aria-disabled="true"` (owner, 2026-10-25).
- **Catálogo:** defined by the client (2026-10-26), see "Catálogo contents" below.
- Suggested refinements and open details are in the next section; settle them before slice 3.

### Upgrades over Nutrimind's home (owner approved all 8, 2026-10-25)

Reference: Nutrimind's home (banner image + 6 menu buttons + a "Tip Nutrimind" card). AHT Fitness does not copy it 1:1:
1. **Banner = photo only.** Name, clinic and contact are live text from the nutritionist's profile on top of the photo (readable on phones and by screen readers; no redesign when a phone number changes; logo shown once).
2. **Short banner**: about a quarter of the laptop screen.
3. **Buttons show live counts** ("Actividades · 3 nuevas", "Fotos · 2 sin ver").
4. **Buttons are tabs** that switch the cards below (selected one highlighted); **Recientes** is open by default.
5. **No marketing card.** That space holds a **"Hoy" summary**: unseen logs, today's appointments (once Agenda exists), patients who went quiet.
6. **One accent colour** (AHT Fitness green). Colour only means state: a badge for new, grey + lock for disabled.
7. **Labels say what is behind them** (e.g. "Lo último de tus pacientes" instead of "Recientes"/"Dashboard"); final wording at build.
8. **Accessible controls**: solid bordered buttons, visible keyboard focus, the selected tab announced to screen readers.

Ideas offered, not decided: Nutrimind's "Mis catálogos" is probably the nutritionist's libraries (foods, recipes, diet templates), not the patient list (ask the client). "Pending dashboard" could become **Pendientes**: unseen logs, patients without the app or with an expired link, no diet, no log in 3+ days.

A throwaway clickable mockup (fake data, outside the app) is shown to the client before slice 3.

**Layout decisions from the mockup review (owner, 2026-10-25):**
- The tab grid (left) and the right column line up as one block: same top edge, same bottom edge. The tabs stretch to fill the height.
- The right column is the **Hoy** panel with a separate **Marcar todo como visto** button under it (a small gap between them), exactly as wide as Hoy. The bottom of the button lines up with the bottom of the tab grid.
- The button is always in that spot (the layout does not jump between tabs). It marks as seen only what the selected tab shows, shows how many ("(6)"), and is greyed out when there is nothing to mark (e.g. Pendientes, Catálogo).
- On a phone: tabs (2 columns), then Hoy, then the button.
- Mockup file (not in the repo): `../Plato-mockups/home-dashboard.html` (next to the repo).

### Open questions (slice 3 only; slices 1 and 2 do not depend on them)

1. ~~Banner picture~~ → the nutritionist's own.
2. ~~Catálogo~~ → defined (see "Catálogo contents"). ~~Fotos~~ → progress and meal photos, with nutritionist feedback.
3. ~~Agenda~~ → disabled look (grey + lock), not hidden.
4. Suggested: keep the banner short on a laptop (about 1/4 of the screen) with a greeting and the "sin ver" counters, and make the grid a compact row of buttons, so the cards stay visible without scrolling. On the phone the grid becomes 2 or 3 columns.

### Slice 1 — activity log (built 2026-10-25)

- Patient: **Registrar** has a **Comida | Actividad** switch; the activity form is its own page (`activity.html`). Details (intensity, terrain, distance) sit under **Más detalles**; terrain and distance appear only for activities where they apply. Speed and pace are shown while typing.
- Patient **Hoy**: "Actividad de hoy" list with seen status and same-day delete.
- Nutritionist: the patient page's **Comidas** tab is now **Registros** (meals and activity in one feed, newest first; "Marcar vista" on each). The patient list adds an "N actividades nuevas" badge. Export (PDF and JSON) adds an "Actividad física" section.
- Server: the date window, the "Otra" name and dropping details that don't apply are checked by a hook (`pb_hooks/activity.pb.js`), not only on screen.
- **Result (throwaway server):** API 96/96 (23 new activity checks: acceptance 1, 3-6, 8 for activity), screens `tools/activity_check.mjs` 17/17, and all earlier suites still pass (demo 22/22, print + export 25/25, close account 12/12, security probe 0 findings).

### Slice 2 — progress photos (built 2026-10-25)

- Patient: **Registrar** switch is now **Comida | Actividad | Progreso**. The progress form (`progress-photo.html`) has the pose (Frente, Perfil, Espalda, Otra; Frente picked), the tip about clothes, place and light, and "Solo tú y tu nutrióloga o nutriólogo pueden ver esta foto". Always dated today (server checks).
- Patient **Progreso**: "Fotos de progreso" grid by date with **Agregar foto**. Delete button only when the nutritionist allows it; otherwise "¿Quieres borrar una foto? Pídeselo a tu nutrióloga o nutriólogo."
- Nutritionist: progress photos in **Registros** ("Foto de progreso · Frente", portrait crop) with Marcar vista and a delete button (always allowed). Patient list badge "N fotos de progreso". New **Ajustes** page (link in the header) with the switch **Permitir que mis pacientes borren sus fotos de progreso** (off by default; saved on change).
- Export: **Incluir fotos de progreso** (off by default). When off, the photos are not even downloaded.
- Decision taken during build: the nutritionist can also delete a progress photo of a **closed** account (a deletion request can come after closing). Everything else on a closed account stays read-only.
- **Result (throwaway server):** API 120/120 (24 new: acceptance 2, 4-8 for progress photos), screens `tools/progress_check.mjs` 15/15, and all earlier suites still pass (see the commit plan run).

### Slice 3 — nutritionist home (built 2026-10-26)

- New page **Inicio** (`home.html`): a nutritionist lands here after signing in; "Inicio" link in every header, the AHT Fitness logo goes here.
- **Banner** (upgrades 1-2): the nutritionist's photo as background, and live text on top: initials (no logo upload yet), name, clinic, WhatsApp and Instagram. "Agregar foto de portada / Cambiar portada" opens **Ajustes → Tu perfil y portada** (new card: cover photo, name, clinic, WhatsApp, Instagram). With no photo, a soft green background. The cover is a protected file (needs a file token), like every photo.
- **Tabs** with live counts (upgrades 3, 4, 7, 8): Recientes (default), Actividades, Fotos (chips Todas / Progreso / Comidas), Catálogo, Pendientes, Agenda (grey, dashed, lock, `aria-disabled`, skipped by the arrow keys). Real tabs: arrow keys, Home/End, selected tab announced; the open tab stays in the address (`?tab=`).
- **Hoy** (upgrade 5): unseen logs and from how many patients, patients with no meal logged in 3 days, patients without the app, and a locked line for today's appointments.
- **Cards**: grouped by day (Hoy, Ayer, date), newest first, 50 at a time with **Cargar más**; each card links to the patient. Photo cards open big and have the same **Dar retroalimentación** dialog as the patient page (now one shared file, `js/feedback-dialog.js`); feedback counts as seen. **Marcar todo como visto (N)** marks only what the open tab shows, greyed out on Catálogo and Pendientes. Not live: refreshes when you come back to the browser tab (after 30 s) and with **Actualizar**.
- **Catálogo**: the 7 lists from the client; Pacientes and Dietas (plantillas) open with counts, the 5 future ones are locked with the reason ("Próximamente · …").
- **Pendientes (confirmed by the client, 2026-10-27):** per patient: unseen logs, no app yet, no diet, no meal logged in 3+ days, missing birth date; each with a button that goes to the right tab.
- Archived (closed) patients are left out of every count and feed.
- Found during build and fixed: records saved in the same millisecond were skipped by "Cargar más" (the page cursor now uses time + id); Chrome rejected the phone/Instagram input patterns (escaped for the new rules).
- **Result (throwaway server):** API 167/167 (4 new: profile save, bad Instagram refused, another nutritionist's profile refused, cover needs a token), screens `tools/home_check.mjs` 16/16 (incl. layout alignment measured in px, keyboard, 63 events with Cargar más, phone with no sideways scroll), and all earlier suites still pass.

### Catálogo contents (client, 2026-10-26)

The **Catálogo** tab is the nutritionist's library: one card per list, each with a count. Lists that exist open their page; lists not built yet show the same disabled look as Agenda (grey + lock, no text-only cue).

| # | List (client's words) | In AHT Fitness | Status |
|---|---|---|---|
| 1 | Pacientes | patient list (`patients.html`) | built |
| 2 | Ingredientes | ingredient database (Feature: Food catalogue) | future, waiting on the data source |
| 3 | Recetas | dishes / platillos (Feature: Food catalogue) | future |
| 4 | Planes de comidas (**meal plan** = one day) | a day of meals (5 slots), reusable in diets | future (with the food catalogue) |
| 5 | Dietas (**diet** = one week) | diet templates (Feature: Saved diet templates) | built (Plantillas page) |
| 6 | Cuestionarios | connects the client's Google Forms (Feature: Questionnaires) | specced, parked |
| 7 | Planes de ejercicio | exercise plans prescribed by the nutritionist (Feature: Exercise plans) | sheet received; proposal written, waiting for answers |

- **Terms (owner, 2026-10-26):** **meal plan** ("Plan de comidas") = one day of meals; **diet** ("Dieta") = one week. A diet can be built from meal plans (e.g. Monday-Friday = plan A, weekend = plan B). Today's diet editor and templates are weekly diets.
- **Naming (owner, 2026-10-26):** the home tab **Actividades** is what patients *did* (activity log, built); Catálogo #7 is **Planes de ejercicio** (what the nutritionist *prescribes*).
- **Fotos tab (owner, 2026-10-26):** progress photos **and** meal photos (filters Todas / Progreso / Comidas, as in the mockup). The nutritionist gives feedback on them: see "Feature: Photo feedback".
- When the catalogue lands, the **Plantillas** page moves under Catálogo → Planes semanales (templates decision 1).

### Reminders for the owner

- **"Pending dashboard"**: built as the placeholder **Pendientes** (see Slice 3). Name and contents confirmed by the client (2026-10-27).

---

## Feature: Weekly goals (built — 2 slices)

**Service decides the goals (owner, 2026-10-26):** patients come for **nutrition, training, or both**, from someone losing weight to high-performance athletes. Each patient gets a **service** (set by the nutritionist): **Nutrición**, **Entrenamiento** or **Nutrición + entrenamiento**. It decides which weekly goals apply:

| Service | Meal goal | Activity goal |
|---|---|---|
| Nutrición | on (default 3 meals a day, 5 days) | off (the nutritionist can still turn it on) |
| Entrenamiento | off (can be turned on) | on (default 30 min, 5 days) |
| Nutrición + entrenamiento | on | on |

- **Meal goal** = consistency, the same shape as activity: **N meals checked a day, D days a week** ("3 comidas al día, 5 días a la semana"). A day counts when at least N of that day's planned meals are checked (slice 1). Extra meals don't count, for or against.
- **Not policing (owner, 2026-10-26):** AHT Fitness shows the patient what they **should** eat and lets them tick it; it never judges what they ate. Words stay neutral; extra meals are welcome information, not failures.

### Slice 1 — today's meals as a checklist (built 2026-10-27)
- **Patient, Hoy:** today's diet becomes a **checklist**: one row per planned meal of the day (slots the nutritionist left empty don't appear): time of day, what the diet says, and a round **check** ("Lo comí"). Tapping the check saves it at once (no photo needed); tapping again undoes it (same day only, like deleting a log today). **Today and yesterday** can be checked (owner, 2026-10-26: people forget in the evening); a "Ayer" switch above the list shows yesterday's meals.
- **Check first, photo second (owner, 2026-10-26):** an unchecked row shows only the meal and its check. **Once checked**, the row offers **Agregar foto** (optional, camera). With a photo, the row shows the thumbnail, the feedback and stars when the nutritionist gives them, and "Vista" when seen. Undoing a check that has a photo asks first ("Se quitará también la foto") and removes both.
- **Comida extra:** a button under the list, **"Agregar comida extra"**: photo and/or a short note ("Un pan dulce en la oficina"); at least one of the two. Shows in the list as "Extra" with the time. No count, no colour, no warning.
- **Registrar** (the Comida tab) keeps working for photos of any slot, and gets "Extra" as a sixth choice.
- **Nutritionist:** Registros and Inicio show checks without photo as a compact line ("Ana: Desayuno ✓ 8:10"), photos as today, and extras labelled **Extra** (photo/note). "Marcar vista" works on all; feedback stays on photos only. Patient list "nuevas" badges count photos and extras, not bare checks (they would flood it).
- **Days (owner, 2026-10-26):** the patient can check **today and yesterday** (people forget in the evening); Hoy gets a small **Hoy | Ayer** switch. Undo, photo removal and extra deletion stay **same day only** (the day the check was made).
- **Server:** meal logs allow **no photo** for a planned slot (a check), and a new slot value **extra**, which needs a photo or a note. One check per planned slot per day (a second tap undoes, a photo upgrades the check); extras can be many. Same date window and same-day delete as today. Export lists checks and extras per day.
- **Acceptance (slice 1):** check without photo saves and survives a refresh; undo works today and is refused tomorrow; "Agregar foto" appears only on checked rows and attaches to that check; undoing a check with a photo asks first and removes both; an extra needs a photo or a note; the nutritionist sees "✓" lines, photos and Extra; feedback only on photos; old photo logs still show; empty diet slots don't appear; phone 390 px fits, every check is a real button with a label ("Marcar desayuno como comido").

**Built (2026-10-27):** as above. Hoy shows the day's plan as rows with a round check; "Agregar foto" appears once checked; **Hoy | Ayer** switch (the date line follows it); "Comidas extra" under the list; Registrar gets "Comida extra". Nutritionist: checks are compact "lo comió" cards, extras are labelled; Inicio → Fotos lists photos only; the "nuevas"/"sin ver" counts skip bare checks. Export marks checks without photo.
- Found and fixed during build: the date window accepted **two days ahead** in the evening (UTC margin); it now uses the real time-zone limits (UTC+14 / UTC−12), so it is today and yesterday wherever the patient is. Photo-card times were cut off on narrow cards (card grid column fixed). Check cards no longer stretch to a photo card's height.
- **Result (throwaway server):** API 184/184 (17 new checklist checks), screens `tools/checklist_check.mjs` 21/21, every earlier suite passes (demo 22/22, home 18/18, age 13/13, feedback 16/16, templates 14/14, progress 15/15, activity 17/17, close 12/12, print + export 25/25), security probe 0 findings. Real server on v13: Ana's 5 meals show as a checklist, no errors.

### Slice 2 — service + weekly goals (built 2026-10-27)

**Built:** as specified below. Details settled during build:
- **Meal goal with fewer planned meals than N** (e.g. a day with 2 planned, goal 3): all planned meals are enough. **No diet that day:** N checked meals of any slot. Extras never count.
- **Server defaults to Nutrición** when no service is sent (older screens and scripts keep working); the screen always sends the two-card choice. The service can't be cleared.
- **Goal history week = the patient's local Monday**, sent by the screen (`goal_week`) and accepted only within the real time-zone limits; otherwise the server's Monday.
- **Right after the update, last week has no goal** (history starts this week), so the Pendientes goal rows appear from the following week on. That is correct by the rule "past weeks keep the goal they had".
- Grouped Pendientes rows sit **above** the equal-height tiles (an expanding list inside the tile grid would stretch every tile); patients without the app are left out of the goal rows (they have their own setup row).
- Patient page: "Metas de la semana" card at the top of Registros with **Cambiar metas** (service cards + meal and activity goals; turning a service on turns its goal on at 5 days, off turns it off).
- **Result (throwaway server):** API 200/200 (16 new goal checks), screens `tools/goal_check.mjs` 27/27 (two cards, can't turn both off, steps of 5, 20 min = activo, 20+15 counts, 150 min = one day, Sunday walk in last week, meals 3 of 3, ¡Meta cumplida!, Sin meta, 8-week chart with the goal moving, grouped Pendientes counting as 1, list badges, closed account read-only, export 16 rows, phone without sideways scroll), upgrade tested on old data (existing patients → both, 3×5 and 30×5), all earlier suites pass, probe 0 findings. Real server on v14: Ana and Carlos have both goals.
- **Activity goal** = below. Athletes need more: minutes per day go up to **300** (two sessions a day).
- **Picking the service (owner, 2026-10-26):** in "Nuevo paciente" (and on the patient page), **two cards side by side**: **Nutrición** (left, selected by default) and **Entrenamiento** (right). Each card is a toggle (icon, name, one line: "Dieta semanal y registro de comidas" / "Actividad física y metas de ejercicio"); selecting both = Nutrición + entrenamiento; at least one must stay selected (the last one can't be turned off; a short hint says why). Real checkboxes underneath (keyboard and screen readers), styled as cards. On a phone they stack. Existing patients get **both** (so nothing disappears); the nutritionist adjusts.
- The service also prepares later features (Exercise plans show only for Entrenamiento / ambos).
- Everything below about weeks, days, history, screens and grouping applies to **both goals**; the "Tu semana" card shows one row per goal that is on, and Pendientes has one summary row per goal.

**Activity goal:** each patient has an activity goal of **N minutes a day, D days a week** (e.g. **"30 minutos, 4 días a la semana"**), set by the nutritionist. The point is **consistency**: 150 minutes in one day counts as **one** day, not the whole week. Patient and nutritionist see this week's progress and the last 8 weeks. Builds on the activity log (slice 1); nothing new for the patient to type.

**Why:** "ran for 30 min" alone doesn't say whether the habit is forming. A days-based goal rewards moving often, which is what the nutritionist wants.

**Decisions (owner, 2026-10-26):** the nutritionist sets the goal per patient (the patient cannot); minutes-per-day × days-per-week, not a weekly total; "Tu semana" goes below the day's meals; calories burned stay out; the list badge is in, ready to remove if it crowds the list.

### Rules
- **A day counts ("día cumplido")** when the minutes of all activities on that date add up to the daily minutes (walk 15 + gym 20 = 35 ≥ 30 → counts). Below that, the day is **"activo"** (shown, but not counted).
- **The week is met** when the counted days reach the goal (4 of 4). Extra days are shown ("5 de 4 días") but nothing more is needed.
- **Week = Monday to Sunday** (same as the diet), by the activity's **date** (the day it happened, not when it was typed). Local dates, as everywhere in AHT Fitness.
- **Goal values:** minutes per day 10–300 in steps of 5; meals per day 1–5; days per week 1–7; or **Sin meta** per goal: totals still show, no "behind" items.
- **Defaults:** activity **30 min, 5 days** (the WHO's 150 min/week for adults, spread out); meals **3 a day, 5 days**. On or off by service (table above). The nutritionist changes them per patient.
- A goal change applies to the **current week and later**; past weeks keep the goal they had (the server keeps a small history: `{ "from": "2026-10-26", "min": 30, "days": 4 }`).
- Minors: no difference (activity is allowed at any age). Closed accounts: read-only (goal can't change).

### Screens
- **Patient, Hoy (below the meals):** card **"Tu semana"**: **"2 de 4 días"** with the 7 days Monday–Sunday as dots: filled = cumplido, outlined with a small fill = activo (below the daily minutes), empty = nothing; today marked. Under it: "Hoy: 20 de 30 min" and the week's total minutes and sessions. Neutral words, no guilt: "Vas bien", "¡Meta de la semana cumplida!". Sin meta: "Esta semana: 90 min · 3 sesiones".
- **Patient, Progreso:** **"Actividad por semana"**: a bar chart of the last 8 weeks (days cumplidos per week, 0–7) with that week's goal as a line, plus a text table (week, días cumplidos / meta, minutes) for screen readers and print.
- **Nutritionist, patient page:** the Registros tab gets the same weekly card and 8-week chart at the top, and **"Meta: 30 min, 4 días a la semana · Cambiar"** (small dialog: minutes, days, or Sin meta).
- **Patient list:** small badge **"2/4 días"** per patient (this week). *Owner: OK, ready to remove if the list gets crowded* (one line to take out).
- **Inicio, no crowding (owner, 2026-10-26: many patients go "silent", so they must not flood the screen):**
  - Pendientes shows **one summary row**, never one row per patient: **"12 pacientes no cumplieron su meta la semana pasada"** with **Ver lista**. The list opens inline, sorted by fewest days, 10 at a time with "Ver más"; each name links to the patient. Only the **last full week** counts (not the current one: on a Monday everyone is behind).
  - The summary row counts as **1** in the Pendientes tab count, however many patients it holds.
  - Hoy panel: one line, "12 pacientes por debajo de su meta la semana pasada".
  - Nothing is pushed or highlighted per patient; the nutritionist looks when they want to.
- **Export (PDF/JSON):** the activity section adds, per week, días cumplidos / meta, minutes and the goal in force.

### Data (server)
- `patients.service` (`nutrition` | `training` | `both`; required on new patients; existing → `both`).
- `patients.activity_goal_days` (0 = Sin meta, 1–7), `patients.activity_goal_min` (10–300, step 5), `patients.meal_goal_days` (0 = Sin meta, 1–7), `patients.meal_goal_per_day` (1–5); defaults from the service when the patient is created; `patients.goal_history` (JSON, kept by a hook when any goal value changes; nobody writes it directly).
- Only the nutritionist who owns the patient can change the goal (today's update rule already blocks the patient; a check proves it).
- Progress is computed on screen from the activity logs (8 weeks per patient at most); nothing stored, so edits and deletes of logs are always reflected.

### Acceptance
1. A new patient has 30 min × 5 days; an existing one gets the same after the update.
2. The nutritionist sets 30 min × 4 days; the patient's Hoy shows "de 4 días" after a refresh; the patient cannot change it (server refuses).
3. 150 minutes on one day → 1 day cumplido, not the week. Walk 15 + gym 20 on the same day (goal 30) → that day counts. 20 min alone → "activo", not counted.
4. A 30-min walk dated Sunday counts in that week, not the next.
5. 4 of 4 → "¡Meta de la semana cumplida!"; Sin meta → no goal, totals only.
6. The 8-week chart shows days cumplidos per week with the goal of each week (a change in week 5 moves the line from week 5).
7. Pendientes shows one summary row with the number of patients below the goal last week (not those who met it, not Sin meta, not the current week); it counts as 1 in the tab count; "Ver lista" shows them, fewest days first, 10 at a time.
8. Closed account: goal read-only. Export shows weeks with días cumplidos and the goal.
9. Phone 390 px: card and chart fit, no sideways scroll; the chart has a text alternative.

### Build
Server (migration: three fields + defaults for existing patients; hook keeps the history) → screens (shared week helper `js/activity-week.js`, Hoy card, Progreso chart, patient page card + goal dialog, list badge, Inicio items, export, SW bump) → tests (API + `goal_check.mjs`) → spec.

**Also in this feature:** the existing Pendientes row "No registra comidas desde hace 3 días" becomes **one summary row** like the goal rows (it grows with silent patients). "Aún no usa la app", "No tiene dieta" and "Falta su fecha de nacimiento" stay per patient (one-time setup tasks).

### Decided (owner, 2026-10-26)
- Meal goal counts **checked planned meals**, never judges content; extra meals are allowed and neutral.
- Service picker: two cards, Nutrición (left, preselected) and Entrenamiento (right); both can be on.

### Build order
Slice 1 (checklist + extras: server, screens, tests, spec), then slice 2 (service + goals: server, screens, tests, spec). Each slice gets its own commit plan.

---

## Feature: Client brand look (BACKLOG — deferred to the design phase, owner 2026-10-26)

**Source:** the client's brand manual (v1.0, October 2026) and two earlier client documents (a start-up guide deck and a stretching guide), reviewed 2026-10-26. The files stay outside this public repo; no client texts are copied here.

**Pattern found:**
- Every piece uses **a dark base + one warm accent + heavy, short headings + real photos of the professional**, high contrast and modular blocks.
- The accent drifted over time (orange and amber in the deck, green and orange in the stretching guide); the new manual **fixes it to gold** and asks not to vary it per piece.
- The manual sets: black `#0B0B0D`, charcoal `#171719`, gold `#D4AF37`, smoke white `#F3F3F0`, technical grey `#686B70`; proportion **60% black/charcoal · 30% light/greys · 10% gold**; **Montserrat SemiBold/Bold** for headings, **Inter** for reading and numbers; documents and reports on **white with black titles and gold accents**; logo = gold monogram + "FITNESS" + a descriptor line, never over a busy photo, no effects; voice: professional, direct, close, no guilt, no guarantees, "measuring is not judging".
- AHT Fitness already matches much of the voice (neutral "Tu semana" wording, no before/after as proof, the nutritionist's own photo on the banner).

**Proposal: the brand as a theme, not a rewrite.** AHT Fitness's look already lives in CSS variables (`theme.css`: `--primary`, `--font-heading`, …) that Basecoat reads, so the brand is mostly a token swap plus assets.

| Area | Today | With the client theme |
|---|---|---|
| Working screens (nutritionist, laptop) | light, leaf green | **light** (the manual's rule for documents): smoke-white page, white cards, black titles, grey metadata, gold accents |
| Header + home banner | white header, photo banner | **black/charcoal** header and banner, gold logo: carries the 60% dark |
| Patient phone app | light | light by default; a **dark option** (charcoal + gold), closest to the client's earlier decks |
| Primary button | green, white text | **gold fill, black text** (9.35:1) |
| Links, small gold text on light | n/a | **dark gold `#8A6A14`** (5.06:1). Brand gold `#D4AF37` on white is 2.1:1, only for fills, rules and large decoration, never text |
| Grey text | muted | `#686B70`: 5.35:1 on white, 4.81:1 on smoke white; **not** on charcoal (3.35:1), use smoke white there |
| Headings / body / numbers | rounded system font | **Montserrat** SemiBold/Bold / **Inter** / Inter with tabular figures; self-hosted woff2 + OFL (no font CDN) |
| Logo | AHT Fitness icon; banner shows initials | client logo on banner, sign-in, printouts; app icon + favicon from the monogram |
| Printed diet + export PDF | green accents | white, black titles, gold section rules, legible tables (exactly the manual's "plan/report" rule) |
| Status colours | green/orange | keep meaning-only colours (seen, warning, error); gold stays brand, never a status |

**Decision needed first: whose app is AHT Fitness?** Earlier decisions treat AHT Fitness as a **platform with many nutritionists** (shared ingredients, global dishes). Then the client's brand should be **one theme a nutritionist turns on** (with "Clinic logo" from Later), not AHT Fitness's own look. If AHT Fitness is the client's app only, the theme becomes the default.

**Slices (when scheduled):**
1. Tokens: colours + fonts as a theme file, contrast checked on every screen (numbers, not eyeballing), dark option for the phone.
2. Logo and icons: needs the client's **final logo as SVG** (the manual says its monogram is a concept until confirmed) → banner, sign-in, manifest icons, favicon.
3. Print: diet sheet and export PDF in the white + black + gold style.
4. (Platform only) Per-nutritionist theme: pick "Marca" in Ajustes, upload logo; one built-in preset = this client.
5. Words: a copy pass with the manual's voice rules (prefer process, consistency, follow-up; avoid guarantees, guilt words).

**Decided:** platform shape with the client as the first and only live user (see "Direction"), so the brand is the **default theme for the MVP** and stays a theme (slice 4) for later nutritionists.
**Still needed (at the design phase):** the final logo (SVG); whether the dark look is wanted on the patient's phone.

**Related:** the stretching guide and start-up guide are also content for **Exercise plans** (exercise lists with photos and terminology like RIR/RPE): keep them for that feature together with the Excel sheet.

---

## Feature: Snacks per diet + meal goal = all planned meals (built 2026-10-30)

**What:** a diet has **3 main meals plus 0–4 snacks (colaciones), 2 by default** (client, 2026-10-27). The weekly meal goal becomes **"all the meals of your plan, D days a week"**: a day counts when every meal planned for that day is checked.

**Today:** five fixed slots (Desayuno, Colación de la mañana, Comida, Colación de la tarde, Cena); an empty slot is simply not planned. The meal goal is "N meals a day" (default 3).

### Rules
- **Snacks per diet:** a number 0–4 on the diet (weekly diet and saved templates), **2 by default**. It decides which snack rows the diet editor shows. Main meals are always the three.
- **Snack positions in the day** (fixed order, so the plate, Hoy and the print keep a clear timeline):
  | Snacks | Shown |
  |---|---|
  | 0 | — |
  | 1 | Colación de la tarde |
  | 2 | Colación de la mañana, Colación de la tarde (today's layout) |
  | 3 | + Colación nocturna (after Cena) |
  | 4 | + **Colación previa al desayuno** (before Desayuno; e.g. before an early workout) |
- **Lowering the number** hides the extra rows; their text is kept in the diet (not deleted) and comes back if the number goes up again. Hidden rows are not planned (they don't show on Hoy and don't count).
- **Meal goal:** **"Todas las comidas de tu plan, D días a la semana"** (D = 1–7 or Sin meta; default 5 with nutrition). A day counts when **all of that day's planned meals** are checked (photo or not; extras never count). A day with **no planned meals** (no diet or an empty day) cannot count, and is shown as such ("Sin plan ese día"), never as a failure.
- The old "N comidas al día" number goes away: existing patients move to "all planned" with the same days. Past weeks keep their history entries as they were (their numbers are shown as written).

### Screens
- **Diet editor** (patient page → Dieta, and Plantillas): "Colaciones al día: 0 1 2 3 4" (segmented buttons) above the week; rows appear/disappear at once. Templates keep their own number; applying a template sets it on the patient's diet.
- **Hoy, plate, Registrar, print, export:** follow the planned meals (up to 7 rows a day). Registrar lists only the slots of today's plan plus "Comida extra".
- **Goal texts:** "Comidas: todas las de tu plan, 5 días a la semana"; Tu semana "Hoy: 3 de 5" (5 = what's planned today); "Cambiar metas" loses the "Comidas marcadas" selector.

### Data (server)
- `diets.snacks` and `diet_templates.snacks` (0–4, default 2; existing diets → 2).
- `meal_logs.slot` gains `snack_night` and `snack_early`.
- Meal goal: `meal_goal_per_day` is no longer used (kept in the history for past weeks); new history entries write `meal_per_day: "all"`.

### Acceptance
1. A new diet shows 2 snacks; switching to 4 adds "Colación previa al desayuno" and "Colación nocturna" in the right places; back to 2 hides them and their text returns when going to 4 again.
2. Hoy shows only the planned meals of today (with 4 snacks: up to 7 rows, in time order); the plate has the same slices.
3. With 5 planned meals, checking 4 doesn't count the day, checking all 5 does; with 3 planned, 3 is enough; a day without a plan never counts and says "Sin plan ese día".
4. Existing patients keep their days; their goal text becomes "todas las de tu plan"; last week's numbers stay as they were.
5. Templates save and apply their snack number. Print and export show the new snacks.
6. Phone 390 px: 7 rows fit; no sideways scroll.

**Built:** "Colaciones al día 0–4" in the diet editor (hidden rows keep their text), templates save and apply the number, Hoy/plate/Registrar/print/export follow the planned meals (up to 7), the meal goal counts all planned meals and a day without plan shows a dashed dot and "Hoy: sin plan". "Cambiar metas" no longer asks for meals a day. Migration `1762300800` (existing diets and templates → 2; each patient gets an "all" entry from the migration week; older weeks keep their number), hook `snacks.pb.js` (default 2 on create). Checks: `tools/snack_check.mjs` (26), API N1–N3, G1/G3 updated, goal_check W1/W4 updated.

### Decided (owner, 2026-10-28)
1. The 4th position is **"Colación previa al desayuno"**.
2. The snack number is **per diet** (each week's plan can differ; templates keep their own).

---

## Feature: Agenda — the nutritionist's own calendar (slice 1 built 2026-10-28; slice 2 waits for going online)

**What (owner, 2026-10-28):** AHT Fitness has **its own calendar**. The nutritionist creates appointments there, each **bound to a patient** ("Cita a las 3:00 p.m. con Julio Álvarez"). The **patient is told** in their app. The appointments are **mirrored to the nutritionist's personal Google Calendar**. Patients never book or type anything: the app is primarily for the nutritionist (owner). Reference: Nutrimind's "Mi agenda de citas" (month calendar with dots, Hoy/Semana/Mes counts, the day's list with time, patient and consultation type, Google Calendar sync). Replaces the earlier "Agenda link" idea.

### Slice 1 — Agenda in AHT Fitness (buildable now)
- **Agenda page** (Inicio's Agenda tab unlocks and opens it; also a header link):
  - **Month calendar** (weeks Monday–Sunday, like the rest of the app), ‹ › to change month, **Hoy** button; a dot on days with appointments; the selected day highlighted.
  - **Counts:** Hoy · Esta semana · Este mes.
  - **Selected day:** its appointments in time order: **time**, patient (avatar initials + name, links to the patient), **consultation type** badge, duration, and the nutritionist's private note. **Editar**, **Cancelar cita**.
  - **Nueva cita** (dialog): patient (list of active patients), date, time, consultation type, duration (**filled in from the type**, editable per appointment; 15–240 in steps of 5), private note (optional). Shows a warning (not a block) if it overlaps another appointment.
- **From the patient page:** "Agendar cita" (same dialog, patient filled in) and the patient's next appointment shown in the header; past appointments listed on the patient page.
- **Inicio:** the "Citas de hoy" line in Hoy unlocks ("2 citas hoy · la próxima a las 4:00 p.m. con Julio Álvarez"); the Agenda tab shows today's and tomorrow's appointments as cards.
- **Consultation types:** a list per nutritionist in Ajustes, each with its **usual duration** (editable: add, rename, change minutes, remove). The client's list (2026-10-28; default = the longest of the range he gave):
  | Type | Client's range | Default |
  |---|---|---|
  | Consulta nutricional inicial | 1 h | 60 min |
  | Consulta nutricional seguimiento | 45–60 min | 60 min |
  | Consulta de entrenamiento | 60 min | 60 min |
  | Consulta de mediciones | 30 min | 30 min |
  | Consulta de alto rendimiento deportivo | 60–90 min | 90 min |
- **Patient side (read-only, nothing to type):**
  - Hoy shows **"Tu próxima cita: jueves 30 de octubre, 4:00 p.m. · Consulta nutricional presencial"** (no private note), with **Nueva** when it was created or changed since they last opened the app, and a dot on the Hoy tab.
  - A cancelled appointment shows **"Cancelada: tu cita del jueves 30"** until that day passes, so the patient isn't left waiting.
  - Real phone notifications (push) need the app online and installed: they belong to "Reminders" (after going online). Until then the patient sees it when they open the app.
- **Closed accounts:** no new appointments; past ones stay read-only. Archived patients don't appear in "Nueva cita".
- **Export:** the patient's appointments (date, time, type; never the private note unless "notas privadas" is ticked).

**Built (slice 1):** `agenda.html` (month grid, dots, Hoy/Semana/Mes counts, keyboard: arrows/Home/End), the "Nueva cita / Editar cita" dialog with the overlap warning, Inicio's Agenda tab (today and tomorrow) and "Citas de hoy" line, the patient page strip ("Próxima cita", "Agendar cita", all appointments with notes), Ajustes → Tipos de consulta, the patient's "Tu próxima cita" / "Cita cancelada" card on Hoy (Nueva + nav dot, seen per phone), and appointments in the export (notes only when "notas privadas" is ticked). The private note lives in its own collection (`appointment_notes`) so the patient's API access can never return it. On phones the header drops "Plantillas" (still under Catálogo → Dietas) to make room for "Agenda". Checks: `tools/agenda_check.mjs`, API A1–A9.

### Slice 2 — Mirror to Google Calendar (after AHT Fitness is online)
Google has to reach the AHT Fitness server, so this waits for the online step (Fly.io). Two ways, decided then:
1. **Private subscription link:** AHT Fitness gives the nutritionist a secret calendar address; he adds it once in Google Calendar ("Otros calendarios → Desde URL"). No Google sign-in, nothing to maintain. **Google refreshes subscribed calendars on its own schedule (several hours, up to about a day)**, and they're read-only in Google.
2. **Direct connection** (Nutrimind's "Vincular / Desvincular"): appointments appear in his Google Calendar **at once** (create, change, cancel). Needs a Google Cloud project, his one-time Google sign-in, and accepting Google's "unverified app" notice (fine for a single account) or Google's review; tokens kept on the server only.
- **What Google sees:** the event title "Cita: Julio Álvarez — Consulta nutricional presencial", the time and duration. The private note is **not** sent. (Patient names in his Google account: noted for Legal L1/L2, Google as a processor.)
- One-way: AHT Fitness → Google. Changes made in Google don't come back.

**Decided (owner, 2026-10-30): option 1, the private subscription link.** The direct connection stays possible later (it reuses nothing of this but loses nothing either). Approved as written (owner: cancelled ones disappear; range 30 days back to 12 months ahead).

#### Slice 2 — Google Calendar subscription link (built 2026-10-30, app v21)
**What:** the nutritionist gets a **secret calendar address**. Added once in Google Calendar, his AHT Fitness appointments show up there as a separate calendar ("AHT Fitness — citas"), on his computer and his phone. Read-only in Google; updated when Google refreshes it.

**Screens**
- **Ajustes → "Tu agenda en Google Calendar"** (new card under "Tipos de consulta"):
  - Off: one line on what it does + **Activar enlace**.
  - On: the address in a read-only field, **Copiar enlace**, and the steps:
    1. Abre Google Calendar **en una computadora** (la app del teléfono no permite agregar por enlace).
    2. Junto a "Otros calendarios", toca **+** → **Desde URL**.
    3. Pega el enlace → **Agregar calendario**. Listo: también aparece en tu teléfono.
  - The honest notes: "Google actualiza este calendario cada varias horas (Google decide cuándo). Las citas nuevas o cambiadas pueden tardar en aparecer allá; aquí siempre están al momento." and "Trata este enlace como una contraseña: quien lo tenga ve los nombres y horarios de tus citas."
  - **Cambiar enlace** (makes a new address; the old one stops working at once; he must add the new one in Google) and **Desactivar** (no address works). Both ask for confirmation.
- **Agenda page:** a small line under the calendar: "Ver en Google Calendar: actívalo en Ajustes" (off) or "Sincronizado con Google Calendar (se actualiza cada varias horas)" (on).

**What Google receives (the calendar file)**
- One event per appointment: title **"Cita: Julio Álvarez — Consulta nutricional inicial"**, start and end (UTC; Google shows his time zone), and a link "Abrir en AHT Fitness" to that day in the agenda (`agenda.html?appt=ID`, needs his sign-in).
- **Never:** the private note, the patient's email, phone or any health data.
- Range: from 30 days ago to 12 months ahead. **Cancelled appointments are left out** (they disappear from Google on its next refresh). Each appointment keeps one id, so a changed time moves the same event in Google instead of duplicating it.
- Standard iCalendar (`text/calendar`, RFC 5545: escaped text, folded lines), calendar name "AHT Fitness — citas".

**Data (server)**
- `calendar_feeds` (new, nutritionist only, one per nutritionist): `token` (40+ random characters, made by the server), `enabled`. In its own collection, like the private notes, so patients (who can read their nutritionist's profile) never see it.
- Route `GET /api/plato/calendar/{token}.ics`: no sign-in (Google fetches it), answers only for an enabled token, otherwise "not found". Same rate limits as the other `/api/plato/` routes.
- Routes (nutritionist signed in): turn on (makes a token), change (new token), turn off.

**Risks**
- Anyone with the address sees names and times: it's a secret like a password; **Cambiar enlace** is the fix if it leaks.
- Patient names end up in his Google account (Google as a processor): one more item for Legal L1/L2.
- Google's refresh delay is outside our control.

**Acceptance (slice 2)**
1. Ajustes: **Activar enlace** shows an address, **Copiar enlace** copies it.
2. The address returns a valid calendar with the upcoming appointment ("Cita: Ana López Ríos — …", right start/end), checked by an iCalendar parser.
3. The private note, cancelled appointments and appointments of other nutritionists never appear in it.
4. A wrong or turned-off token: "not found". **Cambiar enlace**: the old address stops working, the new one works.
5. Patients and other nutritionists can't read anyone's token (API).
6. Real check (owner): add the address in his Google Calendar on a computer; the appointments appear (after Google's refresh).


### Data (server)
- `appointments`: nutritionist, patient, starts_at (date-time, stored in UTC; shown in local time), duration_min (15–240, steps of 5), type (text from the nutritionist's list), cancelled_at (server time), changed_at (server time; "Nueva" on the patient side). Nutritionist: full access to their own, only with their own active patients; patient: **read** their own; nobody else.
- `appointment_notes`: one private note per appointment; nutritionist only (patients can't list, view or filter it). Deleted with the appointment.
- `nutritionists.appointment_types` (JSON list of `{ name, minutes }`; checked by the hook: name 1–80, minutes 15–240 in steps of 5, max 30, duplicates dropped). Migration `1762128060` converts servers that stored plain names.

### Acceptance (slice 1)
1. Creating "jueves 4:00 p.m., Julio Álvarez, Consulta presencial" puts a dot on Thursday, adds to Semana/Mes counts, and lists it on that day.
2. Julio's phone shows "Tu próxima cita: …" with **Nueva**; another patient sees nothing; nobody but the nutritionist sees the private note (checked through the API too).
3. Editing the time updates the patient's card (Nueva again); cancelling shows "Cancelada" until that day passes.
4. Overlapping appointments warn but save. Archived patients can't get new appointments.
5. Inicio's "Citas de hoy" shows the count and the next one; the Agenda tab is no longer locked.
6. Month navigation, Hoy, keyboard use of the calendar (arrow keys move days, Enter selects), and a phone layout that stacks calendar over the day list without sideways scroll.

### Decided (owner, 2026-10-28)
1. Consultation types: the client's list above (editable in Ajustes).
2. Default duration: per type, the longest of the client's range.
3. The patient sees only the next appointment and a cancelled notice; history stays on the nutritionist's side.
4. Open for slice 2 (later): subscription link with a delay, or the direct connection.

---

## Feature: Appointment reminders + clinic time zone (approved 2026-10-30; slices 1 and 2 built)

**What (owner, 2026-10-30):** the patient gets a normal phone notification before each appointment, and when the nutritionist moves or cancels it. Nothing else sends notifications: **extreme importance only**. It must be non-intrusive and easy: one tap to turn on, nothing to set up. "Tu próxima cita" on Hoy (built with the Agenda) stays as the fallback for anyone without notifications.

### Decided (owner, 2026-10-30)
- Only appointment notifications, only to the patient. No meal, activity or nutritionist notifications (owner: "extreme importance only").
- Real notifications (web push), not "add to calendar" (too much to ask of a normal user). "Tu próxima cita" stays as the fallback.
- Also notify when an appointment is moved or cancelled.
- Clinic time zone: detected automatically, appointments entered and shown in clinic time, both times shown only when the patient's phone is in another zone.

### Slice 1 — clinic time zone (no notifications yet)
**Why:** an appointment is one exact moment (stored in UTC). Each screen shows it in that device's own zone. That is right for the clock on the wall, but it confuses two cases:
- A patient in another zone sees another hour for an in-person appointment (Ciudad Juárez follows the US clock changes; Chihuahua city does not: one hour apart in winter, when a 4:00 p.m. Chihuahua appointment is 3:00 p.m. in Juárez).
- A nutritionist who travels would enter and see appointments in the zone of the trip.

**Rules**
- Each nutritionist has a **clinic time zone** (`nutritionists.timezone`, an IANA name such as `America/Chihuahua`).
- Empty at first. The first time the nutritionist opens the app after this update, the app fills it with the computer's zone. Existing appointments do not change (they are exact moments).
- **Ajustes → Tu perfil y portada:** "Zona horaria del consultorio", a list of zones (Mexico first), changeable.
- **Nutritionist screens** (Agenda, Inicio, the patient page): appointments are entered and shown in **clinic time**. When the computer is in another zone, the Agenda says "Horario del consultorio (Chihuahua)".
- **Patient screens** (Hoy, "Tu próxima cita"): the patient's own time. When the phone's zone gives another hour than the clinic's for that appointment, add the clinic time: "jueves 3:00 p.m. (4:00 p.m. hora del consultorio)" (Juárez in winter). If the day differs too, the clinic day is named.
- The Google Calendar link (Agenda slice 2) does not change: Google shows the exact moment in the Google account's zone.
- No time-zone setting for patients: their phone already knows it.

**Acceptance (slice 1)**
1. A nutritionist without a zone opens Inicio: the zone is saved from the computer; Ajustes shows it.
2. Clinic `America/Chihuahua`, computer in `America/Tijuana` (emulated): creating "4:00 p.m." stores the moment of 4:00 p.m. Chihuahua; the Agenda, the dialog and the patient page show 4:00 p.m. and "Horario del consultorio (Chihuahua)". *(Changed during build: Mexico City has the same offset as Chihuahua all year, so it cannot show the difference.)*
3. Patient phone in `America/Tijuana`: "Tu próxima cita: …, 2:00 p.m. (4:00 p.m. hora del consultorio)". Same zone as the clinic: only "4:00 p.m.". *(Changed during build: Juárez equals Chihuahua until November, so the test uses Tijuana all year.)*
4. Changing the clinic zone does not move existing appointments (same exact moment, shown in the new zone).
5. A patient cannot change the clinic zone (API refuses); a malformed zone is refused. *(Changed during build: patients already read their nutritionist's profile, which now holds the zone; it is not sensitive.)*

**Slice 1 — built (2026-10-30, app v22):** `nutritionists.timezone` (migration `1762473600`), filled on the first open from the computer's zone and changeable in Ajustes → Tu perfil y portada (Mexico's 12 zones first with Spanish names and the UTC offset, then every other zone). New `js/zone.js` (browser `Intl` only, no library) converts clinic wall-clock times to exact moments, including clock-change days (a skipped time lands just after the jump). Nutritionist screens (Agenda, dialog, Inicio, patient page, export) enter and show clinic time; the Agenda and the dialog say "Horario del consultorio (…)" when the computer is in another zone. The patient's Hoy shows their own time plus the clinic time when it differs. **Result (throwaway server):** `tools/zone_check.mjs` 16/16 (zones emulated through Chrome DevTools); every earlier suite passes.

### Slice 2 — appointment notifications
**Patient screens**
- **Hoy, on the "Tu próxima cita" card**, once, when the phone can receive notifications and they are not on:
  "¿Te avisamos antes de tus citas?" **Activar avisos** · **Ahora no**.
  - **Activar avisos** asks the phone for permission (this is the phone's own question). Yes: "Listo: te avisaremos un día antes y una hora antes." No: the card hides the invitation.
  - **Ahora no** hides it on that phone. A small link "Avisos de citas" under the card turns them on later.
- **iPhone without the app installed:** the invitation says "Para recibir avisos, instala la app: Compartir → Agregar a pantalla de inicio." (Apple allows notifications only to installed apps, iOS 16.4 or later.)
- When on: a small line "Avisos de citas: activados · Desactivar" under the card.
- A closed account: notifications stop at once (its phones are removed).

**The notifications** (the phone writes the time in its own zone, plus the clinic time when the zones differ, as in slice 1)
| When | Text |
|---|---|
| 24 hours before | **Mañana tienes cita** — jueves 4:00 p.m. · Consulta de mediciones |
| 1 hour before | **Tu cita es en 1 hora** — 4:00 p.m. · Consulta de mediciones |
| The nutritionist moves it | **Tu cita cambió** — ahora: viernes 10:00 a.m. |
| The nutritionist cancels it | **Tu cita se canceló** — jueves 4:00 p.m. |

- Tapping a notification opens the app on Hoy.
- Never the private note, never another patient's data. The nutritionist's name only as "tu nutrióloga/o".
- An appointment created less than 24 hours ahead: no day-before reminder. Less than 1 hour ahead: no reminders. A new appointment gets no "new appointment" notification (the patient sees **Nueva** on Hoy); only changes and cancellations notify.
- A moved appointment: the reminders follow the new time (sent again if the new time is far enough ahead).
- An appointment in the past, cancelled, or of a closed account: nothing.
- A notification that the phone could not receive (phone off) arrives when it is back online, up to the appointment time; after that it is dropped.

**Nutritionist screens**
- Patient page, appointments card: "Avisos: activados" or "Avisos: no activados" (the patient decides; the nutritionist cannot turn them on).

**How it works (server)**
- PocketBase hooks cannot sign and encrypt web-push messages (no ECDSA/ECDH/HKDF in the hook tools). **One small Go file** (`main.go`, Go standard library only, no outside packages) builds the server with a `$webpush.send(subscription, payload)` tool for the hooks. The Dockerfile builds it; the hooks keep all the rules.
- The server makes its own push keys on first start (stored in a superuser-only table). Nobody types a key; the owner does nothing.
- `push_subscriptions` (patient-owned): one row per phone (`endpoint`, keys). The patient adds and removes their own; nobody else reads them. The endpoint must be a known push service (Google, Apple, Mozilla, Microsoft), so the server never sends requests to other addresses.
- A server job every 5 minutes sends the due reminders. Each appointment remembers what was sent (`reminded_day_at`, `reminded_hour_at`, server-set), so nothing is sent twice. A change or cancellation sends at once and resets the reminders.
- A phone that the push service says is gone (404/410) is removed.
- The message carries only: kind, exact moment, minutes, type, clinic zone. The phone writes the text.

**Risks**
- A patient can deny or turn off notifications: they still have "Tu próxima cita" on Hoy.
- iPhone: only with the app installed from Safari; older iPhones (before iOS 16.4) get nothing.
- Delivery is usually within seconds to minutes; the push services do not promise an exact second. The job runs every 5 minutes, so a reminder can be up to 5 minutes late.
- The server build changes (Go file): a deploy builds the server instead of downloading it. Same PocketBase version; the hooks and data do not change.
- Notification text on the lock screen: "Mañana tienes cita" and the consultation type are visible to anyone who sees the phone. No health data, no notes.

**Acceptance (slice 2)**
1. Encryption and signing pass the web-push standard's test vector (RFC 8291) and a fake push service decrypts a real message from the server (automated).
2. With a fake push service: a patient with notifications on and an appointment 24 h + 3 min ahead gets "Mañana tienes cita" within the next run; the 1-hour one 1 hour before; each only once.
3. Moving the appointment sends "Tu cita cambió" at once and the reminders follow the new time; cancelling sends "Tu cita se canceló" and no reminders after.
4. Another patient's phone gets nothing; the message never holds the private note.
5. A patient cannot read or add another patient's phone; an endpoint that is not a known push service is refused; a gone phone (410) is removed.
6. Closing the account removes its phones; nothing is sent after.
7. Hoy: the invitation shows once, **Ahora no** hides it, iPhone-not-installed shows the install hint (emulated).
8. **Real phones (owner/client), not checked yet:** an Android phone with Chrome and an iPhone with the app installed get the day-before and 1-hour notifications and a "Tu cita cambió".

**Slice 2 — built (2026-10-31, app v23):**
- Server: PocketBase 0.40.5 is now compiled from `main.go` (same setup as PocketBase's own standard server) with one extra hook tool, `$webpush` (`webpush.go`: RFC 8291 encryption + RFC 8292 VAPID with the Go standard library; `go.sum` pins PocketBase's modules). The Dockerfile builds it in a Go 1.27 stage; the image stays Alpine (61 MB). The hooks keep every rule: `push.pb.js` + `push_lib.js` (key route, the nutritionist's "Avisos" route, the 5-minute job, change/cancel notices, endpoint checks), and closing an account removes its phones. Migration `1762560000`: `push_keys` (superusers only), `push_subscriptions` (the patient's own), `appointments.reminded_day_at/reminded_hour_at` (server-set only).
- Screens: Hoy shows the invitation once under "Tu próxima cita" (**Activar avisos** / **Ahora no** → a small "Avisos de citas" link), "Avisos de citas: activados · Desactivar", the iPhone install hint, and a "blocked in the phone's settings" line. The service worker writes the notification text in the phone's zone (plus the clinic time) and opens Hoy on tap. The nutritionist's patient page shows "Avisos: activados / no activados".
- **Result (throwaway server):** Go tests 3/3 (the RFC 8291 example byte for byte, a send to a fake push service with signature check, bad input); `tools/push_check.mjs` 37/37 (a fake push service on the test host; each "phone" decrypts with its own keys and checks the server's signature: day/hour once each, moved/cancelled at once, reminders follow a move, nothing for a new appointment or a type change, nothing to other patients, no notes or names in the message, gone phones removed, closed accounts forgotten, superuser-only job); `tools/reminder_check.mjs` 21/21 (screens + the notification texts in an emulated Tijuana zone). Every earlier suite passes on the compiled server. **Not checked yet:** real phones (acceptance 8).

### Build order
1. Slice 1: migration (`nutritionists.timezone`), Ajustes field, clinic-time entry and display, patient's double time. App update.
2. Slice 2a (server): `main.go` + Dockerfile + `$webpush`, keys table, `push_subscriptions`, the job, the change/cancel hooks; tests with a fake push service.
3. Slice 2b (screens): Hoy invitation and line, service-worker notification display, nutritionist "Avisos" line. App update.
4. Deploy, then the client validation PDF gets the new steps.

### Later
- The nutritionist chooses the reminder times (e.g. 48 h, 2 h).
- Quiet hours for change notices made late at night.

---

## Feature: Reportar un problema (BUILT — app v28)

**What (owner, 2026-11-05):** nutritionists can report issues to the owner: a description, up to 3 images, and optionally permission to be contacted (phone and/or email). Not called "Retroalimentación": that already means the stars/comments on patient photos.

### Decided (owner, 2026-11-05: "aos" on all five)
1. **"Reportar un problema"**, for nutritionists only: in the nutritionist menu (always reachable) and in Ajustes. Patients never see it.
2. **Form:** description required (10–2,000 characters; hint "Qué hiciste, qué esperabas y qué pasó"); up to **3 images** (JPG, PNG or WebP, ≤ 5 MB each) with thumbnails and a remove button each. **Sent automatically and shown on the form:** the page they came from, app version, device/browser, date.
3. **"Permitir que te contactemos"** (checkbox, off by default): when on, Teléfono and Correo appear, **pre-filled** from the account email and profile WhatsApp, editable. **At least one required, both allowed.** Teléfono: 10–15 digits, optional leading `+` (spaces/dashes ignored). Correo: valid, saved lowercase. When off, **no contact details are saved** (the server clears them).
4. **Owner receives them in the admin panel** (`/_/` → `issue_reports`), images included, with a status **Nuevo / En revisión / Resuelto**. Only the superuser sees every report. Email/push alerts to the owner: backlog card (needs a mail account the owner sets up).
5. **After sending:** "Gracias. Recibimos tu reporte." (+ "Te contactaremos si hace falta." when the box was ticked). A list **"Tus reportes"** (date, first line, status). A sent report cannot be edited or deleted by the nutritionist.

### Screens
- **`report.html`** ("Reportar un problema"), opened from the menu item or from Ajustes; the menu link carries the current page (`?from=/patient.html`), only the path (no ids or names in the query string are kept: the path is cut at `?`).
- Form order: Descripción → Imágenes (Agregar imagen, up to 3, thumbnails with "Quitar") → a muted box "Se enviará también: página, versión de la app, navegador, fecha" → "Permitir que te contactemos" + Teléfono / Correo → **Enviar reporte**.
- Errors next to the field (Basecoat `field` + `aria-invalid`), focus moves to the first error; images over 5 MB or of another type are refused with a message before sending; a 4th image cannot be added.
- **"Tus reportes"** under the form: newest first; each row shows the date, the first ~80 characters, the number of images, and a status badge (Nuevo / En revisión / Resuelto). Empty: "Aún no has enviado reportes."
- Phone 390 px: everything fits; the thumbnails wrap.
- Offline: "Sin conexión. Tu reporte no se envió." and the form keeps what was typed.

### Data (server)
- `issue_reports`: `nutritionist` (relation, set by the server to the signed-in nutritionist), `description` (10–2,000), `images` (file, max 3, ≤ 5 MB, image/jpeg|png|webp, protected), `page` (≤ 200), `app_version` (≤ 20), `user_agent` (≤ 400), `contact_ok` (bool), `contact_phone` (≤ 20), `contact_email` (email), `status` (select: nuevo | en_revision | resuelto, default nuevo), `owner_note` (text, admin only), `created`, `updated`.
- **Create:** signed-in nutritionist only; `nutritionist` must be themself; cannot set `status` or `owner_note`. The hook: trims, clears contact fields when `contact_ok` is off, requires phone or email when on, normalises the phone (digits + optional leading `+`, 10–15 digits) and lowercases the email; **max 10 reports per nutritionist per 24 h**.
- **List/view:** a nutritionist sees only their own (to show "Tus reportes" and its images). **Update/delete:** nobody but the superuser (admin panel).
- Patients: no access at all. Deleting a nutritionist account removes their reports (cascade).
- Fields show in Spanish-friendly order in the admin panel (status first after the description).

### Acceptance
1. A nutritionist sends a description + 2 images without contact: saved with page, version and browser; no phone/email stored; the success message; the report appears in "Tus reportes" as Nuevo with "2 imágenes".
2. With "Permitir que te contactemos": the boxes appear pre-filled; clearing both → error "Escribe un teléfono o un correo"; phone only, email only and both are accepted; `+52 614-123-4567` is saved as `+526141234567`; the email is saved lowercase.
3. Contact unticked after typing a phone: nothing is stored (also when the API is called directly with phone/email).
4. Refused: description under 10 or over 2,000 characters, a 4th image, a 6 MB image, a PDF, a 9-digit phone, an 11th report in 24 h.
5. The owner changes the status to Resuelto in the admin panel → the nutritionist sees "Resuelto" after a refresh.
6. Another nutritionist sees none of these reports or images; a patient sees none and cannot create; nobody signed out reads anything; a nutritionist cannot change status, edit or delete a sent report, or send one in another nutritionist's name.
7. Phone 390 px: fits, no sideways scroll; keyboard: every control reachable, visible focus, errors announced.

**Approved** (owner, 2026-11-05: "yes").

**Built:** migration `1762905600_plato_issue_reports.js`, `pb_hooks/report.pb.js`, `report.html` + `js/report.js`, a **Reportar** link (flag icon; the word hides on phones) in the header of every nutritionist page, and a "¿Algo no funciona?" card at the end of Ajustes.
*(Changed during build: a photo over 5 MB is **reduced automatically** in the browser (like meal photos) instead of refused — refusing big phone photos helps no one; smaller images are sent as they are so screenshot text stays sharp; the server still refuses files over 5 MB. The page they came from is read from the browser's referrer (path only) instead of a `?from=` parameter, so no link needs changing. The owner's private note (`owner_note`) is hidden from the nutritionist.)*

**Result (throwaway server):** `tools/report_check.mjs` 41/41; every other suite passes.

### Later
- Email or push alert to the owner for each new report (needs a mail account / owner push).
- Patients reporting problems (to their nutritionist or to the owner).

---

## Fix: Emails ignore capitals (BUILT — app v27)

**Problem (owner, 2026-11-05):** a nutritionist account typed in the admin panel with a capital letter only signed in when typed with that exact capital. PocketBase compares emails letter for letter; patients' emails were already lowercased at join, but sign-in sent what was typed (a phone that capitalises "Ana@…" was refused). A second account differing only by capitals could also be created.

**Decided (owner, 2026-11-05: "aos"):** store every email in lowercase automatically (not refuse capitals), sign-in ignores capitals, and clean up existing accounts once, the live one included.

- **Saving:** every nutritionist/patient email is trimmed and lowercased however it is saved (admin panel, invite, API) — `pb_hooks/email_case.pb.js`. A second account that differs only by capitals is refused (same email).
- **Sign-in:** the screen lowercases what is typed; the server also retries in lowercase when the exact text is not found (older cached copies of the app, and the API).
- **Cleanup:** migration `1762819200_plato_email_lowercase.js` lowercases existing emails in SQL. Passwords do not change and **nobody is signed out** (a normal save of a changed email would sign the person out). Two accounts that differ only by capitals are left unchanged and logged.
- The email boxes no longer auto-capitalise on phones.

### Acceptance
1. An account saved as `Zz.Caso@Example.com` (admin panel / API) is stored as `zz.caso@example.com`.
2. Sign-in works typed as `Zz.Caso@Example.com`, `zz.caso@example.com` or `ZZ.CASO@EXAMPLE.COM`, with the old screen code too (server side); a wrong password still fails.
3. Creating `zz.caso@example.com` again is refused.
4. A patient joining as `Ana.X@Example.com` is stored lowercase and signs in with any capitals.
5. Cleanup: an existing mixed-case account becomes lowercase, keeps its password, and its open session keeps working; two accounts differing only by capitals stay unchanged.

**Result (throwaway server):** `tools/email_check.mjs` 12/12; `tools/email_migration_check.sh` 9/9 (old code + mixed-case data, then this code on the same data); every other suite passes. Live before the fix: 1 nutritionist email with capitals, no patient emails with capitals.

---

## Feature: Mood check-in (BUILT — app v26)

**What (owner, 2026-11-05):** once a day the patient answers **"¿Cómo te sentiste hoy?"** with one tap on 5 faces, plus an optional short note. The nutritionist sees the last 14 days on the patient page; only low days or days with a note reach Inicio. It is never a score: no goal, no streak, no judgement.

### Decided (owner, 2026-11-05: "aos" to all three)
1. **5 faces + an optional note.** Muy mal · Mal · Regular · Bien · Muy bien (1–5); note up to 200 characters. More questions (energy, hunger, sleep) later, if asked.
2. **Once a day, for today and yesterday** (the same window as meals: people forget in the evening). It can be changed while that day is still in the window. **No notification** (notifications are for extreme importance only).
3. **Nutritionist:** a 14-day strip + the weekly average on the patient page, in the export too; **Inicio shows a check-in only when it is Mal / Muy mal or has a note.**

### Patient screens (Hoy)
- A small card under the day's meals: **"¿Cómo te sentiste hoy?"** and the 5 faces in a row. Each face is a drawn icon **with its word** under it (not colour only); one tap saves at once ("Guardado").
- After answering: one line, "Hoy: [face] Bien · Cambiar", and **"Agregar una nota"** (opens a 200-character box; Guardar).
- The **Hoy | Ayer** switch (meals) also shows yesterday's check-in, answerable or changeable the same way.
- Neutral look: the same accent colour for whichever face is chosen; no red for "Muy mal", no praise for "Muy bien".
- Closed account: nothing to answer (as with meals).
- Phone 390 px: the 5 faces fit in one row with their words.

### Nutritionist screens
- **Patient page → Resumen:** a card **"Cómo se ha sentido"**: the last 14 days as faces (an empty dot for days without an answer), the **weekly average** in words ("Esta semana: Bien en promedio, 5 de 7 días respondidos"), and each note under its day. A text alternative lists the days for screen readers.
- **Inicio:** a check-in becomes a card in **Recientes**, labelled **Ánimo**, **only when it is Mal / Muy mal or has a note**: "Ana: [face] Mal · “Dormí muy poco”". It counts as unseen until **Marcar vista** / **Marcar todo como visto**, like activity. Good days without a note add nothing to Inicio.
- **Export:** a table "Cómo se ha sentido" (date, face word, note), JSON too.
- The nutritionist cannot change a patient's answer.

### Data (server)
- `mood_logs`: `patient`, `date` (the patient's day, YYYY-MM-DD), `mood` (1–5), `note` (≤ 200), `seen_at`, `created`, `updated`. **One per patient per day** (a second save changes it).
- The patient adds and changes **only their own**, only for **today or yesterday** (the same real time-zone limits as meals, UTC+14 / UTC−12); not on a closed account. They cannot set `seen_at`.
- Their nutritionist reads them and sets only `seen_at` (when the check-in is shown on Inicio). Nobody else reads them.
- Deleting: nobody (an answer is changed, not removed); permanently deleting a patient removes them (cascade), as with every record.

### Acceptance
1. Ana taps "Bien" on Hoy: saved at once; after a refresh Hoy says "Hoy: Bien · Cambiar". Changing to "Regular" replaces it (still one for today).
2. She adds the note "Dormí muy poco": saved; the nutritionist sees it under that day on the patient page and as a card on Inicio.
3. "Ayer": she can answer yesterday; the server refuses two days ago and tomorrow.
4. Patient page: 14 faces/dots in order, the average in words, the days answered ("5 de 7").
5. Inicio: "Mal" (no note) → a card; "Bien" (no note) → nothing; "Bien" with a note → a card. Marcar vista works and the counters follow.
6. Carlos cannot read or write Ana's check-ins; another nutritionist cannot read them; Ana cannot set `seen_at` or answer for a closed account.
7. Export: the table and the JSON hold the check-ins, the notes too.
8. Phone 390 px: the faces fit in one row with their words; keyboard: the faces are a radio group (arrow keys, visible focus).

**Approved** (owner, 2026-11-05: "1-yes").

**Built:** migration `1762732800_plato_mood.js` (`mood_logs`, unique patient + date), `pb_hooks/mood.pb.js` (today/yesterday window; a patient's change clears `seen_at`), `js/mood.js` (faces, Hoy card, 14-day strip), Hoy, patient page Resumen, Inicio (Recientes, label "Ánimo"), export (table + `mood_logs` in JSON).
*(Changed during build: after "Marcar vista" on an Ánimo card the message is just "Marcada como vista." — the patient does not see a "vista" mark for moods; "Muy mal" has sad brows and "Muy bien" an open smile so the ends read apart; the strip is capped at 38 rem on wide screens.)*

**Result (throwaway server):** `tools/mood_check.mjs` 31/31; every other suite passes.

### Later
- More questions (energy, hunger, sleep, stress), if the client asks.
- A longer history chart (8 weeks), like the goals chart.

---

## Feature: Weight and height on "Nuevo paciente" (built 2026-11-01, app v25)

**Owner (2026-11-01):** the new-patient form asks for weight too. Weight and height are **optional**: measuring takes extra steps, so both can stay empty. Age stays required (the birth date, "Feature: Age limits").
- "Nuevo paciente": **Estatura (cm)** and **Peso (kg)** side by side (1–400 kg, steps of 0.1), with one line under both: "Estatura y peso son opcionales: puedes medir después. El peso se guarda como su primera medición de hoy." *(Changed during build: "(opcional)" in each label wrapped on a phone and pushed the boxes out of line; the shared line says it once.)*
- A typed weight becomes the patient's **first measurement, dated today**: it shows in Mediciones, the weight chart, the patient's Progreso and the export. Empty: no measurement, as before.
- If the patient saves but the weight does not (connection lost between the two), the patient page says so: "Paciente creado, pero el peso no se guardó. Agrégalo en Mediciones."
- No server change: measurements keep their rules (weight required on a measurement; only the patient's nutritionist adds them).

**Acceptance**
1. A patient made with 72.5 kg and 168 cm: one measurement today with 72.5 kg; height 168 on the patient.
2. A patient made with both empty: saved, no measurement, no height.
3. 0 or 401 kg: the form refuses it before saving.
4. Phone 390 px: the dialog fits, no sideways scroll; the two boxes line up.

**Result (throwaway server):** `tools/newpatient_check.mjs` 11/11; every other suite passes.

---

## Feature: Archive and restore catalogue items (built 2026-11-01, app v24)

**What (owner, 2026-10-31):** every item in the **Catálogo** can be **archived**: it leaves the normal lists, searches and pickers, and it can be **restored** at any time. Nothing is deleted by archiving.

### Decided (owner, 2026-10-31: "aos" to all three)
1. **Patients: one archive, not two.** The existing "Cerrar cuenta" is the patient archive. It is renamed **"Archivar paciente"**, and its text says it also ends the patient's access to the app. "Reactivar" becomes **"Restaurar"**. Behaviour does not change (built in "Feature: Close a patient's account").
2. **Diet templates** get archive / restore (below).
3. **A rule for the whole catalogue:** each list that is built later (Ingredientes, Recetas, Planes de comidas, Cuestionarios, Planes de ejercicio) gets archive / restore when it is built: archived items are hidden from pickers and searches; anything that already uses them keeps working.
4. **Archived items have their own tab in each list (owner, 2026-10-31).** Every catalogue page opens on its active items; a second tab holds the archived ones. Same look on every list.

### The archive tabs (every catalogue list)
- Under the page title: two tabs, **Activos (N)** | **Archivados (N)** (feminine where the list is: *Activas* / *Archivadas* for plantillas). The page opens on the active tab.
- The archived tab shows the archived items, newest archived first, each with **Restaurar** (and **Borrar** where the list allows deleting). Nothing on that tab is used anywhere else in the app.
- The tab is part of the address (`?view=archived`), so Back, a reload and a bookmark keep it. Links (Catálogo cards, the header) open the active tab.
- Real tabs for keyboard and screen readers: arrow keys move between them, the selected one is announced, counts are part of the name ("Archivados, 3").
- Actions that create things (**Nuevo paciente**) show only on the active tab.
- The tab counts come from the server (a count, nothing downloaded), so they are right even when the list is long.
- Phone 390 px: the two tabs fit on one line; no sideways scroll.

### Sorting (every catalogue list; owner, 2026-10-31)
- A small **"Ordenar"** select next to the tabs, with the sorts every list shares:
  | Option | Order |
  |---|---|
  | **Nombre (A–Z)** | default on the active tab; accents and capitals ignored (Álvarez with the A's) |
  | Nombre (Z–A) | |
  | Más nuevos primero | when the item was added |
  | Más antiguos primero | |
  | **Archivados recientemente** | only on the archived tab, and its default |
- The choice is remembered per list and per tab on this computer, and is part of the address (`?sort=`), so Back and a reload keep it.
- The sort runs on the device over the whole list (lists load whole, up to 500). *(Changed during build: the server's database cannot compare names ignoring accents and capitals; revisit with paging when a list can pass 500.)*
- Changing the sort keeps the focus on the select; screen readers hear the new order ("Ordenado por nombre, A a Z").
- **Not now (backlog):** sorts that only make sense for one list (diets by kcal, patients by last activity or by goal), added with each list's own data.

### Patients (wording only)
| Where | Today | After |
|---|---|---|
| Patient page, Acceso tab: card title and button | Cerrar cuenta | **Archivar paciente** |
| Its explanation | (closing text) | "Archivar a tu paciente lo quita de tus listas y **cierra su acceso a la app** (su sesión termina en todos sus teléfonos). Sus datos quedan guardados. Puedes restaurarlo cuando quieras; después le mandas un enlace nuevo." |
| Confirm dialog | ¿Cerrar la cuenta? / Cerrar cuenta | **¿Archivar a {nombre}?** / **Archivar** |
| Archived patient: banner and card | Cuenta cerrada el … | **Archivado el …** |
| Button | Reactivar | **Restaurar** |
| Patient list | buttons "Activos" / "Archivados" | the archive tabs: **Activos (N)** \| **Archivados (N)** |
| Toasts | "Cuenta cerrada. Sus datos quedan guardados." / reactivated | "Paciente archivado. Sus datos quedan guardados." / "Paciente restaurado. Mándale un enlace nuevo." |
- "Borrar definitivamente" stays only for archived patients, as today.
- The patient's own screen ("Tu sesión terminó") does not change.

### Diet templates
**Rules**
- `diet_templates.archived_at` (date, empty = active). Archiving sets the server time; restoring clears it.
- **Plantillas page:** the archive tabs, **Activas (N)** | **Archivadas (N)**. Active ones get **Archivar** next to Cambiar nombre / Borrar; archived ones have **Restaurar** and **Borrar**. No confirmation for archiving (it is undone with one tap); a toast says "Plantilla archivada. Está en la pestaña Archivadas." 
- **"Usar plantilla"** (patient's diet tab) lists only active templates. If all are archived: "No tienes plantillas activas. Restaura una en Plantillas."
- **"Guardar como plantilla"** with the name of an archived template: the existing "¿Reemplazar?" question says it is archived; replacing it **restores** it with the new week.
- **Catálogo card "Dietas":** counts active templates; adds "· N archivadas" when N > 0.
- Patients whose diet came from an archived template see no change (diets are copies).
- Other nutritionists cannot archive, restore or see my templates (unchanged rules).

**Acceptance**
1. Archive a template: it leaves the Activas tab and the "Usar plantilla" picker; the tabs show "Activas (N−1)" and "Archivadas (1)", and it is listed there; the Catálogo count drops by one and says "· 1 archivada".
2. Restore it: back in both lists and the count.
3. A patient's diet made from it does not change when it is archived, restored or deleted.
4. "Guardar como plantilla" with an archived name: asks first, says it is archived, replacing restores it with the new week.
5. Another nutritionist cannot archive or restore my template (API refuses); a patient cannot list templates (unchanged).
6. Patients: the Acceso tab says "Archivar paciente" and that access ends; archiving and restoring work exactly as before (every close-account test still passes with the new words).
7. Sorting, both pages and both tabs: each option orders the list as named (Ángel before Beatriz, newest first, …); the choice survives a reload and is kept per tab; the archived tab starts on "Archivados recientemente".
8. Both pages: the tabs open on the active one; `?view=archived` opens the archived one and survives a reload; arrow keys move between the tabs; "Nuevo paciente" shows only on Activos.
9. Phone 390 px: tabs, the sort select and buttons fit, no sideways scroll.

**Built (2026-11-01):** `js/list-tabs.js` (tabs with counts, "Ordenar", address + per-tab memory, arrow keys) on Mis pacientes and Plantillas; `diet_templates.archived_at` (migration `1762646400`, server time in `pb_hooks/catalog.pb.js`; new templates start active); Archivar / Restaurar on templates; "Usar plantilla" offers only active ones (and says where archived ones are); saving over an archived name says so and restores it; Catálogo shows "· N archivados/archivadas"; the patient wording above. Found during the phone check and fixed: patient rows with several badges overflowed on a phone (names cut to "An…"); badges now wrap under the name. **Result (throwaway server):** `tools/archive_check.mjs` 28/28; `tools/close_check.mjs` 12/12 with the new words; every other suite passes.

### Later
- Archive / restore for each future catalogue list, when built (decision 3).
- Search inside Archivados when lists grow.
- Type-specific sorting (backlog card): diets by kcal, patients by last activity or goal, etc.

---

## Feature: Photo feedback (built)

**What:** on a patient's photo (meal or progress), the nutritionist leaves **feedback**: a short **comment** (text) and a **rating of 1 to 3 stars**. The patient sees it on their phone. Replaces the Later item "Comments on a meal photo".

**Why:** "Vista" says *I looked*; feedback says *what I think*. It is the main motivation loop between visits.

**Who:** the nutritionist of that patient writes, edits or removes it. The patient only reads it. Nobody else sees it.

### Demo loop

1. Laptop, **Registros** (or the home **Fotos** tab later): on Ana's lunch photo, click **Dar retroalimentación** → pick ★★★ → type "¡Muy buen plato! Agrega más verdura en la cena." → **Enviar**.
2. The card now shows the stars and the comment, and it counts as **seen** (no separate "Marcar vista" needed).
3. Ana's phone, **Hoy**: the lunch shows "Tu nutrióloga/o: ★★★ ¡Muy buen plato! …". New feedback shows a dot on Hoy / Progreso until she opens it.
4. Click **Editar** on the feedback to change it, or **Quitar** to remove it.

### Rules

- One feedback per photo (comment and/or stars; at least one of them). Editable; the patient sees the latest version and "editada".
- Comment: plain text, up to 500 characters. Stars: 1, 2 or 3 (no half stars, no 0).
- Saving feedback sets `seen_at` if it was empty.
- Closed accounts: read-only, like the rest (no new feedback).
- Export (PDF/JSON): the feedback goes with each photo.
- The patient cannot reply in this version.

### Acceptance

1. Nutritionist rates a meal photo ★★ with a comment: the patient sees both; the card counts as seen. A progress photo takes a comment but no stars (API refuses stars there).
2. Comment only, or stars only: both allowed; neither: refused.
3. Edit and remove work; the patient sees the change.
4. The patient cannot write, change or remove feedback (API refuses). Another nutritionist cannot either.
5. Stars outside 1-3 and comments over 500 characters are refused.
6. Closed account: no feedback buttons; existing feedback stays readable.

### Risks

- **Rating progress photos (bodies) can hurt.** A star score on a body photo can feel like a grade on the person. See Q1.

### Decisions (owner, 2026-10-26: all as recommended)

1. **Comments on both kinds of photo; stars only on meal photos** (the stars rate the plate, not the body).
2. **Fixed meaning, shown to both sides:** ★ "Puede mejorar", ★★ "Bien", ★★★ "¡Excelente!".
3. **The patient sees the stars and the comment.** The nutritionist can leave a comment only.
4. **Not on activity entries** for now.
5. **Build now**, as its own feature, before the home screen (slice 3).

**Built (2026-10-26):** feedback lives on the photo record (`feedback_text`, `feedback_stars` on meal photos only, `feedback_at`, `feedback_edited`); a hook stamps the time, marks the photo seen and refuses stars on progress photos. Nutritionist: **Dar retroalimentación** / **Editar** / **Quitar** on each photo in Registros. Patient: feedback under today's meals and progress photos, a **"Retroalimentación de tu nutrióloga/o"** list on Hoy for the last 14 days, **Nuevo** on what this phone has not shown yet, and a dot on Hoy / Progreso in the bottom bar (remembered on the phone, no extra server field). Export (PDF and JSON) carries the feedback.

**Result (throwaway server):** acceptance 1-6 pass: API 153/153 (18 feedback checks), screens `tools/feedback_check.mjs` 16/16; all earlier suites still pass.

---

## Feature: Age limits (built)

**What:** the patient's **age** (from their birth date) **hard-limits** some features. First case: **minors cannot upload progress photos** (meal photos stay allowed). "Hard" means the server refuses, not only a hidden button.

**Why:** photos of minors (bodies especially) are the most sensitive data AHT Fitness could hold, and minors need a parent's or guardian's consent (Legal L9). Until that is solved with the lawyer, AHT Fitness keeps those features away from minors.

**How it works:**
- Age is computed **on the server at the moment of each upload** from `patients.birth_date`, so a patient turning 18 is unlocked automatically on their birthday.
- The nutritionist sets the birth date (as today). Changing it re-evaluates the limits immediately.
- A hook checks every progress photo upload (`progress_photos`) and refuses with a plain message: "Por tu edad, AHT Fitness no guarda fotos de progreso." Meal photos are not limited.
- The patient's app hides what is limited and explains why (no dead buttons). The nutritionist's patient page shows a badge: "Menor de edad: sin fotos de progreso".
- Progress photos uploaded before a birth date was corrected stay; the nutritionist can delete them (always allowed).

### Acceptance

1. A patient aged 17 cannot upload a progress photo (API refuses with the message); their app hides "Progreso" in Registrar and "Agregar foto", and explains why. Meal photos still work.
2. The same patient turns 18 (birth date 18 years ago today): uploads work.
3. Changing a patient's birth date to make them 17 locks uploads at once; changing it back unlocks them.
4. A new patient cannot be created without a birth date. An existing patient with no birth date is treated as a minor (no progress photos) until it is filled in.
5. Adults are not affected (every earlier test still passes).
6. The nutritionist sees "Menor de edad: sin fotos de progreso" on the patient's page, and "Falta la fecha de nacimiento" when it is empty.

### Decisions (owner, 2026-10-26)

1. **18**, one platform-wide rule (not a clinic setting).
2. **Only progress photos are limited.** Meal photos, the activity log and the diet stay available to minors.
3. **Birth date required** for new patients; existing patients without one are treated as minors until it is filled in.
4. Meal logging for minors needs no change (meal photos are allowed).
5. **No guardian-consent unlock.** The owner: "the risk is too high". Progress photos stay off for minors, full stop.
6. More age-based limits (pediatric charts, teen texts): not now.

**Built (2026-10-26):** the progress-photo hook computes the age (UTC date) at each upload and refuses under 18 or with no birth date. The create rule requires a birth date; the update rule refuses clearing it (not a required field, so older patients without one still save and are treated as minors). Added during build: the patient page gets **Agregar / Cambiar fecha de nacimiento** (there was no way to edit it before), with the badge "Menor de edad: sin fotos de progreso" or "Falta la fecha de nacimiento". Phone: "Progreso" disappears from Registrar, Progreso has no "Agregar foto", and the progress form explains why.

**Result (throwaway server):** acceptance 1-6 pass: API 163/163 (10 age checks, including an older patient without a birth date blanked by the admin), screens `tools/age_check.mjs` 13/13; all earlier suites still pass. Real server: both patients have a birth date (adults), nobody locked.

---

## Feature: Saved diet templates (built)

**What:** the nutritionist saves a weekly diet as a **template** ("Bajar de peso — fase 1", "Deportista 2,500 kcal") and starts a patient's diet from it in one click, instead of typing the same week again.

**Why:** typing a 7-day × 5-meal week is the slowest task in AHT Fitness. Most patients start from one of a few standard plans and get adjusted.

**Who:** nutritionist only. Templates are **private to the nutritionist** who made them. Patients never see templates, only their own diet.

**How it fits the future catalogue:** a template is a diet with no patient (the same `meals` shape: days 1–7 × the 5 meal slots, free text). When the food catalogue arrives, templates can hold catalogue dishes too (the hybrid diet structure); nothing here blocks that.

### Demo loop (laptop, 3 minutes)

1. Ana's **Dieta** tab: **Guardar como plantilla** → name "Bajar de peso — fase 1" → saved. Toast: "Plantilla guardada."
2. Carlos's **Dieta** tab (empty): **Usar plantilla** → a list of my templates (name, days filled, last change) with a preview of the week → **Usar esta**.
3. The week fills the editor **without saving yet** ("Cambios sin guardar"). I adjust Tuesday's dinner, then **Guardar**. Carlos's diet is saved; the template is unchanged.
4. If Carlos already had a diet: "¿Reemplazar la dieta actual de Carlos con esta plantilla? Podrás revisarla antes de guardar." Cancel leaves everything as it was.
5. **Plantillas** page (link in the top bar, next to Ajustes): rename, delete (with confirmation), preview. A template saved again with the same name asks: replace or save as a copy.

### Rules

- A template belongs to one nutritionist: only they can list, view, change or delete it.
- Using a template **copies** it into the patient's diet. Later changes to the template do not touch patients who already used it, and the other way round.
- Not available for closed accounts ("Usar plantilla" hidden, as the rest of the diet is read-only). Saving a closed patient's diet as a template is allowed (it only reads).
- The diet title comes along (editable before saving).
- Empty days and meals copy as empty.

### Acceptance

1. Save Ana's week as a template: the template has the same 7 days × meals and the title.
2. Use it on Carlos: his editor shows the week as unsaved; nothing is stored until **Guardar**; after saving, his diet equals the template plus my edits.
3. Change the template later: Carlos's diet does not change.
4. Replacing an existing diet asks first; Cancel keeps it.
5. Another nutritionist cannot list, open, use or delete my templates (API refuses).
6. A patient cannot list templates (API refuses).
7. Rename and delete work; deleting a template leaves the patients' diets intact.
8. Closed account: no "Usar plantilla".

**Later:** edit a template directly in its own week editor (v1: apply to a patient, adjust, save as template again with "replace"); share templates with the global catalogue (catalogue decision 2); print a template; templates built from catalogue dishes with totals.

**Not now:** automatic diet generation.

### Decisions (owner, 2026-10-25: all as recommended)

1. **Plantillas page** in the top bar now; it moves under **Catálogo** when the home screen and catalogue exist.
2. **Editing in v1 goes through a patient:** apply, adjust, **Guardar como plantilla** → replace. A direct template editor comes later.
3. **Using a template on a patient with a diet replaces the whole week**, after asking first. "Only fill empty meals" can come later.

**Result (2026-10-26, throwaway server):** acceptance 1-8 pass: API 135/135 (15 template checks), screens `tools/templates_check.mjs` 14/14; all earlier suites still pass. Built as specced; the duplicate-name check happens before saving ("Ya tienes una plantilla llamada …" → Reemplazar / Guardar como copia), and the main button hides while that choice is open.

---

## Feature: Questionnaires — connect the client's Google Forms (PARKED 2026-10-26: owner, other features first)

**What:** AHT Fitness **connects to the forms the client already has** in Google Forms. AHT Fitness never copies or rebuilds them: the questions, the answers and the Google Sheet stay in Google, exactly as today. AHT Fitness adds what Google can't do for the nutritionist: **which patient was sent which form, when, and whether they answered**, plus the button on the patient's phone.

**Owner (2026-10-26):** connect to the existing forms; building forms inside AHT Fitness is a "maybe" for much later (level 3 below). The client has 4 forms. **Their links are not written in this repo** (it is public); the nutritionist enters them in AHT Fitness, so they live as data on the server.

### Levels
1. **Connect (this spec):** saved links, send to a patient, the patient opens it in a new tab, status tracking.
2. **Answers inside AHT Fitness (later, if asked):** AHT Fitness reads the answers through the Google Forms API (Google Cloud project + the client's Google sign-in + a server job). Health answers then flow Google → AHT Fitness.
3. **Forms built in AHT Fitness (maybe, much later):** replaces Google Forms entirely.

### Who does what
- **Nutritionist, Catálogo → Cuestionarios** (the locked tile opens): list of their forms. **Agregar cuestionario**: name (e.g. "Historia clínica"), the form link (`docs.google.com/forms/…` or `forms.gle/…`; anything else is refused), an optional short description ("Primera consulta"), and optional **pre-filled link** (below). Edit, archive (hidden from "Enviar" but kept on patients who already got it). Private to each nutritionist.
- **Nutritionist, patient page:** new **Cuestionarios** tab: **Enviar cuestionario** → pick one → it shows on the patient's phone. List per patient: form name, sent date, status, **Marcar como respondido** / **Quitar**. Closed accounts: read-only.
- **Patient phone, Hoy:** card **"Cuestionario pendiente: Historia clínica"** with **Abrir cuestionario** (opens Google in a new tab; AHT Fitness loads no Google code) and **Ya lo envié**. Once tapped: "Enviado. Tu nutrióloga o nutriólogo lo revisará." Answered or removed forms disappear from Hoy.
- **Home (Inicio):** Pendientes adds "Dice que envió *Historia clínica*: confírmalo" and "*Historia clínica* sin responder desde hace 7 días o más". Recientes shows "Ana envió *Historia clínica*". Counts follow the same rules as other logs.

### Status
`Pendiente` (sent) → `Enviado por el paciente` (patient tapped "Ya lo envié", optional) → `Respondido` (nutritionist checked the Google Sheet). The nutritionist can mark Respondido at any step, or undo it. AHT Fitness **cannot see** whether the form was really submitted (that is level 2); the screens say "marcado por ti" / "según tu paciente" so nobody reads it as proof.

### Matching answers to patients (pre-filled link, optional)
The Google Sheet has no idea who in AHT Fitness answered. Two ways, per form:
- **With a pre-filled link (recommended):** in the form editor, ⋮ → *Obtener enlace prellenado*, type `PLATO` in a "Código de paciente" question, *Obtener enlace*, paste it in AHT Fitness. AHT Fitness swaps `PLATO` for the patient's **code** when the patient opens it, so the Sheet has the code in that column.
- **Without it:** the plain link; the nutritionist matches by name or email in the Sheet, as today.
- **Patient code:** a short code per patient, shown on the patient page (e.g. `ANA-7Q4K`): first letters of the name + 4 random characters. Not the internal record id. The code goes to Google only inside that link.

### Sign-in on the client's forms (not AHT Fitness's choice; a heads-up)
The 4 links answer **401 / Google sign-in** to anyone signed out: the forms are set to signed-in accounts (settings "Limit to 1 response", "Verified email" or "Restrict to users in…", under Configuración → Respuestas). Then **a patient without a Google account cannot answer**, and with "Restrict to users in…" no patient outside the client's organisation can. AHT Fitness shows a per-form note the nutritionist turns on: **"Pide iniciar sesión con Google"** → the patient's card says "Necesitas una cuenta de Google para responderlo." Recommendation for the client: turn those settings off; AHT Fitness's status already tracks one answer per patient.

### Data (server)
- `questionnaires`: nutritionist, name (unique per nutritionist), description, url, prefill_url, needs_google, archived_at. Only the owner reads/writes. A hook checks the host (`docs.google.com/forms/` or `forms.gle`) and that a pre-filled link contains `PLATO`.
- `questionnaire_sends`: patient, questionnaire, name + link **copied at send time** (the patient never reads the nutritionist's catalogue; a later edit does not change what was sent), sent_at, patient_done_at, answered_at. Nutritionist: create/update/delete for own patients. Patient: read own, and only set `patient_done_at` (a hook refuses anything else). Same closed-account rule as the rest.
- `patients.code`: set by the server on create (and once for existing patients), unique, read-only.
- Export (PDF/JSON): a "Cuestionarios" section with names, dates and statuses; never the answers (AHT Fitness doesn't have them).

### Acceptance
1. A link that is not Google Forms is refused (screen and server); a pre-filled link without `PLATO` is refused with how to fix it.
2. Sending shows the card on the patient's phone; "Abrir cuestionario" opens a new tab with the patient's code in place of `PLATO` (or the plain link).
3. "Ya lo envié" → status "Enviado por el paciente" on the patient page and in Inicio; the patient can't mark Respondido or change anything else.
4. Marcar como respondido removes the card from Hoy; undo brings it back.
5. Another nutritionist can't see or send someone else's forms; a patient sees only their own sends.
6. Archived forms disappear from "Enviar" but stay on past sends; editing a form doesn't change past sends.
7. Closed account: read-only, as elsewhere. Export lists sends and statuses.
8. AHT Fitness pages load no Google code (checked: no third-party requests).

### Build (one feature, usual commits)
Server (migration + hook) → screens (Catálogo page, patient tab, phone card, Inicio items, export, SW bump) → tests (API + `questionnaires_check.mjs`) → spec. Legal list: Google is a processor of health answers (L1/L2), already noted.

### Open questions
1. Patient code format `ANA-7Q4K` OK, or does the client already use patient numbers (then AHT Fitness stores theirs)?
2. "Ya lo envié" on the patient's side: keep (recommended; it tells the nutritionist when to check) or only the nutritionist marks?
3. Reminder: Pendientes after **7 days** unanswered OK?
4. Send the same form again later (e.g. follow-up every month): allowed, each send tracked separately (recommended)?

---

## Feature: Exercise plans (analysis of the client's sheet — answered 2026-12-24, see "Feature: Planes de ejercicio")

**Source:** the client's hypertrophy template ("the most important sheet", 2026-10-27), an Excel workbook with macros. The file stays outside this public repo; its exercise list and texts are the client's and are not copied here.

**What the sheet does (pattern found):**
- **Datos:** intake for training: name, age, primary goals, secondary goals, injury history, training experience.
- **Base de datos:** the client's **exercise library**: about 14 muscle groups (Pectoral, Espalda, Bíceps, Tríceps, three deltoid heads, Cuádriceps, Isquiosurales, Glúteo, Abdomen, Pantorrilla, Trapecio, Aductor), grouped by **movement pattern** (empuje horizontal/vertical, tracción…), many with a **YouTube video** link. It also holds the **effort scale** the patient picks from: RER 5+ … RER 1, RER 0, RER −1 (fallo), each with an emoji.
- **Programa (coach):** a **5-week block** ("Semana 1–5"), up to **6 training days** (day 1 is named, e.g. "Empujes"; others "Día 2…6"), up to **10 exercises per day** (A–J). Per exercise and week: muscle group, exercise, **sets (S)**, **reps (R)**, **target RER**, **rest**, note. Per set (up to 5): reps and load done; then average reps and total load.
- **Microbloque 1–5 (patient, one per week):** the same days as a log: per set **reps, load, RER felt**, a **"Ver video"** link, notes, and **kg/lb** choice. After each set it says **what to do next** by comparing the RER felt with the target: same → keep the load; more in reserve → "consider increasing slightly"; less → lower it.
- **Reporte / Registro:** **weekly training volume per muscle group** (sets per muscle per week).

**Proposal for AHT Fitness (Entrenamiento service; nothing built yet):**
1. **Exercise library** (the client's, imported once from his sheet; editable): name, muscle group, movement pattern, video link (opens YouTube in a new tab; no embedded Google/YouTube code).
2. **Program editor** (nutritionist/coach): a block of N weeks (default 5) × up to 6 days (named) × up to 10 exercises, with sets, reps, target RER, rest and note **per week** (so progression across weeks is written once, like his sheet). Saved programs as templates, like diet templates.
3. **Patient training log:** today's session on the phone: each exercise with its video link and target; per set **reps, load (kg/lb per patient), RER** with the same emoji scale; after each set the same **next-set advice** (keep / increase slightly / lower). A finished session also counts for the **activity goal** (asks the minutes).
4. **Reports:** weekly sets per muscle group, average reps and total load per exercise, across the block; on the patient page and in the export.
5. **Training intake** on the patient page: goals, injury history, experience (his "Datos").

Slices (proposal): 1 library + program editor; 2 patient log with advice; 3 reports + export; 4 templates + intake.

**Questions for the client (before specs):**
1. **RER or RIR?** The sheet uses both words ("RIR Paciente" and "RER"). Which label should patients see?
2. Are **5 weeks, 6 days, 10 exercises, 5 sets** fixed limits or just what fits the sheet?
3. **Volume:** does a set count only for the exercise's main muscle group (as in the sheet), or also for secondary muscles?
4. Does the **patient log every set** in the app, or only some sessions?
5. Can his exercise library be **shared** with other coaches on the platform later, or stays his?

---

## Client answers (2026-10-27)

- **Product name:** "AHT Fitness" replaces "Plato" as the name of the project and the website. **Scope (owner, 2026-10-27):**
  - Rename every name people see (page titles, header, installed-app name, messages, printouts and export, README, spec).
  - Keep "plato" where it is the Spanish word for dish ("Plato de hoy", the plate graphic). The old tagline "tu dieta, plato a plato" becomes the client's slogan **"Construcción corporal con ciencia y estrategia"**.
  - Keep internal code names (style prefix `plato-`, `/api/plato/` routes, the saved sign-in key, file names): nobody sees them, and changing the sign-in key would sign everyone out.
  - **Temporary icon:** a simple "AHT" monogram until the client's final logo (design phase).
  - GitHub repository name: optional, done by the owner in GitHub settings (the local link is updated after).
- **Meals:** **3 main meals plus N snacks, 2 by default, up to 4** (owner, 2026-10-27). Today's diet has fixed slots (desayuno, colación de la mañana, comida, colación de la tarde, cena = 3 + 2); 0–4 snacks per patient needs a small diet change (the extra ones: "colación nocturna" and a fourth). **The meal goal counts all planned meals of the day** (3 + 2 = 5 by default), not a separate number: changes the built goal (spec needed). **Activity:** depends on the regimen, up to 7 days, **5 by default** (already so).
- **Patients deleting progress photos:** off by default — confirmed.
- **Minors:** yes, he sees patients under 18. The current rule stays (no progress photos under 18); Legal L9 still applies before real minors (parent/guardian consent).
- **Agenda:** he uses **Google Calendar's own appointment schedules** (booking pages). **Decision (owner, 2026-10-27): option 1 (link) now**, option 2 later. Options in "Agenda options" below.
- **Food data:** he will provide it later.
- **Pendientes:** name and contents **confirmed** (no longer a placeholder).
- **Exercise sheet questions:** to discuss later with the owner.

### Agenda options (Google Calendar)
1. **Link (small):** his booking page link saved in Ajustes; the patient app shows **"Agendar cita"** (opens in a new tab); Inicio's Agenda tab opens it too. No Google setup.
2. **Read-only appointments (medium):** the server reads his calendar through Google Calendar's **private iCal address** (Calendar settings → "Dirección secreta en formato iCal"); no Google sign-in. Shows **today's appointments** on Inicio (Hoy panel + Agenda tab) and **"Tu próxima cita"** on the patient's phone, matched by the patient's name or email in the event. Updates every few minutes, read-only; the private address is stored on the server only (it gives read access to his whole calendar).
3. **Two-way (large):** booking inside AHT Fitness through the Google Calendar API: Google Cloud project, his Google sign-in (OAuth), Google's app verification for calendar access (can take weeks), token upkeep. Not recommended now.
Recommended: 1 now (hours), 2 as a feature when wanted.
**Superseded (owner, 2026-10-28):** the agenda is AHT Fitness's own calendar, appointments made by the nutritionist and mirrored to his Google Calendar; see "Feature: Agenda — the nutritionist's own calendar".

---

## Feature: Food catalogue and import (FUTURE — parked until the data source is chosen)

**Status (owner, 2026-10-25):** long-term feature. Direction agreed (decisions below); not scheduled. Blocked on the choice of official data source.

**What:** the nutritionist's **catalogue** (the "Catálogo" tab): dishes and meals built from an **ingredient database from official sources** (the owner supplies the data later). Dishes, meals or a whole diet can be **imported** from a simple file that an AI agent can write: "add the following meal to my catalogue". **AHT Fitness computes the nutrition**, never the agent.

**Why:** typing diets is the slowest job (Nutrimind's "dietas automáticas" and "recetas" are its strongest pull). Numbers must be trustworthy and traceable to a source.

**Who:**
- Admin (owner): loads and updates the ingredient database. Read-only for everyone else.
- Nutritionist: imports and edits dishes and meals in **their own** catalogue; uses them in diets. Can **share a dish to the global catalogue** so new nutritionists can copy from what earlier users built (decision 2).
- Patient: sees the dishes in their diet (name, servings). Calories and macros only when the nutritionist turns them on for that patient (decision 4).

### Three levels

| Level | Example | Holds |
|---|---|---|
| **Platillo** (dish) | Taco de lomo en salsa verde, **1 taco** | ingredients with quantity **per serving**, a **serving unit** |
| **Comida** (meal) | Tacos × 3 + frijoles × 1 taza | dishes × servings |
| **Plan de comidas** (meal plan) | one day: a meal per slot | meals per slot, daily totals |
| **Dieta** (diet) | the week | a meal plan or meals per day and slot (today's free text keeps working) |

**Multi-serving dishes:** a dish has a serving unit (`taco`, `pieza`, `taza`, `porción`) and the label **"Se sirve por piezas"** when it is naturally multiplied. The catalogue keeps **1 taco**; a meal or diet says **"× 3"** and AHT Fitness multiplies. "5 tacos" is never saved as its own dish.

### Import format (`plato-import`, version 1)

JSON, one file per import, any of the three levels. Ingredients are referenced by the database's **id** (preferred) or exact **name**; quantities in `g`, `ml` or `pieza` (only when the ingredient has a standard piece weight in the database).

```json
{
  "format": "plato-import",
  "version": 1,
  "dishes": [
    {
      "name": "Taco de lomo de cerdo en salsa verde",
      "serving_unit": "taco",
      "multi_serving": true,
      "ingredients": [
        { "ingredient": "Tortilla de maíz", "amount": 1, "unit": "pieza" },
        { "ingredient": "Lomo de cerdo, cocido", "amount": 50, "unit": "g" },
        { "ingredient": "Tomate verde (tomatillo), crudo", "amount": 1, "unit": "pieza" },
        { "ingredient": "Cilantro, crudo", "amount": 10, "unit": "g" },
        { "ingredient": "Jugo de limón", "amount": 10, "unit": "ml" }
      ],
      "notes": "Salsa: tomatillo y cilantro molidos con el limón."
    }
  ],
  "meals": [
    { "name": "Comida: tacos de lomo", "items": [ { "dish": "Taco de lomo de cerdo en salsa verde", "servings": 3 } ] }
  ],
  "diet": null
}
```

- `diet` (optional): `{ "title": "...", "days": { "1": { "lunch": [ { "meal": "Comida: tacos de lomo" } ] }, ... } }` (1 = Monday, slots as today), applied to one patient chosen on screen.
- The file never carries nutrition numbers. If it does, they are ignored.
- The agent finds ingredient names/ids in a downloadable **ingredient list** (`Descargar lista de ingredientes`, JSON/CSV) or, later, a lookup API.

### Import screen (nutritionist)

1. **Catálogo → Importar**: paste the text or choose a `.json` file.
2. **Check first, save after.** AHT Fitness shows a preview: each dish with its ingredients matched to the database, **nutrition per serving** (and per meal), and problems in plain words:
   - "No encontré 'tomatillo' en la base. ¿Quisiste decir 'Tomate verde, crudo'?" (suggestions only; nothing is guessed silently)
   - "'Cilantro' no tiene peso por pieza: usa gramos."
   - "Ya tienes un platillo con ese nombre: reemplazar, guardar como copia o saltar."
3. Nothing is saved while there is an unresolved problem. **Guardar en mi catálogo** saves everything in one go (all or nothing).
4. Each dish keeps **which database version** its numbers came from; if the database is updated, the dish shows "Valores actualizados" and recalculates (open question Q6).

### Nutrition shown

Per serving, per meal, per day: energy (kcal), protein, fat, carbohydrates, fiber, and whatever else the official data includes (sodium, sugars, etc.). Columns follow the source the owner provides. Rounded for display; exact values kept.

### Acceptance

1. Import the taco file above: preview shows 5 matched ingredients and kcal/protein/fat/carbs **per taco**, computed from the database (checked by hand against the source for this one taco).
2. A meal "Tacos × 3" shows exactly 3 × the taco values.
3. A file with an unknown ingredient cannot be saved; the message names it and suggests close matches.
4. `pieza` for an ingredient without a piece weight is refused with the reason.
5. A file with nutrition numbers in it: the numbers are ignored; AHT Fitness's own values are shown.
6. Another nutritionist cannot see or use my dishes. A patient cannot open the catalogue.
7. Import a diet for Ana: her week shows the dishes with servings ("Tacos de lomo × 3"); her free-text meals elsewhere are untouched.
8. Bad JSON or wrong `format`/`version`: a plain message, nothing saved.

### Risks

- **Data licence.** USDA FoodData Central is public domain. Mexican tables (SMAE book, INCMNSZ/BAM tables) may be copyrighted: check the licence of whatever source is supplied before loading it (Legal L8/L9 territory).
- **Wrong numbers hurt people.** AHT Fitness only computes from the database; the preview shows the source per ingredient; the owner checks a sample by hand on first load.
- **Raw vs cooked, piece weights, ml → g.** The database must say the state ("cocido", "crudo") and carry piece weights and densities where needed; otherwise grams are required.
- **Calories for patients** can harm people with eating disorders: off by default, per patient (decision 4).

**Later:** an API key so an agent adds dishes directly (no paste); food-exchange equivalents (sistema mexicano de equivalentes) computed from the same data; recipe photos and preparation steps; shopping list from a diet; targets per patient (kcal/macros) with the diet's totals compared.

**Not now:** AHT Fitness generating diets by itself (AI); barcode scanning; restaurant/brand databases.

### Decisions (owner, 2026-10-25)

1. **Data source: open.** The owner is still choosing the official source(s). Suggested format when ready: a CSV with id, name, state (raw/cooked), values per 100 g, piece weight, density, source and version; AHT Fitness gets a loader and a checker.
2. **Ingredients belong to the platform** (one shared, read-only database loaded by the admin). **Dishes and meals belong to each nutritionist.** Added by the owner: a nutritionist can **make a dish global** so other (new) nutritionists can copy it into their own catalogue. Copies are independent; numbers still come from the shared ingredient database. (To spec later: who can un-share, credit to the author, moderation.)
3. **Diet structure: hybrid.** Each meal slot holds catalogue dishes with servings and/or free text; today's diets keep working.
4. **Patients see calories and macros only if turned on**, with a per-patient switch for the nutritionist (off by default). **The patient's screens must look complete and cohesive in both cases**: designed for "with numbers" and "without numbers" as two first-class layouts, not a layout with holes when the numbers are hidden.
5. **Hand-over: paste or upload** the file in the first version; an agent API key later.
6. **Recalculate** saved dishes when the database changes, with a visible "Valores actualizados el …" note.
7. **Three slices:** (a) ingredient database + loader + list download, (b) dishes and meals in the catalogue with import + preview, (c) diets using catalogue items with servings and daily totals.

---

## Build notes

- **Collections** (PocketBase):
  - `nutritionists` (auth): `name`, `clinic_name`.
  - `patients` (auth): `name`, `sex` (female|male), `birth_date`, `height_cm`, `nutritionist` → nutritionists.
  - `invites`: `patient` → patients, `token` (random, hidden), `expires` (date), `used` (bool).
  - `measurements`: `patient`, `date`, `weight_kg`, `body_fat_pct`, `waist_cm`.
  - `diets`: `patient` (unique), `title`, `meals` (JSON: `{"1": {"breakfast": "…", …}, … "7": {…}}`, 1 = Monday).
  - `meal_logs`: `patient`, `date`, `slot`, `photo` (file, max 5 MB, image only), `note`, `seen_at`.
  - `patient_notes`: `patient`, `text`. Separate collection so no rule can leak it to the patient.
- **Rules** (role words, then rule):
  - Nutritionist owns a patient: `patients` list/view/update: `id = @request.auth.id || nutritionist = @request.auth.id`. Create: nutritionists only, `@request.body.nutritionist = @request.auth.id`.
  - Measurements, diets: nutritionist of that patient reads and writes. The patient reads only. E.g. view: `patient = @request.auth.id || patient.nutritionist = @request.auth.id`.
  - Meal logs: the patient creates and reads their own. The nutritionist reads them and updates only `seen_at`. The patient deletes their own on the same day.
  - Patient notes: nutritionist of that patient only. The patient has no access.
  - Invites: no public access. A JS hook handles them.
- **Hook** (`pb_hooks/plato.pb.js` + `plato_lib.js`): `POST /api/plato/invite` (nutritionist; makes a new link and voids old ones), `GET /api/plato/invite/{token}` (greeting), `POST /api/plato/join` (token + email + password → signed in, link used). Permission rules cannot set another account's password, so a hook is the right tool.
- **Screens:**
  - Nutritionist (laptop first): `index.html` (sign in / sign up), `patients.html` (list with "new photos" count), `patient.html` (tabs: Overview + chart, Diet, Meal log, Notes, Access).
  - Patient (phone first): `join.html` (set password), `today.html` (plate + meals + Log), `log.html` (camera input `accept="image/*" capture`), `progress.html` (weight chart).
  - Charts: inline SVG drawn by our own small script. No chart library.
- **Install:** manifest; service worker caches the shell and `pb_public/vendor/`; Install button. The shell opens with no signal. That is not a data-offline test.
- **Data:** screens call PocketBase directly. No IndexedDB, no outbox.
- **Live updates:** none. A refresh is enough on every screen.
- **Photos:** on the server disk (`pb_data`). Back up `pb_data` to a different place.
- **Libraries:** Basecoat and Tailwind (approved). Open decision: PocketBase JS SDK is not on the approved list. Default: plain `fetch` calls in a small `js/api.js`.
- **Tasks:**
  1. Create collections and rules as a migration in `pb_migrations/`.
  2. Write `pb_hooks/invites.pb.js` (join + reset).
  3. Add `pb_public/vendor/` copies, `css/theme.css`, `js/api.js` (auth, fetch helpers).
  4. Build nutritionist screens: sign-in, patients, patient tabs.
  5. Build patient screens: join, today with the plate, log, progress.
  6. Add manifest, service worker, Install button, no-connection message.
  7. Seed one fake nutritionist and two fake patients for the demo.
  8. Run the acceptance list on a laptop and a real phone. Record pass/fail here.

## Design: Small-phone layouts (BUILT — app v32)

Cards: header burger, Inicio tab labels, Inicio order. Layout only: no data, server or permission changes. Widths checked: 320 / 360 / 390 px.

1. **Header on phones (under 40rem).** Brand on the left, one **Menú** button on the right (3-line icon, `aria-expanded`). It opens a panel under the header with: Inicio, Agenda, Pacientes, Plantillas, Ajustes, Reportar un problema, Salir. Closes with Escape, a tap outside, or choosing a link; focus returns to the button. Current page marked. Wide screens keep today's header.
   - `patients.html`: the clinic name goes on its own line under "AHT Fitness" (ellipsis if long) so it never overlaps.
   - Patient and sign-in pages are unchanged (they already fit).
2. **Inicio buttons at small widths.** Under 520 px: 2 columns as today, but the label wraps to 2 lines instead of "Activida…" (never cut). Under 360 px: round icons hidden so the words fit; the count badge (e.g. Pendientes 4) stays.
3. **Inicio order under 860 px.** "Hoy" first, then "Marcar todo como visto", then the 6 buttons, then the list right under the buttons (tapping a button changes what is visible below it). Visual order only; keyboard and screen-reader order follows the same sequence.

Not changing: wide-screen layouts, the patient app, the Nueva cita dialog (done, v29).

**Approved** (owner, 2026-11-06: "aos"; icons stay at 360 px and above). Built as 3 commits: Menú button (v30, `js/menu.js`, `tools/menu_check.mjs` 37), button labels (v31, `tools/tabs_check.mjs` 20), Inicio order (v32, `tools/homeorder_check.mjs` 14).
*(Detail: the Inicio markup itself now lists Hoy before the buttons, so keyboard order matches; wide screens place the buttons left via the grid. The patient page also gets the Menú button (Reportar, Salir). Header is one line at 320/360/390 except where the clinic name sits under the brand.)*

## Feature: Ingredients, slice (a) — with made-up data (BUILT — app v33)

**Owner decisions (2026-11-06):** work with **made-up data** until the client delivers the official source; the structure must let the real data replace it; **load the made-up set on the live app** (the client must see the function, and it should push him to deliver the data); a **quick dummy test of food-exchange groups** (equivalentes), easy to delete later. Slice (a) only: dishes, meals and diets come after the owner has judged this.

### What the nutritionist gets
- **Catálogo → Ingredientes** (the locked tile opens, with its count). Page `ingredients.html`: search by name, filter by state (crudo / cocido / otro), **sort** (name A–Z default, kcal, proteína, grasa, carbohidratos; the same "Ordenar" control as the other lists), table **per 100 g**: kcal, proteína, grasas, carbohidratos, fibra. A row opens to show the rest: piece weight, density, extra nutrients, source and version.
- **Banner on top while any ingredient is made-up:** "Datos de ejemplo: los valores son inventados y no sirven para pacientes reales." The banner is generated from the data (`dataset = ejemplo`), so it disappears by itself when the made-up rows are removed.
- **Descargar lista (CSV)** (so an agent or the owner can see the exact names).
- **Equivalentes (ejemplo)**: a second tab listing each exchange group (Cereales, Verduras, Frutas, Leguminosas, Carnes, Lácteos, Grasas) with its ingredients and the portion in grams that counts as one equivalent; an ingredient appears under every group it belongs to. Labelled "ejemplo" throughout.
- **Etiquetas (tags)**: chips above the list ("Fibra", "Post-entreno"…); pick one or more to narrow the list to items with **all** of them. Each row shows its tags and a **Etiquetas** button to add or remove them. See "Tags" below.
- Read-only. Nutritionists cannot add, edit or delete (platform data, decision 2). No archive on this list: it is shared, so one nutritionist hiding a row would hide it for everyone (exception to the archive rule, to confirm).
- Patients: no access.

### Built so the real data can replace it
- **`ingredients`** (one table; migration): `name`, `state` (crudo|cocido|otro), `kcal`, `protein_g`, `fat_g`, `carbs_g`, `fiber_g` (per 100 g), `extra` (JSON `{ "sodio_mg": 120, … }` per 100 g, any extra nutrient the real source brings without changing the app), `piece_g`, `density_g_ml` (both optional), `groups` (JSON list, exchange test, optional: `[{"group":"Leguminosas","portion_g":90},{"group":"Carnes","portion_g":60}]`, so one ingredient can sit in several groups), `tags` is not a column (see Tags), `dataset` (`ejemplo` now), `source`, `version`.
- Rules: nutritionists list/view; **no one but the owner (admin) creates, edits or deletes**; patients and visitors: nothing.
- **Loader** `tools/load_ingredients.py` (run by the owner/agent with the admin login, never inside the app): reads a CSV, **checks first** (duplicates, missing values, numbers that are not numbers, a kcal that does not match 4/4/9 from the macros by more than 25%, reported as a warning), shows a summary, and only with `--apply` replaces **all rows of that `dataset`** in one go. `--remove-dataset ejemplo` deletes the made-up set (and the exchange test with it).
- Column mapping: the loader has a small mapping file (`data/ingredients-columns.json`: "their column name → ours"), so the official CSV is loaded by editing the mapping, not code.
- Later (slice b): dishes keep an ingredient's id; when a dataset is replaced they are matched by name+state and flagged "Valores actualizados" (open question Q6), anything unmatched is listed for the nutritionist instead of breaking.
- **Made-up set:** `data/ingredients-ejemplo.csv`, about 60 everyday ingredients, values approximate and **invented by the assistant**; `source = EJEMPLO`, `version = 0`. Safe to commit (no client data).

### Acceptance
0. (Tags, below, have their own acceptance list.)
1. Loader dry run on the example CSV prints a summary and changes nothing; `--apply` loads ~60 rows; run twice → still ~60 (replace, not duplicate).
2. A broken CSV (bad number, duplicate name, missing name) is refused with the line number; nothing is loaded.
3. The nutritionist sees the list, searches ("arroz"), filters by state, sorts by proteína; the banner shows; the CSV download has the same rows.
4. The Equivalentes tab lists the 7 groups with portions, labelled "ejemplo".
5. A nutritionist cannot create, edit or delete an ingredient (API); a patient and a visitor get nothing.
6. `--remove-dataset ejemplo` empties the page: it shows "Aún no hay ingredientes" and the banner is gone.
7. Phone 320/360/390: the table does not overflow (rows become stacked cards under 40rem).
8. Live: after deploy the made-up set is loaded once with the loader, and the live page shows the banner.

### Commit plan
1. Server: migration + rules + loader + example CSV + API checks.
2. Screens (list, tabs, banner, CSV download, Catálogo tile + count, SW bump) + `ingredients_check.mjs`.
3. Spec. Deploy, then load the made-up set on live (counts only reported).

### Risks
- **Invented numbers on the live app.** Mitigation: banner on every ingredient screen, `source = EJEMPLO`, nothing reaches patients in this slice (no diet uses them yet).
- Real data may need fields not listed (`extra` absorbs nutrients; unit conversions and cooked/raw pairs may need a follow-up).

### Tags (owner, 2026-11-06: "aos" on all four)

**What:** free labels (fibra, post-entreno, económico, sin lactosa…) with **no number behind them**, separate from the exchange groups (which have portions). A tag belongs to **one item only; nothing is inherited**: an ingredient tagged *fibra* does not make the dish or the diet *fibra*, and no screen copies tags from one level to another.

**Where:** ingredients and **diet templates** (Catálogo → Dietas) in this slice; dishes when slice (b) is built (same mechanism). A diet saved for one patient is not a catalogue item and has no tags.

**Who sees what**
- **Starter tags** (platform): come with the dataset (a `tags` column in the CSV, separated by `;`), visible to every nutritionist, replaced with the dataset, cannot be edited by nutritionists. The example set carries ~6: fibra, alta en proteína, bajo en sodio, económico, sin gluten, sin lactosa (invented, like the numbers).
- **My tags** (private): a nutritionist creates tags by hand ("Agregar etiqueta", 1–30 characters, no duplicates ignoring capitals and accents) and puts them on any ingredient (overlay: the numbers stay read-only) or on their own templates. Other nutritionists never see them. Deleting my tag removes it from everything.
- Patients: never see tags.

**Data:** `tags` (name, `nutritionist` empty for platform tags) and `item_tags` (nutritionist, tag, `kind` = ingredient | template (| dish later), `item` = record id). Rules: a nutritionist reads platform tags and their own, creates/removes only their own links and own tags; platform tags and links are admin-only; patients and visitors: nothing. A hook checks that the item exists and that a template belongs to that nutritionist, and refuses more than 200 own tags.

**Tag acceptance**
1. Create "Post-entreno" by hand, put it on 2 ingredients; the chip appears with the count 2; picking it narrows the list to those 2; picking it plus "fibra" shows only items with both.
2. Tag a template "Alta proteína": the Dietas list can be filtered by it. The same tag name on an ingredient is a separate link.
3. Tag an ingredient *fibra* (starter): no dish/template/diet changes; no tag appears anywhere else.
4. Another nutritionist sees the starter tags but not "Post-entreno"; cannot attach to my template; cannot list my links (API).
5. Delete my tag: gone from every item. Duplicate name (any capitals/accents) is refused with a message.
6. `--remove-dataset ejemplo` removes the starter tags and their links; my own tags stay.
7. Phone 320/360/390: chips wrap, nothing overflows.

**Approved** (owner, 2026-11-06: "aos"; no archive on the shared list confirmed). Built in 2 commits: server (`1762992000_plato_ingredients_tags.js`, `pb_hooks/tags.pb.js`, `tools/load_ingredients.py`, `data/ingredients-ejemplo.csv`, `tools/ingapi_check.mjs` 28) and screens (`ingredients.html`, `js/ingredients.js`, `js/tags.js`, tags on Dietas, Catálogo tile; `tools/ingredients_check.mjs` 40).
*(Changes during build: the example set is in `data/` (the `seed/` folder is git-ignored); number fields are optional in the table because PocketBase treats a required number as non-zero (the loader enforces them instead); tag names that differ only by a hyphen or a space are different tags; ticking a starter tag on an ingredient adds the nutritionist's own link next to the platform one; a slower older list refresh can no longer overwrite a newer one; the patient page's measurement table no longer widens the page on a 320 px phone (found by a stricter width check; the bug was already live).)*

**Loading on live:** the loader needs an admin session; for the live app a temporary admin (random password, never shown) is created through the machine's console, used for one load, then deleted. Only counts are reported.

**Parked:** dishes (slice b), diets using ingredients (slice c), real exchange tables, real data source.

## Plan: USDA FoodData Central as the real ingredient source (BUILT — app v35; live load pending)

**Context (owner, 2026-11-07):** the owner has a free FoodData Central API key and asked for a plan. The key is **never written to the repo**: it lives in the owner's environment (`FDC_API_KEY`) for the import tool, and, only if a live-search proxy is built later, in a Fly secret set by the owner. (It was pasted in chat, so regenerate it before any deploy use.)

### What was checked against the live API (2026-11-07, counts only)
- **Licence:** CC0 (public domain). They ask for a citation: "U.S. Department of Agriculture, Agricultural Research Service. FoodData Central." Shown as the row's `source` and on the Ingredientes page.
- **Limits:** 3,600 requests/hour on this key (the guide says 1,000). A full import is a few hundred requests.
- **Data types:** SR Legacy 7,793 foods (final, stable, generic foods), Foundation 424 (newest, best analysed), Survey/FNDDS 713 hits for one query (mixed dishes), Branded 83,980 for one query (brand products, noisy). **Use SR Legacy + Foundation**; skip Branded and FNDDS for now.
- **Values are per 100 g** and carry the nutrients we already store: Energy 208 kcal (also in kJ), Protein 203, Fat 204, Carbs 205, Fibre 291, Sodium 307, plus about 90 more nutrients per food (sugars, saturated fat, cholesterol, calcium, iron, potassium, vitamins, amino acids). The extras go into our `extra` list; no app change.
- **Piece weights exist** (`foodPortions`): egg "large" 50 g, banana "large" 136 g, black beans "cup" 172 g. Our table holds one `piece_g`; a **`portions` list** (label + grams) is the better fit (migration adds one JSON field).
- **English only.** A Spanish query ("frijol negro") returned loose matches. Names stay English for now (see Design 3); the nutritionist searches in English until Spanish names exist.
- **Not in USDA:** the Mexican exchange system (SMAE equivalents), many Mexican products (queso panela…). Those come from the client later through the same loader as another dataset.
- The made-up beans (132 kcal, 8.9 g protein) matched USDA SR Legacy exactly: the invented set was close to real values for what was checked (one food; not a proof for the rest).

### Design
1. **Import offline, not live.** `tools/fdc_fetch.py` (owner/agent tool; reads `FDC_API_KEY`) downloads a chosen list of foods (search → pick the fdcId per entry in a reviewable **curation file**, then `/foods` batches of 20) and writes a CSV in our existing format plus `fdc_id`. The existing `load_ingredients.py` (dry run, then apply, replace-by-dataset) loads it. The app never calls USDA, so no key in the app, no rate limit for nutritionists, works offline.
2. **Curated first (~600 common foods), not all 7,793.** SR Legacy has many near-duplicates (with/without salt, cuts, brands). A curated list is readable for nutritionists and each pick can be reviewed. More foods can be added to the curation file later.
3. **Names stay in English for now (owner, 2026-11-07).** `name` is the USDA description (lightly shortened by the curation file, e.g. "Beans, black, cooked"). Spanish names are **backlog**: the Nutrimind site (sistemadigitaldealimentos.org) was looked at and **not used** (rights reserved, Legal L8). When Spanish is taken up, the options are: the assistant translates into Mexican Spanish with a review flag, or the client supplies his own list. No `name_en` column is needed now; adding `name_es` later is one migration.
4. **State** (`crudo`/`cocido`/`otro`) is read from the USDA description ("raw", "cooked, boiled"); anything unclear is `otro` and listed in the dry run for review.
5. **Datasets stack:** `usda-sr-legacy`, `usda-foundation`, later `cliente`. The made-up `ejemplo` set is removed when real data is in (the banner is driven by the data, so it disappears).
6. **Tags:** starter tags that can be **computed from the numbers** are generated by the loader with the threshold in the tag's note (alta en fibra ≥ 6 g, alta en proteína ≥ 20 g, bajo en sodio ≤ 140 mg per 100 g). Tags USDA cannot know (sin gluten, sin lactosa, económico) are not invented: left to the nutritionists' own tags.
7. **Exchange groups:** not in USDA, so the Equivalentes tab shows "pendiente de la fuente del cliente" once the made-up set is gone (the empty state already says so).
8. **Scale:** 600 rows keeps today's client-side search; if the full 7,793 is ever loaded, search and paging move to the server.
9. **Later option B, live search:** a server route (key in a Fly secret) lets a nutritionist search all of FDC from the app and "add to my ingredients". Needs its own spec (rate limit per nutritionist, caching, per-nutritionist copies).

### Risks
- **Wrong or odd values:** SR Legacy energy uses Atwater factors, so the kcal-vs-macros warning will fire on some rows; the owner spot-checks a sample against the FDC site.
- **English names in a Spanish app:** a nutritionist must search "beans", not "frijol". Accepted for now; the Spanish names card is in the backlog.
- **A nutrition source is not medical advice:** the existing banner logic would be replaced by a source line, "Fuente: USDA FoodData Central (SR Legacy). Valores promedio, no de una marca."
- **Key exposure:** posted in chat; regenerate before using it anywhere shared.

### Acceptance
1. Dry run on the curation file lists every food with its fdcId, matched state, Spanish name, and any doubts; nothing saved.
2. Apply loads ~600 rows; run twice = no duplicates; `ejemplo` removed; the Ingredientes page shows "Fuente: USDA FoodData Central" and no "Datos de ejemplo" banner.
3. Spot check: 10 foods compared by hand with the FDC site: identical per-100 g values.
4. Search finds "beans"; a row's detail shows the portions (cup, large) and the extra nutrients.
5. The key appears in no file, no log and no commit (a scan of the repo and the tool's output).

### Commit plan
1. Server: migration (`fdc_id`, `portions`), loader reads them, API checks.
2. Tool: `fdc_fetch.py` + curation file (+ offline fixture test, no key needed).
3. Screens: portions in the row detail, source line.
4. Spec. Then: fetch, review the dry run with the owner, load on live.

**Owner decision (2026-11-07):** stay with the English USDA names; Spanish names go to the backlog. Nutrimind's site is not a source (L8).

**Built (2026-11-07):** 3 commits: server (`1763078400_plato_ingredients_usda.js`: `fdc_id`, `portions`; loader matches rows by `fdc_id`, starter tags shared by name across datasets), tool + data (`tools/fdc_fetch.py` resolve/fetch/check, `data/usda-wishlist.txt`, `data/usda-picks.csv`, `data/ingredients-usda.csv` = 420 SR Legacy foods), screens (source line, portions and FDC id in the row detail).
**Owner choices (2026-11-07):** ~600-food target became a 426-line wishlist (all found); names stay English; pancakes and waffles are listed with fibre 0 (marked `fiber_assumed_zero`, the row says so); 6 foods without a fibre value are skipped (sprouted pinto beans, tempeh, breaded scallops, dried prunes, canned coconut milk, bean burrito).
**Checks:** a random 12 foods matched a fresh independent download from USDA exactly; `tools/ingapi_check.mjs` 36, `tools/ingredients_check.mjs` 48; the offline `fdc_fetch.py check` passes.
*(Changes during build: USDA refuses searches containing `( ) % " /` so the tool strips them; Foundation foods report energy and fibre under other nutrient numbers (957/958, 293), handled; the first full run showed oysters/scallops/orange juice names differ in SR Legacy, wishlist corrected, orange juice left out.)*
**Live load:** pending the temporary-admin approval; only counts are reported. The API key stays out of the repo; regenerating it is a backlog card.

## Feature: Recetas (dishes), slice (b) — builder first (b1 BUILT v36; b2 import approved, not built)

**Context (owner, 2026-11-07: "slice b"):** ingredients are live (USDA, 420 foods). Slice (b) of "Feature: Food catalogue and import" = the nutritionist's **dishes** (client's word: **Recetas**; spec word: platillo), built from ingredients, with the nutrition **computed by AHT Fitness**. Diets using dishes and anything the patient sees are slice (c).

### Split into two builds
- **b1 (this plan): build, list, search, tag, archive.** A form to make a dish by hand. Nothing else.
- **b2 (later, own plan):** import from a `plato-import` JSON (paste / upload, check-first preview, all-or-nothing) as already specced above.

### What the nutritionist gets (b1)
- **Catálogo → Recetas** (the locked tile opens, with its count), page `dishes.html`, same look as Ingredientes and Dietas: tabs **Activas | Archivadas** with counts, **Ordenar** (name, newest, calories), search, tag chips, a card per dish (name, "1 taco", kcal / P / G / C per serving, tags).
- **Nueva receta** (a dialog or a page; decided when building, must fit a 320 px phone): name; **serving unit** (taco, pieza, taza, porción, plato…) and a switch **"Se sirve por piezas"** (a diet can say × 3 later); optional notes (how it is made, up to 1,000 characters); **ingredients**: search the ingredient list, pick one, give an **amount** in **g**, **ml** (only when the ingredient has a density) or **a household portion that ingredient has** (e.g. "2 large" for an egg, "1 cup" for beans), remove a line, up to 40 lines.
- **Live totals while building:** per serving: kcal, protein, fat, carbohydrates, fibre, with a line under each ingredient (its grams and kcal). Rounded for display, exact kept.
- **Edit, duplicate ("Duplicar"), archive / restore, delete** (delete asks first). Archived dishes leave pickers and searches (catalogue rule). Tags on dishes use the same mechanism as ingredients and diet templates, **not inherited** from ingredients (decision of 2026-11-06).
- Private to each nutritionist (decision 2 of the catalogue). Patients: no access in (b).

### How the numbers work (the part that must be right)
- Per ingredient line: `grams = amount` (g), or `ml × density`, or `amount × portion grams` (from that ingredient's `portions`). Nutrition = `grams / 100 × the ingredient's per-100 g value`. The dish total is the sum of the lines. A dish is entered **per serving**; "× 3" is a multiplication later, never a new dish.
- **Raw vs cooked is the nutritionist's choice of ingredient row** (USDA has "rice, raw" and "rice, cooked" as separate foods). No conversion is invented.
- A line whose ingredient lacks a needed field (ml without density, a portion that no longer exists) is refused with a plain message; never guessed.
- **Computed on the server too:** a hook recalculates and stores `nutrition` (per serving) and `computed_at` on every save, because later a patient must be able to read a dish's numbers without reading the ingredient table. The screen computes the same live; a test proves the two agree on every example.
- **When the ingredient data changes** (a dataset is replaced): ingredients keep their id (matched by FDC id), so dishes keep working; a hook on ingredient updates recalculates the dishes that use them and marks them **"Valores actualizados el …"** (decision 6). If an ingredient is deleted, the dish keeps its last numbers and shows **"Falta un ingrediente"** on that line; nothing breaks.

### Data
- **`dishes`**: `nutritionist`, `name` (unique per nutritionist), `serving_unit`, `multi_serving` (bool), `notes`, `items` (JSON, up to 40: `{ ingredient: id, name: snapshot, amount, unit }` where unit is `g`, `ml`, or a portion label), `nutrition` (JSON, per serving: kcal, protein_g, fat_g, carbs_g, fiber_g), `computed_at`, `values_updated_at`, `archived_at`. Rules: owner-only, like `diet_templates`.
- Tag links get the kind `dish` (the migration adds the value).
- Hooks: validate and recompute (above); archive time is the server's (same as templates).

### Choices I propose (owner can change any)
1. **Meals ("Comidas": dishes × servings) are not a separate saved list in (b).** The client's Catálogo has Recetas and Planes de comidas (a whole day), no "meals" list. In slice (c) a diet slot holds dishes with servings directly ("Taco × 3"). A saved combination can come later if asked for.
2. **No photos or preparation steps on dishes yet** (notes only). Listed under "Later".
3. **No global sharing of dishes yet** (decision 2 said "to spec later").
4. **Dish names are free text**, Spanish or English as the nutritionist likes (only the ingredient names are English for now).

### Acceptance (b1)
1. Make "Taco de lomo" with 1 corn tortilla (portion "tortilla"), 50 g pork loin, 10 g cilantro: the totals equal the hand calculation from the ingredient numbers (checked in the test with exact values), per serving "1 taco".
2. "2 large" eggs uses the egg's 50 g portion, so 100 g. 1 cup of black beans = 172 g. ml for oil uses its density; an ingredient with no density cannot be given in ml (message).
3. Editing an amount updates the totals live and on save; the stored numbers equal the screen's.
4. Duplicate makes "… (copia)"; a repeated name is refused; archive / restore / delete work; an archived dish leaves the Activas tab and returns on restore.
5. A tag on a dish is its own: the tagged ingredient's tags do not appear on the dish and the reverse.
6. Replace the ingredient dataset with a changed value: the dish's totals change and it shows "Valores actualizados". Delete an ingredient: the dish keeps its numbers and flags the line.
7. Another nutritionist cannot see, tag or open my dishes (API); a patient cannot.
8. Phone 320 / 360 / 390 px: the list, the builder and the ingredient picker fit; the save button is always in view.
9. Search finds a dish by name; tag chips narrow the list; sorting by calories works.

### Commit plan
1. **Server:** migration (`dishes`, tag kind `dish`), hooks (validate, compute, recalc on ingredient change), API checks including the hand-computed examples.
2. **Screens:** `dishes.html`, builder, list, tags, Catálogo tile (count), SW bump, `dishes_check.mjs`.
3. **Spec.** Deploy after each app-changing commit as before; nothing is shown to patients.

### Risks
- **Wrong numbers hurt people.** Mitigation: the totals are plain sums of the stored per-100 g values, tested against hand calculations; the screen and the server must agree; every number traces to its source (USDA SR Legacy) through the ingredient.
- **Raw vs cooked confusion.** Mitigation: the ingredient picker shows the state (crudo / cocido); no hidden conversion.
- **Recalculation surprises.** Mitigation: the "Valores actualizados el …" note; recalculation only when the ingredient numbers really change.
- **Big dish lists:** fine at hundreds; sorting and search stay in the browser like the other lists.

### Later (not in b1)
Import (b2); meals as saved combinations; photos and preparation steps; copy a dish to the global catalogue; per-serving targets; shopping list.

### Preparing for the natural-language skill (owner, 2026-11-07: approved; "A")
The idea: a skill lets a nutritionist describe dishes in plain language and produces the import file (b2) from the platform's own ingredient data. **Who runs it: A** = the nutritionist, in their own AI chat; they paste the instructions and the ingredient JSON, get a JSON file back and paste it into the app (catalogue decision 5). Shaped so a later "C" (the skill sends the JSON to our check route with the nutritionist's own sign-in) is possible; "B" (the app calls an AI itself) is its own plan and is not part of this.
- **In b1:** (1) each stored dish line keeps the ingredient's `fdc_id` next to the record id, so lines are stable across data reloads; (2) `docs/plato-import.schema.json`, a JSON Schema of the import file (units, limits: up to 40 ingredient lines per dish, up to 50 dishes per file); (3) golden examples in `data/import-examples/` (a plain-language request beside the exact JSON it should give) that become the skill's test set; (4) an **agent export** of the ingredient list as JSON ("Descargar lista para IA" on Ingredientes): `fdc_id`, name, state, exact portion labels, whether a density exists, tags, plus the data set name, version and date so a skill can tell a stale copy.
- **Rules for the skill:** reference ingredients by `fdc_id`; prefer grams, use a household portion only when the request says so ("2 huevos") with the label copied exactly from the export; never write nutrition numbers (they are ignored: the app computes them).
- **In b2:** a server **check route** that takes the import JSON and returns a structured report (per problem a code, the path inside the file, a plain message, suggestions). The preview screen and any later skill use the same route (one set of rules). Saving stays all-or-nothing and only after a person has seen the preview. A name clash offers replace / save as copy / skip. A short instruction file for the skill ships with b2.

---

## Feature: Diets using dishes, slice (c) (BUILT v38; owner approved 2026-11-09, "aos 1-4")

**Context (owner: "c").** Dishes are live (v36). Slice (c) lets a meal slot of a diet hold dishes with servings ("Taco de lomo × 3") next to the free text that works today, and shows calories and macros per meal and per day. Hybrid, as decided on 2026-10-25 (decisions 3, 4, 6).

**What stays as it is.** `diets.meals` and `diet_templates.meals` (free text per day and slot) are not touched, so the patient's Hoy checklist, the printed sheet, the export, the meal goal and every template keep working. Dishes live in a second field next to it.

### Design
1. **New field `plan`** (JSON) on `diets` and `diet_templates`: `{ "1": { "breakfast": [ { dish, servings } ] } }`, days 1-7 like `meals`, at most 8 dishes per slot, servings 0.25-20 in steps of 0.25.
2. **Each stored line is a snapshot**, written by the server on every save: dish name, serving unit, nutrition per serving at that moment, plus the dish id. The patient cannot read the nutritionist's dishes, so the snapshot is what the patient app shows.
3. **Totals** per slot and per day are computed by the server from the snapshots and stored on the diet (`plan_totals`). Free text is never counted: a slot that mixes both shows "+ texto libre" so nobody reads a partial total as complete.
4. **Numbers for the patient are off by default**, with a per-patient switch for the nutritionist (`patients.show_numbers`, decision 4). Off: the patient sees dish names and servings only. On: calories per meal and calories plus P / G / C per day. Both layouts are designed as complete screens, not one with holes.
5. **Editor (nutritionist):** under each meal's text box, an "Agregar receta" search (own active dishes), servings stepper, remove; the day shows its totals live, using the same arithmetic as the server (tests prove they agree). "Copiar a toda la semana" and templates copy the dishes too.
6. **Patient and print:** the slot shows free text, then the dish lines ("3 × Taco de lomo"). Patient Hoy checklist still ticks the slot as one meal. Print sheet and export show the same lines; totals only when the switch is on.
7. **Dish changes later:** a saved diet does not change on its own. The editor shows "La receta cambió" on a line whose dish now differs, with "Actualizar" per line or for the whole diet.
8. **Archived dish:** cannot be added; stays in diets that already have it. **Deleted dish:** the snapshot stays; the editor says "receta borrada".
9. **Ownership:** a nutritionist can only use their own dishes (server refuses anyone else's id); numbers and snapshots sent by a client are overwritten.

### Choices I propose (owner can change any)
1. Dish changes do not reach saved diets automatically (point 7).
2. The patient sees kcal per meal and kcal + P/G/C per day when the switch is on; no per-ingredient breakdown.
3. Only dishes in a slot, no loose ingredient. A single food ("1 manzana") is a one-ingredient dish.
4. Free text and dishes can share a slot; the checklist counts it as one meal.

### Build plan (3 commits, each tested as committed)
- **c1 server:** migration (`plan`, `plan_totals`, `show_numbers`), hook (snapshots, totals, ownership, limits), `planapi_check`.
- **c2 editor:** dish picker, live totals, switch on the patient page, templates and copy-to-week carry dishes, 320 px checks.
- **c3 patient, print, export:** both layouts (with / without numbers), phone checks, spec marked built. Deploy after c3 (c1 and c2 alone change nothing visible to patients).

### Acceptance
1. A slot with "Taco de lomo × 3" (159.12 kcal each) on the patient's Monday breakfast: server stores 477.36 kcal for the slot and the day; the editor shows the same.
2. Free text only, dishes only and both all save; a mixed slot is flagged "+ texto libre".
3. Another nutritionist's dish id, servings 0 or 21, 9 dishes in a slot: all refused.
4. Editing the dish later: the diet keeps 159.12 until "Actualizar", then shows the new number.
5. Switch off: the patient API and screens carry no numbers at all (checked on the raw response, not just the screen). Switch on: kcal per meal and the day's totals appear.
6. Template saved with dishes and applied to another patient keeps lines; copy-to-week copies them.
7. 320 / 360 / 390 px: editor and patient screens fit; full run, API checks and probe stay green.

### Later
Loose ingredients in a slot, saved meal combinations, weekly averages, per-patient calorie targets with a gap indicator.

### Built (v38) and decisions
Owner answered "aos 1-4": (1) a saved diet never changes on its own, "Actualizar" renews it; (2) the patient sees kcal per meal and kcal + P/G/C per day when the switch is on; (3) dishes only in a meal, no loose ingredient; (4) free text and dishes can share a meal, flagged "+ texto libre".
Commits: server `f61a4d3`, editor `4cf15eb` (v37), patient / print / export `7906f14` (v38). Checks: planapi 31, plan 38, planview 16.
Additions beyond the draft: plan lines of a deleted dish keep their snapshot and show "receta borrada"; a template cannot be saved while the week has a deleted dish; the print sheet and export follow the PATIENT's switch (not who prints); a meal that holds only dishes counts as planned (checklist, goals, photo page). Not checked: a generated PDF of the print sheet with numbers, a real phone.


---

## Design: iPhone "Instalar app" panel (BUILT v39; owner approved 2026-11-11)

**Context.** On iPhone a website cannot open an install prompt (Apple does not allow it). Today "Instalar app" only reveals one small line under the top bar; the owner tapped it and thought nothing happened (card `t_fba45084`). Patients will hit the same thing.

### What changes (patient side only; Android and computers stay as they are)
1. On iPhone/iPad, "Instalar app" opens a **panel** (a native `<dialog>`) titled **"Instala AHT Fitness en tu iPhone"** with numbered steps, each with a small drawing of the Safari button to tap (our own simple line icons, not Apple's images).
2. **Safari on iOS 26 or newer** (address bar at the bottom):
   1. Toca **•••** junto a la barra de dirección.
   2. Toca **Compartir** (cuadro con flecha hacia arriba).
   3. Toca **Agregar a inicio**. Si no lo ves, toca **Ver más**.
   4. Deja encendido **Abrir como app web** y toca **Agregar**.
3. **Safari on iOS 17-18**: 1. Toca **Compartir** en la barra de abajo. 2. **Agregar a inicio**. 3. **Agregar**.
4. **Not in Safari** (the page was opened inside Instagram, Facebook, Gmail, Chrome or another app): the panel says the app can only be installed from Safari, with a **"Copiar enlace"** button and the step "Abre Safari, pega el enlace y vuelve a tocar Instalar app".
5. Last line in every version: "Listo: abre AHT Fitness desde el ícono de tu pantalla de inicio." Button **Entendido** closes it; Escape and tapping outside close it too.
6. The old one-line hint goes away. When the app is already installed (opened from the icon), the button does not appear (as today).
7. The **install guide PDF** (`AHT-Fitness-instalar-app.pdf`, outside the repo) gets the iOS 26 steps too.

### Choices I propose (owner can change any)
1. Detect the version from Safari's own version number (Safari 26 = the new layout). If it cannot tell, show the iOS 26 steps with a small "¿Tu iPhone es más antiguo?" link that switches to the older steps.
2. No screenshots of Apple screens (they change every year and are Apple's); simple drawn icons instead.
3. Spanish only, like the rest of the app.

### Acceptance
1. iPhone Safari 26 user agent: tapping "Instalar app" opens the panel with the 4 iOS 26 steps; focus goes into the panel; Entendido / Escape / outside close it and focus returns to the button.
2. iPhone Safari 18 user agent: the 3 older steps. Unknown: iOS 26 steps plus the "más antiguo" link, which switches.
3. Instagram / Chrome-on-iPhone user agents: the "solo desde Safari" version; "Copiar enlace" copies the page address.
4. Android Chrome: unchanged (the system install prompt); desktop: unchanged.
5. 320 / 360 / 390 px: the panel fits with no sideways scroll; text readable; full run and probe stay green.
6. On a real iPhone (owner): the steps match what Safari shows.

### Build plan
One commit (app v39): `install.js` + the panel markup/CSS, a new check `installpanel_check`; deploy; then update the install PDF.


---

## Feature: SMAE and USDA side by side (APPROVED 2026-11-25, owner "aos"; s1 + s2 BUILT v41)

**Context (owner: "both work in conjunction … tabs for either so we can search ingredients separately but can pull from either").** The client may use SMAE (owner, 2026-11-10). SMAE V4 has been read into tables outside the repo (`Downloads/SMAE-interpretado`): 2,312 foods, Spanish names, each with its equivalents group and serving. USDA SR Legacy (420 foods, English) is live. The ingredient table, the loader, the `groups` field and the Equivalentes view were built for exactly this in slice (a); nothing about dishes or diets has to change shape.

### What the nutritionist sees
1. **Ingredientes** gets source tabs: **SMAE (español)** | **USDA (inglés)** | **Equivalentes**. Each source tab has its own search, state filter, sort, tags and count; the page remembers the last tab. SMAE is first.
2. Each SMAE food shows its **group / subgroup** (e.g. "Cereales y tubérculos · sin grasa") and its **equivalent** ("1 equivalente = 1/2 taza, 72 g") next to the values per 100 g, like USDA.
3. **Equivalentes** lists the SMAE groups (Verduras, Frutas, Cereales sin/con grasa, Leguminosas, AOA ×4, Leche ×4, Grasas ×2, Azúcares ×2, Libres, Bebidas alcohólicas) with each food's grams per equivalent, searchable.
4. **Recetas → builder**: the ingredient search has the same choice, **Todos | SMAE | USDA** (Todos by default); every result carries a small **SMAE** or **USDA** label. A dish can mix both ("Corn tortilla" from USDA + "Frijol negro cocido" from SMAE). The units offered for an SMAE food include **equivalente** and its household unit ("taza", "pieza mediana"), besides g.
5. The **AI list (JSON)** includes both sources, each item labelled with its source; SMAE foods (no USDA number) are referenced by their app id. The import schema accepts either.

### How SMAE becomes ingredients
1. A converter (`tools/smae_to_csv.py`) turns the SMAE table into the loader's CSV: values ÷ net weight × 100 = per 100 g; group/subgroup → `groups` ("Cereales sin grasa:30" = 30 g is one equivalent); the serving → portions (`equivalente` = net grams; the unit, e.g. `taza` = net ÷ 1/2); raw / cooked from the name (crudo, cocido…, otherwise "otro"); other nutrients (vitamins, sodium, cholesterol…) → `extra`.
2. Loaded as its own data set `smae-v4` with the existing loader (dry run, then `--apply`; repeat loads change nothing; `--remove-dataset` takes it out again, leaving dishes flagged, as for any removed ingredient).
3. **The SMAE data file never goes into the repo**: the repo is public and SMAE is a copyrighted book. The CSV stays on this computer (`C:\Programming\Repos\AHT-validacion\data\`); only the converter is in the repo.

### Choices I propose (owner can change any)
1. **Rows that need a person (56) are not loaded**; they stay in `smae-revisar.csv` for the client to fix by hand. Rows whose calories don't add up (70) **are loaded as printed** and marked "por confirmar" in the table.
2. **Repeated names (13)**: the serving is added to the name ("Leche entera (taza)") so both stay.
3. **No fibre in SMAE** for animal foods, milk, fats and sugars (1,355 foods): left empty, not 0. A dish total that includes such a food says **"Fibra: incompleta"** instead of a number that looks exact.
4. **Starter tags** (alta en fibra, alta en proteína, bajo en sodio) are applied to SMAE foods with the same per-100 g thresholds used for USDA, only where the value exists.
5. No equivalents for USDA foods (SMAE is the equivalents source); no merging of "the same food" across sources.

### Build plan (commits, each tested as committed)
- **s1 converter + load check**: `tools/smae_to_csv.py`, run on a throwaway server: counts, per-100 g math against hand-checked rows, repeat load = no change, remove = dishes flagged.
- **s2 screens**: Ingredientes source tabs and Equivalentes from SMAE; builder source filter, labels and "equivalente" unit; "Fibra: incompleta"; AI list + schema; 320 / 360 / 390 px.
- **s3 spec**, deploy, then **load SMAE on live** (temporary admin, with your OK, deleted after; counts only).

### Acceptance
1. Hand-checked rows: "Acelga cruda" (2 tazas, 98 g net, 22 kcal) → 22.4 kcal per 100 g; group Verduras, 98 g per equivalent; units g / equivalente (98 g) / taza (49 g).
2. Ingredientes: SMAE tab ~2,250 foods in Spanish with group and equivalent; USDA tab unchanged (420); searching "frijol" in SMAE and "beans" in USDA each find their own.
3. A dish with 1 equivalente of an SMAE cereal + 50 g of a USDA meat: server total = screen total; both labels shown; fibre says "incompleta" when the meat has no fibre value.
4. Loading twice changes nothing; removing `smae-v4` keeps dishes and flags their lines; USDA is never touched by an SMAE load.
5. The SMAE CSV is not in git (checked).
6. Phones: tabs, table and builder fit at 320 / 360 / 390 px; full run, API checks and probe green.

### Built (s1) and decisions
- `tools/smae_to_csv.py` on the real table: 2,312 rows read, **2,306 loaded**, 6 left out with their reason (`-no-cargados.csv`: misprinted weights or a missing value). 1,379 without fibre (`fiber_missing`), 76 `por_confirmar`, 20 renamed with their serving.
- Beyond the choices above (both reversible): drinks and sweets print protein / fat blank when there is none, so blank = 0 in those two groups; sugar and fats that the book's rounding puts just over 100 g per 100 g (up to 110) are set to 100 and marked `por_confirmar`.
- Real load on a throwaway server: 8 s, 1,677 starter-tag links; a second load: 0 new. `tools/smaeload_check.mjs` (21) uses an invented mini table, so no book data enters the repo.

### Built (s2, v41)
- Ingredientes: a tab per source present (SMAE | USDA | Otros) + Equivalentes; each tab keeps its own search, state, sort and tag chips (counts per tab, counted on the device); last tab remembered on the device. SMAE rows show group and equivalent; no fibre value shows "—"; "por confirmar" badge. Equivalentes: closed group cards in SMAE order with their own search.
- Recipe builder: Todos | SMAE | USDA (radio group, arrow keys, remembered), SMAE/USDA labels on results and lines, units g / equivalente / household unit.
- `fiber_incomplete` on dish nutrition, diet snapshots, meal and day totals (server and screen, same rule); shown as "Fibra: incompleta".
- AI list v2 (both sources, `source`, fibre null when unknown); import schema: `fdc_id` OR `ingredient_id`. Small phones show "SMAE (n) | USDA (n)".
- Also fixed: a stray "null" printed under the ingredients table (old code). `smaeui_check` 43.

### Later
Spanish names for USDA foods; equivalents for USDA foods; "dish as equivalents" (count a diet in equivalents per group); fixing the 56 + 70 flagged SMAE rows with the client.


---

## Design: home "Recientes" by sections — a second view (APPROVED 2026-11-25: owner "1-default should be the new one, aos everything else"; BUILT v48, not yet validated by the client)

**Owner (2026-11-25):** keep the current home view and add a second option. The second view is still cards, with mostly the same styling. It splits "Recientes" into two sections: one with every photo card, then one with every card without a photo. The cards without a photo get a smaller, standard size, so more of them fit on screen.

### What the nutritionist sees
1. Next to the "Recientes" title there is a small switch: **Vista: Una lista | Por secciones**.
2. **Una lista** is today's view, unchanged: one feed, newest first, every card the same size (v46/v47). **Por secciones** is the default.
3. **Por secciones** shows two sections, one under the other:
   - **Con foto (N):** meal photos and progress photos. These are the same cards as today, with the same size, photo, feedback and buttons.
   - **Sin foto (N):** meals marked "lo comió", extra meals with only a note, mood and activity. These cards are compact: the same structure (header / title / detail / one line of note / button), but about half as tall, and more of them per row.
   - N is the number of cards not yet seen in that section, the same count the tabs use.
4. Each section is newest first, with the usual day labels ("Hoy", "Ayer", …) inside it.
5. The choice is remembered on this device. The view opens the way the nutritionist left it.
6. Only "Recientes" gets the switch. "Fotos" and "Actividades" already show one kind of card each.

### Rules
- Both views show the same records with the same "Marcar vista", feedback and "sin ver" counts. Only the layout changes.
- "Marcar todo como visto" marks what both sections show, the same as in "Una lista".
- Each section has its own **Ver más**. A long photo section does not push the cards without a photo out of reach.
- An empty section shows one short line ("Nada nuevo con foto." / "Nada nuevo sin foto.") instead of disappearing, so the layout does not jump.
- The patient sees nothing new. This is the nutritionist's home only.

### Choices I propose (owner can change any)
1. **Default view:** "Por secciones" is the default (owner, 2026-11-25). "Una lista" is one tap away.
2. **Section names:** "Con foto" / "Sin foto". "Fotos" is already a tab name, so a second "Fotos" would confuse.
3. **Where the switch sits:** at the right of the "Recientes" title, in the same row. On phones it goes under the title.
4. **Compact card height:** 11 rem (176 px) on every screen size, in the same columns as the photo cards (changed during build: one grid keeps both sections aligned), 1 per row on a phone. The note shows one line.
5. **Order:** "Con foto" first, then "Sin foto", as the owner asked.

### Acceptance (checked on v48 in the test suite: feedcards S1–S9, home H8; not yet validated by the client)
1. In "Recientes", switch to **Por secciones**. Two sections appear: "Con foto" holds only cards with a photo, "Sin foto" only cards without one. Every record of "Una lista" is in exactly one section.
2. Every card in "Con foto" has the same size as today. Every card in "Sin foto" has one smaller size, and all of them are the same.
3. In "Sin foto", buttons are at the same height across a row, and no title, button or "Vista" mark is cut off.
4. "Marcar vista" on a card in either section works, and the counts update in both the section title and the tab.
5. Reload the page: the view is still "Por secciones". Switch back to **Una lista**: the page looks exactly like v47.
6. The tabs row and the "Recientes" title do not move when the view switches.
7. Phones (320 / 360 / 390 px): the switch, both sections and the compact cards fit, with no sideways scroll.
8. The full test suite passes, including the patient page's Registros (its cards must not change).

### Build plan (one commit, app v48)
- `home.js`: the switch (a radio group with arrow keys), the two sections with their own "Ver más", and the empty lines. The existing card builder stays the only one; a section only adds a size class.
- `app.css`: the compact size, scoped to the home feed (`#cards`), as the v45 lesson requires.
- `tools/feedcards_check.mjs`: the acceptance above, in both views, at 1366 / 390 / 320 px, written to fail before the build.

### Decisions (2026-11-25)
Owner: default "Por secciones"; "aos" on 2–5: names "Con foto" / "Sin foto", one "Ver más" per section, compact ~11 rem with a one-line note, not on Registros for now.

### Open questions (answered)
1. ~~Default view for everyone: "Una lista" until the client picks?~~ Decided: **"Por secciones" is the default** (owner).
2. Section names "Con foto" / "Sin foto"? (Recommended: yes.)
3. Each section has its own "Ver más"? (Recommended: yes.)
4. Compact cards ~11 rem tall, note on one line? (Recommended: yes; adjust after you see it.)
5. Later, maybe: the same switch on the patient page's Registros. (Recommended: not now; decide after the client uses the home view.)


---

## Feature: Planes de comidas — one day of meals, reusable in diets (APPROVED 2026-11-26: owner "aos" on 1–9; BUILT v50, not yet validated by the client)

**Owner (2026-11-26):** "can we work on planes de comidas". Catálogo item #4, decided on 2026-10-26: a **meal plan** ("Plan de comidas") is **one day** of meals; a **diet** ("Dieta") is the week. A diet can be built from meal plans (e.g. Monday–Friday = plan A, weekend = plan B). The home Catálogo shows it as "próximamente" today.

**What already exists.** A diet day holds, per meal, free text plus dishes × servings (v38), with day totals computed by the server. A meal plan reuses exactly that day, saved under a name, so the nutritionist builds a good day once and drops it onto any patient's week.

### Demo loop (nutritionist)
1. Inicio → Catálogo → **Planes de comidas** → "Nuevo plan".
2. Name it ("Plan A — 1,800 kcal"). Fill the day: text and/or recipes per meal, colaciones as in a diet. The day totals update as you type.
3. Guardar. The plan appears in the list with its calories per day.
4. Open a patient's diet → **"Usar plan de comidas"** → pick "Plan A" → pick the days (quick chips: Lun–Vie, Fin de semana, Toda la semana, or single days) → Aplicar.
5. Those days now hold the plan's meals. Pick "Plan B" for the weekend. **Guardar dieta.**
6. The patient sees the diet exactly as today. Nothing new on the patient side.
7. Shortcut: in a diet, **"Guardar día como plan"** turns the day on screen into a new plan.

### Rules
- **A copy, not a link.** Applying a plan copies its meals into the diet. Editing the plan later does not change diets that used it, same as recipes (v38 decision 1). The existing "La receta cambió → Actualizar" still works on the copied recipe lines.
- **Applying replaces** the chosen days' meals (text and recipes). Other days stay as they were. Nothing is saved until "Guardar dieta", like "Usar plantilla"; the editor says which days changed.
- **Totals:** the server computes a plan's day totals the same way as a diet day (recipes only; "+ texto libre" when a meal also has text).
- **Colaciones:** a plan has its own number of colaciones (0–4, 2 by default, like a diet).
- **Archive / restore** (catalogue standard): "Activos (N) | Archivados (N)", the usual sorts (no "Calorías" sort: board card), search by name. An archived plan cannot be applied; diets that used it keep their copy.
- **Deleted recipes** (same rule as weekly templates): a plan cannot be saved while it holds a deleted recipe line; a diet that already copied it keeps the line with "receta borrada".
- **Plan names are the nutritionist's.** The patient never sees them; on the patient side a day built from a plan is just part of the diet (owner: "just a generic meal plan").
- **Ownership:** a nutritionist sees and uses only their own plans and recipes. Recipe lines are server snapshots; numbers a client sends are overwritten.
- Patients cannot read plans.

### Screens
| Screen | Who | Live? |
|---|---|---|
| **Planes de comidas** (`meal-plans.html`): list; the editor opens as its own view (`meal-plans.html?id=…` / `?new=1`), not a pop-up | nutritionist | static |
| Patient diet editor: "Usar plan de comidas (día)" and "Guardar día como plan"; the template button becomes "Usar plantilla (semana)" | nutritionist | static |
| Home Catálogo tile "Planes de comidas" with its count (replaces "próximamente") | nutritionist | static |

### Choices I propose (owner can change any)
1. **Copy, not link** (above). A plan change never reaches a patient's diet on its own.
2. **Colaciones mismatch:** if the plan has more colaciones than the diet, applying raises the diet's number to match and says so; nothing is dropped. If it has fewer, the extra colaciones of those days are emptied.
3. **The patient never sees plan names**, only the diet's meals (plan names like "1,800 kcal" are the nutritionist's own labels).
4. **"Guardar día como plan"** is included (cheap, mirrors "Guardar como plantilla").
5. **Not now:** moving Plantillas under Catálogo as "Planes semanales" (a separate small change), plans shared between nutritionists, a weekly average, assigning a plan to a patient without a diet.

### Acceptance (checked on v50 in the test suite: mealplanapi M1–M7, mealplans U1–U5 + W320/W390, mealplanuse D1–D2 + W320/W390; not yet validated by the client)
1. Create "Plan A" with "Taco de lomo × 3" at breakfast and text at lunch: the list shows the same kcal the server stored; the lunch shows "+ texto libre".
2. Apply Plan A to Lun–Vie and Plan B to Sáb–Dom of a patient's diet, save, reload: every day holds the right meals; the day totals equal the plans' totals.
3. Edit Plan A afterwards: the patient's diet is unchanged.
4. A plan with 3 colaciones applied to a diet with 2: the diet shows 3 and a short note.
5. Archived plans are missing from "Usar plan de comidas" and come back after "Restaurar".
6. Another nutritionist cannot list, read or apply my plans (API check); a patient gets nothing.
7. "Guardar día como plan" creates a plan identical to that day.
8. 320 / 360 / 390 px: list, editor and the apply dialog fit; full suite, API checks and probe stay green.

### Build plan (3 commits, each tested as committed; deploy after the last)
- **m1 server:** migration `meal_plans` (nutritionist, name, notes, snacks, meals JSON per slot, plan JSON per slot with recipe snapshots, totals, archived_at; owner-only rules like `diet_templates`), hook reusing `plan_lib.js` for snapshots, totals and ownership; `mealplanapi_check`.
- **m2 Catálogo page:** `meal-plans.html` + `js/meal-plans.js` (shared tab bar, sorts, archive), the one-day editor reusing `plan-editor.js`, home tile; `mealplans_check`.
- **m3 diet editor:** "Usar plan de comidas" (plan + day chips) and "Guardar día como plan" in `patient.js`; checks in `plan_check`; spec marked built; validation checklist steps added.

### Decisions (2026-11-26, owner)
1. Copy, not link. 2. More colaciones in the plan raise the diet's number, with a note. 3. Patients never see plan names ("aos, just a generic meal plan"). 4. "Guardar día como plan" included. 5. Plantillas → "Planes semanales" later (board card). 6. No "Calorías" sort (board card). 7. The editor is its own view, not a pop-up. 8. Deleted recipes follow the template rule. 9. Labels "Usar plantilla (semana)" / "Usar plan de comidas (día)".

### Open questions (answered)
1. Applying a plan makes a copy (later plan edits never change a diet)? (Recommended: yes.)
2. More colaciones in the plan than in the diet → raise the diet's number and say so? (Recommended: yes.)
3. Patients never see plan names? (Recommended: yes.)
4. Include "Guardar día como plan"? (Recommended: yes.)
5. Leave Plantillas → "Planes semanales" for later? (Recommended: yes, own small change.)

### Built (v49–v50) and audit
- **m1 server:** `meal_plans` (migration `1763337600`), `mealplans.pb.js` + `mealplans_lib.js`: one day only, at least one meal, deleted recipes block saving, recipe snapshots and totals through `plan_lib.js`, snacks default 2, archive time from the server. `mealplanapi_check` 12.
- **m2 Catálogo page (v49):** `meal-plans.html` list (Activos | Archivados, usual sorts, edit / archive / restore / delete) and the one-day editor as its own view (`?id=` / `?new=1`), reusing the diet's day editor; the home Catálogo tile is live with its count. `mealplans_check` 14.
- **m3 diet editor (v50):** "Usar plantilla (semana)" / "Usar plan de comidas (día)" (plan preview, day chips Lun–Vie / Fin de semana / Toda la semana, a note when the colaciones go up) and "Guardar día como plan". `mealplanuse_check` 14 (fails on the old editor).
- Addition beyond the draft: applying a plan whose recipe was deleted since leaves that line out and the toast says so (the diet never gets a broken line).
- **pb-audit (2026-11-29, on the built feature):** another nutritionist, a patient and a guest list 0, cannot read / edit / delete / create in my name, get no realtime events, and learn nothing from filter guesses on the plan text; the owner cannot move a plan to someone else; the patient's diet response carries no plan name; the service worker never caches `/api/`; `audit_probe` 26/26, 0 findings.
- Full suite: all green except agenda G2, which fails the same on v48 in the last 2 days of a month (board card `t_5a9e1c3e`). Not checked: a real phone.


---

## Feature: Nutrient breakdown (tables + pie charts) and recipe photos (APPROVED 2026-12-11: owner "aos on all"; s1–s3 BUILT v52–v54, not yet validated by the client)

**Owner (2026-12-11):** "for the nutritionist side, when making meals, plans and diets i want to communicate the macro and micronutrients, i'd like a table for each with piecharts to break it down, additionally, i'd like to add pictures to the dishes".

**What exists today.** Ingredients already store, per 100 g, the 5 core numbers (kcal, protein, fat, carbs, fibre) plus up to 17 extras in `extra` (SMAE and USDA differ). Recipes, meal plans and diets only add up the 5 core numbers. Screens show them as one line of text ("378 kcal · P 43.7 g · G 7.5 g · C 33.2 g · Fibra 5.4 g").

**Terms (spanish on screen).** "Macronutrientes" = proteína, grasa, carbohidratos (+ fibra). "Micronutrientes" here = the extras both sources share (table below). The app shows them; it does not judge them.

### What the nutritionist sees
1. **Recipe builder (Recetas):** under the ingredient lines, a **"Nutrientes por porción"** box:
   - a **pie chart** of where the calories come from (proteína / grasa / carbohidratos, % of kcal), with the % and grams written next to each slice;
   - a **macros table** (g and kcal per macro, fibre);
   - a **micronutrients table** (amount per serving).
2. **Plan de comidas editor:** the same box for the **whole day**, plus a small "por comida" table (kcal and P/G/C per meal).
3. **Diet editor (patient → Dieta):** the same box for the **selected day**, under "Total del día" (it replaces that one-line total).
4. **Recipe photo:** a recipe can have **one photo**. It shows in the Recetas list (thumbnail), in the recipe builder, and next to the recipe name in the "Agregar receta" search.

### Micronutrients shown
| Shown as | Key | SMAE | USDA |
|---|---|---|---|
| Sodio | sodium_mg | yes | yes |
| Azúcares | sugars_g | yes | yes |
| Grasa saturada | saturated_fat_g | yes | yes |
| Colesterol | cholesterol_mg | yes | yes |
| Calcio | calcium_mg | yes | yes |
| Hierro | iron_mg | yes | yes |
| Potasio | potassium_mg | yes | yes |
| Vitamina A | vitamin_a_ug | yes | yes |
| Vitamina C | vitamin_c_mg | yes | yes |
| Ácido fólico | folate_ug | yes | yes |

The rest (magnesio, zinc, vitamina D, B12 = USDA only; fósforo, selenio, poliinsaturada = SMAE only) stay out of v1: with only one source they would read "incompleto" almost everywhere.

### Rules
- **Missing values are never 0.** If any ingredient lacks a nutrient, the total for that nutrient says **"incompleto"** (same rule as "Fibra: incompleta"). The row shows the partial amount as "al menos 120 mg".
- **The server computes everything,** like today: a recipe's micronutrients per serving are stored with its nutrition; meal plans and diets add them up in their totals. A client cannot send its own numbers.
- **Existing recipes are recalculated once** when this ships, so they gain micronutrients. **Saved diets and meal plans keep their snapshots** (v38 rule): their micronutrient rows say "Actualiza las recetas para ver los micronutrientes" until the nutritionist taps the existing **Actualizar**.
- **Pie chart:** drawn by the app itself (no chart library). Colours are the app's, and every slice also has its name, % and grams in text, so it does not depend on colour. With 0 kcal of macros the chart is replaced by "Sin datos".
- **Photos:** one per recipe, JPG/PNG/WebP, big phone photos are reduced on the device (same helper as meal photos), private file (only the owner nutritionist can load it). "Quitar foto" removes it.
- **Patients:** nothing changes. They keep seeing what the numbers switch allows (kcal, P/G/C); no micronutrients, no pie charts, no recipe photos.

### Slices (each shippable on its own)
- **s1 — recipe photos:** `dishes.photo` (protected), upload / replace / remove in the builder, thumbnails in the list and the search. Small and independent.
- **s2 — micronutrients on the server:** recipes compute and store them (+ which are incomplete); `plan_lib` adds them to plan and diet totals; one-time recalculation of existing recipes; API checks with hand-made numbers.
- **s3 — tables and pie charts** in the recipe builder, the meal plan editor and the diet editor; phone layouts.

### Choices I propose (owner can change any)
1. **Micronutrients = the 10 shared ones** above. Others later, if the data covers them.
2. **Pie charts for macros only.** Micronutrients have different units (mg, µg, g), so a pie of them would mean nothing; they get a table.
3. **No "% of daily value" column yet.** It needs an official reference table (age and sex) chosen by the client. Later.
4. **Diets show the selected day.** A weekly average is already on the Later list.
5. **Patients see none of this** (only the nutritionist). Showing photos or micronutrients to patients is a later decision for the client.
6. **Order:** s1 photos first (quick win), then s2, then s3.

### Acceptance (checked on v54 in the test suite: dishphoto, microapi, nutbox; not yet validated by the client)
1. A recipe with 2 ingredients that both have sodium shows sodium = the hand-calculated sum per serving; one ingredient without vitamin C makes vitamin C "incompleto · al menos X mg".
2. The pie slices equal protein×4, carbs×4, fat×9 as % of their sum (checked to 0.1 %); the text next to each slice matches.
3. A meal plan day and a diet day show totals equal to the sum of their recipe lines (server = screen).
4. An old diet shows "Actualiza las recetas…" in the micronutrient rows; after "Actualizar" + Guardar, the numbers appear.
5. A recipe photo uploads, shows in the list, the builder and the search; another nutritionist, a patient and a guest cannot load its file URL; "Quitar foto" removes it.
6. The patient API and screens carry no micronutrients and no photo.
7. 320 / 390 px: tables and charts fit; full suite, API checks and probe stay green.

### Decisions (2026-12-11, owner "aos on all")
The 10 shared micronutrients; pie charts for macros only; no % of daily value yet; nutritionist only; order s1 photos → s2 server → s3 tables/charts, each deployed when done.

### Open questions (answered)
1. Micronutrients = the 10 shared by SMAE and USDA? (Recommended: yes.)
2. Pie charts for macros only, tables for micronutrients? (Recommended: yes.)
3. No % of daily value for now (needs a reference table from the client)? (Recommended: yes, later.)
4. Nutritionist only: patients see no micronutrients, charts or recipe photos? (Recommended: yes for now.)
5. Build order photos → server → tables/charts, each deployed when done? (Recommended: yes.)

### Slice s1 — built (v52)
- Nutritionist: one optional photo per recipe (Agregar / Cambiar / Quitar foto in the builder; photos over 1.5 MB reduced on the device); thumbnail in the Recetas list and in the "Agregar receta" search of the diet and meal plan editors. Duplicating a recipe does not copy its photo. Patients: nothing changes.
- Server: `dishes.photo` (protected, JPG/PNG/WebP, 5 MB, thumbs 120x120 and 400x400); a photo-only save keeps the numbers.
- Tests: `dishphoto_check` 11 (fails on the old code): the owner loads the file, another nutritionist / a patient / a guest get 404, a non-image is refused. Full suite green; `audit_probe` 26/26, 0 findings. Not checked: a real phone camera upload.

### Slice s2 — built (v53)
- Server: recipes store `nutrition.micros` (the 10 shared micronutrients per serving) and `micros_incomplete`; `plan_lib` adds them per meal and per day for diets, templates and meal plans; snapshots made before s2 give `micros_stale` until "Actualizar". Patients never receive micronutrients (stripped in `onRecordEnrich`, even with the numbers switch on). One-time migration `1763510400` recalculated existing recipes (kcal and macros unchanged); live had 0 recipes then.
- Tests: `microapi_check` 12 against hand-calculated numbers; the migration proven on a server that started with v52 data. Known: a patient can still guess plan_calc values about their own diet through a filter (board card `t_b9a23a2e`).

### Slice s3 — built (v54)
- Nutritionist: a "Nutrientes" box in the recipe builder (per serving, live), the Plan de comidas editor (day + "Por comida" table) and the diet editor (selected day): pie of macro calories (plain SVG, every slice also in text), macros table, micronutrients table ("incompleto · al menos X"); old diets say "actualiza las recetas para verlos". Patients: nothing changes.
- Tests: `nutbox_check` 9 (fails on the old code): pie 22/50/27 % and micronutrients equal the hand calculation; screen = server in all three editors; the patient sees none of it; 320/390 px fit (fixed during build: Basecoat tables don't wrap, so long cells overflowed at 320 px). Full suite green; `audit_probe` 0 findings. Not checked: a real phone.


---

## Design: "Desglose" — the nutrient breakdown in every catalogue list (APPROVED 2026-12-12: owner "aos" on 1–3; BUILT v56, not yet validated by the client)

**Owner (2026-12-12):** the "see more" buttons in Ingredientes, Recetas ("Ver ingredientes") and Dietas ("Ver semana") become **"Desglose"** and show the nutrient breakdown of the Nutrient breakdown feature (macros, micronutrients, pie chart). Planes de comidas gets the same button.

### What the nutritionist sees
| List | Today | With "Desglose" (opens inside the card / row, like today) |
|---|---|---|
| **Ingredientes** | the name opens a text list of extra values | the name opens the box **per 100 g**: pie, macros table, the 10 micronutrients ("sin dato" when the source has none) |
| **Recetas** | "Ver ingredientes" → ingredient lines | **"Desglose"** → ingredient lines + the box **per serving** |
| **Dietas (Plantillas)** | "Ver semana" → the week | **"Desglose"** → the week + day chips Lun … Dom; the box for the chosen day |
| **Planes de comidas** | (nothing) | **"Desglose"** → the day's meals + the box + "Por comida" |

- The numbers are the ones the server stored (no new arithmetic). Recipes, plans and templates saved before micronutrients existed say "actualiza las recetas…" as in the editors.
- Nutritionist only; patients see nothing new.

### Choices I propose (owner can change any)
1. **Ingredientes keeps the name as the button** (the row already opens when you click the name) and adds a small "Desglose" label on it, so the table does not get a new column.
2. **Dietas show one day at a time** (day chips), not 7 boxes stacked.
3. **Template days without recipes** say "Este día solo tiene texto libre: sin números."

### Acceptance (checked on v56 in the test suite: desglose_check 10, backlink_check 7; not yet validated by the client)
1. Each of the 4 lists has "Desglose"; opening it shows the pie and both tables with the stored numbers (checked against the server).
2. An ingredient with no vitamin C shows "Vitamina C: sin dato".
3. A template: switching day chips changes the box to that day's totals.
4. 320 / 390 px: everything fits; full suite and probe stay green.

### Decisions (2026-12-12, owner)
1–3 as recommended. Also: every Catálogo page's back link follows where the user came from (owner "yes"); Plantillas first (owner item 1). The owner's item 2 was dropped ("ignore").

### Open questions (answered)
1. Ingredientes: the name stays the button, labelled "Desglose"? (Recommended: yes.)
2. Dietas: one day at a time with day chips? (Recommended: yes.)
3. Build all 4 lists in one commit? (Recommended: yes, it is one small change.)

### Built (v56)
- Ingredientes: the name (labelled "Desglose" by CSS) opens the box per 100 g ("sin dato" for values the source lacks). Recetas: "Ver ingredientes" → "Desglose" (lines + box per serving). Dietas: "Ver semana" → "Desglose" (week + day chips, one day's box; text-only days "sin números"). Planes de comidas: new "Desglose" (meals + box + "Por comida").
- Back links (`js/back.js`): Plantillas, Recetas, Ingredientes and Planes de comidas go back to the app page the user came from, labelled with its name; opened directly → Catálogo. The plan editor's back link → Planes de comidas.
- Tests: `desglose_check` 10 (3/9 on the old screens), `backlink_check` 7; `plan_check` E6 now also finds the "Desglose" button. Full suite green; `audit_probe` 0 findings. Not checked: a real phone.


---

## Feature: "Escribir la receta" — describe a dish in plain text (APPROVED 2026-12-12: owner "aos on all"; BUILT v57, not yet validated by the client)

**Owner (2026-12-12):** the nutritionist describes a meal in natural language; the app finds the ingredients in our data and gives the nutrient breakdown. Options weighed: (A) one box per ingredient + search, (B) an AI agent does everything, (C) one text box read by the app + a review table. **Decisions (owner "aos on all"):**
1. **C now, no AI.** B stays parked as the existing AI import (b2), which will end in the same review table.
2. **Where:** the recipe builder. The result is a normal recipe; diets and meal plans use it as today.
3. **Units:** g, kg, ml, l, pieza, taza, cucharada, cucharadita, equivalente, plus each food's own portions (rebanada, lata, …). Anything else is marked for review.
4. **Remembering corrections:** later (board card `t_83d7010d`).
5. **"equivalente" is a unit** (also "equivalentes", "eq"): every SMAE food has it (review, owner "aos").
6. **Matching is measured before the owner sees it:** about 30 typical Mexican phrases against the real SMAE list, locally, never committed; the hit rate goes in the build report (review, owner "aos").

### What it is
A box in the recipe builder. The nutritionist types the dish as she would say it. The app reads each line, proposes a food from our ingredient data for each, and shows a review table. She confirms or changes each row. "Agregar a la receta" fills the builder's ingredient lines. The "Nutrientes" box then shows the breakdown, as today.

### Demo loop
1. Catálogo → Recetas → "Nueva receta" → **"Escribir la receta"**.
2. She types: `2 tortillas de maíz, 80 g de pechuga de pollo asada, 1/2 taza de frijoles cocidos, 1 cucharadita de aceite, sal al gusto`.
3. She taps **"Leer"**. The review table shows 5 rows:

| Escribiste | Alimento | Cantidad | Estado |
|---|---|---|---|
| 2 tortillas de maíz | Tortilla de maíz · SMAE | 2 pieza (… g) | ✓ |
| 80 g de pechuga de pollo asada | Pechuga de pollo asada · SMAE | 80 g | ✓ |
| 1/2 taza de frijoles cocidos | Frijol cocido · SMAE | 0.5 taza (… g) | ✓ |
| 1 cucharadita de aceite | Aceite vegetal · SMAE | 1 cucharadita (… g) | revisar: 3 parecidos |
| sal al gusto | — | sin cantidad | falta cantidad |

4. She picks the oil from the list of alternatives and removes the salt row.
5. **"Agregar a la receta (4)"** → 4 ingredient lines in the builder; "Nutrientes por plato" updates.
6. She saves the recipe as today. The server computes and stores the numbers.

### Rules
- **Reading the text.** One ingredient per line, or separated by commas or " y ". Each piece gives an **amount**, a **unit** and a **name**. The words "de", "del", "la", "el" are skipped.
  - Amounts: `2`, `1.5`, `1,5`, `1/2`, `½`, `1 1/2`, and the words un/una/uno, medio/media, dos … diez.
  - No amount but a unit word ("taza de arroz") → amount 1.
  - No amount and no unit ("cilantro"), or "al gusto" / "pizca" / "un poco" → **"falta cantidad"**.
- **Units.** g, gr, gramos, kg (× 1,000 g), ml, l (× 1,000 ml), and the food's own portions (pieza, taza, cucharada, cucharadita, rebanada, lata, …; singular or plural). A unit the chosen food doesn't have → **"revisar unidad"**, with the food's units in a list. ml only works when the food has a density (as today).
  - A word for a whole thing with no unit ("2 tortillas", "1 manzana") means **pieza** when the food has one.
- **Finding the food.** Search all of our ingredients (SMAE and USDA), ignoring accents, upper/lower case, plurals and word order. The best match is the food whose name holds the most of the typed words; ties go to the shorter name. The words crudo/cocido/asado/frito in the text prefer that state.
  - **✓** when one food clearly wins. **"revisar: N parecidos"** when others are close. **"sin coincidencia"** when no food holds the main word.
  - Every row has a list of up to 5 alternatives and **"Buscar a mano"** (the builder's existing search).
- **Nothing is invented.** The app never makes up a food or a number. All numbers come from the stored ingredients, and the server recomputes on save.
- **"Agregar a la receta"** works only when every row is ✓ or removed. It says what is missing ("Faltan 2 renglones"). It **adds** lines after any lines already there; it never replaces them. The builder's limit (40 lines) still applies.
- **Limits.** The text box takes up to 2,000 characters and 40 pieces.
- **Nutritionist only.** It runs on her device on the ingredient list the builder already loads. No new collection, no server change, nothing sent elsewhere.

### Screens
- **Recetas → recipe builder (dialog):** a new "Escribir la receta" button next to the ingredient search opens the text box and the review table inside the same dialog. Static. On phones, the table becomes one card per row.

### Acceptance (checked on v57 in the test suite: textparse_check 18, textrecipe_check 12; not yet validated by the client)
1. The demo text gives 5 rows with the right foods, amounts and units; the salt row says "falta cantidad".
2. "1/2 taza", "½ taza", "media taza" all give 0.5 taza; "1 kg" gives 1,000 g.
3. "Agregar" stays off while a row is red; after fixing or removing it, the lines appear in the builder, and the saved recipe's numbers equal the server's.
4. A unit the food doesn't have says "revisar unidad"; a made-up word says "sin coincidencia" and "Buscar a mano" works.
5. Existing lines stay; new ones go after them.
6. 320 / 390 px: the review fits (one card per row); the full suite and probe stay green.

### Later
- Remember her corrections ("tortilla" → her chosen food) — board card.
- "Crear receta desde texto" inside the diet editor and the meal plan editor.
- The AI import (b2): its result goes through the same review table.
- Spanish names for USDA foods (today "frijol" finds only SMAE foods).

### Not now
- Any AI or outside service. Voice input. Photos of a meal.

### Build notes
- `pb_public/js/text-recipe.js`: `parseText(text)` → pieces {amount, unit, name, raw, problem}; `matchFood(piece, ingredients)` → {best, alternatives, status}; pure functions, unit-tested in Node with invented rows (no SMAE data in the repo).
- `pb_public/js/dishes.js`: the button, the panel, the review table; "Agregar" uses the builder's existing add-line path.
- Tests: `tools/textrecipe_unit.mjs` (parser and matcher), `tools/textrecipe_check.mjs` (screen, fails on the old code). SW version bump.

### Built (v57)
- `js/text-recipe.js` (reader + matcher, pure functions) and the panel in the recipe builder. One card per row on every width; statuses: Listo / Revisa: hay parecidos ("Es correcto") / Elige la unidad / Falta la cantidad / Sin coincidencia; every card has "Buscar a mano" and "Quitar".
- Matching rules added during build (changed during build): a typed word matches a food word that is the same, that starts with it, or that has one letter more or less (5+ letters); never a shorter food word ("aguacate" ≠ "Agua") and never one changed letter ("crema" ≠ "Crepa"). Spelling pairs: yogurt/yoghur, cacahuate/cacachuate. Words the nutritionist did not type cost points; "entero", "fresco", "promedio", "natural" cost nothing; a state she did not type costs a little, so raw vs cooked stays her choice.
- **Measured on the real SMAE list** (30 typical phrases, locally, data and script outside the repo): right food first in 28/30; 18 "Listo", 6 "Revisa" (huevo, aguacate, salmón, crema, papaya, avena), 3 "Elige la unidad" (the food has no such portion), 1 "Falta la cantidad" (sal al gusto). Wrong: "salsa verde" → "Salsa de pimienta verde" marked Listo (SMAE has no plain salsa verde); questionable: "1/4 de cebolla" → "Cebolla cocida". The nutritionist sees every row before adding.
- Tests: `textparse_check` 18 (invented foods), `textrecipe_check` 12 (1/5 on the old screen). Full suite green. Not checked: a real phone.


---

## Feature: Planes de ejercicio — prescribe training like a diet (APPROVED 2026-12-24: owner "aos on all"; s1–s3 BUILT v59–v61, not yet validated by the client)

**Owner (2026-12-24):** "the intent is that a nutritionist will be able to, just like prescribing the nutritional plan, [prescribe] an exercise plan." Answers to the sheet questions in "Feature: Exercise plans (analysis of the client's sheet)":
1. **RER** is the label patients see.
2. **No fixed limits.** A plan is as flexible as the nutritionist wants (weeks, days, exercises, sets come from her input).
3. **Volume:** to be decided; see "What the sheet counts" below (my reading of his formulas) and question 3.
4. **The patient does not log every set.** She sees the day's routine and can leave a comment; the nutritionist replies. It uses **the same card system as the food** (a card in the feed with ★ + text feedback).
5. **Sharing:** same as food (a base library everyone can use, plus each nutritionist's own items).

**Only for patients whose service includes Entrenamiento** (Entrenamiento or Nutrición + entrenamiento).

### What the sheet counts (read from the client's formulas, 2026-12-24)
- "Reporte" adds, per muscle group and week, the **prescribed sets (S)** of every exercise whose **"Grupo muscular"** column is that group, across all 6 days.
- So a set counts **once, for the exercise's one main group**. No secondary muscles, no fractions. It counts what the coach **planned**, not what the patient did.
- **A slip in his sheet (to tell the client, not to copy):** for "Semana 2" the formula reads one row too high on every day: it includes the header row and skips each day's 10th exercise (J). Weeks 1, 3, 4, 5 read the right rows.

### Words (same idea as food)
| Thing | Food today | Training (new) | Patient sees it? |
|---|---|---|---|
| Base item | Ingrediente (SMAE / USDA) | **Ejercicio**: name, muscle group, movement pattern, video link | name, video |
| Reusable day | Plan de comidas | **Rutina**: exercises with sets, reps, RER, rest, note | no (a copy goes in the plan) |
| The patient's actual plan | Dieta (Lun–Dom) | **Plan de ejercicio** (Lun–Dom, one or more weeks) | yes |
| Patient's record | Registro de comida (card) | **Entrenamiento hecho** (card) + comment | yes |
| Feedback | ★ + text on the card | the same ★ + text | yes |

Rutinas are **copied** into a plan, never linked, like Planes de comidas.

### Demo loop (nutritionist)
1. Catálogo → **Ejercicios**: the base library (the client's, loaded once) plus "Nuevo ejercicio" (name, group, pattern, video link).
2. Catálogo → **Rutinas** → "Nueva rutina" "Empujes": add exercises from the library; each line: **series**, **reps** (a number, a range "8–12", or short text "30 s"), **RER objetivo**, **descanso**, **nota**. A **"Volumen"** box shows sets per muscle group.
3. Patient page → tab **Entrenamiento** → the plan: Lun–Dom, each day a routine or "Descanso". "Usar rutina" fills days (day chips, like "Usar plan de comidas"). Edits stay in this patient's plan.
4. Weeks: one week by default (it repeats). **"Agregar semana"** copies the last week so she can raise sets or change RER; the plan has a **start date**, so the app knows which week is today.
5. Guardar. The "Volumen por semana" table shows sets per muscle group per week.

### Demo loop (patient)
1. Hoy → **"Entrenamiento de hoy"**: each exercise with its **"Ver video"** link (opens YouTube in a new tab), S × R, RER objetivo with its meaning, descanso, nota. A rest day says "Hoy descansas".
2. **"Lo hice"** → optional comment ("me dolió la rodilla en sentadilla") and optional minutes → a card **"Entrenamiento: Empujes"** in her feed and in the nutritionist's Recientes (Sin foto section).
3. The nutritionist opens the card and replies with the existing **★ + text** feedback; the patient sees it on the card, as with meals.

### Rules
- **RER scale** (from the client's sheet): RER 5+, 4, 3, 2, 1, 0, Fallo (RER −1), each with a one-line meaning ("quedan 2 repeticiones en reserva"). The target is one value or a range (e.g. 2–3).
- **No fixed limits** in the screens. Safety caps only, so a page stays usable: 60 exercises a routine, 20 sets an exercise, 12 weeks a plan (changeable later).
- **Video links:** only http(s) links are saved; they open in a new tab. Nothing from YouTube is embedded in our pages.
- **Library like food:** the base library is read-only for nutritionists (loaded by the admin from the client's sheet, which stays out of the repo); each nutritionist adds her own exercises (only she sees them). Archive / restore and the common sorts, as every Catálogo list.
- **Volume** (question 3): planned sets of each exercise counted once for its muscle group, per week, as the sheet does.
- **"Lo hice"** is one card per day and plan day; editing the comment is allowed until the nutritionist replies (same rule as meal logs). With minutes, it also counts for the **activity goal**.
- The patient never sees other patients' plans, the library's private items, or the nutritionist's routine names (she sees the day's name the nutritionist gives it, e.g. "Empujes").

### Screens
- Catálogo: **Ejercicios** (list + editor), **Rutinas** (list + editor with Volumen box, Desglose-like "Volumen"). Static.
- Patient page: tab **Entrenamiento** (plan editor, weeks, Volumen por semana). Static.
- Patient Hoy: "Entrenamiento de hoy" + "Lo hice". Static. Feed card "Entrenamiento hecho" (patient and nutritionist), with the existing feedback.
- Catálogo tile, back links and "Desglose" follow the food pages' patterns.

### Decisions (2026-12-24, owner "aos on all")
1. One week by default (it repeats); "Agregar semana" copies the last week; the plan has a start date.
2. Rutinas are reusable days in Catálogo, copied into a plan, never linked.
3. Volume = planned sets, once, for the exercise's main muscle group, per week (as the sheet). Secondary muscles later.
4. "Lo hice": optional comment + optional minutes (count for the activity goal); the comment is editable until the nutritionist replies.
5. The client's ~200-exercise list is loaded once as a read-only base; each nutritionist adds her own.
6. RER labels use the client's scale with its emojis, each with a one-line meaning.
7. Reps: a number, a range ("8–12") or short text ("30 s", "AMRAP").
8. Training data is in "Descargar mis datos" and is deleted when an account is closed.
9. Slices s1 → s3 in order, each with its own commit OK and deploy.
10. The Semana 2 formula slip goes on the list of things to tell the client.

### Slices
1. **s1 Library + Rutinas:** exercises collection (base + own), loader for the client's sheet (outside the repo), Rutinas with the Volumen box.
2. **s2 The patient's plan:** Entrenamiento tab, weeks, start date, Usar rutina, Volumen por semana; the patient's Hoy shows the day.
3. **s3 "Lo hice" cards + feedback:** comment, minutes → activity goal, ★ + text reply, feed.
4. **Later:** weekly training templates (Planes semanales), printout/export of the plan, intake ("Datos": goals, injuries, experience), per-set logging if the client wants it after all, secondary muscles in volume.

### Acceptance (not checked yet)
1. A routine with Press banca 4 series + Fondos 3 series (both Pectoral) shows Volumen "Pectoral 7".
2. A 2-week plan starting Monday: on day 9 the patient's Hoy shows week 2's Tuesday.
3. "Lo hice" with a comment → the card appears for both; the nutritionist's ★★ + text shows on the patient's card; with 40 minutes the activity goal counts the day.
4. A patient with service Nutrición only sees no Entrenamiento anywhere; another patient cannot read this plan (probe).
5. A `javascript:` video link is refused; a YouTube link opens in a new tab.
6. 320 / 390 px fit; full suite and probe green.

### Not now
- Per-set logging and next-set advice (the sheet's Microbloques): the owner chose a day-level record (answer 4).
- Embedded videos, exercise photos, timers.

### Slice s1 — built (v59)
- Nutritionist: Catálogo → **Ejercicios** (base library with a "Base" badge, her own marked "Tuyo"; search, group filter, "Ver video" opens in a new tab; "Nuevo ejercicio" / Editar / Archivar / Restaurar for her own; never deleted) and **Rutinas** (list with Desglose and archive; editor: search the library, per line Series / Repeticiones / RER objetivo / Descanso / Nota, reorder ↑↓, a live **Volumen** box). The Catálogo tiles "Ejercicios" and "Rutinas" replace the locked "Planes de ejercicio" tile. Patients: nothing changes.
- Server: collections `exercises` (base = no owner, read-only, shared; own = private; delete only by the admin) and `routines` (private). `training.pb.js` checks names, http(s)-only video links, 1–60 lines, 1–20 sets, RER from the client's scale, short texts, that each exercise is base or hers; it stores a snapshot of each exercise (name, group, video) and the server's archive time. Loader `tools/load_exercises.py` (dry run by default; adds, updates, and archives names no longer in the file). The client's list is converted outside the repo: 188 exercises (28 with a video); one name is repeated in his sheet ("Elevación alternada de pierna colgado", kept once) — add it to the client list with the Semana 2 slip.
- Tests: `trainingapi_check` 14, `routines_check` 15 (both fail without the slice); `home_check` H6 now expects 8 Catálogo tiles. Not checked: a real phone; the live library load (needs a temporary admin, owner approval).

### Slice s2 — built (v60)
- Nutritionist: patient page tab **Entrenamiento** (only when the service includes training; it appears or hides when the service changes): start date, **Indicaciones** (the patient sees them), weeks (**Agregar semana** copies the last one; Quitar esta semana; max 12), day chips Lun–Dom with each day's name or "Descanso", the day editor (name + the same exercise lines as Rutinas), **Usar rutina** (copies a routine into the days chosen in this week), **Hacer este día descanso**, **Volumen por semana** (groups × weeks), and "Hoy el paciente ve: semana N, día". A closed account is read-only.
- Patient: Hoy → **Entrenamiento de hoy** (day name, each exercise with "Ver video" in a new tab, series × reps, descanso, the RER with its meaning, the note, the indicaciones). Rest day: "Hoy descansas". Before the start date: "Tu plan de ejercicio empieza el …". Nothing for nutrition-only patients.
- Rule decided during build (changed during build): the week of the start date is week 1; **after the last week the last week repeats** (a 1-week plan repeats every week), until the nutritionist changes the plan.
- Server: collection `training_plans` (one per patient; the patient reads her own; her nutritionist writes while the account is open; deleting the patient deletes it). `training_lib.js buildPlan` checks the training service, the start date, 1–12 weeks, days 1–7, a 60-character day name, the same line rules and snapshot as routines; an empty day is stored as a rest day.
- Export ("Datos de …") includes the plan (decision 8). Closing an account keeps the plan read-only; deleting the patient deletes it.
- Tests: `trainingplanapi_check` 10, `trainingplan_check` 15 (both fail without the slice); `routines_check` 15 still passes after the shared lines editor (`routine-lines.js`). Not checked: a real phone.

### Slice s3 — built (v61)
- Patient: under "Entrenamiento de hoy", **Lo hice** → an optional comment and optional minutes → "Lo hiciste · 45 min" with the comment; **Editar** / **Quitar** until the nutritionist replies; then her reply (★ + text, "Tu nutrióloga/o") shows there, and replies on earlier days join "Retroalimentación de tu nutrióloga/o". The minutes count for the activity goal ("Tu semana", the patient list badges, Inicio's "por debajo de su meta", the export) without adding a second activity record.
- Nutritionist: a card **"Entrenamiento: <día>"** ("lo hizo · 2 ejercicios · 45 min · semana 1", the comment) on Inicio (Actividades, Recientes, Sin foto) and in the patient's Registros, with **Dar retroalimentación** (stars + text, the same dialog as meal photos) and Marcar vista; counted in "sin ver".
- Server: collection `training_logs` (one per patient and day). The server fills the day's name, week, weekday and number of exercises from the plan; it refuses a rest day, a date outside today/yesterday (with a day of margin), a patient without the training service or without a plan. The patient may change only her comment and minutes, and delete, until the reply; the nutritionist may only mark seen and reply; the reply time is the server's (feedback_lib.js, as for meals).
- Changed during build: the record lives in its own collection (not in activity_logs, whose minutes are required) and its minutes are added to the activity goal on screen.
- Also in this slice: exercise names and patterns are stored with one way of writing accents (NFC). The client's sheet writes 69 of 188 names with a separate accent mark ("o" + "´"); they look the same but are different text. The loader and the server now normalise them, and a reload matches the old ones (live library to be reloaded after the deploy: 0 new, names rewritten).
- Export: "Entrenamientos hechos" (date, day, minutes, comment, reply).
- Tests: `traininglogapi_check` 9, `traininglog_check` 11 (both fail without the slice), `trainingapi_check` 15 (+ the accents check). Not checked: a real phone.
