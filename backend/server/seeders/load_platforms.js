import fs from "fs";
import path from "path";
import csv from "csv-parser";
import { pool } from "../connection.js"; // Corregido: "connection.js" en lugar de "conection.js"

export const loadPlatformsToDataBase = function () {
  // Usar la ruta correcta
  const route = path.resolve("backend/server/data/00-platforms.csv");
  const platforms = [];

  return new Promise((resolve, reject) => {
    // Verifica si el archivo existe antes de leerlo
    if (!fs.existsSync(route)) {
      reject(new Error(`Archivo CSV no encontrado en: ${route}`));
      return;
    }

    fs.createReadStream(route)
      .pipe(csv())
      .on("data", (row) => {
        if (row.platform_name) {
          platforms.push([row.platform_name]);
        } else {
          console.warn(
            "Fila de plataforma ignorada por falta de 'platform_name':",
            row
          );
        }
      })
      .on("end", async () => {
        try {
          if (platforms.length === 0) {
            console.warn("No hay plataformas válidas para insertar.");
            resolve();
            return;
          }
          const sql = "INSERT INTO platforms (platform_name) VALUES ?";
          const [result] = await pool.query(sql, [platforms]);
          console.log(`${result.affectedRows} platforms inserted ✅`);
          resolve();
        } catch (error) {
          console.error("Error inserting platforms:", error.message);
          reject(error);
        }
      })
      .on("error", (error) => {
        console.error("Error reading CSV:", error.message);
        reject(error);
      });
  });
};
