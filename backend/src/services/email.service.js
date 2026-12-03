import nodemailer from "nodemailer";

let mailtrapTransport = null;

const getMailtrapTransport = () => {
  if (!mailtrapTransport) {
    mailtrapTransport = nodemailer.createTransport({
      host: process.env.MAILTRAP_HOST,
      port: Number(process.env.MAILTRAP_PORT || 2525),
      auth: {
        user: process.env.MAILTRAP_USER,
        pass: process.env.MAILTRAP_PASS,
      },
    });
  }
  return mailtrapTransport;
};

const getSender = () => ({
  name: process.env.EMAIL_FROM_NAME || "FoodExpress",
  email: process.env.EMAIL_FROM || "no-reply@example.com",
});

const sendViaMailtrap = async ({ to, subject, html }) => {
  const sender = getSender();
  await getMailtrapTransport().sendMail({
    from: `"${sender.name}" <${sender.email}>`,
    to,
    subject,
    html,
  });
};


const sendViaBrevo = async ({ to, subject, html }) => {
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "api-key": process.env.BREVO_API_KEY,
    },
    body: JSON.stringify({
      sender: getSender(),
      to: [{ email: to }],
      subject,
      htmlContent: html,
    }),
    signal: AbortSignal.timeout(10000), 
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Brevo ${res.status}: ${body}`);
  }
};

export const sendEmail = async ({ to, subject, html }) => {
  const provider = process.env.EMAIL_PROVIDER || "console";

  if (provider === "brevo") return sendViaBrevo({ to, subject, html });
  if (provider === "mailtrap") return sendViaMailtrap({ to, subject, html });

  console.log(`[EMAIL:console] to=${to} subject="${subject}"`);
};