# WeatherGuard Admin

WeatherGuard is an invite-only weather alert system. Users sign in with social OAuth, request access for a city/location, and receive Telegram weather notifications only after an admin approves them.

The project has two apps:

- `api/` - NestJS API server, MongoDB models, OAuth sessions, Telegram bot, weather alerts, scheduler
- `admin/` - React + Vite admin/user dashboard

## System Design

```text
Browser (React Admin/User Dashboard)
  |
  | cookie-session REST requests
  v
NestJS API
  |-- AuthModule: Google/GitHub OAuth with Passport
  |-- UsersModule: user lifecycle, status, location, Telegram link
  |-- AdminModule: approve/reject users, roles, deletion, manual sends
  |-- AlertsModule: weather fetch, daily scheduler, alert logs
  |-- TelegramModule: bot linking and message delivery
  |
  |-- MongoDB: users, alert_logs, sessions
  |-- WeatherAPI.com: current weather by latitude/longitude
  |-- Telegram Bot API: approval and weather messages
```

## Database Schema

### `users`

```ts
{
  _id: ObjectId,
  email: string,
  name: string,
  avatarUrl: string,
  provider: "google" | "github",
  providerId: string,
  role: "user" | "admin",
  status: "pending" | "approved" | "rejected",
  telegramChatId: string | null,
  telegramUsername: string | null,
  location: {
    city: string,
    lat: number,
    lon: number
  } | null,
  requestedAt: Date,
  approvedAt: Date | null,
  approvedBy: ObjectId | null,
  createdAt: Date,
  updatedAt: Date
}
```

Indexes:

```ts
{ provider: 1, providerId: 1 } unique
```

### `alert_logs`

```ts
{
  _id: ObjectId,
  userId: ObjectId,
  telegramChatId: string,
  alertType:
    | "daily_forecast"
    | "severe_warning"
    | "approval_notice"
    | "manual_current_weather",
  payload: {
    temperature?: number,
    condition?: string,
    windSpeed?: number,
    message?: string
  },
  sentAt: Date,
  status: "sent" | "failed",
  errorMessage: string | null
}
```

Indexes:

```ts
{ userId: 1, sentAt: -1 }
```

### `sessions`

Created and managed by `connect-mongo` for Passport session persistence.

```ts
{
  _id: string,
  session: string,
  expires: Date
}
```

## Data Flow and Approval Safety

1. A user signs in with Google or GitHub.
2. The API creates or updates a `users` document with `status: "pending"`.
3. The user opens `/request-access`, searches for their city, and submits a location with city, latitude, and longitude.
4. Admins view pending users in `/dashboard/users`.
5. Admin approval calls `PATCH /admin/users/:id/approve`.
6. The backend sets:

```ts
status = "approved"
approvedAt = new Date()
approvedBy = adminUserId
```

7. The approval emits a `user.approved` event.
8. If the user linked Telegram, the API sends an approval notice and writes an `approval_notice` log.
9. The daily scheduler calls `AlertsService.sendDailyAlerts()`.
10. `AlertsService` fetches only eligible users:

```ts
{
  status: "approved",
  telegramChatId: { $ne: null }
}
```

11. Before any Telegram send, the alert service checks again that the user is approved and has the required Telegram/location data.

This double check ensures pending or rejected users do not receive weather alerts, even if a cron job or manual admin action is triggered.

## Main Features

- Google and GitHub OAuth login
- City search with automatic latitude/longitude lookup
- Pending, approved, rejected, and admin user states
- Admin dashboard for:
  - approving/rejecting users
  - deleting users
  - changing user roles
  - sending current weather manually
  - viewing alert logs
- Telegram bot linking
- Telegram approval notifications
- Daily weather alerts for approved users (fixed at 7:00 AM)
- Severe weather warning logs
- User dashboard with current weather and refresh button
- Clean, modern UI design

## Setup Instructions

### Prerequisites

- Node.js 20+
- MongoDB database
- Google OAuth app
- GitHub OAuth app
- Telegram bot token from BotFather
- WeatherAPI.com API key

### 1. Clone and install dependencies

```bash
cd "WeatherGuard Admin"

cd api
npm install

cd ../admin
npm install
```

### 2. Configure API environment

Create `api/.env` from `api/.env.example`:

```bash
cd api
copy .env.example .env
```

Set these values:

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/weatherguard
SESSION_SECRET=change-me-to-a-long-random-string

GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_CALLBACK_URL=http://localhost:3000/auth/google/callback

GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret
GITHUB_CALLBACK_URL=http://localhost:3000/auth/github/callback

TELEGRAM_BOT_TOKEN=your-telegram-bot-token
# Optional: Use if Telegram is blocked by firewall
# TELEGRAM_PROXY_HOST=127.0.0.1
# TELEGRAM_PROXY_PORT=1080

WEATHERAPI_API_KEY=your-weatherapi-api-key

FRONTEND_URL=http://localhost:5173
```

OAuth callback URLs must exactly match the values configured in Google Cloud Console and GitHub OAuth Apps.

**Note:** If Telegram is blocked by your firewall, see `TELEGRAM_FIREWALL_FIX.md` for solutions.

### 3. Configure frontend environment

Create `admin/.env` from `admin/.env.example`:

```bash
cd ../admin
copy .env.example .env
```

Example:

```env
VITE_API_URL=http://localhost:3000
VITE_TELEGRAM_BOT_USERNAME=YourBotUsername
VITE_DAILY_ALERT_TIME_LABEL=7:00 AM
VITE_WEATHERAPI_KEY=your-weatherapi-key-here
```

If you use a Vite proxy or same-origin setup, `VITE_API_URL` can be empty.

**Note:** The weather API key is needed for the frontend to display current weather directly.

### 4. Run the API

```bash
cd api
npm run start:dev
```

API runs on:

```text
http://localhost:3000
```

### 5. Run the admin app

```bash
cd admin
npm run dev
```

Frontend runs on:

```text
http://localhost:5173
```

### 6. Seed or promote an admin

The app intentionally does not allow users to self-assign admin access. Promote an admin manually in MongoDB or use the seed script if configured:

```bash
cd api
npm run seed:admin
```

An admin user should have:

```ts
role: "admin"
status: "approved"
```

## Useful Scripts

API:

```bash
cd api
npm run start:dev
npm run build
npm run lint
npm run test
```

Frontend:

```bash
cd admin
npm run dev
npm run build
npm run lint
```

## Key API Routes

Auth:

```text
GET /auth/google
GET /auth/google/callback
GET /auth/github
GET /auth/github/callback
GET /auth/me
GET /auth/logout
```

Users:

```text
POST /users/request-access
GET /alerts/current-weather
```

Admin:

```text
GET /admin/users
PATCH /admin/users/:id/approve
PATCH /admin/users/:id/reject
PATCH /admin/users/:id/role
DELETE /admin/users/:id
PATCH /admin/users/:id/send-current-weather
GET /admin/alert-logs
```

## Demo Video

Demo video link:

```text
https://www.loom.com/share/3d3ae90b086c47778002430dd8860c20
```

Recommended 2-minute recording outline:

1. Social login and request access flow
   - Open the React app.
   - Sign in with Google or GitHub.
   - Search/select a city on the request access page.
   - Submit the request and show the pending screen.

2. Admin dashboard vetting flow
   - Sign in as an admin.
   - Open `/dashboard/users`.
   - Show pending users.
   - Approve the newly requested user.
   - Optionally show role controls, delete action, alert schedule card, and alert logs.

3. Telegram notification and simulated weather alert
   - Show the user linking Telegram through the bot deep link.
   - Approve the user or show the approval notification in Telegram.
   - From the admin dashboard, click `Send Weather`.
   - Show the Telegram bot receiving the current weather message.
   - Open alert logs and show the `manual_current_weather` entry.

## Notes

- Daily alerts are scheduled at 7:00 AM (fixed schedule, not configurable via dashboard).
- Only approved users with a linked Telegram chat and saved location are eligible for weather messages.
- The frontend has been redesigned with a cleaner, more human-like appearance.

## Recent Changes

### Backend Changes
- **Removed admin alert schedule control**: The daily alert time is now fixed at 7:00 AM and cannot be changed through the admin dashboard
- Removed `/admin/alert-schedule` GET endpoint
- Removed `/admin/alert-schedule` PATCH endpoint
- Removed `UpdateAlertScheduleDto` 
- Removed schedule management methods from `AdminService` and `AlertsScheduler`
- Simplified scheduler to always use 7:00 AM cron schedule

### Frontend Changes
- **Improved UI design**: Replaced generated-looking glassmorphic design with clean, modern, professional styling
- Removed dark mode toggle (simplified to light theme only)
- Removed alert schedule update form from Users page
- Removed `useAlertSchedule` and `useUpdateAlertSchedule` hooks
- Updated color scheme to use standard grays and blues instead of slate/sky colors
- Improved Login page with better visuals and Google/GitHub icons
- Simplified Dashboard navigation and layout
- Updated all dashboard components with cleaner card designs
- Better button states and hover effects
- Improved table styling with proper borders and spacing
