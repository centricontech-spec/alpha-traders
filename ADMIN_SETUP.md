# Accounts and the admin panel

Sign in needs a MySQL database, named in `DATABASE_URL`. Without it the public pages work and the member area
stays closed.

## On your computer

You need MySQL 8 or MariaDB 10.4+ (XAMPP includes MariaDB: start "MySQL" in the XAMPP control panel).

1. Create a file named `.env.local` next to `package.json`:

       DATABASE_URL=mysql://root@127.0.0.1:3306/elite_forex

   With a password it is `mysql://USER:PASSWORD@127.0.0.1:3306/elite_forex`. Write special characters in the
   password in URL form (`@` as `%40`, `#` as `%23`).

2. Run:

       npm install
       npm run db:setup
       npm run db:owner
       npm run dev

3. Sign in at http://localhost:3000/login as the Owner. You are asked to set up two-step login with an
   authenticator app (Google Authenticator or similar). The panel is at http://localhost:3000/admin.

## Who can do what

| | Owner | Admin |
|---|---|---|
| Overview, members, blocking, password links | yes | yes |
| Courses, site content, support replies | yes | yes |
| Prime, payments, income | yes | no |
| Settings, adding admins, activity log | yes | no |

To add an admin, they sign up as a member, then you add their email under **Admins**.

## Forgotten password or lost phone

- A member: open their page under **Users** and use **Make a password link**, then send it to them.
- A member or admin who lost the authenticator: **Reset two-step login** on their page.
- The Owner: run `npm run db:owner` again with the same email. It sets a new password and removes two-step login.

## On Hostinger

The site sets itself up when it starts, so no terminal or cron job is needed.

1. The plan must run Node.js web apps. Pick Node 22 or newer. Build command `npm run build`, start `npm start`.
2. Create a MySQL database in hPanel.
3. Add these environment variables, then restart the app:

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | `mysql://USER:PASSWORD@127.0.0.1:3306/DBNAME`. Use `127.0.0.1`, not `localhost`. |
   | `OWNER_EMAIL` | The email the Owner signs in with |
   | `OWNER_PASSWORD` | At least 12 characters |
   | `OWNER_NAME` | Optional |
   | `geminikey` | For the chart analyzer |
   | `MYFXBOOK_EMAIL`, `MYFXBOOK_PASSWORD` | For retail sentiment |
   | `MYFXBOOK_getcommunitylisting` | Optional, the Myfxbook address |

On start the site creates its tables, and creates the Owner if there is none yet. Sign in at `/login`, set up
two-step login, then delete `OWNER_PASSWORD` from the variables.

Locked out as Owner: set `OWNER_EMAIL`, `OWNER_PASSWORD` and `OWNER_RESET=1`, restart, sign in, then delete
`OWNER_RESET` and `OWNER_PASSWORD`.

The site must be served over https, or sign in will not stick. Back up the database: it holds members, payments,
content and uploaded pictures. Live data refreshes from inside the running site (`LIVE_JOBS=0` turns that off).

## Not built yet

- No payment gateway: the Owner records payments and switches Prime on by hand.
- No email: password links are sent by the team.
- Journal entries and finished lessons are still kept in the member's browser.
