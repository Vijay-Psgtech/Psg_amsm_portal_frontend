# Mentor – Mentee Program at PSG Tech

The React/Vite portal and Node/Express API for the program. Profile registration, sign-in, student mentor requests, mentor portal activity, and the department-scoped coordinator dashboard use MongoDB.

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
cd ../server
npm install
```

Create `server/.env` using `server/.env.example` as a reference. Keep any existing local settings, set `MONGO_URI`, and set `JWT_SECRET` to a unique random value of at least 32 characters. Then run:

```bash
npm run dev
```

The API listens on port `5000` by default. Set `VITE_API_URL` in the client's environment if the API is hosted elsewhere; the default is `http://localhost:5000/api`. Set `CLIENT_ORIGIN` on the server when the frontend origin is different from `http://localhost:5173`.

Profiles are stored with their role-specific details; passwords are bcrypt-hashed and never returned. Login uses email for mentors and coordinators, and roll number or email for mentees. Mentors may also sign in with the mobile number in their profile. Successful sign-in uses an HTTP-only session cookie and protected portal routes check both the session and role. Coordinators can sign in as soon as they register; their selected department scopes dashboard and problem-management APIs without a principal approval step.

The app's `AuthProvider` loads and owns the current user/profile and exposes login, logout, and refresh actions through `useAuth()`. It also shares the student dashboard, its loading/error state, and mentor-request actions through the same React Context. Components use context and services rather than making authentication requests directly; request handling lives in `src/services/`.

## Admin portal

Configure `ADMIN_NAME`, `ADMIN_EMAIL`, and a unique `ADMIN_PASSWORD` (at least 12 characters) in `server/.env`, then provision an account with `npm run create:admin` from `server/`. Admin accounts cannot be publicly registered; sign in at `/admin/login`. Seed the existing department and PSG Tech batch choices with `npm run seed:masters` before administering master data. The seed script inserts only missing values and preserves existing statuses.

The protected `/admin` portal reads its dashboard and participant/POD reports from MongoDB. It includes paginated, searchable mentor, mentee, POD, and program-team reports with individual details and `.xlsx` / PDF exports; department and batch CRUD; and website content publishing. Active homepage banners, About Us entries, program information, and announcements are rendered on the public homepage. Content assigned to the pillars, frameworks, and journey sections appears on its corresponding program page. Inactive content is hidden from public views. Registration forms use active department and batch masters, while existing coordinator accounts retain access if their department is later renamed or deactivated.

`WebsiteContentProvider` loads published website content once through React Context, alongside the existing authentication context. Admin APIs require the shared HTTP-only session cookie and the `admin` role.

Password recovery is available from the sign-in page for student, mentor, coordinator, principal, and admin accounts. The API emails a hashed-at-rest 6-digit code (5-minute expiry, 60-second resend cooldown), limits verification attempts, then grants a short-lived single-use reset authorization. Configure the SMTP values in `server/.env` from `server/.env.example`; recovery does not reveal whether an email belongs to an account.

Password recovery API:

- `POST /api/auth/password-reset/request` accepts `{ "email": "..." }` and returns the same generic response whether the account exists or not.
- `POST /api/auth/password-reset/verify` accepts `{ "email": "...", "otp": "123456" }` and returns a one-time reset token after successful verification.
- `POST /api/auth/password-reset/complete` accepts `{ "resetToken": "...", "password": "...", "confirmPassword": "..." }` and consumes the token while updating the shared user's bcrypt password hash.

## Pages

| Address | Page | What it shows |
|---|---|---|
| `/` | Home | Program introduction, sample impact figures, expandable Vision and Mission, and links to the program information pages |
| `/pillars` | Five pillars | The five program pillars and their intended outcomes |
| `/frameworks` | Framework | STAR, IDEA and GRAD on the shared four-step rhythm (Understand, Define, Act, Review), with a step-by-step mentor guide for each path |
| `/journey` | Mentorship journey | Four session plans, phases, and outcomes |
| `/dashboard` | Program coordinator dashboard | Selected department's mentee profiles, requests, progress, sessions, attendance, assessments, and problem workflow |
| `/login` | Sign in | Password sign-in for students, alumni mentors and program coordinators |
| `/admin/login` | Admin sign in | Sign-in page restricted to provisioned admin accounts |
| `/admin` | Admin portal | Live dashboard, departments/batches, reports and website content management |
| `/forgot-password` | Forgot password | Request an email verification code |
| `/verify-otp` | Verify reset code | Verify the emailed code before continuing |
| `/reset-password` | Reset password | Set a new password after verification |
| `/profile?role=mentor` | Bio-data | Register mentor, mentee (`role=mentee`) and program coordinator (`role=coordinator`) profiles |
| `/student` | Student overview | The signed-in student's profile and persisted mentor-request status |
| `/student/request` | Request a mentor | Four-step request flow using consenting mentor profiles and open MongoDB industry problems |
| `/student/progress` | My progress | Persisted request status, mentor-recorded framework progress and session feedback |
| `/mentor` | Mentor overview | Mentor-specific requests, active mentees, session plan and quick actions |
| `/mentor/mentees` | My mentees | Persisted framework progress and session feedback for accepted mentees |
| `/mentor/problems` | Industry problems | MongoDB problem pool, live mentor directory, filters, and a workplace-problem submission form |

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
  services/             API client, authentication, profile, student and mentor requests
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

## Connecting real data

The student dashboard loads consenting mentor profiles and open industry problems from MongoDB, and stores each student's complete mentor-request history. Mentees may maintain multiple mentorships, while each mentor's pod capacity still applies. Mentor routes return data scoped to the signed-in mentor; framework progress, individual ratings, private mentor notes, session schedules, links, attendance, and pod feedback persist to MongoDB. Accepted mentor–mentee pairs can exchange private messages. In-app notifications include request, message, assessment and session updates; session reminders are created when a user opens the portal within 24 hours of a scheduled meeting. Google Calendar/Meet creation and email delivery are not configured: mentors paste an externally created meeting URL, and alerts remain in-app until provider credentials are configured. Coordinator dashboards are scoped to the department selected in the coordinator profile and show that department's mentees, sessions, attendance and assessment ratings. Coordinator problem submissions begin as pending review; coordinators can edit, publish, close, reopen and archive their department's problems. Only open problems appear in student problem selection.

Student API routes require the signed-in mentee session:

- `GET /api/student/dashboard` returns public mentor profiles, open problems, the student's complete request history, and the latest request for compatibility.
- `POST /api/student/requests` accepts `{ "path": "STAR", "mentorId": "...", "problemId": "...", "mentorSuggestion": false, "note": "" }`. Set `problemId` to `null` and `mentorSuggestion` to `true` when asking the mentor to suggest a problem.
- `PATCH /api/student/requests/:requestId/withdraw` withdraws a pending request.
- `GET /api/mentor/dashboard` returns the signed-in mentor's pending requests, accepted mentees, open problems, personal problem submissions, mentor directory and session state.
- `PATCH /api/mentor/requests/:requestId` accepts `{ "status": "accepted" }` or `{ "status": "declined" }` for a pending request owned by the signed-in mentor.
- `PATCH /api/mentor/requests/:requestId/progress` accepts `{ "progressStep": 1 }` through `{ "progressStep": 4 }` for an accepted mentee.
- `POST /api/mentor/sessions/schedule` accepts `{ "sessionNumber": 1, "scheduledAt": "...", "timezone": "Asia/Kolkata", "meetingUrl": "https://..." }` and shares the schedule/link with accepted mentees.
- `PATCH /api/mentor/sessions/:sessionNumber/cancel` cancels an unheld scheduled session and notifies its mentees.
- `POST /api/mentor/sessions` accepts `{ "sessionNumber": 1, "attendedRequestIds": ["..."] }` to record the held session and per-mentee attendance.
- `PUT /api/mentor/sessions/feedback` accepts `{ "sessionNumber": 1, "feedback": "..." }` for a recorded session.
- `PUT /api/mentor/requests/:requestId/assessment` accepts `{ "rating": 4, "notes": "..." }`. Mentees can see the rating and rating history; mentor notes are private.
- `GET` and `POST /api/communication/requests/:requestId/messages` read/send private messages for an accepted mentor–mentee pair.
- `GET /api/communication/notifications` returns the signed-in user's in-app notifications; `PATCH /api/communication/notifications/:notificationId/read` marks one as read.
- `POST /api/mentor/problems` accepts `{ "title": "...", "dept": "..." }` and creates a mentor-owned problem in the open pool.
- `GET /api/coordinator/dashboard` requires a signed-in coordinator and returns mentees, requests, progress, sessions, and problems only for the coordinator's selected department.
- `POST /api/industry-problems` creates a pending-review problem for the coordinator's selected department.
- `PATCH /api/industry-problems/:problemId` edits a non-archived problem in the coordinator's department.
- `PATCH /api/industry-problems/:problemId/status` accepts `{ "status": "open" | "closed" | "archived" }`; pending submissions can be published after coordinator review.

| File | Responsibility |
|---|---|
| `server/routes/authRoutes.js`, `server/controllers/authController.js` | Profile registration, password login and session lookup |
| `server/routes/studentRoutes.js`, `server/controllers/studentController.js` | Authenticated student dashboard, request submission, and withdrawal APIs |
| `server/routes/mentorRoutes.js`, `server/controllers/mentorController.js` | Mentor-scoped dashboard and persisted request, progress, assessment, schedule, attendance and problem actions |
| `server/routes/coordinatorRoutes.js`, `server/controllers/coordinatorController.js` | Department-scoped coordinator dashboard and mentee progress |
| `server/routes/principalRoutes.js`, `server/controllers/principalController.js` | Mentor approval review and resume access |
| `server/routes/communicationRoutes.js`, `server/controllers/communicationController.js` | Participant-only private messages and in-app notification APIs |
| `server/models/MentorRequest.js`, `server/models/MentorMessage.js`, `server/models/Notification.js` | MongoDB mentorship history, sessions, assessments, messages and notifications |
| `src/services/studentService.js`, `src/pages/StudentPortal.jsx` | Student dashboard reads and request actions |
| `src/services/mentorService.js`, `src/pages/MentorPortal.jsx` | Mentor dashboard reads and persisted mentor actions |
| `src/context/AuthContext.jsx` | Global student dashboard/request state consumed through `useAuth()` |
| `src/pages/Dashboard.jsx` | Department-scoped coordinator dashboard and industry problem submission |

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
