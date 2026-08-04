/* ==========================================================================
   PENSION DATABASE CONFIGURATION (IndexedDB)
   Defines PensionDB database connection and schema initialization
   ========================================================================== */

const DB_NAME = "PensionDB";
const DB_VERSION = 2;

window.DBConnection = {
    db: null,

    open() {
        return new Promise((resolve, reject) => {
            if (this.db) {
                return resolve(this.db);
            }

            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onupgradeneeded = (event) => {
                const db = event.target.result;

                // 1. Retirees Store
                if (!db.objectStoreNames.contains("retirees")) {
                    const retireeStore = db.createObjectStore("retirees", { keyPath: "id", autoIncrement: true });
                    retireeStore.createIndex("insuranceNumber", "insuranceNumber", { unique: true });
                    retireeStore.createIndex("name", "name", { unique: false });
                    retireeStore.createIndex("linkingNumber", "linkingNumber", { unique: false });
                }

                // 2. Beneficiaries Store
                if (!db.objectStoreNames.contains("beneficiaries")) {
                    const beneficiaryStore = db.createObjectStore("beneficiaries", { keyPath: "id", autoIncrement: true });
                    beneficiaryStore.createIndex("retireeId", "retireeId", { unique: false });
                    beneficiaryStore.createIndex("name", "name", { unique: false });
                }

                // 3. Users Store
                if (!db.objectStoreNames.contains("users")) {
                    db.createObjectStore("users", { keyPath: "username" });
                }
            };

            request.onsuccess = (event) => {
                this.db = event.target.result;
                resolve(this.db);
            };

            request.onerror = (event) => {
                reject(event.target.error);
            };
        });
    }
};
