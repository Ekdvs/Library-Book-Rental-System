
import nodemailer from "nodemailer";
import { env } from "../config/env.js";

let transporterPromise;

function getTransporter() {
  if (!transporterPromise) {
    transporterPromise = (async () => {
      if (env.SMTP_HOST) {
        return nodemailer.createTransport({
          host: env.SMTP_HOST,
          port: env.SMTP_PORT,
          secure: env.SMTP_SECURE,
          auth: env.SMTP_USER
            ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
            : undefined,
        });
      }

      const account = await nodemailer.createTestAccount();

      console.log("No SMTP configured, using Ethereal test inbox");

      return nodemailer.createTransport({
        host: "smtp.ethereal.email",
        port: 587,
        secure: false,
        auth: {
          user: account.user,
          pass: account.pass,
        },
      });
    })();

    transporterPromise.catch(() => {
      transporterPromise = undefined;
    });
  }

  return transporterPromise;
}

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));

const money = (n) =>
  `Rs. ${Number(n).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const fmtDate = (d) =>
  new Date(d).toLocaleDateString("en-LK", {
    dateStyle: "long",
    timeZone: "Asia/Colombo",
  });

export async function sendRentalConfirmation({ user, order }) {
  const transporter = await getTransporter();

  const rows = order.items
    .map(
      (i) => `<tr>
        <td style="padding:8px;border:1px solid #ddd">${esc(i.title)}</td>
        <td style="padding:8px;border:1px solid #ddd">${esc(i.format)}</td>
        <td style="padding:8px;border:1px solid #ddd;text-align:center">${i.quantity}</td>
        <td style="padding:8px;border:1px solid #ddd;text-align:right">${money(i.feePerBook * i.quantity)}</td>
      </tr>`
    )
    .join("");

  const orderId = order.orderId;

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#333">
      <h2>Rental Confirmed 📚</h2>
      <p>Hi ${esc(user.name)}, your rental has been confirmed.</p>

      <div style="background:#f5f5f5;padding:15px;border-radius:8px">
        <p>
          <strong>Order ID:</strong> ${esc(orderId)}<br/>
          <strong>Rental Date:</strong> ${fmtDate(order.orderDate)}<br/>
          <strong>Due Date:</strong> ${fmtDate(order.dueDate)}
        </p>
      </div>

      <table style="border-collapse:collapse;width:100%;margin-top:15px">
        <thead>
          <tr style="background:#f3f3f3">
            <th style="padding:8px;border:1px solid #ddd;text-align:left">Title</th>
            <th style="padding:8px;border:1px solid #ddd;text-align:left">Format</th>
            <th style="padding:8px;border:1px solid #ddd">Qty</th>
            <th style="padding:8px;border:1px solid #ddd;text-align:right">Fee</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
        <tfoot>
          <tr>
            <td colspan="3" style="padding:8px;text-align:right">
              <strong>Total</strong>
            </td>
            <td style="padding:8px;text-align:right">
              <strong>${money(order.totalFee)}</strong>
            </td>
          </tr>
        </tfoot>
      </table>

      <p>Please return your books by the due date.</p>
      <p>Thank you for choosing our library!</p>
    </div>
  `;

  const text = [
    `Hi ${user.name}, your rental is confirmed.`,
    `Order ID: ${orderId}`,
    `Rental date: ${fmtDate(order.orderDate)}`,
    `Due date: ${fmtDate(order.dueDate)}`,
    "",
    ...order.items.map(
      (i) => `- ${i.title} (${i.format}) x${i.quantity}: ${money(i.feePerBook * i.quantity)}`
    ),
    "",
    `Total: ${money(order.totalFee)}`,
  ].join("\n");

  const info = await transporter.sendMail({
    from: env.EMAIL_FROM,
    to: user.email,
    subject: `Rental Confirmation: ${orderId}`,
    text,
    html,
  });

  return {
    previewUrl: nodemailer.getTestMessageUrl(info) || null,
  };
}
