import { ensureDatabaseSetup, getServerConnection } from "../../lib/db";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  const query = String(req.query.query || "").trim();

  try {
    await ensureDatabaseSetup();
    const db = getServerConnection();
    const searchValue = query ? `%${query}%` : "%";
    const result = await db.query(
      `SELECT id, name, "phoneNumber", email, address
       FROM users
       WHERE name ILIKE $1
       ORDER BY name ASC
       LIMIT 20`,
      [searchValue]
    );

    return res.status(200).json({ users: result.rows });
  } catch (error) {
    return res.status(500).json({
      error: "Unable to load users from PostgreSQL.",
      details: error.message
    });
  }
}
