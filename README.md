# DigitalCloset

## Closet Intelligence

Your wardrobe. Understood.

## Current increment

This repository currently contains the **first increment**, not the complete product:
Supabase email/password sign-up and sign-in, and a manual wardrobe with create,
list, edit and delete. Garments support all requested Western and Indian ethnic
categories, plus colour, fabric, occasion and optional INR price. Prices are stored
as integer paise. Data is isolated by the authenticated Supabase user.

Photos, AI recognition, pairings, recommendations, outfits, calendar, analytics,
shopping, profile, onboarding and the five-tab navigation are **not implemented**.
No sample wardrobe or simulated analytics is included. This increment is a
foundation and has not been validated against your Supabase project or deployed
as a production service.

## Prerequisites

- Python 3.14 and Node.js 24.
- A cloud Supabase project with email/password authentication enabled.
- An Android or iOS device/emulator and Expo Go, or an Expo development build.
- A PostgreSQL connection to the same Supabase project. Use a direct connection
  or a **session-mode** pooler with a role that can create tables, reference
  `auth.users`, and read/write the created table despite RLS. Keep this
  credential strictly on the server. Ensure network access and TLS are configured.

In Supabase Authentication settings, configure email confirmation and a reachable
site URL. With confirmation enabled, open the email link, then return to the app
and sign in. Supabase's default email delivery is intended for limited testing;
configure a suitable SMTP provider before launch.

## Setup on Windows PowerShell

Run these commands from the workspace root. Copy the files before editing them:

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item mobile\.env.example mobile\.env
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
```

In `backend\.env`, set the Supabase project URL, its **publishable or legacy anon
key**, and the PostgreSQL URL. URL-encode special characters in the database
username and password. Supabase connection details vary by project; obtain them
from its dashboard. Keep `?ssl=require` unless your deployment provides an
equivalent secure connection. Never use a service-role key or database credentials
in the mobile app.

In `mobile\.env`, set only the public Supabase URL and publishable/anon key, plus
the API base URL reachable from the device. `localhost` on a physical device
refers to the device itself; on a trusted development network use the computer's
LAN address and allow the server port through the firewall. For deployed builds,
use an HTTPS API endpoint and HTTPS Supabase URL. Expo embeds
`EXPO_PUBLIC_` values in the app: they are **not secrets**. Restart Expo after
changing them.

Apply the migration and start the API:

```powershell
Set-Location backend
..\.venv\Scripts\python.exe -m alembic upgrade head
..\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

In another PowerShell terminal:

```powershell
Set-Location mobile
npm install
npm start
```

Use the Expo terminal's instructions to open the app on your device. Development
HTTP is only for a trusted local network; Android release builds may block
cleartext traffic. The API's `/health` endpoint indicates the process is running;
it does not check Supabase or the database.

## Security and operations

The mobile app stores the session using Expo SecureStore. Each protected request
is validated with Supabase Auth's `/auth/v1/user` endpoint; the API does not trust
user IDs supplied by the client. Every wardrobe query is scoped to the verified
user ID. The migration enables RLS and revokes direct `PUBLIC`, `anon`, and
`authenticated` access to the wardrobe table; the server's privileged database
role is therefore the only intended access path. Deleting a Supabase auth user
cascades to that user's wardrobe rows. The cross-schema foreign key is managed
explicitly in the migration; review future Alembic autogeneration carefully.

Before any public launch, configure HTTPS, a narrowly privileged backend database
role, monitoring, rate limits, privacy and retention policies, account recovery
and deletion UX, backups, and production security testing. Do not expose the
development server directly to the internet.

## Validation

```powershell
Set-Location backend
..\.venv\Scripts\python.exe -m pytest -q
Set-Location ..\mobile
npm run typecheck
```

Backend tests use an in-memory SQLite database and simulate Supabase responses;
they do not verify PostgreSQL RLS, cloud authentication, migrations applied to a
real project, or a physical-device flow. Those require a configured test project.
