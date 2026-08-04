/* ==========================================================================
   RETIREES DATABASE REPOSITORY
   Encapsulates IndexedDB CRUD operations for the retirees table
   ========================================================================== */

window.retireesRepo = {
    async getStore(mode = "readonly") {
        const db = await window.DBConnection.open();
        const transaction = db.transaction("retirees", mode);
        return transaction.objectStore("retirees");
    },

    /**
     * Add a new retiree to the database
     * @param {Object} retiree 
     * @returns {Promise<Number>} Key of the added record
     */
    async addRetiree(retiree) {
        const store = await this.getStore("readwrite");
        return new Promise((resolve, reject) => {
            const request = store.add(retiree);
            request.onsuccess = () => resolve(request.result);
            request.onerror = (e) => reject(e.target.error);
        });
    },

    /**
     * Update an existing retiree record
     * @param {Object} retiree 
     * @returns {Promise<Number>} Key of the updated record
     */
    async updateRetiree(retiree) {
        const store = await this.getStore("readwrite");
        return new Promise((resolve, reject) => {
            const request = store.put(retiree);
            request.onsuccess = () => resolve(request.result);
            request.onerror = (e) => reject(e.target.error);
        });
    },

    /**
     * Delete retiree by primary key ID (also deletes beneficiaries via service layer cascade)
     * @param {Number} id 
     * @returns {Promise<void>}
     */
    async deleteRetiree(id) {
        const store = await this.getStore("readwrite");
        return new Promise((resolve, reject) => {
            const request = store.delete(Number(id));
            request.onsuccess = () => resolve();
            request.onerror = (e) => reject(e.target.error);
        });
    },

    /**
     * Retrieve retiree by their numeric key ID
     * @param {Number} id 
     * @returns {Promise<Object|null>}
     */
    async getRetireeById(id) {
        const store = await this.getStore("readonly");
        return new Promise((resolve, reject) => {
            const request = store.get(Number(id));
            request.onsuccess = () => resolve(request.result || null);
            request.onerror = (e) => reject(e.target.error);
        });
    },

    /**
     * Retrieve retiree by Insurance Number index
     * @param {String} insuranceNumber 
     * @returns {Promise<Object|null>}
     */
    async getRetireeByInsuranceNumber(insuranceNumber) {
        const store = await this.getStore("readonly");
        const index = store.index("insuranceNumber");
        return new Promise((resolve, reject) => {
            const request = index.get(insuranceNumber);
            request.onsuccess = () => resolve(request.result || null);
            request.onerror = (e) => reject(e.target.error);
        });
    },

    /**
     * Get all retirees in the database
     * @returns {Promise<Array>}
     */
    async getAllRetirees() {
        const store = await this.getStore("readonly");
        return new Promise((resolve, reject) => {
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = (e) => reject(e.target.error);
        });
    }
};
