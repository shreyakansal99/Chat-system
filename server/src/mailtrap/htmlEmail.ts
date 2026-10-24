export const generateVerificationEmailHtml = (
  username: string,
  otp: string
) => {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />

        <title>Verify your Chat System account</title>

        <style>
          body {
            font-family: Arial, sans-serif;
            background-color: #f4f4f4;
            margin: 0;
            padding: 20px;
          }

          .container {
            max-width: 600px;
            margin: 0 auto;
            background-color: #ffffff;
            border-radius: 10px;
            overflow: hidden;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
          }

          .header {
            padding: 30px 20px;
            text-align: center;
            background-color: #18181b;
            color: #ffffff;
          }

          .header h1 {
            margin: 0;
            font-size: 24px;
          }

          .content {
            padding: 35px 30px;
            color: #333333;
          }

          .content h2 {
            margin-top: 0;
            font-size: 20px;
          }

          .content p {
            font-size: 15px;
            line-height: 1.6;
          }

          .otp {
            margin: 30px 0;
            padding: 18px;
            text-align: center;
            font-size: 32px;
            font-weight: bold;
            letter-spacing: 8px;
            color: #18181b;
            background-color: #f4f4f5;
            border: 1px solid #e4e4e7;
            border-radius: 8px;
          }

          .expiry {
            color: #666666;
            font-size: 14px;
          }

          .warning {
            margin-top: 25px;
            padding: 15px;
            background-color: #fafafa;
            border-radius: 6px;
            color: #666666;
            font-size: 13px;
          }

          .footer {
            padding: 20px;
            text-align: center;
            color: #888888;
            font-size: 12px;
            background-color: #fafafa;
          }
        </style>
      </head>

      <body>
        <div class="container">

          <div class="header">
            <h1>Chat System</h1>
          </div>

          <div class="content">

            <h2>Verify your email address</h2>

            <p>
              Hello ${username},
            </p>

            <p>
              Thank you for creating your Chat System account.
              To complete your registration, please enter the
              verification code below in the Chat System app.
            </p>

            <div class="otp">
              ${otp}
            </div>

            <p class="expiry">
              This verification code will expire in 10 minutes.
            </p>

            <div class="warning">
              If you did not create a Chat System account, you can
              safely ignore this email. Never share this verification
              code with anyone.
            </div>

          </div>

          <div class="footer">
            © 2026 Chat System. All rights reserved.
          </div>

        </div>
      </body>
    </html>
  `;
};