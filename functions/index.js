const functions = require('firebase-functions');
const admin = require('firebase-admin');
const { Resend } = require('resend');

// Initialize Firebase Admin
admin.initializeApp();

// Initialize Resend with your API key
const resend = new Resend(functions.config().resend.key);

// Cloud function to send verification email
exports.sendVerificationEmail = functions.https.onCall(async (data, context) => {
  // Validate input
  if (!data.email || !data.code) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'Email and code are required'
    );
  }

  //  Add authentication check
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'User must be authenticated'
    );
  }
  try {
    const { email, code } = data;
    
    // Email content
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Verify Your Email - Expense Tracker</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
              line-height: 1.6;
              color: #333;
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
            }
            .container {
              background-color: #f9fafb;
              border-radius: 12px;
              padding: 40px;
              border: 1px solid #e5e7eb;
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
            }
            .logo {
              font-size: 32px;
              font-weight: bold;
              color: #7c3aed;
              margin-bottom: 10px;
            }
            .title {
              font-size: 24px;
              font-weight: bold;
              color: #111827;
              margin-bottom: 10px;
            }
            .subtitle {
              color: #6b7280;
              margin-bottom: 30px;
            }
            .code-container {
              background-color: #ffffff;
              border-radius: 12px;
              padding: 30px;
              text-align: center;
              margin: 30px 0;
              border: 1px solid #e5e7eb;
            }
            .code {
              font-size: 48px;
              font-weight: bold;
              letter-spacing: 10px;
              color: #7c3aed;
              margin: 20px 0;
            }
            .instructions {
              background-color: #fef3c7;
              border-radius: 8px;
              padding: 20px;
              margin: 20px 0;
              border-left: 4px solid #f59e0b;
            }
            .note {
              font-size: 14px;
              color: #6b7280;
              margin-top: 20px;
              text-align: center;
            }
            .footer {
              text-align: center;
              margin-top: 40px;
              padding-top: 20px;
              border-top: 1px solid #e5e7eb;
              color: #9ca3af;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">Expense Tracker</div>
              <h1 class="title">Verify Your Email</h1>
              <p class="subtitle">Enter this code to complete your registration</p>
            </div>
            
            <div class="code-container">
              <p>Your verification code is:</p>
              <div class="code">${code}</div>
              <p>This code will expire in 10 minutes.</p>
            </div>
            
            <div class="instructions">
              <strong>📋 Instructions:</strong>
              <ol>
                <li>Return to the Expense Tracker app</li>
                <li>Enter the 6-digit code above</li>
                <li>Click "Verify Email" to complete registration</li>
              </ol>
            </div>
            
            <p class="note">
              If you didn't request this code, please ignore this email.
            </p>
            
            <div class="footer">
              <p>© ${new Date().getFullYear()} Expense Tracker. All rights reserved.</p>
              <p>This is an automated message, please do not reply.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    // Send email using Resend
    const response = await resend.emails.send({
      from: 'Expense Tracker <imo.e.udoh@gmail.com>',
      to: [email],
      subject: 'Verify Your Email - Expense Tracker',
      html: htmlContent,
    });

    console.log('Email sent successfully:', response);
    return { success: true, messageId: response.data.id };
    
  } catch (error) {
    console.error('Error sending email:', error);
    throw new functions.https.HttpsError(
      'internal',
      'Failed to send verification email',
      error.message
    );
  }
});