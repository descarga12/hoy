import mysql from "mysql2/promise";

const MYSQL_URL = process.env.MYSQL_URL || process.env.DATABASE_URL || "";

let pool: mysql.Pool | null = null;

if (MYSQL_URL) {
  pool = mysql.createPool(MYSQL_URL);
} else {
  console.warn("MYSQL_URL not set; MySQL pool not created");
}

export { pool };
