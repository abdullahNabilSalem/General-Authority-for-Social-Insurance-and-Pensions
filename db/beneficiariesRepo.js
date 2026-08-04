/* ==========================================================================
   BENEFICIARIES DATABASE REPOSITORY
   Encapsulates IndexedDB CRUD operations for the beneficiaries table
   ========================================================================== */

window.beneficiariesRepo = {
    async getStore(mode = "readonly") {
        const db = await window.DBConnection.open();
        const transaction = db.transaction("beneficiaries", mode);
        return transaction.objectStore("beneficiaries");
    },

    /**
     * Add a new beneficiary
     * @param {Object} beneficiary 
     * @returns {Promise<Number>} Key of the added record
     */
    async addBeneficiary(beneficiary) {
        const store = await this.getStore("readwrite");
        return new Promise((resolve, reject) => {
            const request = store.add(beneficiary);
            request.onsuccess = () => resolve(request.result);
            request.onerror = (e) => reject(e.target.error);
        });
    },

    /**
     * Update an existing beneficiary record
     * @param {Object} beneficiary 
     * @returns {Promise<Number>} Key of the updated record
     */
    async updateBeneficiary(beneficiary) {
        const store = await this.getStore("readwrite");
        return new Promise((resolve, reject) => {
            const request = store.put(beneficiary);
            request.onsuccess = () => resolve(request.result);
            request.onerror = (e) => reject(e.target.error);
        });
    },

    /**
     * Delete a beneficiary by their key ID
     * @param {Number} id 
     * @returns {Promise<void>}
     */
    async deleteBeneficiary(id) {
        const store = await this.getStore("readwrite");
        return new Promise((resolve, reject) => {
            const request = store.delete(Number(id));
            request.onsuccess = () => resolve();
            request.onerror = (e) => reject(e.target.error);
        });
    },

    /**
     * Get all beneficiaries linked to a specific retiree ID
     * @param {Number} retireeId 
     * @returns {Promise<Array>}
     */
    async getBeneficiariesByRetireeId(retireeId) {
        const store = await this.getStore("readonly");
        const index = store.index("retireeId");
        return new Promise((resolve, reject) => {
            const request = index.getAll(Number(retireeId));
            request.onsuccess = () => resolve(request.result);
            request.onerror = (e) => reject(e.target.error);
        });
    },

    /**
     * Delete all beneficiaries linked to a retiree ID (cascade delete)
     * @param {Number} retireeId 
     * @returns {Promise<void>}
     */
    async deleteBeneficiariesByRetireeId(retireeId) {
        const db = await window.DBConnection.open();
        const transaction = db.transaction("beneficiaries", "readwrite");
        const store = transaction.objectStore("beneficiaries");
        const index = store.index("retireeId");

        return new Promise((resolve, reject) => {
            const request = index.openCursor(Number(retireeId));
            request.onsuccess = (event) => {
                const cursor = event.target.result;
                if (cursor) {
                    cursor.delete();
                    cursor.continue();
                } else {
                    resolve();
                }
            };
            request.onerror = (e) => reject(e.target.error);
        });
    },

    /**
     * Get all beneficiaries in the database (for exporting backups)
     * @returns {Promise<Array>}
     */
    async getAllBeneficiaries() {
        const store = await this.getStore("readonly");
        return new Promise((resolve, reject) => {
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = (e) => reject(e.target.error);
        });
    }
};
