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
transporter.verify(function (error, success) {
  if (error) {
    console.error('Error with SMTP configuration:', error);
  } else {
    console.log('SMTP configuration is correct. Ready to send emails.');
  }
});

/**
 * Sends an OTP email.
 * @param to Recipient's email address.
 * @param subject Email subject.
 * @param text Email body.
 */
export async function sendotpEmail({
  to,
  subject,
  text,
}: {
  to: string;
  subject: string;
  text: string;
}) {
  const mailOptions = {
    from: smtpFrom, // Sender address from environment variable
    to,
    subject,
    text,
    html: `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Security Authorization Artifact</title>
          <style>
            body { margin: 0; padding: 0; background-color: #0a0a0a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #ffffff; }
            .container { max-width: 600px; margin: 40px auto; background-color: #111111; border: 1px solid #222222; border-radius: 24px; overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.4); }
            .header { padding: 40px; background: linear-gradient(135deg, #1a1a1a 0%, #0a0a0a 100%); text-align: center; border-bottom: 1px solid #222222; }
            .header h1 { margin: 0; font-size: 20px; font-weight: 900; letter-spacing: -0.02em; color: #ffffff; text-transform: uppercase; }
            .header span { font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.5em; color: #3b82f6; display: block; margin-bottom: 8px; }
            .content { padding: 48px; text-align: center; }
            .content h2 { font-size: 28px; font-weight: 900; letter-spacing: -0.03em; margin-bottom: 16px; color: #ffffff; }
            .content p { font-size: 15px; line-height: 1.6; color: #a1a1aa; margin-bottom: 32px; }
            .otp-box { background-color: #171717; border: 2px dashed #262626; border-radius: 16px; padding: 32px; margin-bottom: 32px; display: inline-block; min-width: 200px; }
            .otp-code { font-size: 48px; font-weight: 900; letter-spacing: 0.2em; color: #ffffff; font-family: 'Fira Code', monospace; }
            .footer { padding: 32px; text-align: center; font-size: 11px; color: #404040; border-top: 1px solid #222222; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <span>Security Protocol Activation</span>
              <h1>HPrime EMS</h1>
            </div>
            <div class="content">
              <h2>Authorization Required.</h2>
              <p>A secure authorization artifact has been requested for your personnel identity. Please use the following single-use protocol code to verify your access.</p>
              
              <div class="otp-box">
                <div class="otp-code">${text.match(/\d+/)?.[0] || text}</div>
              </div>

              <p style="font-size: 12px; margin-top: 0;">This artifact will expire shortly. If you did not initiate this request, please notify the security oversight department immediately.</p>
            </div>
            <div class="footer">
              &copy; ${new Date().getFullYear()} Psitech Consultancy Services Pvt Ltd.<br/>
              Automated Identity Dispatch System | Security v2.4.0
            </div>
          </div>
        </body>
      </html>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log('OTP email sent successfully');
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error('Error sending OTP email:', error.message);
      throw new Error(`Error sending OTP email: ${error.message}`);
    } else {
      console.error('Error sending OTP email:', error);
      throw new Error('Error sending OTP email: Unknown error occurred');
    }
  }
}

export default sendotpEmail; // Default export
