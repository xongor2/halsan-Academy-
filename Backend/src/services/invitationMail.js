import nodemailer from 'nodemailer';

export function invitationEmailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD && process.env.SMTP_FROM && process.env.APP_URL);
}
export async function sendPasswordInvitation(email, token) {
  await sendAccountEmail(email, token, '/set-password', process.env.SMTP_FROM,
    'Set up your Halsan Academy account password', link => ({
      text: `You have been invited to halsan Academy.\n\nChoose your password using this private link:\n${link}\n\nThis link expires in 24 hours and can be used once. If you did not expect this invitation, contact halsan Academy support.`,
    }));
}

export async function sendSignupVerification(email, token, name) {
  const greeting = `Welcome to Halsan Academy, ${name}!`;
  const message = 'Verify your email address to activate your account and go straight to your student dashboard.';
  const expiry = 'This link expires in 24 hours and can be used once. If you didn’t sign up for Halsan Academy, you can ignore this email.';
  await sendAccountEmail(email, token, '/verify-email', 'Halsan Academy <info@halsanacademy.com>',
    'Verify your Halsan Academy email address', link => ({
      text: `${greeting}\n\n${message}\n\nVerify email & open dashboard: ${link}\n\n${expiry}\n\nHalsan Academy`,
      html: `<h1>${escapeHtml(greeting)}</h1><p>${message}</p><p><a href="${escapeHtml(link)}">Verify email &amp; open dashboard</a></p><p>${expiry}</p><p>Halsan Academy</p>`,
    }));
}

function escapeHtml(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

export async function sendRoleChangeNotice({ email, name, previousRole, role }) {
  const greeting = `Hi ${name},`;
  const access = role.toLowerCase() === 'student'
    ? 'The next time you sign in, you’ll have access to your student dashboard.'
    : 'The next time you sign in, you’ll have access to the admin dashboard and the pages assigned to your new role.';
  const support = 'If you weren’t expecting this change, reply to this email to contact our support team.';
  await sendAccountEmail(email, null, '/login', 'Halsan Academy <info@halsanacademy.com>',
    'Your Halsan Academy role has changed', link => ({
      text: `${greeting}\n\nYour role on Halsan Academy has changed from ${previousRole} to ${role}. ${access}\n\nSign in to Halsan Academy: ${link}\n\n${support}\n\nHalsan Academy`,
      html: `<p>${escapeHtml(greeting)}</p><p>Your role on Halsan Academy has changed from <strong>${escapeHtml(previousRole)}</strong> to <strong>${escapeHtml(role)}</strong>. ${access}</p><p><a href="${escapeHtml(link)}">Sign in to Halsan Academy</a></p><p>${support}</p><p>Halsan Academy</p>`,
    }));
}

async function sendAccountEmail(email, token, path, from, subject, content) {
  if (!invitationEmailConfigured()) throw new Error('Outgoing email is not configured.');
  const origin = new URL(process.env.APP_URL);
  if (process.env.NODE_ENV === 'production' && origin.protocol !== 'https:') throw new Error('APP_URL must use HTTPS.');
  const link = new URL(path, origin);
  if (token) link.hash = 'token=' + token;
  const port = Number(process.env.SMTP_PORT || 465);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST, port, secure: port === 465, requireTLS: port !== 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
    disableFileAccess: true, disableUrlAccess: true,
  });
  const result = await transport.sendMail({ from, to: email, subject, ...content(link.href) });
  if (!result.accepted?.length) throw new Error('The email was not accepted by the email provider.');
}
