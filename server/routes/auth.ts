import { RequestHandler } from "express";
import nodemailer from "nodemailer";
import { pool } from "../db/mysql";

export const handleForgotPassword: RequestHandler = async (req, res) => {
  const { email, username } = req.body as { email?: string; username?: string };

  if (!email && !username) {
    return res.status(400).json({ error: "email or username required" });
  }

  // Create a reset token (for demo it's just a random string)
  const token = Math.random().toString(36).slice(2, 12);
  const resetUrl = `${process.env.APP_URL || "http://localhost:5173"}/reset-password?token=${token}`;

  // Try to store token in DB if pool is available
  try {
    if (pool) {
      // find user by username or email (here username column used)
      const conn = await pool.getConnection();
      try {
        let [rows] = await conn.query(
          "SELECT id, username FROM `User` WHERE username = ? LIMIT 1",
          [username || email],
        );
        let user: any = Array.isArray(rows) && (rows as any[])[0];
        if (!user) {
          // do not reveal existence — behave as if success
          console.log(
            "User not found for forgot password (username/email):",
            username || email,
          );
        } else {
          const expiresAt = new Date(Date.now() + 1000 * 60 * 60); // 1 hour
          await conn.query(
            "INSERT INTO `ResetToken` (`token`, `userId`, `expiresAt`) VALUES (?, ?, ?)",
            [token, user.id, expiresAt],
          );
          console.log("Stored reset token for userId", user.id);
        }
      } finally {
        conn.release();
      }
    }
  } catch (err) {
    console.error("DB error when storing reset token", err);
    // continue — we can still send email or simulate
  }

  // If SMTP is configured, try to send an email. Otherwise, return simulated response.
  const smtpHost = process.env.SMTP_HOST;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const fromAddress = process.env.SMTP_FROM || "no-reply@example.com";

  if (smtpHost && smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === "true",
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      const info = await transporter.sendMail({
        from: fromAddress,
        to: email,
        subject: "Restablecer contraseña",
        text: `Haz clic en el siguiente enlace para restablecer tu contraseña: ${resetUrl}`,
        html: `<p>Haz clic en el siguiente enlace para restablecer tu contraseña:</p><p><a href=\"${resetUrl}\">Restablecer contraseña</a></p>`,
      });

      console.log("Forgot password email sent:", info.messageId);
      return res.status(200).json({ ok: true, sent: true });
    } catch (err) {
      console.error("SMTP send error", err);
      return res.status(500).json({ ok: false, error: "Failed to send email" });
    }
  }

  // No SMTP configured — return simulated response with resetUrl for debugging
  console.log("Forgot password (simulated). Reset URL:", resetUrl);
  return res.status(200).json({ ok: true, simulated: true, resetUrl });
};
