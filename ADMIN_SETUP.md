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

3. Run `npm run two-step`, scan the QR code with an authenticator app (Google Authenticator or similar),
   add the printed `OWNER_TOTP_SECRET` line to `.env.local`, and start the site again.
4. Sign in at http://localhost:3000/login as the Owner. The panel is at http://localhost:3000/admin.

## Who can do what

| | Owner | Admin |
|---|---|---|
| Overview, members, blocking, password links | yes | yes |
| Courses, site content, support replies | yes | yes |
| Prime, payments, mentorship batches and export, income | yes | no |
| Settings, adding admins, activity log | yes | no |

To add an admin, they sign up as a member, then you add their email under **Admins**.

## Signing in

- A sign-in lasts 24 hours, also when the browser is closed and reopened.
- Google sign-in and email confirmation stay off until their variables are set (below). Without them sign-up
  works with email and password only.
- With email on, a new member must open the link we send and press **Confirm my email**. Making them a password
  link (under **Users**) also lets them in if the email never arrived.

## Mentorship batches

Under **Mentorship**, add a batch with the date enrollment opens. Members see the next date on their Mentorship
tab. After someone pays, add them to the batch by their account email: this records the payment and gives them
2 months of Prime. **Export to sheet** downloads the batch as a CSV file. The price is set under **Settings**.
The pre-book button opens WhatsApp; there is no online payment yet.

## Lesson videos

Under **Courses**, open a module and use **Upload** on a lesson (MP4 or WebM, up to 4 GB). A broken upload
carries on where it stopped when you choose the same file again. Only signed-in members who may watch the
lesson can play it, so a copied address does not work for anyone else. A member who can watch can still record
or save it.

The files are kept on the server in `elite-forex-videos` in the hosting account's home folder, outside the site,
so that a new deploy does not remove them. Keep your own copy of every video. The database backup does not hold
them.

## Forgotten password or lost phone

- A member: open their page under **Users** and use **Make a password link**, then send it to them.
- The website never shows the Owner a QR code. A lost phone, or a key someone else may have seen: run
  `npm run two-step`, replace `OWNER_TOTP_SECRET`, and restart. The old key stops working and every Owner and
  admin is signed out.
- An admin's code: under **Admins**, use **Make two-step code** and hand it to them in private.
- The Owner's password: run `npm run db:owner` again with the same email.

## On Hostinger

The site sets itself up when it starts, so no terminal or cron job is needed.

1. The plan must run Node.js web apps. Pick Node 22. Build command `npm run build`, start `npm start`.
2. Create a MySQL database in hPanel.
3. Add these environment variables, then restart the app:

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | `mysql://USER:PASSWORD@127.0.0.1:3306/DBNAME`. Use `127.0.0.1`, not `localhost`. |
   | `OWNER_EMAIL` | The email the Owner signs in with |
   | `OWNER_PASSWORD` | At least 12 characters |
   | `OWNER_NAME` | Optional |
   | `OWNER_TOTP_SECRET` | The Owner's authenticator key. Make it with `npm run two-step` on your computer. |
   | `geminikey` | For the chart analyzer |
   | `MYFXBOOK_EMAIL`, `MYFXBOOK_PASSWORD` | For retail sentiment |
   | `MYFXBOOK_getcommunitylisting` | Optional, the Myfxbook address |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional, turns Google sign-in on |
   | `SMTP_USER`, `SMTP_PASSWORD` | Optional, turns email confirmation on. A Hostinger mailbox and its password. |
   | `SMTP_HOST`, `SMTP_PORT` | Optional, default `smtp.hostinger.com` and `465` |
   | `SITE_URL` | Optional, default `https://www.eliteforexhub.com`. Used in Google sign-in and email links. |
   | `VIDEO_DIR` | Optional, where uploaded videos are kept |

For Google sign-in, make an OAuth client of the type "Web application" in the Google Cloud console and add
`https://www.eliteforexhub.com/api/auth/google/callback` as its authorised redirect address.

On start the site creates its tables, creates the Owner if there is none yet, and sets the Owner's two-step
key. Sign in at `/login` with the password, then the 6-digit code from the authenticator. After that you can delete `OWNER_PASSWORD` from the variables.

Locked out as Owner: set `OWNER_EMAIL`, `OWNER_PASSWORD` and `OWNER_RESET=1`, restart, sign in, then delete
`OWNER_RESET` and `OWNER_PASSWORD`.

The site must be served over https, or sign in will not stick. Back up the database: it holds members, payments,
content and uploaded pictures. Live data refreshes from inside the running site (`LIVE_JOBS=0` turns that off).

## Not built yet

- No payment gateway: the Owner records payments and switches Prime on by hand.
- Password links are still sent by the team, not by email.
- Journal entries and finished lessons are still kept in the member's browser.
