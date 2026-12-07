import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import nodemailer from "nodemailer";

export function smtpConfigured() {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim(),
  );
}

export type SendResult = {
  messageId: string;
  previewUrl: string | null;
  accepted: string[];
  mode: "smtp" | "sandbox" | "outbox";
  transport: string;
};

export async function sendTestEmail(input: {
  to: string;
  subject: string;
  text: string;
  html: string;
  attachment?: { filename: string; content: Buffer };
}): Promise<SendResult> {
  const attachments = input.attachment ? [input.attachment] : undefined;

  if (smtpConfigured()) {
    const port = Number(process.env.SMTP_PORT || 587);
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      requireTLS: port === 587,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    const info = await transport.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
      attachments,
    });
    return {
      messageId: info.messageId,
      previewUrl: null,
      accepted: (info.accepted ?? []).map(String),
      mode: "smtp",
      transport: "brevo-smtp",
    };
  }

  try {
    const account = await nodemailer.createTestAccount();
    const transport = nodemailer.createTransport({
      host: account.smtp.host,
      port: account.smtp.port,
      secure: account.smtp.secure,
      auth: { user: account.user, pass: account.pass },
    });
    const info = await transport.sendMail({
      from: `Coldstart Sandbox <${account.user}>`,
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
      attachments,
    });
    return {
      messageId: info.messageId,
      previewUrl: nodemailer.getTestMessageUrl(info)?.toString() ?? null,
      accepted: (info.accepted ?? []).map(String),
      mode: "sandbox",
      transport: "ethereal",
    };
  } catch {
    const id = `outbox-${Date.now()}`;
    const dir = join(process.cwd(), "public", "outbox");
    await mkdir(dir, { recursive: true });
    await writeFile(
      join(dir, `${id}.json`),
      JSON.stringify(
        {
          to: input.to,
          subject: input.subject,
          text: input.text,
          html: input.html,
          createdAt: new Date().toISOString(),
          note: "SMTP and Ethereal were unavailable. This is a local outbox copy. No email left the machine.",
        },
        null,
        2,
      ),
    );
    await writeFile(join(dir, `${id}.html`), input.html);
    return {
      messageId: id,
      previewUrl: `/outbox/${id}.html`,
      accepted: [],
      mode: "outbox",
      transport: "local-outbox",
    };
  }
}
