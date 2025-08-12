import fs from "fs";
import path from "path";
import csv from "csv-parser";
import { pool } from "../connection.js";

export const loadInvoicesToDataBase = function () {
  const route = path.resolve("backend/server/data/invoices.csv");
  const invoices = [];

  return new Promise((resolve, reject) => {
    // Verificar si el archivo existe antes de leerlo
    if (!fs.existsSync(route)) {
      reject(new Error(`Archivo CSV no encontrado en: ${route}`));
      return;
    }

    fs.createReadStream(route)
      .pipe(csv())
      .on("data", (row) => {
        if (
          row.invoice_id &&
          row.customer_id &&
          row.invoice_number &&
          !isNaN(parseFloat(row.amount)) &&
          parseFloat(row.amount) >= 0 &&
          row.issue_date &&
          row.due_date &&
          row.status
        ) {
          invoices.push([
            row.invoice_id,
            row.customer_id,
            row.invoice_number,
            parseFloat(row.amount),
            row.issue_date,
            row.due_date,
            row.status,
          ]);
        } else {
          console.warn(
            "Fila de factura ignorada por campos faltantes o amount inválido:",
            row
          );
        }
      })
      .on("end", async () => {
        try {
          if (invoices.length === 0) {
            console.warn("No hay facturas válidas para insertar.");
            resolve();
            return;
          }
          const sql = `
            INSERT INTO invoices 
            (invoice_id, customer_id, invoice_number, amount, issue_date, due_date, status) 
            VALUES ?
          `;
          const [result] = await pool.query(sql, [invoices]);
          console.log(`${result.affectedRows} invoices inserted ✅`);
          resolve();
        } catch (error) {
          console.error("Error inserting invoices:", error.message);
          reject(error);
        }
      })
      .on("error", (error) => {
        console.error("Error reading CSV:", error.message);
        reject(error);
      });
  });
};