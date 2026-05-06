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

// Ensure required environment variables are set for SMTP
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
        // Use this option if your SMTP server uses self-signed certificates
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

// Function to send leave request created email
const sendLeaveRequestCreatedEmail = async (to: string, username: string) => {
    const mailOptions = {
        from: smtpFrom, // Sender address from environment variable
        to,
        subject: 'Leave Request Protocol Initiated', // Subject line
        text: `Hey ${username},\n\nYour leave request has been successfully submitted and is currently in a pending state. You will be notified once the status of your leave request is updated.\n\nThank You.`, // Plain text body
        html: `
          <!DOCTYPE html>
          <html lang="en">
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>Leave Request Protocol</title>
              <style>
                body { margin: 0; padding: 0; background-color: #0a0a0a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #ffffff; }
                .container { max-width: 600px; margin: 40px auto; background-color: #111111; border: 1px solid #222222; border-radius: 24px; overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.4); }
                .header { padding: 40px; background: linear-gradient(135deg, #1a1a1a 0%, #0a0a0a 100%); text-align: center; border-bottom: 1px solid #222222; }
                .header h1 { margin: 0; font-size: 20px; font-weight: 900; letter-spacing: -0.02em; color: #ffffff; text-transform: uppercase; }
                .header span { font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.5em; color: #3b82f6; display: block; margin-bottom: 8px; }
                .content { padding: 48px; }
                .content h2 { font-size: 28px; font-weight: 900; letter-spacing: -0.03em; margin-bottom: 16px; color: #ffffff; }
                .content p { font-size: 15px; line-height: 1.6; color: #a1a1aa; margin-bottom: 24px; }
                .status-badge { display: inline-block; background-color: rgba(59, 130, 246, 0.1); border: 1px solid rgba(59, 130, 246, 0.2); border-radius: 99px; padding: 6px 16px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.1em; color: #3b82f6; margin-bottom: 24px; }
                .footer { padding: 32px; text-align: center; font-size: 11px; color: #404040; border-top: 1px solid #222222; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                   <span>Operational Protocol</span>
                   <h1>HPrime EMS</h1>
                 </div>
                <div class="content">
                  <div class="status-badge">Protocol: PENDING</div>
                  <h2>Request Submitted.</h2>
                  <p>Hello ${username}, this communication confirms that your leave request protocol has been successfully initiated and synchronized with the central HR registry.</p>
                  <p>The request is currently awaiting administrative oversight. You will receive an automated dispatch once a decision has been committed to the registry.</p>
                </div>
                <div class="footer">
                  &copy; ${new Date().getFullYear()} Psitech Consultancy Services Pvt Ltd.<br/>
                  Automated Resource Management | Protocol v2.4.0
                </div>
              </div>
            </body>
          </html>
        `,
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log('Leave request created email sent successfully');
    } catch (error: unknown) {
        if (error instanceof Error) {
            console.error('Error sending leave request created email:', error.message);
            throw new Error(`Error sending email: ${error.message}`);
        } else {
            console.error('Error sending leave request created email:', error);
            throw new Error('Error sending email: Unknown error occurred');
        }
    }
};

export default sendLeaveRequestCreatedEmail; // Default export
