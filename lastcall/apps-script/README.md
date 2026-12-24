# Last Call bill reminders: setup

Bill reminders stay hidden in Last Call until steps 1 to 6 are done. Plan on about 30 minutes.

## What the server keeps

For each device that turns reminders on, the server keeps only:

- **Notification address:** the device's address from Firebase, a random ID.
- **Key fingerprint:** a fingerprint of a random key the device made.
- **Next reminder time:** when to send next, rounded to the hour.
- **Last check-in:** the day the device last checked in.

At the reminder time it sends an **empty** wake-up. The device writes the message from its own saved bills. Bill names, amounts, dates, counts, time zones, names and emails never reach the server.

Entries live in the script's private storage (Script Properties), not in Drive. The script asks for no Drive access at all. Nothing is logged.

## 1. Use a separate Google account

Create a Google account just for Last Call and turn on 2-Step Verification or a passkey. Do every step below while signed in to that account. This keeps the server away from your personal email, Drive and connected apps.

## 2. Make the Firebase project

1. Go to https://console.firebase.google.com and click **Create a project**. Name it `lastcall` and turn Google Analytics **off**.
2. On the project page, click the **</>** (Web) icon. Name it `Last Call`, leave Hosting unchecked, and click **Register app**.
3. Note these values: `apiKey`, `projectId`, `messagingSenderId` and `appId`.
4. Open **Project settings → Cloud Messaging**. Under **Web Push certificates**, click **Generate key pair** and note the key. This is the `vapidKey`.

These five values are public, because they end up in the web page anyway.

## 3. Make a sending key with only the permission it needs

Firebase's built-in admin key can do far more than send alerts, so make a narrow one instead:

1. Go to https://console.cloud.google.com/iam-admin/serviceaccounts and pick the `lastcall` project.
2. Click **Create service account**. Name it `reminders`, then click **Create and continue**.
3. For the role, choose **Firebase Cloud Messaging API Admin**, then click **Done**.
4. Open the new account, go to **Keys → Add key → Create new key → JSON**. A file downloads.

**That file is secret.** It goes only into the script's private settings in step 5. Never put it in this repo. Delete the download once it's pasted.

## 4. Lock the web key to your site

1. Go to https://console.cloud.google.com/apis/credentials and pick the `lastcall` project.
2. Open **Browser key (auto created by Firebase)**.
3. Under **Application restrictions**, choose **Websites** and add `https://beekadrill.com/*`. Click **Save**.

## 5. Make the server script

1. Go to https://script.google.com and click **New project**. Name it `Last Call reminders`.
2. Replace everything in `Code.gs` with this folder's `Code.gs`.
3. Open **Project Settings** (the gear), tick **Show "appsscript.json"**, then replace that file's contents with this folder's `appsscript.json`.
4. Still in Project Settings, under **Script Properties**, add a property named `FCM_SA`. For its value, paste the **whole** JSON file from step 3.
5. Back in the editor, choose `setup` in the function menu and click **Run**. Allow the two permissions it asks for: connecting to an external service, which is Firebase, and running when you're not present, which is the hourly sender.
6. Click **Deploy → New deployment**, choose the type **Web app**, and set:
   - **Execute as:** Me
   - **Who has access:** Anyone (people don't sign in; each device proves itself with its own key)
7. Click **Deploy** and copy the web app URL. It ends in `/exec`.

## 6. Turn it on in the app

In `lastcall/config.js`, fill in `LASTCALL_REMINDERS`: the `/exec` URL from step 5, plus the five values from step 2. Commit the change. **Remind me when bills are due** then appears in Tools → Settings.

To check it works, turn reminders on and tap **Send a test**.

## Later

- **Updating the script:** paste the new code, then go to **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy**. The URL stays the same.
- **Limits:** up to about 1,500 devices. Script Properties holds about 500 KB.
- **What you can see:** Script Properties shows entries named `d_…`. Each holds an address, a fingerprint and a time, with nothing saying whose it is. The **Executions** page lists when the script ran, but not what it received.
- **Shutting down:** run `eraseEverything` (it stops the hourly sender and deletes every entry), then archive the deployment.
