import { Pool } from "pg";

const seedUsers = [
  ["Aarav Sharma", "9876543210", "aarav.sharma@example.com", "12 MG Road, Bengaluru"],
  ["Diya Patel", "9123456780", "diya.patel@example.com", "44 SG Highway, Ahmedabad"],
  ["Vivaan Reddy", "9988776655", "vivaan.reddy@example.com", "8 Jubilee Hills, Hyderabad"],
  ["Anaya Singh", "9090909090", "anaya.singh@example.com", "19 Hazratganj, Lucknow"],
  ["Kabir Mehta", "9812345678", "kabir.mehta@example.com", "27 Marine Drive, Mumbai"],
  ["Isha Nair", "9345678901", "isha.nair@example.com", "5 Kowdiar, Thiruvananthapuram"],
  ["Arjun Verma", "9765432109", "arjun.verma@example.com", "73 Civil Lines, Jaipur"],
  ["Meera Iyer", "9654321098", "meera.iyer@example.com", "14 Adyar, Chennai"],
  ["Reyansh Gupta", "9543210987", "reyansh.gupta@example.com", "29 Rajouri Garden, Delhi"],
  ["Sara Khan", "9432109876", "sara.khan@example.com", "61 Park Street, Kolkata"]
];

let pool;

function getConnectionString() {
  return process.env.POSTGRES_URL || process.env.DATABASE_URL || "";
}

function shouldUseSsl(connectionString) {
  return !/127\.0\.0\.1|localhost/.test(connectionString);
}

function isPlaceholderConnectionString(connectionString) {
  return /USER|PASSWORD|HOST|DATABASE/.test(connectionString);
}

export function getServerConnection() {
  if (!pool) {
    const connectionString = getConnectionString();

    if (!connectionString) {
      throw new Error(
        "POSTGRES_URL is missing. Add your Vercel Postgres or PostgreSQL connection string."
      );
    }

    if (isPlaceholderConnectionString(connectionString)) {
      throw new Error(
        "POSTGRES_URL still has placeholder values. Replace USER, PASSWORD, HOST, and DATABASE with a real PostgreSQL connection string."
      );
    }

    pool = new Pool({
      connectionString,
      ssl: shouldUseSsl(connectionString) ? { rejectUnauthorized: false } : false
    });
  }

  return pool;
}

export async function ensureDatabaseSetup() {
  const db = getServerConnection();

  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      "phoneNumber" VARCHAR(20) NOT NULL UNIQUE,
      email VARCHAR(160) NOT NULL UNIQUE,
      address VARCHAR(255) NOT NULL,
      "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const countResult = await db.query("SELECT COUNT(*)::int AS count FROM users");
  if (countResult.rows[0].count === 0) {
    const valuePlaceholders = seedUsers
      .map((_, index) => {
        const baseIndex = index * 4;
        return `($${baseIndex + 1}, $${baseIndex + 2}, $${baseIndex + 3}, $${baseIndex + 4})`;
      })
      .join(", ");

    await db.query(
      `INSERT INTO users (name, "phoneNumber", email, address) VALUES ${valuePlaceholders}`,
      seedUsers.flat()
    );
  }
}

export async function findOrCreateUser({ username, email, phoneNumber }) {
  await ensureDatabaseSetup();
  const db = getServerConnection();
  const normalizedName = username.trim();
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedPhone = phoneNumber.trim();

  const existingResult = await db.query(
    `SELECT id, name, "phoneNumber", email, address
     FROM users
     WHERE email = $1 OR "phoneNumber" = $2
     LIMIT 1`,
    [normalizedEmail, normalizedPhone]
  );

  if (existingResult.rows.length) {
    const existingUser = existingResult.rows[0];

    const updatedResult = await db.query(
      `UPDATE users
       SET name = $1, email = $2, "phoneNumber" = $3
       WHERE id = $4
       RETURNING id, name, "phoneNumber", email, address`,
      [normalizedName, normalizedEmail, normalizedPhone, existingUser.id]
    );

    return updatedResult.rows[0];
  }

  const insertedResult = await db.query(
    `INSERT INTO users (name, "phoneNumber", email, address)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, "phoneNumber", email, address`,
    [normalizedName, normalizedPhone, normalizedEmail, "Address not provided"]
  );

  return insertedResult.rows[0];
}

export function validateLoginPayload({ username, email, phoneNumber }) {
  const nameRegex = /^[A-Za-z][A-Za-z\s]{1,118}[A-Za-z]$/;
  const phoneRegex = /^[0-9]{10}$/;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!nameRegex.test(username || "")) {
    return "Enter a valid username using letters and spaces only.";
  }

  if (!emailRegex.test(email || "")) {
    return "Enter a valid email address.";
  }

  if (!phoneRegex.test(phoneNumber || "")) {
    return "Enter a valid 10-digit phone number.";
  }

  return null;
}
