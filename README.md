# Mentor – Mentee Program at PSG Tech

<<<<<<< HEAD
The React/Vite portal and Node/Express API for the program. Profile registration, sign-in, mentor requests, mentor progress updates, sessions and coordinator reporting use MongoDB. Portal dashboards show records entered through the application; empty database collections are shown as empty rather than being filled with fabricated sample records.
=======
The React/Vite portal and Node/Express API for the program. Profile registration, sign-in, student mentor requests, and mentor portal activity use MongoDB. The coordinator impact dashboard still contains sample data.
>>>>>>> origin/vijay

The frontend follows the faculty deck's Vision, Mission, five pillars, frameworks (STAR, IDEA, GRAD), 1:5 mentor pods, and sample portal design. Public program information, student portal, and mentor portal pages share responsive navigation; on small screens the main navigation moves to a bottom bar.

## Quick start

You need Node.js 20 or newer.

```bash
npm install
npm run dev       # local server with live reload, usually http://localhost:5173
npm run build     # production files in dist/
npm run preview   # serve dist/ locally to check the build
```

## Start the API

The API requires Node.js 20 or newer and a MongoDB instance. In a separate terminal:

```bash
<<<<<<< HEAD
cd ../Psg_amsm_portal_backend-main
npm install
```

Create a `.env` file in the backend directory with `MONGO_URI` and a unique `JWT_SECRET` of at least 32 characters. Then run:
=======
cd ../server
npm install
```

Create `server/.env` using `server/.env.example` as a reference. Keep any existing local settings, set `MONGO_URI`, and set `JWT_SECRET` to a unique random value of at least 32 characters. Then run:
>>>>>>> origin/vijay

```bash
npm run dev
```

<<<<<<< HEAD
The API listens on port `5000` by default. Set `VITE_API_URL` in the client's environment if the API is hosted elsewhere; the default is `http://localhost:5000/api`. Set `CLIENT_ORIGIN` on the server to the deployed frontend origin. In development, the API also permits Vite's `http://localhost` and `http://127.0.0.1` origins on ports 5173–5199 so Vite's automatic next-port behavior works when 5173 is occupied.

Profiles are stored with their role-specific details; passwords are bcrypt-hashed and never returned. The backend keeps one canonical role list (`mentor`, `mentee`, `coordinator`, `principal`) and normalizes legacy `student` records to `mentee`. Principal accounts are provisioned privately; the other profile types use public registration. Login uses email for mentors and coordinators, and roll number or email for mentees. Mentors may also sign in with the mobile number in their profile. Mentor accounts require principal approval before sign-in. Successful sign-in uses an HTTP-only session cookie, and shared role middleware protects each portal API.
=======
The API listens on port `5000` by default. Set `VITE_API_URL` in the client's environment if the API is hosted elsewhere; the default is `http://localhost:5000/api`. Set `CLIENT_ORIGIN` on the server when the frontend origin is different from `http://localhost:5173`.

Profiles are stored with their role-specific details; passwords are bcrypt-hashed and never returned. Login uses email for mentors and coordinators, and roll number or email for mentees. Mentors may also sign in with the mobile number in their profile. Successful sign-in uses an HTTP-only session cookie and protected portal routes check both the session and role.
>>>>>>> origin/vijay

The app's `AuthProvider` loads and owns the current user/profile and exposes login, logout, and refresh actions through `useAuth()`. It also shares the student dashboard, its loading/error state, and mentor-request actions through the same React Context. Components use context and services rather than making authentication requests directly; request handling lives in `src/services/`.

## Pages

| Address | Page | What it shows |
|---|---|---|
| `/` | Home | Program introduction, sample impact figures, expandable Vision and Mission, and links to the program information pages |
| `/pillars` | Five pillars | The five program pillars and their intended outcomes |
| `/frameworks` | Framework | STAR, IDEA and GRAD on the shared four-step rhythm (Understand, Define, Act, Review), with a step-by-step mentor guide for each path |
| `/journey` | Mentorship journey | Four session plans, phases, and outcomes |
<<<<<<< HEAD
| `/dashboard` | Coordinator dashboard | Live mentor/mentee totals, request status, recent requests and the industry problem pool; coordinators can add problems |
| `/login` | Sign in | Password sign-in for students, alumni mentors and program coordinators |
| `/principal/login` | Principal sign in | Sign in to review mentor profiles and resumes |
| `/principal` | Principal review | Review mentor profile details and private resumes; approve or reject mentors |
| `/mentor/resume` | Resume submission | Existing mentors can securely submit or replace a resume for principal review |
| `/profile?role=mentor` | Bio-data | Register mentor, mentee (`role=mentee`) and program coordinator (`role=coordinator`) profiles |
| `/student` | Student overview | The signed-in student's profile and persisted mentor-request status |
| `/student/request` | Request a mentor | Four-step request flow using consenting mentor profiles and open MongoDB industry problems |
| `/student/progress` | My progress | Persisted mentor request, framework step, recorded sessions and latest feedback |
| `/mentor` | Mentor overview | Live mentee requests, active mentees and open industry problems |
| `/mentor/mentees` | My mentees | Accept/decline requests, save framework progress, record sessions and feedback |
| `/mentor/problems` | Industry problems | Open problems currently available from MongoDB |
=======
| `/dashboard` | Impact dashboard | Coordinator-protected view of students reached by framework, mentor industry and stage; road to scale; every mentor pod and each student's step (sample data) |
| `/login` | Sign in | Password sign-in for students, alumni mentors and program coordinators |
| `/profile?role=mentor` | Bio-data | Register mentor, mentee (`role=mentee`) and program coordinator (`role=coordinator`) profiles |
| `/student` | Student overview | The signed-in student's profile and persisted mentor-request status |
| `/student/request` | Request a mentor | Four-step request flow using consenting mentor profiles and open MongoDB industry problems |
| `/student/progress` | My progress | Persisted request status, mentor-recorded framework progress and session feedback |
| `/mentor` | Mentor overview | Mentor-specific requests, active mentees, session plan and quick actions |
| `/mentor/mentees` | My mentees | Persisted framework progress and session feedback for accepted mentees |
| `/mentor/problems` | Industry problems | MongoDB problem pool, live mentor directory, filters, and a workplace-problem submission form |
>>>>>>> origin/vijay

Any other address goes back to Home.

## Project structure

```
index.html              Page shell and font links
vite.config.js          Build settings (sub-path support, see below)
public/
  .htaccess             Address rewrites for Apache servers
  images/               Hero photo from the faculty deck
src/
  main.jsx              Starts the app and the router
  App.jsx               The list of pages (routes)
  config.js             Site-wide settings and wireframe switches
  pages/                Route-level pages and page-specific styles
  components/           Shared pieces: headers, footer, icons, form fields,
                        framework chips, step chips, pod diagram
  context/              Global authentication and current-user state
  data/                 Program wording and sample data (see below)
  lib/                  Dashboard calculations, formatting, page titles
<<<<<<< HEAD
  services/             API client, authentication, and profile requests
=======
  services/             API client, authentication, profile, student and mentor requests
>>>>>>> origin/vijay
  styles/
    tokens.css          Brand colours, fonts, spacing, radii
    base.css            Typography, buttons, chips, cards, form controls
    layout.css          Site and portal headers, footer, page shells
```

## Hosting on the college site

### Under a sub-path

If the portal will live at an address such as `https://www.psgtech.edu/mentorship/`, build it with that path:

```bash
VITE_BASE=/mentorship/ npm run build
```

On Windows, use `set "VITE_BASE=/mentorship/" && npm run build` in Command Prompt, or `$env:VITE_BASE="/mentorship/"; npm run build` in PowerShell.

Then copy the contents of `dist/` into that folder on the web server. Links, images and the router all follow the path you set.

### Page addresses and refreshes

The portal uses normal addresses such as `/dashboard`. The web server must send any address that is not a real file to `index.html`, otherwise refreshing a page or opening a shared link shows a "not found" error.

- **Apache:** `public/.htaccess` is copied into `dist/` and does this already. If the site uses an alias, add a line such as `RewriteBase /mentorship/` after `RewriteEngine On`.
- **Nginx:**

  ```nginx
  location /mentorship/ {
    try_files $uri $uri/ /mentorship/index.html;
  }
  ```

- **IIS:** add a URL Rewrite rule that sends requests for missing files to `index.html`.
- **No server rules possible:** in `src/main.jsx`, replace `BrowserRouter` with `HashRouter` (both the import and the tag). Addresses then look like `/mentorship/#/dashboard` and need no server set-up.

## Sample data

Every name, number and pod in `src/data/` is sample data for the wireframe:

| File | Contents |
|---|---|
| `content.js` | Program wording: Vision and Mission (word for word from the deck), origin, pilot figures, five pillars, pod roles, survey figure, the four sessions |
| `frameworks.js` | The STAR, IDEA and GRAD guide content (deck slides 27–30) |
| `taxonomy.js` | Shared lists: the three frameworks and their colours, mentoring tracks, **mentor industries**, college departments |
| `mentors.js` | Mentor directory for the two portals |
| `problems.js` | Industry problem pool, tagged by department |
| `people.js` | The signed-in sample users and the mentor's Pod A |
| `pods.js` | 24 pods and 120 students for the impact dashboard |

Mentors are grouped by **industry** (Manufacturing, Energy, Construction, Chemical, Healthcare and Insurance, Information Technology, Product, Banking and Financial Services, and so on). Students, tutors and industry problems stay grouped by college **department**. To change either list, edit `MENTOR_INDUSTRIES`, `PROFILE_INDUSTRIES` or `DEPARTMENTS` in `taxonomy.js`.

<<<<<<< HEAD
## Live portal data

The portal does not seed fake user or activity records. Create mentor, mentee and coordinator accounts, then submit requests and enter updates through their role-specific pages. Mentor profiles appear in the mentee request flow only after the mentor has consented to share the profile. Program curriculum text and the public home page's sample impact figures remain illustrative content.

Protected API routes require the matching signed-in role:

- `GET /api/student/dashboard` returns consenting mentor profiles, open problems and the signed-in mentee's latest request, including progress and session fields.
- `POST /api/student/requests` creates a request; `PATCH /api/student/requests/:requestId/withdraw` withdraws a pending request.
- `GET /api/mentor/dashboard` returns requests assigned to the signed-in mentor, active mentees, current open problems and live totals.
- `PATCH /api/mentor/requests/:requestId` accepts `{ "status": "accepted" }` or `{ "status": "declined" }`.
- `PATCH /api/mentor/mentees/:menteeId/progress` accepts `{ "step": 1 }` through `{ "step": 4 }`.
- `PATCH /api/mentor/mentees/:menteeId/session` records the next session and optional `{ "feedback": "..." }`.
- `GET /api/coordinator/dashboard` returns registered account totals, request status counts, recent requests and recent problems.
- `POST /api/industry-problems` requires a coordinator session and accepts `{ "title": "...", "dept": "...", "level": "...", "source": "..." }`.
- `GET /api/principal/dashboard`, `PATCH /api/principal/mentors/:mentorId/review` and `GET /api/principal/mentors/:mentorId/resume` require a principal session.
- `POST /api/auth/mentor-resume` verifies the existing mentor email and password before replacing the resume and returning the profile to pending approval.

The student dashboard reads these saved mentor updates. The coordinator dashboard aggregates actual MongoDB documents, and the mentor dashboard reads and updates the same request records.

### Principal provisioning and resume storage

Principal accounts cannot be created through public registration. Set `PRINCIPAL_NAME`, `PRINCIPAL_EMAIL`, `PRINCIPAL_STAFF_ID` and `PRINCIPAL_PASSWORD` in the backend environment, then run `npm run create:principal` from the backend directory. The script hashes the password and creates the principal account; use a strong password and remove the provisioning password from the environment after setup.

Mentors must register with a PDF resume (maximum 5 MB) and remain pending until a principal approves them. Resume files are stored outside public static directories in `private_uploads/mentor-resumes` under the backend by default. Set `RESUME_STORAGE_DIR` to use a persistent private volume in production, and include that volume in the deployment backup plan. Principals access files through the authenticated resume endpoint; resume files are not publicly served.
=======
## Connecting real data

The student dashboard loads consenting mentor profiles and open industry problems from MongoDB, and stores each student's mentor request and withdrawal status. Mentor routes return data scoped to the signed-in mentor; accepting or declining requests, recording framework progress and sessions, saving session feedback, and submitting workplace problems persist to MongoDB. Mentor-submitted problems wait for program review before appearing in the student problem pool. Student progress displays the saved framework step, session dates, and feedback. The coordinator impact dashboard remains sample data.

Student API routes require the signed-in mentee session:

- `GET /api/student/dashboard` returns public mentor profiles, open problems and the student's latest request.
- `POST /api/student/requests` accepts `{ "path": "STAR", "mentorId": "...", "problemId": "...", "mentorSuggestion": false, "note": "" }`. Set `problemId` to `null` and `mentorSuggestion` to `true` when asking the mentor to suggest a problem.
- `PATCH /api/student/requests/:requestId/withdraw` withdraws a pending request.
- `GET /api/mentor/dashboard` returns the signed-in mentor's pending requests, accepted mentees, open problems, personal problem submissions, mentor directory and session state.
- `PATCH /api/mentor/requests/:requestId` accepts `{ "status": "accepted" }` or `{ "status": "declined" }` for a pending request owned by the signed-in mentor.
- `PATCH /api/mentor/requests/:requestId/progress` accepts `{ "progressStep": 1 }` through `{ "progressStep": 4 }` for an accepted mentee.
- `POST /api/mentor/sessions` records the next session for the mentor's accepted mentees.
- `PUT /api/mentor/sessions/feedback` accepts `{ "sessionNumber": 1, "feedback": "..." }` for a recorded session.
- `POST /api/mentor/problems` accepts `{ "title": "...", "dept": "..." }` and creates a mentor-owned problem pending program review.
- `POST /api/industry-problems` requires a coordinator session and accepts `{ "title": "...", "dept": "...", "level": "...", "source": "..." }`.

| File | Responsibility |
|---|---|
| `server/routes/authRoutes.js`, `server/controllers/authController.js` | Profile registration, password login and session lookup |
| `server/routes/studentRoutes.js`, `server/controllers/studentController.js` | Authenticated student dashboard, request submission, and withdrawal APIs |
| `server/routes/mentorRoutes.js`, `server/controllers/mentorController.js` | Mentor-scoped dashboard and persisted request, progress, session and problem actions |
| `server/models/MentorRequest.js`, `server/models/IndustryProblem.js` | MongoDB requests, progress, session records and coordinator/mentor-submitted problems |
| `src/services/studentService.js`, `src/pages/StudentPortal.jsx` | Student dashboard reads and request actions |
| `src/services/mentorService.js`, `src/pages/MentorPortal.jsx` | Mentor dashboard reads and persisted mentor actions |
| `src/context/AuthContext.jsx` | Global student dashboard/request state consumed through `useAuth()` |
| `src/pages/Dashboard.jsx` with `src/data/pods.js` | Pod records. The calculations in `src/lib/dashboard.js` take pods in the same shape as `pods.js`, so only the data source needs to change |
>>>>>>> origin/vijay

## Settings

In `src/config.js`:

| Setting | Use |
|---|---|
| `SHOW_SAMPLE_LABELS` | Shows the "Sample view · illustrative data" labels and sample-data notes. Set to `false` when the portal goes live |
| `SHOW_ANNOTATIONS` | Shows the numbered callouts (1–4) on the mentor portal, as in the deck's sample portal |
| `PROGRAM_CONTACT_EMAIL` | Contact shown in the footer, a placeholder for now |
| `ROLE_HOME` | Which page each role opens after signing in |

## Look and feel

- Colours, fonts and spacing are CSS variables in `src/styles/tokens.css`. Navy `#1B2A4A` and gold `#E0A526` are the brand colours. Each framework has a fixed colour: STAR blue, IDEA amber, GRAD green.
- Fonts are Caladea (headings) and Carlito (text) from Google Fonts. They match Cambria and Calibri, which are the fallbacks. To host the fonts yourself, remove the links in `index.html` and add `@font-face` rules to `tokens.css`.
- Each page's styles sit next to it in `src/pages/`. Shared styles load first, so a page's own styles can adjust them.
- Layouts adapt from wide screens down to phones.

## Accessibility

- Every control works with the keyboard and shows a gold focus ring.
- Selections and toggles say whether they are on (`aria-pressed`), and results that change after an action are announced to screen readers.
- Colour is never the only signal: framework chips carry their names, and charts have a legend, labels and a table view.
- Each page sets its own browser tab title.
