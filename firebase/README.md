# Turning on the Telegram login

Students log in with Telegram, and their requests go into Firestore. There is
no server to run. `firestore.rules` decides who can read what: students see only
their own requests, and only you see them all.

Allow about 20 minutes. You need a Google account and Telegram.

**Cost.** Firebase treats Telegram as an OpenID Connect login. The free Spark
plan allows [2 such users a day](https://firebase.google.com/docs/auth/limits).
On the pay-as-you-go Blaze plan the first
[50 users a month](https://firebase.google.com/pricing) are free. Your own
Google login doesn't count towards either.

## 1. Make a Telegram bot

1. In Telegram, open [@BotFather](https://t.me/botfather) and create a bot. Give
   it your name and photo, because students see both when they log in.
2. Open BotFather's mini app, choose the bot, then **Login Widget**.
3. Under **Allowed URLs**, add `https://eric-han.com`.
4. Copy the **Client ID**. Leave the signing algorithm on RS256.

## 2. Make a Firebase project

1. In the [Firebase console](https://console.firebase.google.com), create a
   project, then add a **web app** to it. Copy its `apiKey` and `projectId`.
2. Open **Firestore Database** and create a database in production mode. Pick
   the Singapore region (`asia-southeast1`). It can't be changed later.
3. Open **Authentication** and upgrade to **Authentication with Identity
   Platform**.
4. Under **Sign-in method**, turn on **Google**.
5. Under **Sign-in method**, add **OpenID Connect**:
   - Flow: **implicit**. The page gets a signed token from Telegram's own login
     button and hands it to Firebase, so Firebase never runs a flow itself.
   - Name: `telegram`. The provider ID must come out as `oidc.telegram`.
   - Client ID: the one from BotFather.
   - Issuer: `https://oauth.telegram.org`
6. Under **Settings**, **Authorized domains**, add `eric-han.com`.

## 3. Publish the rules

```sh
cd firebase
npm install
npx firebase login
npx firebase use --add        # choose the project
npm run deploy
```

Or paste `firestore.rules` into **Firestore**, **Rules** in the console.

## 4. Connect the site

In `_data/recommendation.yml`, fill in `api_key`, `project_id` and
`telegram_client_id`, and commit. The API key isn't a secret: it only says which
project the page talks to.

## 5. Make yourself the inbox owner

1. Go to `/inbox` on the site and log in with Google. It shows your user ID.
2. In the console, under **Firestore**, start a collection named `admins`. Add a
   document whose ID is that user ID. It can be empty.
3. Reload `/inbox`.

Then send yourself a test request from Telegram.

## Good to know

- A login proves which Telegram account is asking, not that its owner took your
  course. Check the name against your class list.
- Nothing alerts you to a new request yet. That needs a Cloud Function, which
  needs the Blaze plan.
- Requests are deleted `keep_days` after their deadline, when you open the inbox.

## Changing things

Run `npm test` here after editing the rules. It needs Java 25 or newer.
To update the Firebase SDK, change the version in `package.json`,
`assets/js/requests-store.js` and the `sdk` script, then run `npm run sdk`.
