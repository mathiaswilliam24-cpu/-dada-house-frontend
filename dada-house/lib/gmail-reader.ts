/**
 * Gmail IMAP reader — fetches unseen emails from the reply inbox
 * Uses imapflow with Gmail App Password (no OAuth needed)
 */

import { ImapFlow } from "imapflow";

export type InboundEmail = {
  uid: number;
  from: string;
  fromName: string;
  subject: string;
  body: string;
  date: Date;
};

function getImapClient() {
  return new ImapFlow({
    host: "imap.gmail.com",
    port: 993,
    secure: true,
    auth: {
      user: process.env.GMAIL_IMAP_USER!,
      pass: process.env.GMAIL_APP_PASSWORD!,
    },
    logger: false,
  });
}

export async function fetchUnseenEmails(): Promise<InboundEmail[]> {
  const client = getImapClient();
  const emails: InboundEmail[] = [];

  try {
    await client.connect();
    await client.mailboxOpen("INBOX");

    // Fetch unseen messages
    for await (const msg of client.fetch({ seen: false }, {
      uid: true,
      envelope: true,
      bodyStructure: true,
      source: true,
    })) {
      try {
        const from = msg.envelope?.from?.[0];
        const fromEmail = from?.address ?? "";
        const fromName = [from?.name, fromEmail].filter(Boolean)[0] ?? fromEmail;
        const subject = msg.envelope?.subject ?? "";
        const date = msg.envelope?.date ?? new Date();

        // Parse body from raw source
        const raw = msg.source?.toString() ?? "";
        const body = extractPlainText(raw);

        if (fromEmail && body.trim()) {
          emails.push({ uid: msg.uid, from: fromEmail, fromName, subject, body, date: new Date(date) });
        }

        // Mark as seen
        await client.messageFlagsAdd({ uid: msg.uid }, ["\\Seen"]);
      } catch {
        // skip malformed messages
      }
    }
  } finally {
    await client.logout().catch(() => {});
  }

  return emails;
}

function extractPlainText(raw: string): string {
  // Find the body after headers (double newline)
  const headerEnd = raw.indexOf("\r\n\r\n");
  const afterHeaders = headerEnd > -1 ? raw.slice(headerEnd + 4) : raw;

  // Strip quoted lines (starting with ">")
  const lines = afterHeaders
    .replace(/=\r?\n/g, "") // decode quoted-printable soft line breaks
    .split(/\r?\n/)
    .filter(line => !line.trim().startsWith(">"))
    .filter(line => !line.includes("wrote:") && !line.match(/^On .+wrote:/))
    .join("\n")
    .trim();

  return lines.slice(0, 2000);
}
