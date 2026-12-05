import nodemailer from 'nodemailer';
import { site } from '@/lib/site';

function esc(value: string | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInr(amountInr: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amountInr);
}

function getSmtpConfig() {
  const host = (process.env.SMTP_HOST || '').trim();
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');
  if (!host || !user || !pass) return null;

  const port = Number(process.env.SMTP_PORT || 465);
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE.toLowerCase() === 'true'
      : port === 465;
  const from = (process.env.SMTP_FROM || `${site.name} <${user}>`).trim();
  const ownerRecipients = (
    process.env.OWNER_NOTIFICATION_EMAILS || site.secondaryEmail
  )
    .split(',')
    .map(e => e.trim())
    .filter(Boolean);

  return { host, port, secure, user, pass, from, ownerRecipients };
}

function createTransporter() {
  const cfg = getSmtpConfig();
  if (!cfg) return null;
  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: { user: cfg.user, pass: cfg.pass },
  });
  return { transporter, cfg };
}

function renderShell(title: string, subtitle: string, rows: Array<[string, string]>, footerNote: string): string {
  const rowsHtml = rows
    .filter(([, v]) => Boolean(v))
    .map(
      ([k, v]) => `
        <tr>
          <td style="padding:10px 14px;border-bottom:1px solid #eceef6;color:#5c6178;font-size:13px;width:40%;vertical-align:top;">${esc(k)}</td>
          <td style="padding:10px 14px;border-bottom:1px solid #eceef6;color:#141624;font-size:13.5px;font-weight:600;vertical-align:top;">${esc(v)}</td>
        </tr>`,
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<body style="margin:0;padding:24px 12px;background:#f4f5fa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#141624;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e4e7f2;border-radius:16px;overflow:hidden;">
    <div style="padding:26px 28px;background:linear-gradient(135deg,#0d0924,#1d1248);color:#ffffff;">
      <div style="font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#3ad6ff;font-weight:700;">${esc(site.name)}</div>
      <h1 style="margin:8px 0 4px;font-size:22px;line-height:1.25;color:#ffffff;">${esc(title)}</h1>
      <p style="margin:0;font-size:13.5px;color:#cfc9ec;line-height:1.5;">${esc(subtitle)}</p>
    </div>
    <div style="padding:22px 28px;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #eceef6;border-radius:10px;overflow:hidden;">
        ${rowsHtml}
      </table>
      <p style="margin:18px 0 0;font-size:13px;line-height:1.6;color:#4f546b;">${esc(footerNote)}</p>
    </div>
    <div style="padding:16px 28px;background:#f8f9fc;border-top:1px solid #eceef6;font-size:12px;color:#6b718a;line-height:1.6;">
      <strong style="color:#141624;">${esc(site.name)}</strong> · ${esc(site.legalName)}<br />
      ${esc(site.address)}<br />
      Phone: ${esc(site.bookingPhone)} · Email: ${esc(site.secondaryEmail)} · ${esc(site.websiteDisplay)}
    </div>
  </div>
</body>
</html>`;
}

export type CoursePurchaseEmailData = {
  studentName: string;
  studentEmail?: string | null;
  studentPhone?: string | null;
  courseTitle: string;
  amountPaise: number;
  orderId: string;
  paymentId: string;
};

/** Sends enrollment confirmation to the student and an instant alert to the owner emails. */
export async function sendCoursePurchaseEmails(data: CoursePurchaseEmailData): Promise<void> {
  const mailer = createTransporter();
  if (!mailer) return;
  const { transporter, cfg } = mailer;

  const amountStr = formatInr(data.amountPaise / 100);
  const details: Array<[string, string]> = [
    ['Student Name', data.studentName],
    ['Course', data.courseTitle],
    ['Amount Paid', amountStr],
    ['Payment Status', 'Paid (Verified via Razorpay)'],
    ['Razorpay Payment ID', data.paymentId],
    ['Razorpay Order ID', data.orderId],
    ['Phone', data.studentPhone || ''],
    ['Email', data.studentEmail || ''],
  ];

  const tasks: Promise<unknown>[] = [];

  if (data.studentEmail) {
    tasks.push(
      transporter.sendMail({
        from: cfg.from,
        to: data.studentEmail,
        replyTo: site.secondaryEmail,
        subject: `Enrollment Confirmed — ${data.courseTitle} | ${site.name}`,
        text: [
          `Hi ${data.studentName},`,
          '',
          `Thank you for enrolling in ${data.courseTitle} at ${site.name}! Your payment of ${amountStr} has been verified.`,
          `Razorpay Payment ID: ${data.paymentId}`,
          `Razorpay Order ID: ${data.orderId}`,
          '',
          `Our team will reach out shortly with your batch schedule and onboarding details.`,
          `Need help? Call ${site.bookingPhone} or reply to ${site.secondaryEmail}.`,
        ].join('\n'),
        html: renderShell(
          'Enrollment Confirmed!',
          `Thank you, ${data.studentName}. Your seat for ${data.courseTitle} is confirmed.`,
          details,
          `Our admissions team will reach out shortly with your batch onboarding details. For any questions, call us at ${site.bookingPhone} or write to ${site.secondaryEmail}.`,
        ),
      }),
    );
  }

  if (cfg.ownerRecipients.length > 0) {
    tasks.push(
      transporter.sendMail({
        from: cfg.from,
        to: cfg.ownerRecipients.join(', '),
        replyTo: data.studentEmail || site.secondaryEmail,
        subject: `New Course Purchase: ${data.studentName} — ${data.courseTitle} (${amountStr})`,
        text: [
          `New paid course enrollment received on ${site.name}:`,
          ...details.filter(([, v]) => Boolean(v)).map(([k, v]) => `${k}: ${v}`),
        ].join('\n'),
        html: renderShell(
          'New Course Enrollment Paid',
          `${data.studentName} just completed payment for ${data.courseTitle}.`,
          details,
          'View full student details and manage this enrollment inside Admin → Course Registrations.',
        ),
      }),
    );
  }

  await Promise.allSettled(tasks);
}

export type PodcastBookingEmailData = {
  name: string;
  email: string;
  phone: string;
  altPhone?: string | null;
  applicantRole: string;
  companyName?: string | null;
  companyAddress?: string | null;
  gstin?: string | null;
  gstinValid?: boolean | null;
  showName?: string | null;
  packageName: string;
  slotDuration: string;
  preferredDate: string;
  preferredTime: string;
  amountPaise: number;
  orderId: string;
  paymentId: string;
};

/** Sends studio booking confirmation to the customer and an instant alert to the owner emails. */
export async function sendPodcastBookingEmails(data: PodcastBookingEmailData): Promise<void> {
  const mailer = createTransporter();
  if (!mailer) return;
  const { transporter, cfg } = mailer;

  const amountStr = formatInr(data.amountPaise / 100);
  const details: Array<[string, string]> = [
    ['Customer Name', data.name],
    ['Profile', data.applicantRole],
    ['Company Name', data.companyName || ''],
    ['GSTIN', data.gstin ? `${data.gstin}${data.gstinValid ? ' (Verified)' : ''}` : ''],
    ['Company Address', data.companyAddress || ''],
    ['Show / Brand', data.showName || ''],
    ['Package', data.packageName],
    ['Total Paid (incl. 18% GST)', amountStr],
    ['Preferred Date', data.preferredDate],
    ['Time Slot', data.preferredTime],
    ['Duration', data.slotDuration],
    ['Phone', data.phone],
    ['Alternative Phone', data.altPhone || ''],
    ['Email', data.email],
    ['Razorpay Payment ID', data.paymentId],
    ['Razorpay Order ID', data.orderId],
  ];

  const tasks: Promise<unknown>[] = [];

  if (data.email) {
    tasks.push(
      transporter.sendMail({
        from: cfg.from,
        to: data.email,
        replyTo: site.secondaryEmail,
        subject: `Podcast Studio Slot Confirmed — ${data.packageName} (${data.preferredDate}) | ${site.name}`,
        text: [
          `Hi ${data.name},`,
          '',
          `Your Podcast Studio booking for ${data.packageName} (${amountStr} incl. 18% GST) is confirmed!`,
          `Preferred Slot: ${data.preferredDate} · ${data.preferredTime} (${data.slotDuration})`,
          `Razorpay Payment ID: ${data.paymentId}`,
          `Razorpay Order ID: ${data.orderId}`,
          '',
          `Studio Address: ${site.address}`,
          `Our studio team will contact you ahead of your session. Need assistance? Call ${site.bookingPhone}.`,
        ].join('\n'),
        html: renderShell(
          'Podcast Studio Slot Confirmed!',
          `Thank you, ${data.name}. Your ${data.packageName} session is booked and paid.`,
          details,
          `Our studio team will reach out ahead of your recording session to finalize setup details. Studio location: ${site.address}.`,
        ),
      }),
    );
  }

  if (cfg.ownerRecipients.length > 0) {
    tasks.push(
      transporter.sendMail({
        from: cfg.from,
        to: cfg.ownerRecipients.join(', '),
        replyTo: data.email || site.secondaryEmail,
        subject: `New Podcast Booking Paid: ${data.name} — ${data.packageName} (${data.preferredDate})`,
        text: [
          `New paid Podcast Studio booking received on ${site.name}:`,
          ...details.filter(([, v]) => Boolean(v)).map(([k, v]) => `${k}: ${v}`),
        ].join('\n'),
        html: renderShell(
          'New Podcast Studio Booking Paid',
          `${data.name} booked ${data.packageName} for ${data.preferredDate} (${data.preferredTime}).`,
          details,
          'Open Admin → Podcast Bookings to manage this slot or print the GST Tax Invoice.',
        ),
      }),
    );
  }

  await Promise.allSettled(tasks);
}

export type PaymentFailureEmailData = {
  kind: 'course' | 'podcast';
  outcome: 'failed' | 'cancelled';
  customerName: string;
  customerEmail?: string | null;
  customerPhone?: string | null;
  altPhone?: string | null;
  companyName?: string | null;
  gstin?: string | null;
  itemTitle: string;
  slotInfo?: string | null;
  amountPaise: number;
  orderId: string;
  reason?: string | null;
};

/** Sends clear failed/cancelled payment notifications to both the user and the admin. */
export async function sendPaymentFailedEmails(data: PaymentFailureEmailData): Promise<void> {
  const mailer = createTransporter();
  if (!mailer) return;
  const { transporter, cfg } = mailer;

  const isFailed = data.outcome === 'failed';
  const statusLabel = isFailed ? 'Payment Failed' : 'Payment Cancelled';
  const kindLabel = data.kind === 'course' ? 'Course Purchase' : 'Podcast Studio Booking';
  const amountStr = formatInr(data.amountPaise / 100);

  const details: Array<[string, string]> = [
    ['Status', statusLabel],
    ['Type', kindLabel],
    ['Customer Name', data.customerName],
    [data.kind === 'course' ? 'Course' : 'Package', data.itemTitle],
    ['Slot', data.slotInfo || ''],
    ['Amount', amountStr],
    ['Company Name', data.companyName || ''],
    ['GSTIN', data.gstin || ''],
    ['Phone', data.customerPhone || ''],
    ['Alternative Phone', data.altPhone || ''],
    ['Email', data.customerEmail || ''],
    ['Razorpay Order ID', data.orderId],
    ['Reason', data.reason || (isFailed ? 'Payment was declined or failed at Razorpay.' : 'Checkout window was closed before completing payment.')],
  ];

  const tasks: Promise<unknown>[] = [];

  if (data.customerEmail) {
    tasks.push(
      transporter.sendMail({
        from: cfg.from,
        to: data.customerEmail,
        replyTo: site.secondaryEmail,
        subject: `${statusLabel} — ${data.itemTitle} | ${site.name}`,
        text: [
          `Hi ${data.customerName},`,
          '',
          `Your Razorpay payment for ${data.itemTitle} (${amountStr}) was ${isFailed ? 'not completed (payment failed)' : 'cancelled'}.`,
          data.reason ? `Reason: ${data.reason}` : '',
          `Razorpay Order ID: ${data.orderId}`,
          '',
          `No booking/seat has been confirmed yet. You can try again anytime on ${site.websiteDisplay}, or contact us at ${site.bookingPhone} / ${site.secondaryEmail} if any amount was debited.`,
        ]
          .filter(Boolean)
          .join('\n'),
        html: renderShell(
          statusLabel,
          `Hi ${data.customerName}, your payment for ${data.itemTitle} was ${isFailed ? 'not completed' : 'cancelled'}.`,
          details,
          `Your ${data.kind === 'course' ? 'course enrollment' : 'studio slot'} is not confirmed yet. You can retry payment on ${site.websiteDisplay} anytime, or call ${site.bookingPhone} if you need help or if any amount was debited.`,
        ),
      }),
    );
  }

  if (cfg.ownerRecipients.length > 0) {
    tasks.push(
      transporter.sendMail({
        from: cfg.from,
        to: cfg.ownerRecipients.join(', '),
        replyTo: data.customerEmail || site.secondaryEmail,
        subject: `[${isFailed ? 'FAILED' : 'CANCELLED'}] ${kindLabel}: ${data.customerName} — ${data.itemTitle}`,
        text: [
          `${statusLabel} alert (${kindLabel}) on ${site.name}:`,
          ...details.filter(([, v]) => Boolean(v)).map(([k, v]) => `${k}: ${v}`),
        ].join('\n'),
        html: renderShell(
          `${statusLabel} — ${kindLabel}`,
          `${data.customerName}'s Razorpay payment for ${data.itemTitle} was ${isFailed ? 'declined/failed' : 'cancelled before completion'}.`,
          details,
          `You can follow up with ${data.customerName} directly via phone (${data.customerPhone || 'N/A'}) or by replying to this email.`,
        ),
      }),
    );
  }

  await Promise.allSettled(tasks);
}

/** Sends a branded password reset email via SMTP. Returns true if sent, false if SMTP is not configured. */
export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<boolean> {
  const mailer = createTransporter();
  if (!mailer) return false;
  const { transporter, cfg } = mailer;

  const html = `<!doctype html>
<html lang="en">
<body style="margin:0;padding:24px 12px;background:#f4f5fa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#141624;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e4e7f2;border-radius:16px;overflow:hidden;">
    <div style="padding:26px 28px;background:linear-gradient(135deg,#0d0924,#1d1248);color:#ffffff;">
      <div style="font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#3ad6ff;font-weight:700;">${esc(site.name)}</div>
      <h1 style="margin:8px 0 4px;font-size:22px;line-height:1.25;color:#ffffff;">Reset your password</h1>
      <p style="margin:0;font-size:13.5px;color:#cfc9ec;line-height:1.5;">We received a request to reset the password for your student account.</p>
    </div>
    <div style="padding:26px 28px;">
      <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#2b2f42;">Click the button below to choose a new password. This link can only be used once and expires shortly.</p>
      <p style="margin:0 0 22px;">
        <a href="${esc(resetUrl)}" style="display:inline-block;padding:13px 24px;border-radius:10px;background:linear-gradient(110deg,#7b39fc,#29b6ff);color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;">Reset Password</a>
      </p>
      <p style="margin:0 0 8px;font-size:12.5px;color:#5c6178;">If the button doesn&rsquo;t work, copy and paste this link into your browser:</p>
      <p style="margin:0 0 18px;font-size:12px;word-break:break-all;color:#5b5cff;"><a href="${esc(resetUrl)}" style="color:#5b5cff;">${esc(resetUrl)}</a></p>
      <p style="margin:0;font-size:12.5px;line-height:1.6;color:#6b718a;">If you didn&rsquo;t request a password reset, you can safely ignore this email — your password will remain unchanged.</p>
    </div>
    <div style="padding:16px 28px;background:#f8f9fc;border-top:1px solid #eceef6;font-size:12px;color:#6b718a;line-height:1.6;">
      <strong style="color:#141624;">${esc(site.name)}</strong> · ${esc(site.legalName)}<br />
      Phone: ${esc(site.bookingPhone)} · Email: ${esc(site.secondaryEmail)} · ${esc(site.websiteDisplay)}
    </div>
  </div>
</body>
</html>`;

  await transporter.sendMail({
    from: cfg.from,
    to,
    replyTo: site.secondaryEmail,
    subject: `Reset your password — ${site.name}`,
    text: [
      `Reset your ${site.name} password`,
      '',
      'We received a request to reset the password for your account.',
      'Open the link below to set a new password:',
      resetUrl,
      '',
      'If you did not request this, you can safely ignore this email.',
    ].join('\n'),
    html,
  });

  return true;
}
