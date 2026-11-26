# Admin website

The browser side of the platform: everything the app shows is managed here, through the
API's `/v1/admin` routes. Only accounts with the platform role **ADMIN** can sign in, and every
change is recorded in the audit log.

| Section            | What you can do                                                                                                                               |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Overview           | Content and user counts; how much of the content each language still needs                                                                    |
| Techniques         | Search, create, edit, publish or schedule, set the plan needed, early access, tags, links to other techniques, delete                         |
| Positions and tags | Add, rename, reorder, delete                                                                                                                  |
| Programs           | Details and publishing; modules and lessons (add, edit, reorder, free samples, the technique each lesson drills)                              |
| Drill animations   | Edit each step's instruction, base pose and pose changes, with a live animated preview drawn by the app's own pose model; edit the base poses |
| Translations       | Every English text in the app with its Portuguese, Spanish, Russian and Hebrew; filter to what is missing                                     |
| Users              | Search; give or revoke a plan; make someone a creator or an admin; suspend and reactivate                                                     |
| Academies          | Every gym, its members, coaches and classes                                                                                                   |
| Audit log          | Who changed what, and when                                                                                                                    |

## Run it

With Docker, it is part of the stack: `pnpm stack:up`, then open **http://localhost:8080**.
nginx serves the site and forwards `/v1` to the API, so the browser talks to one origin.

Locally, against an API on port 3000:

```bash
pnpm admin            # http://localhost:5174, /v1 proxied to localhost:3000
ADMIN_API_URL=https://api.example.com pnpm admin   # against another API
```

The local stack seeds `admin@bjj.local` / `admin-local-1`. On a real server, promote an account
with `pnpm --filter @bjj/api admin:grant you@example.com` instead.

**Forgot password?** on the sign-in page emails a six-digit code; enter it with a new password
to sign straight in. Locally the email lands in Mailpit, at http://localhost:8025.

## How the app gets the changes

- **Techniques and programs** are what the app's library already loads from the API; a
  published change shows the next time a screen loads.
- **Drill animations** are served at `GET /v1/drills`. The app downloads them when it signs in
  to a server and uses them in place of the ones built in; if the download fails, the built-in
  drills stay. A drill the app could not draw is refused when you save it.
- **Translations** are served at `GET /v1/translations/:locale`, keyed by the English text. The
  app downloads its language's at sign-in and when the language changes; they take priority
  over the translations built into the app. Change an English text and it shows as missing in
  every language until translated again.

## Notes

- The session is kept in the browser tab (sessionStorage): closing the tab signs you out.
- Changing someone's role or suspending them signs them out of every device. An access token
  already issued stays valid until it expires (15 minutes at most).
- Deleting a technique hides it (soft delete). A program that anyone has started cannot be
  deleted; archive it instead, so their progress is kept.
- The curriculum importer (`pnpm stack:curriculum`) updates the techniques it owns; edits made
  here to those techniques are overwritten the next time it runs.
