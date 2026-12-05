import { sendEmail } from "./email.service.js";
import { templates } from "../templates/orderEmails.js";

export const notifyOrderStatus = async (order, status) => {
  try {
    const buildTemplate = templates[status];
    if (!buildTemplate) return; // email only for milestone statuses

    if (!order.user?.email) return;

    const { subject, html } = buildTemplate(order);

     await sleep(5000);
    await sendEmail({ to: order.user.email, subject, html });
    console.log(`Email sent: order ${order.id} (${status}) -> ${order.user.email}`);
  } catch (err) {
    console.error(`Notification failed for order ${order.id} (${status}):`, err.message);
  }
};