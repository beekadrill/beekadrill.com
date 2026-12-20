# Beekashift: Google Apps Script setup

This connects Beekashift (beekadrill.com/shiftable/) to a file in **your own Google Drive**, so everyone on your team sees the same schedule. Google Apps Script itself costs nothing to run. Sign-in codes are checked by your script, not in the browser, and staff only receive their own details, the posted schedule and open shifts.

## 1. Create the script (about 5 minutes, on a computer)

1. Go to **script.google.com** and sign in with the Google account that should own the schedule.
2. Click **New project**. Rename it **Beekashift** (click "Untitled project" at the top).
3. Delete the sample code in the editor, paste in all of [`Code.gs`](Code.gs), and click **Save**.
4. Click **Deploy → New deployment**. Click the gear next to "Select type" and choose **Web app**.
   - Description: `Beekashift`
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Click **Deploy**, then **Authorize access** and pick your account.
   Google will warn that it "hasn't verified this app", because it's your own script. Click **Advanced → Go to Beekashift → Allow**. It asks for Drive access so it can create its own data file and a backups folder; it doesn't touch anything else.
6. Copy the **Web app URL** (it ends in `/exec`). Keep it private.

"Anyone" only means the app can reach the script without a Google sign-in. Nobody gets any schedule data without a valid code, and too many wrong codes pauses sign-in for 5 minutes.

## 2. Move your data in

1. In the Claude version of Beekashift, open **Backups → Download backup file**.
2. Open **beekadrill.com/shiftable/**, tap **Connect your workplace** and paste the Web app URL.
3. Choose **Upload a backup file** and pick the file. (Or start with sample data and set up your staff from scratch.)
4. Sign in with a manager code.

You can delete the downloaded backup file afterward; your Google Drive now has the data and its own backups.

## 3. Invite your team

In **Settings → Workplace connection**, tap **Copy staff link** and send it to your staff. They open it once on their phone, then sign in with their code. The link only connects the app to your workplace; it doesn't sign anyone in.

## What's stored, and where

- `Beekashift data.json` in your Google Drive: the schedule, staff (first name and last initial only), roles, availability, time-off dates, and reservation times, party sizes and short party notes (phone numbers and emails are stripped from notes, and notes are deleted after the reservation date). No guest names or phone numbers.
- `Beekashift backups` folder: one file per backup, made at setup, daily, before a restore and when a manager taps Back up now. The newest 30 are kept.
- `Beekashift archive` folder: one file per year (`Beekashift archive 2025.json` and so on). Weeks more than about 12 months old, with their time off and reservations, move here when a manager saves, so the live file stays small and phones load fast. Managers can still open and print those weeks from Backups → Past schedules. Staff can't see the archive.
- `Beekashift board.json` in your Google Drive: Team board posts (who posted, when, and the text). Posts are deleted after 30 days, phone numbers and emails are removed, and this file is never copied into backups.
- Staff devices keep nothing from the schedule. On phones, people sign in again each time they open the app.

## Updating the script later

Paste the new `Code.gs`, save, then **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy**. The Web app URL and staff link stay the same.

## Turning it off

Delete the deployment (Deploy → Manage deployments → Archive) and, if you like, the data file and backups folder in your Drive.


---

© 2026 Beekadrill. All rights reserved. This script is licensed only for running your own workplace's Beekashift. See [LICENSE.txt](../LICENSE.txt).
