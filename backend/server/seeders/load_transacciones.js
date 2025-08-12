import fs from "fs";
import path from "path";
import csv from "csv-parser";
import { pool } from "../connection.js";

export const loadTransactionsToDataBase = function () {
  const route = path.resolve("backend/server/data/02-transacciones.csv");
  const transactions = [];

  return new Promise((resolve, reject) => {
    if (!fs.existsSync(route)) {
      reject(new Error(`CSV file not found at: ${route}`));
      return;
    }

    fs.createReadStream(route)
      .pipe(
        csv({
          mapHeaders: ({ header }) => header.replace("\ufeff", "").trim(), // Remove BOM and trim whitespace
        })
      )
      .on("data", (row) => {
        // Check for required fields in the transaction row (using English column names)
        const requiredFields = [
          "transaction_id",
          "transaction_datetime",
          "transaction_amount",
          "invoice_number",
          "transaction_status",
        ];

        // Validate all required fields are present and valid
        const missingFields = requiredFields.filter(
          (field) =>
            row[field] === undefined || row[field] === null || row[field] === ""
        );

        if (missingFields.length > 0) {
          console.warn(
            `Transaction row ignored due to missing required fields: ${missingFields.join(
              ", "
            )}. Row content:`,
            row
          );
          return;
        }

        // Prepare transaction data with proper defaults
        transactions.push([
          row["transaction_id"], // transaction_code
          new Date(row["transaction_datetime"]), // transaction_datetime
          parseFloat(row["transaction_amount"]), // transaction_amount
          parseFloat(row["transaction_amount"]), // amount_paid (using same as transaction amount)
          row["invoice_number"], // invoice_number (changed from invoice_id)
          row["platform_id"] || null, // platform_id (directly from CSV)
          row["transaction_status"], // status_name
          1, // type_id (1 for 'Invoice Payment')
          row["client_id"], // client_id
        ]);
      })
      .on("end", async () => {
        let connection;
        try {
          if (transactions.length === 0) {
            console.warn("No valid transactions found to insert.");
            resolve();
            return;
          }

          connection = await pool.getConnection();
          await connection.beginTransaction();

          // Get status IDs (required field)
          const [statuses] = await connection.query(
            "SELECT status_id, status_name FROM transaction_statuses"
          );
          const statusMap = {};
          statuses.forEach((s) => (statusMap[s.status_name] = s.status_id));

          // Map transaction data with IDs
          const mappedTransactions = transactions.map((t) => [
            t[0], // transaction_id
            t[1], // transaction_datetime
            t[2], // transaction_amount
            t[3], // amount_paid
            t[4], // invoice_number
            t[5], // platform_id (already in correct format)
            statusMap[t[6]] || 1, // transaction_status
            t[7], // type_id
            t[8], // client_id
          ]);

          // Verify referenced invoices exist
          const invoiceNumbers = [
            ...new Set(mappedTransactions.map((t) => t[4])),
          ];
          const [existingInvoices] = await connection.query(
            "SELECT invoice_number FROM invoices WHERE invoice_number IN (?)",
            [invoiceNumbers]
          );

          const existingNumbers = existingInvoices.map(
            (inv) => inv.invoice_number
          );
          const missingInvoices = invoiceNumbers.filter(
            (num) => !existingNumbers.includes(num)
          );

          if (missingInvoices.length > 0) {
            throw new Error(
              `The following invoice numbers do not exist: ${missingInvoices.join(
                ", "
              )}`
            );
          }

          // Insert transactions
          const sql = `
            INSERT INTO transactions (
              transaction_id,
              transaction_datetime,
              transaction_amount,
              amount_paid,
              invoice_number,
              platform_id,
              transaction_status,
              type_id,
              client_id
            ) VALUES ?
          `;

          const [result] = await connection.query(sql, [mappedTransactions]);
          await connection.commit();

          console.log(
            `✅ ${result.affectedRows} transactions inserted successfully.`
          );
          resolve();
        } catch (error) {
          if (connection) await connection.rollback();
          console.error("❌ Error inserting transactions:", error.message);
          reject(error);
        } finally {
          if (connection) connection.release();
        }
      })
      .on("error", (err) => {
        console.error("❌ Error reading transactions CSV:", err.message);
        reject(err);
      });
  });
};
