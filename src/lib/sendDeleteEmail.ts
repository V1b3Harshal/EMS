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
    from: smtpUser,
    to,
    subject: 'Your Account Has Been Deleted',
    text: `Hello ${username},

Your account has been permanently deleted from Psitech Consultancy Services Pvt Ltd.

If you believe this was done in error or have any questions, please contact support.

Thank you.`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8" />
          <title>Account Deleted</title>
        </head>
        <body style="font-family: Arial, sans-serif; margin: 0; padding: 0; background-color: #f6f6f6;">
          <table align="center" width="600" cellpadding="0" cellspacing="0" style="border-collapse: collapse; background-color: #ffffff;">
            <tr>
              <td align="center" style="padding: 20px; background-color: #2C3E50;">
                <h1 style="margin: 0; color: #ffffff; font-size: 24px;">
                  Psitech Consultancy Services Pvt Ltd.
                </h1>
              </td>
            </tr>
            <tr>
              <td style="padding: 20px;">
                <h2 style="color: #333333;">Hello ${username},</h2>
                <p style="color: #333333;">
                  We're writing to let you know that your account has been <strong>permanently deleted</strong> from our system.
                </p>
                <p style="color: #333333;">
                  If you believe this was a mistake or need assistance, please contact our support team.
                </p>
                <p style="color: #333333;">Thank you for your understanding.</p>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding: 20px; background-color: #f0f0f0; color: #777777; font-size: 12px;">
                &copy; ${new Date().getFullYear()} Psitech Consultancy Services Pvt Ltd. All rights reserved.
              </td>
            </tr>
          </table>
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
