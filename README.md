# Team In/Out Board (Free Simple In/Out Alternative)

A free, real-time team In/Out board built with **React + Vite + Tailwind CSS**, backed by **Firebase (free Spark plan)** and hosted for free on **GitHub Pages**.

## Features
- **Live In/Out Status:** Check in or out in one click, or set a detailed location/notes.
- **Multi-Select Bulk Updates:** Select multiple team members and update their status, location, expected check-in time, and responsible person all at once.
- **Full Attribution:** Automatically records **who** updated each person and **when**.
- **Overdue Tracking & Escalation:**
  - Highlights overdue staff at the top of the board with a live overdue timer.
  - Automated GitHub Actions job checks every 5 minutes:
    - **Stage 1:** Alerts the person when their check-in time passes.
    - **Stage 2:** Escalates to their **Responsible Person** 15 minutes later if they still haven't checked in.
  - Supports **free alerts** (Microsoft Teams webhook, ntfy.sh push notifications) and is **SMS-ready** (Twilio) whenever you want to turn on texts.

---

## 1. Quick Start (Local Demo Mode)
If you want to preview it locally first:
1. Install [Node.js (LTS)](https://nodejs.org/).
2. Run:
   ```bash
   npm install
   npm run dev
   ```
3. Open the local URL shown in the terminal. Without a `.env` file, the app runs in **Local Demo Mode** (saved in your browser) so you can test everything immediately.

---

## 2. Connect Firebase (Free Spark Plan)
1. Go to [Firebase Console](https://console.firebase.google.com/) and create a new project (no credit card required).
2. **Enable Authentication:**
   - Go to **Build → Authentication → Sign-in method**.
   - Enable **Email/Password** (and optionally **Google** or **Microsoft**).
3. **Create Firestore Database:**
   - Go to **Build → Firestore Database → Create database** (Production mode).
   - Paste the contents of `firestore.rules` into the **Rules** tab and publish.
4. **Get your Web App keys:**
   - Go to **Project Settings → General → Your apps → Add Web App (`</>`)**.
   - Copy `.env.example` to `.env` and paste your 6 `VITE_FIREBASE_*` values.

---

## 3. Deploy for Free on GitHub Pages
1. Push this folder to a new GitHub repository (branch `main`).
2. In your GitHub repo, go to **Settings → Pages → Source** and select **GitHub Actions**.
3. Go to **Settings → Secrets and variables → Actions** and add your 6 `VITE_FIREBASE_*` secrets.
4. Push any commit (or run the **Deploy to GitHub Pages** workflow manually). Your live board will be published at `https://<your-username>.github.io/<repo-name>/`.

---

## 4. Enable Automated Overdue Alerts (Free)
The workflow `.github/workflows/overdue-alerts.yml` runs every 5 minutes for free on GitHub Actions.

1. In Firebase Console, go to **Project Settings → Service Accounts → Generate new private key**.
2. Copy the downloaded JSON file contents and add it as a GitHub Actions secret named `FIREBASE_SERVICE_ACCOUNT`.
3. Add **one or more** alert channel secrets in GitHub Actions:
   - **Microsoft Teams (Free):** Add `TEAMS_WEBHOOK_URL` (an Incoming Webhook URL from your Teams channel).
   - **Mobile Push via ntfy.sh (Free):** Add `NTFY_TOPIC` (pick a secret topic name, e.g. `fg-nz-inout-9823`, and subscribe to it in the free ntfy phone app).
   - **Optional SMS via Twilio (Pay-per-text):** Add `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_FROM_NUMBER`. Staff mobile numbers are stored in E.164 format (e.g. `+6421...`).

