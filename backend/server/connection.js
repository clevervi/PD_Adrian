import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

// Configuración del pool de conexiones
export const pool = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  database: process.env.DB_NAME || "payment_system",
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  connectionLimit: 10,
  waitForConnections: true,
  queueLimit: 0,
});

// Función para verificar la conexión
export async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log("✅ Connected to database successfully");
    connection.release();
    return true;
  } catch (error) {
    console.error("❌ Database connection failed:", error.message);
    return false;
  }
}
