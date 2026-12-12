/**
 * Checks Firestore for staff who are "in" (working) and past their checkInTime.
 * - Stage 1: Alerts the person when overdue.
 * - Stage 2: Escalates to their Responsible Person after ESCALATION_MINUTES (default 15).
 *
 * Supports:
 * - Free Microsoft Teams Webhook (TEAMS_WEBHOOK_URL)
 * - Free Push Notifications via ntfy.sh (NTFY_TOPIC)
 * - Optional SMS via Twilio (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER)
 */

import admin from 'firebase-admin';
import nodemailer from 'nodemailer';

const serviceAccountRaw = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!serviceAccountRaw) {
  console.log('FIREBASE_SERVICE_ACCOUNT secret is not set. Skipping overdue check.');
  process.exit(0);
}

const serviceAccount = JSON.parse(serviceAccountRaw);
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();
const ESCALATION_MINUTES = Number(process.env.ESCALATION_MINUTES || 15);

function formatDuration(totalMinutes) {
  const mins = Math.max(1, Math.floor(totalMinutes));
  if (mins < 60) return `${mins}m`;
  const totalHours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (totalHours < 24) {
    return remMins > 0 ? `${totalHours}h ${remMins}m` : `${totalHours}h`;
  }
  const days = Math.floor(totalHours / 24);
  const remHours = totalHours % 24;
  return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}

async function sendEmail(toEmail, subject, text) {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass || !toEmail) return;

  const port = Number(process.env.SMTP_PORT || 587);
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || user,
      to: toEmail,
      subject,
      text,
    });
    console.log(`Email sent to ${toEmail}`);
  } catch (err) {
    console.error(`Email to ${toEmail} failed:`, err.message);
  }
}

async function sendTeamsMessage(title, text, mentions = []) {
  const url = process.env.TEAMS_WEBHOOK_URL;
  if (!url) return;

  const validMentions = mentions.filter((m) => m && m.email && m.name);
  const entities = validMentions.map((m) => ({
    type: 'mention',
    text: `<at>${m.name}</at>`,
    mentioned: {
      id: m.email,
      name: m.name,
    },
  }));

  const payload = {
    type: 'message',
    attachments: [
      {
        contentType: 'application/vnd.microsoft.card.adaptive',
        content: {
          $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
          type: 'AdaptiveCard',
          version: '1.4',
          body: [
            {
              type: 'TextBlock',
              text: title,
              weight: 'Bolder',
              size: 'Medium',
              color: 'Attention',
              wrap: true,
            },
            {
              type: 'TextBlock',
              text,
              wrap: true,
            },
          ],
          msteams: {
            width: 'Full',
            entities,
          },
        },
      },
    ],
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) console.error('Teams webhook failed:', res.status, await res.text());
}

async function sendNtfy(title, message) {
  const topic = process.env.NTFY_TOPIC;
  if (!topic) return;
  const res = await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, {
    method: 'POST',
    headers: {
      Title: title,
      Priority: 'high',
      Tags: 'warning',
    },
    body: message,
  });
  if (!res.ok) console.error('ntfy.sh failed:', res.status, await res.text());
}

async function sendTwilioSms(toPhone, body) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;
  if (!sid || !token || !from || !toPhone) return;

  const auth = Buffer.from(`${sid}:${token}`).toString('base64');
  const params = new URLSearchParams({ To: toPhone, From: from, Body: body });

  const res = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    }
  );
  if (!res.ok) console.error('Twilio SMS failed:', res.status, await res.text());
}

async function run() {
  const snap = await db.collection('staff').get();
  const staffMap = {};
  snap.forEach((d) => {
    staffMap[d.id] = { id: d.id, ...d.data() };
  });

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  for (const member of Object.values(staffMap)) {
    if (member.status !== 'in' || !member.checkInTime) continue;

    const dueMs = new Date(member.checkInTime).getTime();
    if (Number.isNaN(dueMs) || nowMs <= dueMs) continue;

    const overdueMins = Math.floor((nowMs - dueMs) / 60000);
    const overdueLabel = formatDuration(overdueMins);
    const locationText = member.location || 'No location recorded';
    const resp = member.responsiblePersonId
      ? staffMap[member.responsiblePersonId]
      : null;

    // Stage 1: Notify only the overdue person (@mention them only; list responsible person in plain text)
    if (!member.overdueAlertSentAt) {
      const title = `Overdue Check-In: ${member.name}`;
      const msg = `${member.name} is ${overdueLabel} overdue for check-in. Location: ${locationText}. Please check in on the In/Out Board.`;
      const teamsMentions = [member].filter((p) => p?.email);
      const memberTag = member.email ? `<at>${member.name}</at>` : member.name;
      const respNote = resp ? ` (Responsible: ${resp.name})` : '';
      const teamsMsg = `${memberTag} is **${overdueLabel} overdue** for check-in.${respNote}\n\nLocation: ${locationText}\n\nPlease check in on the In/Out Board.`;
      console.log('[Stage 1]', msg);

      await Promise.all([
        sendEmail(member.email, title, msg),
        sendTeamsMessage(title, teamsMsg, teamsMentions),
        sendNtfy(title, msg),
      ]);

      await db
        .collection('staff')
        .doc(member.id)
        .update({ overdueAlertSentAt: nowIso });
    }

    // Stage 2: Escalate to Responsible Person after ESCALATION_MINUTES (@mention responsible person & overdue person)
    if (
      overdueMins >= ESCALATION_MINUTES &&
      !member.responsibleAlertSentAt &&
      resp
    ) {
      const title = `ESCALATION: ${member.name} still overdue (${overdueLabel})`;
      const msg = `Attention ${resp.name}: ${member.name} is ${overdueLabel} overdue and has not checked in. Last known location: ${locationText}.`;
      const teamsMentions = [resp, member].filter((p) => p?.email);
      const respTag = resp.email ? `<at>${resp.name}</at>` : resp.name;
      const memberTag = member.email ? `<at>${member.name}</at>` : member.name;
      const teamsMsg = `Attention ${respTag}: ${memberTag} is **${overdueLabel} overdue** and has not checked in.\n\nLast known location: ${locationText}`;
      console.log('[Stage 2]', msg);

      await Promise.all([
        sendEmail(resp.email, title, msg),
        sendTeamsMessage(title, teamsMsg, teamsMentions),
        sendNtfy(title, msg),
      ]);

      await db
        .collection('staff')
        .doc(member.id)
        .update({ responsibleAlertSentAt: nowIso });
    }
  }
}

run()
  .then(() => {
    console.log('Overdue check complete.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Overdue check error:', err);
    process.exit(1);
  });

