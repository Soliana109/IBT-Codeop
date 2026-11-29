# Campus Platform API: JWT Authentication

## Run (Node 20.12+)
1. `npm install`
2. Copy `.env.example` to `.env` and set the two secrets (command is in the file).
3. `npm run build && npm start`
4. In a second terminal: `npm run demo`

## Routes
| Route | Send | Success |
|---|---|---|
| POST /auth/register | `name`, `email`, `password` (8+ characters) | 201, profile |
| POST /auth/login | `email`, `password` | 200, both tokens |
| GET /auth/me | `Authorization: Bearer <accessToken>` | 200, profile |
| POST /auth/refresh | `refreshToken` | 200, new token pair |
| POST /auth/logout | `Authorization: Bearer <accessToken>` | 204 |

## How it works
- Access token: 15 minutes. Refresh token: 7 days. Each uses its own secret.
- Passwords are hashed with salted scrypt (built into Node).
- Only a SHA-256 hash of the current refresh token is stored.
- Each refresh replaces the token. Reusing an old one ends that session.
- Each user has one session; a new login replaces it.
- A client should send only one refresh request at a time. Sending the same token twice counts as reuse.

## Limitations
- Users are stored in memory and disappear on restart. Use a database in a real deployment.
- Logout stops refreshing, but an issued access token works until it expires (up to 15 minutes).
  For immediate revocation, have the guard check the session id against the stored session.
- Logout needs a valid access token. If it has expired, refresh first.
- Before production: add HTTPS and rate limiting on login, register and refresh.
  A browser front end should preferably keep the refresh token in an HttpOnly, Secure cookie, with CSRF protection.
