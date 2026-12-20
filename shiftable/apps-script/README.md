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
- `Beekashift board.json` in your Google Drive: Chat messages (who sent them, when, and the text). Messages are deleted after 30 days, phone numbers and emails are removed, and this file is never copied into backups.
- Staff devices keep nothing from the schedule. On phones, people sign in again each time they open the app.

## Updating the script later

Paste the new `Code.gs`, save, then **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy**. The Web app URL and staff link stay the same.

## Sign-in codes

Codes are never stored as-is. The script keeps only a scrambled fingerprint, made with a secret saved in its Script properties (`CODE_PEPPER`, created automatically). No one can read the codes back, not even managers or the Drive owner.

- **New employee, or someone forgot their code:** a manager opens their row in **Staff** and taps **New temporary code**. The code shows once. The person signs in with it, then picks their own.
- **Changing your own code:** **My shifts → Change my code**.
- **The only manager is locked out:** in Apps Script, set `RESET_NAME` near the top of Code.gs to their name (for example `'Robin G.'`) and save. Then pick **resetCode** in the toolbar's function menu and click **Run**. The temporary code appears in the **Execution log**. Set `RESET_NAME` back to `''` afterwards.
- **Don't delete `CODE_PEPPER`.** Without it, every code stops working and each person needs a new temporary code.

## Push notifications (optional, about 15 minutes)

Notifications are sent through Google's free Firebase Cloud Messaging. Until this is set up, the app works as before and the notification settings stay hidden.

1. Go to https://console.firebase.google.com and **Create a project** named Beekashift. Google Analytics isn't needed.
2. Click the gear → **Project settings** → **General**. Under **Your apps**, click the web icon `</>`, name it Beekashift and register it. Hosting isn't needed. Note the values it shows: `apiKey`, `authDomain`, `projectId`, `messagingSenderId` and `appId`.
3. In **Project settings** → **Cloud Messaging**, under **Web Push certificates**, click **Generate key pair** and note the key.
4. Those six values are public (they end up in the web page anyway). They go into `PUSH_CFG` near the top of the app's script. Send them to whoever maintains the app, or fill them in yourself.
5. In **Project settings** → **Service accounts**, click **Generate new private key**. This downloads a JSON file. **It's a secret: don't send it to anyone or paste it into a chat.**
6. In Apps Script, click the gear (**Project Settings**) → **Script properties** → **Add script property**. Name it `FCM_SA` and paste the whole contents of that JSON file as the value. Save.
7. Paste the newest `Code.gs`, save, then click **Run** once (any function, such as `doGet`) and allow the new permission ("Connect to an external service"). Then **Deploy → Manage deployments → Edit → New version → Deploy**.

Each person then turns notifications on under **My shifts**. On iPhone they first add Beekashift to the Home Screen and open it from there (iOS 16.4 or later).

`Beekashift devices.json` in your Drive holds each device's notification address and each person's choices. It's never copied into backups.

## Turning it off

Delete the deployment (Deploy → Manage deployments → Archive) and, if you like, the data file and backups folder in your Drive.


---

© 2026 Beekadrill. All rights reserved. This script is licensed only for running your own workplace's Beekashift. See [LICENSE.txt](../LICENSE.txt).
