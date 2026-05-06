// src/lib/sendDeleteEmail.ts

import nodemailer from 'nodemailer';
import * as dotenv from 'dotenv';
dotenv.config();

// Helper to ensure environment variables are set
const getEnvVar = (name: string): string => {
  const value = process.env[name];
  if (value === undefined) {
    throw new Error(`Environment variable ${name} is not set`);
  }
  return value;
};

// Load SMTP configuration from env
const smtpHost = getEnvVar('SMTP_HOST');
const smtpPort = parseInt(getEnvVar('SMTP_PORT'), 10);
const smtpSecure = getEnvVar('SMTP_SECURE') === 'true';
const smtpUser = getEnvVar('SMTP_USER');
const smtpPass = getEnvVar('SMTP_PASS');
const smtpFrom = getEnvVar('SMTP_FROM');

// Create transporter
const transporter = nodemailer.createTransport({
  host: smtpHost,
  port: smtpPort,
  secure: smtpSecure, // true for 465, false for other ports
  auth: {
    user: smtpUser,
    pass: smtpPass,
  },
  tls: {
    rejectUnauthorized: false,
  },
});

// Verify SMTP connection
transporter.verify((error, success) => {
  if (error) {
    console.error('Error with SMTP configuration:', error);
  } else {
    console.log('SMTP configuration is correct. Ready to send delete emails.');
  }
});

/**
 * Send an account-deletion notification email.
 *
 * @param to      Recipient email address
 * @param username Deleted user's username
 */
export const sendDeleteEmail = async (to: string, username: string) => {
  const mailOptions = {
    from: smtpFrom,
    to,
    subject: 'Your Account Has Been Deleted',
    text: `Hello ${username},

Your account has been permanently deleted from Psitech Consultancy Services Pvt Ltd.

If you believe this was done in error or have any questions, please contact support.

Thank you.`,
    html: `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Identity De-synchronization</title>
          <style>
            body { margin: 0; padding: 0; background-color: #0a0a0a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #ffffff; }
            .container { max-width: 600px; margin: 40px auto; background-color: #111111; border: 1px solid #222222; border-radius: 24px; overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.4); }
            .header { padding: 40px; background: linear-gradient(135deg, #1a1a1a 0%, #0a0a0a 100%); text-align: center; border-bottom: 1px solid #222222; }
            .header h1 { margin: 0; font-size: 20px; font-weight: 900; letter-spacing: -0.02em; color: #ffffff; text-transform: uppercase; }
            .header span { font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.5em; color: #ef4444; display: block; margin-bottom: 8px; }
            .content { padding: 48px; }
            .content h2 { font-size: 28px; font-weight: 900; letter-spacing: -0.03em; margin-bottom: 16px; color: #ffffff; }
            .content p { font-size: 15px; line-height: 1.6; color: #a1a1aa; margin-bottom: 24px; }
            .alert-box { background-color: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.2); border-radius: 16px; padding: 24px; margin-bottom: 32px; color: #ef4444; font-size: 13px; font-weight: 600; }
            .footer { padding: 32px; text-align: center; font-size: 11px; color: #404040; border-top: 1px solid #222222; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <span>Security Protocol Execution</span>
              <h1>HPrime EMS</h1>
            </div>
            <div class="content">
              <h2>Identity Purged.</h2>
              <p>Hello ${username}, this communication serves as formal notification that your personnel identity artifacts have been permanently de-synchronized and purged from the central EMS registry.</p>
              
              <div class="alert-box">
                CRITICAL: All system access privileges have been revoked. Associated digital assets and operational dossiers have been archived or destroyed according to standard security protocols.
              </div>

              <p>If you believe this identity purge was executed in error or requires manual intervention, please contact the administrative oversight department immediately.</p>
            </div>
            <div class="footer">
              &copy; ${new Date().getFullYear()} Psitech Consultancy Services Pvt Ltd.<br/>
              Automated Identity Dispatch System | Exit Protocol v2.4.0
            </div>
          </div>
        </body>
      </html>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log('Account-deletion email sent successfully to', to);
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error('Error sending delete email:', error.message);
      throw new Error(`Error sending delete email: ${error.message}`);
    } else {
      console.error('Error sending delete email:', error);
      throw new Error('Error sending delete email: Unknown error occurred');
    }
  }
};

export default sendDeleteEmail;
