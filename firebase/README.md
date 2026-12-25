# Turning on the login

Students log in with Telegram or with a link sent to their email, then write you
one message. The messages go into Firestore. There is
no server to run. `firestore.rules` decides who can read what: students see only
their own requests, and only you see them all. `functions/index.js` sends you a
Telegram message for each new request.

Allow about 30 minutes. You need a Google account, a card for billing, and
Telegram.

**Cost.** This uses the pay-as-you-go Blaze plan. Firebase treats Telegram as an
OpenID Connect login: the first [50 students a month](https://firebase.google.com/pricing)
are free, then there is a small fee for each. Email logins are counted
separately, with a far larger free allowance. The database and the alerts should
stay inside the free allowance at this size. Your own Google login doesn't count
towards the 50.

## 1. Make a Telegram bot

1. In Telegram, open [@BotFather](https://t.me/botfather) and create a bot. Give
   it your name and photo, because students see both when they log in.
2. Open BotFather's mini app, choose the bot, then **Login Widget**.
3. Under **Allowed URLs**, add `https://eric-han.com`.
4. Copy the **Client ID**. Leave the signing algorithm on RS256.
5. Keep the **bot token** BotFather gave you for step 3. It is a password: never
   put it in this repository.
6. Send your new bot any message, so that it's allowed to write to you.

## 2. Make a Firebase project

1. In the [Firebase console](https://console.firebase.google.com), create a
   project, then add a **web app** to it. Copy its `apiKey` and `projectId`.
2. Upgrade the project to the **Blaze** plan, and set a small monthly budget when
   it asks. The budget emails you when spending reaches it. It
   [doesn't stop the spending](https://firebase.google.com/docs/projects/billing/avoid-surprise-bills).
3. Open **Firestore Database** and create a database in production mode. Pick
   the Singapore region (`asia-southeast1`). It can't be
   changed later, and the alert function is set to run in the same place.
4. Open **Authentication** and upgrade to **Authentication with Identity
   Platform**.
5. Under **Sign-in method**, turn on **Google** (for you) and **Email/Password**
   with **Email link (passwordless sign-in)** (for students). Nobody uses a
   password: Firebase only offers the link together with that setting.
6. Under **Sign-in method**, add **OpenID Connect**:
   - Flow: **implicit**. The page gets a signed token from Telegram's own login
     button and hands it to Firebase, so Firebase never runs a flow itself.
   - Name: `telegram`. The provider ID must come out as `oidc.telegram`.
   - Client ID: the one from BotFather.
   - Issuer: `https://oauth.telegram.org`
7. Under **Settings**, **Authorized domains**, add `eric-han.com`.

## 3. Publish the rules and the alert

```sh
cd firebase
npm install
npm install --prefix functions
npx firebase login
npx firebase use --add        # choose the project
npx firebase functions:secrets:set TELEGRAM_BOT_TOKEN   # paste the bot token
npm run deploy
```

The first deploy asks for `TELEGRAM_CHAT_ID`, your own numeric Telegram ID. To
find it, open `https://api.telegram.org/bot<token>/getUpdates` in a browser after
messaging the bot, and copy the number at `message.chat.id`. If that deploy
fails while Google is still switching services on, wait a few minutes and run it
again.

## 4. Connect the site

In `_data/recommendation.yml`, fill in `api_key`, `project_id` and
`telegram_client_id`, and commit. The recommendation links then appear on the
site. If you leave `telegram_client_id` empty, the page offers email only. The API key isn't a secret: it only says which
project the page talks to.

## 5. Make yourself the inbox owner

1. Go to `/inbox` on the site and log in with Google. It shows your user ID.
2. In the console, under **Firestore**, start a collection named `admins`. Add a
   document whose ID is that user ID. It can be empty.
3. Reload `/inbox`.

Then send a test request from the site. The alert should reach you on Telegram.

## Good to know

- A login proves which Telegram account or email address is asking, not that its
  owner took your course. Check the name against your class list.
- The alert says who is asking. The message itself stays in the inbox.
  If an alert fails, the request is still saved, and the reason is in the
  function's log.
- Firebase sends the login emails from its own address. You can change the sender
  name and wording under **Authentication**, **Templates**.
- Requests you've declined or submitted are deleted after `keep_days`, when you
  open the inbox.

## Changing things

Run `npm test` here after editing the rules. It needs Java 25 or newer.
To update the Firebase SDK, change the version in `package.json`,
`assets/js/requests-store.js` and the `sdk` script, then run `npm run sdk`.
