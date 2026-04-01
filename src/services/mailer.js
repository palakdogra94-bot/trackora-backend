const nodemailer = require("nodemailer");
const logger = require("../config/logger");

const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST || "smtp.mailtrap.io",
  port: parseInt(process.env.MAIL_PORT || "2525"),
  auth: {
    user: process.env.MAIL_USER || "",
    pass: process.env.MAIL_PASS || "",
  },
});

/**
 * Send an email.
 * @param {string} to - Recipient email
 * @param {string} subject - Subject line
 * @param {string} html - HTML body
 */
const sendMail = async (to, subject, html) => {
  try {
    await transporter.sendMail({
      from: `"${process.env.MAIL_FROM_NAME || "trackOra"}" <${process.env.MAIL_FROM || "noreply@trackora.com"}>`,
      to,
      subject,
      html,
    });
  } catch (err) {
    logger.error("Mail send error:", err);
  }
};

/**
 * Low stock alert email — mirrors Laravel's LowStockMail.
 */
const lowStockMail = async (adminEmail, inventory) => {
  const html = `
    <h2>⚠️ Low Stock Alert — trackOra</h2>
    <p>The following inventory item has reached its minimum stock level:</p>
    <table style="border-collapse:collapse;width:100%">
      <tr><td style="padding:8px;border:1px solid #ddd"><strong>Product</strong></td><td style="padding:8px;border:1px solid #ddd">${inventory.product_name}</td></tr>
      <tr><td style="padding:8px;border:1px solid #ddd"><strong>SKU</strong></td><td style="padding:8px;border:1px solid #ddd">${inventory.sku || "N/A"}</td></tr>
      <tr><td style="padding:8px;border:1px solid #ddd"><strong>Current Stock</strong></td><td style="padding:8px;border:1px solid #ddd">${inventory.available_stock} ${inventory.unit}</td></tr>
      <tr><td style="padding:8px;border:1px solid #ddd"><strong>Minimum Level</strong></td><td style="padding:8px;border:1px solid #ddd">${inventory.minimum_stock_level} ${inventory.unit}</td></tr>
    </table>
    <p>Please restock this item as soon as possible.</p>
  `;
  await sendMail(
    adminEmail,
    `Low Stock Alert: ${inventory.product_name}`,
    html,
  );
};

module.exports = { sendMail, lowStockMail };
