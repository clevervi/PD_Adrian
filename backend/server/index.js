import express from "express";
import { pool } from "./connection.js";
import { loadClientsToDatabase } from "./load_clients.js";
import { loadTransactionsToDataBase } from "./load_transacciones.js";
import { loadInvoicesToDataBase } from "./load_invoices.js";
import { loadPlatformsToDataBase } from "./load_platforms.js"; // Opcional, si quieres exponerlo

const app = express();

app.use(express.json());

// Ruta principal
app.get("/", async (req, res) => {
  res.send("Sistema de Pagos Online");
});

// Ruta para cargar datos iniciales
app.get("/load-data", async (req, res) => {
  try {
    await loadPlatformsToDataBase(); // Opcional: si quieres cargar también las plataformas
    await loadClientsToDatabase();
    await loadInvoicesToDataBase();
    await loadTransactionsToDataBase();
    res.json({ message: "Datos cargados exitosamente" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Obtener todos los clientes
app.get("/customers", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM customers");
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Obtener transacciones
app.get("/transactions", async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT t.*, c.customer_name, i.invoice_number 
      FROM transactions t
      JOIN invoices i ON t.invoice_id = i.invoice_id
      JOIN customers c ON i.customer_id = c.identification_number
    `);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Iniciar servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
