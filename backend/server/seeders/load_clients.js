import fs from "fs";
import path from "path";
import csv from "csv-parser";
import { pool } from "../connection.js";

export const loadClientsToDatabase = function () {
  const csvPath = path.resolve("backend/server/data/01-clients.csv");

  // Verificar si el archivo existe
  if (!fs.existsSync(csvPath)) {
    return Promise.reject(new Error("CSV file not found"));
  }

  const customers = [];
  return new Promise((resolve, reject) => {
    fs.createReadStream(csvPath)
      .pipe(
        csv({
          mapHeaders: ({ header }) => header.replace("\ufeff", "").trim(),
        })
      )
      .on("data", (row) => {
        // Validación básica de datos
        if (!row.identification || !row.full_name) {
          console.warn("Invalid customer data, skipping row:", row);
          return;
        }

        customers.push([
          row.identification || null,
          row.full_name || null,
          row.house_address || null,
          row.phone || null,
          row.email || null,
        ]);
      })
      .on("end", async () => {
        if (customers.length === 0) {
          console.warn("No customer data found in CSV file");
          return resolve();
        }

        try {
          const sql = `
            INSERT INTO customers 
            (identification_number, customer_name, address, phone, email) 
            VALUES ?`;

          const [result] = await pool.query(sql, [customers]);
          console.log(
            `✅ ${result.affectedRows} customers inserted successfully`
          );
          resolve();
        } catch (error) {
          console.error("❌ Error inserting customers:", error.message);
          reject(error);
        }
      })
      .on("error", (err) => {
        console.error("❌ Error reading customers CSV:", err.message);
        reject(err);
      });
  });
};
