import { loadPlatformsToDataBase } from "./load_platforms.js";
import { loadClientsToDatabase } from "./load_clients.js";
import { loadInvoicesToDataBase } from "./load_invoices.js";
import { loadTransactionsToDataBase } from "./load_transacciones.js";

(async () => {
  try {
    console.log("Loading initial data to DataBase...");

    await loadPlatformsToDataBase();
    await loadClientsToDatabase();
    await loadInvoicesToDataBase();
    await loadTransactionsToDataBase();

    console.log("All data was loaded successfully 🗳️");
  } catch (error) {
    console.error("An Error Occurred ⚠️:", error.message);
  } finally {
    process.exit();
  }
})();
