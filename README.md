# FAZAD International Model School — Website

A complete, responsive school website and administration console for **FAZAD International Model School**, Sanaje/Tunga-Makama, Tafa Local Government Area, Niger State, Nigeria.

**Motto:** Excellence Through Quality Education

## What is included

### Public website

- **Homepage** — hero, welcome, why choose us, academic levels, editable statistics, management message, gallery preview, news preview and call to action.
- **About Us** — school introduction, vision, mission, core values, educational philosophy, management message and facilities.
- **Academics** — Nursery, Primary, Junior Secondary and Senior Secondary sections with learning approach, objectives, developmental benefits, subjects and activities.
- **Admissions** — introduction, requirements, process, available levels, FAQ accordion and a validated online admission enquiry form. The form is **PIN-gated**: an active admission PIN must be entered to unlock it, and the PIN is consumed when the application is submitted.
- **Gallery** — category filters, responsive masonry layout and an accessible lightbox with keyboard and next/previous controls.
- **News & Events** — category filters, featured update, article pages and related updates.
- **Contact** — click-to-call buttons for all three phone numbers, contact form, opening hours, WhatsApp button and Google Maps embed.
- **Results Checker** (`/results`) — the form is **PIN-gated**: an active result PIN issued by the administrator unlocks the form, then the admission number, session and term open a print-ready A4 report card with subject positions, class averages, GPA, class position, attendance and principal’s comment. The PIN is consumed when the result opens.
- **PIN Shop** (`/pin-shop`) — requests an admission or result PIN. No online payment is taken; the school office confirms payment and generates the PIN in the dashboard.
- **Noticeboard** (`/noticeboard`) — published notices for students and parents, with priority badges and automatic expiry.
- **E-Learning** (`/elearning`) — learning resources and take-home assignments filtered by class.
- **School Store** (`/marketplace`) — product catalogue with pickup reservation. No online payment is taken; the store confirms stock and payment on pickup.
- A **Services** menu in the header, a compact services grid on the homepage, a services block in the mobile menu and links in the footer.
- Global WhatsApp button, SEO titles and descriptions, JSON-LD school schema, accessible navigation, reduced-motion support and loading/error states.

### Teacher and student portals (`/portal`)

- **Teacher portal** — class dashboard, daily class attendance register, class results with report-card preview, assignment publishing, class ID card printing and internal messages.
- **Student portal** — dashboard with latest result summary, own report card (no PIN needed while signed in), own attendance history, class assignments, printable student ID card and internal messages.
- Portal access is role-based. Staff accounts (`admin`, `editor`) use `/admin`; teacher and student accounts use `/portal`. A signed-in user who opens the wrong area sees an access message and a link back to their own dashboard.
- The login page is shared at `/admin/login` and `/portal/login` and redirects each role to the correct area.

### Administration console (`/admin`)

- Secure email/password sign-in with Supabase Auth in production.
- Role-based access controlled in the UI **and** in the database with Row Level Security.
- **Administrator** — everything below, plus attendance, admission enquiries, results, ID cards, PIN codes, school store, contact messages and team roles.
- **Editor** — website content, gallery, news & events, homepage statistics, noticeboard, e-learning and internal mail.
- Website content editor with tabs for branding, homepage, why choose us, academic levels, management message, contact/social links, admissions information, academics page, about page and advanced JSON.
- Logo upload/replacement in **Website Content → Branding**.
- Gallery manager with image uploads, categories, display order, publish/draft state and delete confirmation.
- News & events manager with slug, category, cover image, event date, publish/draft and featured state.
- Homepage statistics editor with live preview.
- Admissions inbox with search, status filters, detail view, status updates (`new`, `contacted`, `enrolled`, `closed`) and delete.
- Contact messages inbox with read/unread state and reply-by-email link.
- Team & roles page for administrators.
- **Noticeboard** — create, edit, publish/unpublish and delete notices with audience, target class, priority, publish date and expiry.
- **E-Learning** — add, edit and delete learning resources and assignments for each class.
- **Results** — summary cards, add/edit/delete subject scores (CA1 /20, CA2 /20, Exam /60, automatic total and grade), filters by class, session and term, a one-click printable report card preview for each student, and **Bulk Report Cards** for selected students or every student matching the filters.
- **Attendance** — mark daily attendance by class and date, with present/late/absent status, saved counts and per-student term attendance rate.
- **ID Cards** — select students by class, preview and print CR80 student ID cards (85.6 mm × 54 mm) with the school crest, student details and a barcode.
- **Internal Mail** — private user-to-user messages between school accounts, with inbox, sent folder, unread state and reply.
- **PIN Codes** (administrator only) — generate batches of admission or result PINs, copy codes, revoke PINs, and confirm payment on PIN Shop requests to generate a PIN. Editors, teachers and students cannot open this page or generate PINs.
- **School Store** — add, edit, hide or delete products, and update pickup reservation statuses.

## Demo mode vs. Supabase

The app has two data modes:

- **Demo mode** (default when Supabase keys are absent) stores content, gallery items, news, enquiries and messages in the browser's `localStorage`. Use it to preview every feature immediately. Data is per browser and is not shared with visitors.
- **Supabase mode** (when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set) uses Supabase Postgres, Auth and Storage. This is the production setup.

### Demo accounts

Demo accounts work only in demo mode and are shown on the login page.

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@fazadschool.ng` | `Fazad@2026` |
| Editor | `editor@fazadschool.ng` | `Editor@2026` |
| Teacher (class `JSS 2A`) | `teacher@fazadschool.ng` | `Teacher@2026` |
| Student (`FZ/2026/001`, class `JSS 2A`) | `student@fazadschool.ng` | `Student@2026` |

> Demo authentication is for preview only. It is not secure for production.

### Demo school-service data

These sample records are loaded in demo mode and in `supabase/seed.sql`:

- **Result PIN:** `FZAD-RES-2026` (active, single use).
- **Admission PIN:** `FZAD-ADM-2026` (active, single use). Enter it on the Admissions page to unlock the enquiry form.
- **Report card demo:** admission number `FZ/2026/001`, session `2026/2027`, term `First Term`. Two classmates (`FZ/2026/002`, `FZ/2026/003`) are included so class positions and averages work. Class `JSS 2A` has six subjects.
- **Attendance demo:** 15 attendance records for the three `JSS 2A` students across 14–18 December 2026.
- **Internal mail demo:** five sample messages between the demo administrator, editor, teacher and student.
- A PIN is marked used after the first successful check or admission submission. Generate a new PIN in **Admin → PIN Codes** to test again.
- Products, prices, stock, notices, resources, assignments, results, attendance and messages are **sample preview data**. Confirm or replace them before publishing.

## Run locally

```bash
npm install
npm run dev
```

Open the URL shown in the terminal (default `http://localhost:3000`).

Other scripts:

```bash
npm run build       # Type-check and create a production build in dist/
npm run preview     # Preview the production build
npm run typecheck   # TypeScript checks only
npm run seed        # Regenerate supabase/seed.sql from src/data/*.json
```

## Connect Supabase (production setup)

1. Create a Supabase project at <https://supabase.com/dashboard>.
2. Open **SQL Editor** and run [`supabase/schema.sql`](supabase/schema.sql). This creates the tables, role helpers, triggers, Row Level Security policies, the public `school-media` storage bucket, the school-service tables, attendance, direct messages, the result-checker function and the admission-PIN functions.
3. In the same SQL Editor, run [`supabase/seed.sql`](supabase/seed.sql). This loads the default website content, 12 gallery items, 6 news updates, plus sample notices, e-learning items, results, attendance records, direct messages, PINs and store products. Both files are safe to re-run if you already installed an earlier version.
4. Create your first administrator:
   - Go to **Authentication → Users → Add user**.
   - Enter the administrator's email and a strong password. Enable **Auto Confirm User**.
   - Return to **SQL Editor** and run:
     ```sql
     update public.profiles
     set role = 'admin', full_name = 'Administrator Name'
     where email = 'admin@your-school.org';
     ```
   - Every new Auth user automatically receives a staff profile with the **Editor** role through a database trigger. Promote or demote staff later in **Admin → Team & Roles**.
   - To create a teacher or student login, add the user in **Authentication → Users**, then run SQL like:
     ```sql
     update public.profiles
     set role = 'teacher', full_name = 'Teacher Name', class_level = 'JSS 2A'
     where email = 'teacher@your-school.org';

     update public.profiles
     set role = 'student', full_name = 'Student Name',
         admission_number = 'FZ/2026/001', class_level = 'JSS 2A'
     where email = 'student@your-school.org';
     ```
5. Copy the project URL and the **anon public** key from **Project Settings → API**.
6. Create `.env.local` in the project root:

   ```bash
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```

   See [`.env.example`](.env.example). Never put the `service_role` key in this app.
7. Restart the dev server. The demo banner disappears and the login page uses Supabase Auth.

### Database overview

| Table | Purpose | Public access | Staff access |
| --- | --- | --- | --- |
| `site_content` | Complete editable website content (JSON) | Read | Editor + Admin update |
| `gallery_items` | Gallery photographs and metadata | Read published only | Editor + Admin manage all |
| `posts` | News, announcements, notices and events | Read published only | Editor + Admin manage all |
| `admissions` | Online admission enquiries | Insert only (`status = 'new'`) | Admin read/update/delete |
| `contact_messages` | Contact form messages | Insert only (`is_read = false`) | Admin read/update/delete |
| `profiles` | School accounts linked to `auth.users` (admin, editor, teacher, student) | None | Signed-in directory read; Admin update all |
| `notices` | Noticeboard notices | Read published only | Editor + Admin manage all |
| `learning_resources` | E-learning resources | Read | Editor + Admin manage all |
| `assignments` | Take-home assignments | Read | Editor + Admin + Teacher manage all |
| `results` | Subject scores and report-card data | None | Admin manage; Teacher read; Student read own |
| `attendance` | Daily attendance records | None | Admin + Editor + Teacher manage; Student read own |
| `direct_messages` | Private user-to-user messages | None | Sender/recipient read; sender insert; recipient mark read |
| `issued_pins` | Admission and result PIN codes | None | Admin only |
| `pin_orders` | PIN Shop requests | Insert pending only | Admin read/update all |
| `products` | School Store products | Read active only | Admin manage all |
| `store_orders` | Pickup reservations | Insert pending only | Admin read/update all |

Result PINs use two `security definer` functions: `validate_result_pin` checks an active result PIN before the results form is unlocked, and `check_result_with_pin` validates the PIN again, consumes it once and returns the student’s rows and the class rows needed for averages and positions. `check_result_with_pin` is the only public way to read results. Only administrators can generate or revoke PINs in the dashboard, and the `issued_pins` table policies allow only administrators to read or change PIN records.

Admission PINs use two `security definer` functions: `validate_admission_pin` checks an active PIN before the form is unlocked, and `submit_admission_with_pin` validates the PIN again, inserts the admission enquiry and marks the PIN used in one transaction.

Storage bucket: **`school-media`** (public read, staff-only uploads, 8 MB limit, JPG/PNG/WebP/GIF).

To create a new staff member in production, add them in **Supabase Dashboard → Authentication → Users**. They start as an Editor. An Administrator can change their role in **Team & Roles**.

## School logo

`public/logo.png` is a high-resolution PNG redraw of the supplied school logo (the original upload was not available as a file in the workspace). It is used in the header, footer, admin console and browser tab.

To use the original logo file instead:

1. Sign in as an Administrator or Editor.
2. Open **Website Content → Branding → Logo Image**.
3. Upload the original PNG and click **Save Changes**.

If a saved logo URL fails to load, the website automatically falls back to `/logo.png`.

## Photographs

All photographs in `public/images/` are **illustrative placeholders** generated for this website. They are labelled as illustrative in the gallery, homepage, article pages and footer. They are not presented as actual photographs of the school. Replace them with official school photographs in the admin dashboard or by updating the content image fields.

## Project structure

```text
src/
  admin/          Admin layout, login, guards, dashboard pages and admin UI
  portal/         Teacher and student portal layout and pages
  components/     Shared public UI, report card, attendance manager, ID card, bulk reports, internal mail
  context/        Auth and site data providers
  data/           Default content, gallery, news and school-service seed JSON
  lib/            Supabase client, API layers, demo store, roles, attendance, results, validation and utilities
  pages/          Public pages
  styles/         global.css (public site) and admin.css (admin console and portals)
  types.ts        Shared TypeScript types
supabase/
  schema.sql      Tables, roles, RLS policies, triggers and storage bucket
  seed.sql        Generated default content, gallery and news
scripts/
  generate-seed.mjs   Builds supabase/seed.sql from src/data/*.json
  make-logo.mjs       Generates the PNG logo
  optimize-images.mjs Converts photographs to optimized WebP
```

## Deployment

1. Run `npm run build`.
2. Deploy the `dist/` folder to any static host (Vercel, Netlify, Cloudflare Pages, etc.).
3. Add the two environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the hosting dashboard.
4. SPA rewrites are included for common hosts (`vercel.json` and `public/_redirects`). For other hosts, route all paths to `/index.html`.
5. In Supabase **Authentication → URL Configuration**, set your production site URL and add it to the redirect URLs.

## Notes and limitations

- Result PINs and admission PINs are generated only by an administrator in **Admin → PIN Codes**. Requesters use the PIN Shop, pay at the school office, and the administrator confirms payment to issue the PIN.
- Opening hours and admissions dates in the default content are editable examples. Confirm them with the school before publishing.
- Statistics on the homepage are placeholders (`00+`, `00+`, `000+`, `04`) and are marked “To be confirmed”. Update them in **Admin → Statistics** with verified figures.
- The contact form stores messages in the database; it does not send email automatically. Administrators can reply using the “Reply by Email” button in **Messages**.
- The Google Maps embed uses a search query and needs no API key. Update the query in the content editor for a more precise pin.
- Social media icons show placeholders until URLs are added in **Website Content → Contact & Socials**.
- PIN Shop and School Store take **no online payment**. PIN requests are confirmed and PINs generated by an administrator after payment at the school office. Store reservations are requests only; stock and payment are confirmed on pickup.
- **Bulk report cards** use the browser print dialog: each selected student prints on its own A4 page, and “Save as PDF” produces one multi-page PDF. There is no server-side PDF generator.
- **ID cards** use a photo placeholder with the student’s initials. Student names, admission numbers and classes come from the results register. Replace the placeholder with a photo upload if official student photographs are added later.
- **Teacher portal** can view class results and print report cards, but score entry and deletion remain in the administrator Results page. Teachers can mark attendance, publish assignments, print class ID cards and send messages.
- **Internal mail** is limited to accounts in the `profiles` table. In production, create teacher and student Auth users and link their admission number or class as shown above.
- **Attendance on report cards** uses the stored attendance records for that student. The public Results Checker shows attendance in demo mode; in live Supabase mode it shows “—” because attendance is not exposed to anonymous visitors.
- The new Supabase tables, policies and functions are included in `schema.sql`, but the live Supabase path for these features has not been tested yet because no Supabase project credentials are connected in this workspace. Demo mode was tested in the browser.
