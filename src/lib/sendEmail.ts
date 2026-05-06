// lib/sendEmail.ts

import nodemailer from 'nodemailer';
import * as dotenv from 'dotenv';
dotenv.config();

// Function to safely get an environment variable
const getEnvVar = (name: string): string => {
  const value = process.env[name];
  if (value === undefined) {
    throw new Error(`Environment variable ${name} is not set`);
  }
  return value;
};

// Ensure required environment variables are set
const smtpHost = getEnvVar('SMTP_HOST');
const smtpPort = parseInt(getEnvVar('SMTP_PORT'), 10);
const smtpSecure = getEnvVar('SMTP_SECURE') === 'true';
const smtpUser = getEnvVar('SMTP_USER');
const smtpPass = getEnvVar('SMTP_PASS');
const smtpFrom = getEnvVar('SMTP_FROM');

// Create a transporter object using the custom SMTP server
const transporter = nodemailer.createTransport({
  host: smtpHost,
  port: smtpPort,
  secure: smtpSecure, // true for 465, false for other ports
  auth: {
    user: smtpUser,
    pass: smtpPass,
  },
  tls: {
    // This is optional. Use it if your SMTP server uses self-signed certificates.
    rejectUnauthorized: false,
  },
});

// Verify the transporter configuration (optional but recommended)
transporter.verify((error, success) => {
  if (error) {
    console.error('Error with SMTP configuration:', error);
  } else {
    console.log('SMTP configuration is correct. Ready to send emails.');
  }
});

// Function to send email with a professional HTML template
export const sendEmail = async (to: string, username: string, password: string) => {
  const mailOptions = {
    from: smtpFrom, // Sender address from environment variable
    to,
    subject: 'Welcome to Our System',
    // Fallback plain text message
    text: `Hello ${username},

Welcome to our system! Your account has been created successfully.

Username: ${username}
Temporary Password: ${password}

Please log in here https://ems.psitechconsultancy.com and change your password.

Thank you!`,
    // HTML version of the email with an enhanced login button
    html: `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Identity Registry Synchronization</title>
          <style>
            body { margin: 0; padding: 0; background-color: #0a0a0a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #ffffff; }
            .container { max-width: 600px; margin: 40px auto; background-color: #111111; border: 1px solid #222222; border-radius: 24px; overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.4); }
            .header { padding: 40px; background: linear-gradient(135deg, #1a1a1a 0%, #0a0a0a 100%); text-align: center; border-bottom: 1px solid #222222; }
            .header h1 { margin: 0; font-size: 20px; font-weight: 900; letter-spacing: -0.02em; color: #ffffff; text-transform: uppercase; }
            .header span { font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.5em; color: #3b82f6; display: block; margin-bottom: 8px; }
            .content { padding: 48px; }
            .content h2 { font-size: 28px; font-weight: 900; letter-spacing: -0.03em; margin-bottom: 16px; }
            .content p { font-size: 15px; line-height: 1.6; color: #a1a1aa; margin-bottom: 24px; }
            .credential-card { background-color: #171717; border: 1px solid #262626; border-radius: 16px; padding: 24px; margin-bottom: 32px; }
            .credential-item { display: flex; justify-content: space-between; margin-bottom: 12px; }
            .credential-item:last-child { margin-bottom: 0; }
            .label { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.1em; color: #525252; }
            .value { font-size: 13px; font-weight: 700; font-family: 'Fira Code', monospace; color: #e5e5e5; }
            .btn { display: inline-block; background-color: #ffffff; color: #000000; padding: 16px 32px; border-radius: 12px; font-size: 13px; font-weight: 900; text-decoration: none; text-transform: uppercase; letter-spacing: 0.1em; transition: all 0.2s ease; }
            .footer { padding: 32px; text-align: center; font-size: 11px; color: #404040; border-top: 1px solid #222222; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <span>Secure Personnel Registry</span>
              <h1>HPrime EMS</h1>
            </div>
            <div class="content">
              <h2>Registry Synchronized.</h2>
              <p>Welcome to the central intelligence hub. Your personnel identity artifacts have been successfully archived in our secure registry. Please use the credentials below to authorize your initial access.</p>
              
              <div class="credential-card">
                <div class="credential-item">
                  <span class="label">Personnel ID</span>
                  <span class="value">${username}</span>
                </div>
                <div class="credential-item">
                  <span class="label">Access Key</span>
                  <span class="value">${password}</span>
                </div>
              </div>

              <div style="text-align: center;">
                <a href="https://ems.psitechconsultancy.com" class="btn">Authorize Identity</a>
              </div>
              
              <p style="margin-top: 32px; font-size: 12px;">Note: This is a single-use synchronization artifact. You will be required to define a custom security protocol (password) upon initial authorization.</p>
            </div>
            <div class="footer">
              &copy; ${new Date().getFullYear()} Psitech Consultancy Services Pvt Ltd.<br/>
              Automated Identity Dispatch System | Protocol v2.4.0
            </div>
          </div>
        </body>
      </html>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log('Email sent successfully');
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error('Error sending email:', error.message);
      throw new Error(`Error sending email: ${error.message}`);
    } else {
      console.error('Error sending email:', error);
      throw new Error('Error sending email: Unknown error occurred');
    }
  }
};

export default sendEmail;
