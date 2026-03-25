import { findOrCreateUser, validateLoginPayload } from "../../lib/db";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  const { username, email, phoneNumber } = req.body || {};
  const validationError = validateLoginPayload({ username, email, phoneNumber });

  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  try {
    const user = await findOrCreateUser({ username, email, phoneNumber });

    return res.status(200).json({
      message: "Login successful.",
      user
    });
  } catch (error) {
    return res.status(500).json({
      error: "Unable to connect to PostgreSQL. Make sure POSTGRES_URL is configured correctly.",
      details: error.message
    });
  }
}
