// import { client, sender } from "./mailtrap";
// import { generateVerificationEmailHtml } from "./htmlEmail";

// export const sendVerificationEmail = async (
//   email: string,
//   username: string,
//   otp: string
// ) => {
//   try {
//     await client.send({
//       from: sender,
//       to: [{ email }],
//       subject: "Verify your Chat System account",
//       html: generateVerificationEmailHtml(username, otp),
//       category: "Email verification",
//     });
//   } catch (error) {
//     console.error("Mailtrap error:", error);
//     throw new Error("Failed to send verification email");
//   }
// };

import { transporter, sender } from "./mailtrap";
import { generateVerificationEmailHtml } from "./htmlEmail";

export const sendVerificationEmail = async (email: string, username: string, otp: string) => {
    try {
        await transporter.sendMail({
            from: `"${sender.name}" <${sender.email}>`,
            to: email,
            subject: "Verify your email",
            html: generateVerificationEmailHtml(username, otp),
        });
    } catch (error) {
        console.log(error);
        throw new Error("Failed to send verification email");
    }
};