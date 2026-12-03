const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const shortId = (id) => id.slice(0, 8);

const itemsTable = (order) => {
  const rows = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:6px 0">${escapeHtml(item.product?.name || "Item")}</td>
        <td style="padding:6px 0;text-align:center">x${item.quantity}</td>
        <td style="padding:6px 0;text-align:right">₹${(Number(item.unitPrice) * item.quantity).toFixed(2)}</td>
      </tr>`
    )
    .join("");

  return `
    <table style="width:100%;border-collapse:collapse;margin:12px 0">
      ${rows}
      <tr>
        <td colspan="2" style="padding-top:10px;border-top:1px solid #ddd"><b>Total</b></td>
        <td style="padding-top:10px;border-top:1px solid #ddd;text-align:right"><b>₹${Number(order.totalAmount).toFixed(2)}</b></td>
      </tr>
    </table>`;
};

const layout = (title, body) => `
  <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:20px;color:#222">
    <h2 style="margin-top:0">${title}</h2>
    ${body}
    <p style="color:#888;font-size:12px;margin-top:24px">This is an automated message from FoodExpress.</p>
  </div>`;

export const templates = {
  PAYMENT_CONFIRMED: (order) => ({
    subject: `Order #${shortId(order.id)} confirmed`,
    html: layout(
      "Your order is confirmed 🎉",
      `<p>Hi ${escapeHtml(order.user.name)}, we received your payment and your order is being prepared.</p>
       ${itemsTable(order)}`
    ),
  }),

  DELIVERED: (order) => ({
    subject: `Order #${shortId(order.id)} delivered`,
    html: layout(
      "Your order has been delivered ✅",
      `<p>Hi ${escapeHtml(order.user.name)}, your order has been delivered. Enjoy!</p>
       ${itemsTable(order)}`
    ),
  }),

  FAILED: (order) => ({
    subject: `Payment failed for order #${shortId(order.id)}`,
    html: layout(
      "Payment failed",
      `<p>Hi ${escapeHtml(order.user.name)}, we could not process your payment, so this order was not placed. No amount was charged. You can try placing the order again.</p>`
    ),
  }),
};