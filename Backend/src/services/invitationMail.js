import nodemailer from 'nodemailer';

export function invitationEmailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD && process.env.SMTP_FROM && process.env.APP_URL);
}
export async function sendPasswordInvitation(email, token) {
  if (!invitationEmailConfigured()) throw new Error('Outgoing email is not configured.');
  const origin = new URL(process.env.APP_URL);
  if (process.env.NODE_ENV === 'production' && origin.protocol !== 'https:') throw new Error('APP_URL must use HTTPS.');
  const link = new URL('/set-password', origin);
  link.hash = 'token=' + token;
  const port = Number(process.env.SMTP_PORT || 465);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST, port, secure: port === 465, requireTLS: port !== 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
    disableFileAccess: true, disableUrlAccess: true,
  });
  const result = await transport.sendMail({ from: process.env.SMTP_FROM, to: email, subject: 'Set up your halsan Academy account password',
    text: `You have been invited to halsan Academy.\n\nChoose your password using this private link:\n${link.href}\n\nThis link expires in 24 hours and can be used once. If you did not expect this invitation, contact halsan Academy support.` });
  if (!result.accepted?.length) throw new Error('The invitation was not accepted by the email provider.');
}
