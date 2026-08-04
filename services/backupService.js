/* ==========================================================================
   BACKUP & PORTABILITY SERVICE (IMPORT / EXPORT)
   Manages JSON serialization, backups, validation schemas, and import merges
   ========================================================================== */

window.backupService = {
    SCHEMA_VERSION: 1,

    /**
     * Export the full database as a JSON file download
     */
    async exportBackup() {
        const retireesList = await window.retireesRepo.getAllRetirees();
        const beneficiariesList = await window.beneficiariesRepo.getAllBeneficiaries();

        const backupData = {
            metadata: {
                exportedAt: new Date().toISOString(),
                schemaVersion: this.SCHEMA_VERSION,
                totalRetirees: retireesList.length,
                totalBeneficiaries: beneficiariesList.length
            },
            retirees: retireesList,
            beneficiaries: beneficiariesList
        };

        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupData, null, 2));
        const downloadAnchor = document.createElement("a");
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", `gassp_pension_backup_${Date.now()}.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    },

    /**
     * Parse and import a JSON backup file
     * @param {Object} backupData The parsed JSON object
     * @param {String} mode "replace" or "merge"
     */
    async importBackup(backupData, mode = "merge") {
        // 1. Structure validation
        if (!backupData || typeof backupData !== "object") {
            throw new Error("Invalid file content. Must be a valid JSON object.");
        }
        if (!backupData.metadata || !Array.isArray(backupData.retirees) || !Array.isArray(backupData.beneficiaries)) {
            throw new Error("Invalid schema structure. Missing required database stores.");
        }

        const db = await window.DBConnection.open();

        // 2. Replace Option: Clear everything first
        if (mode === "replace") {
            const txRet = db.transaction("retirees", "readwrite");
            txRet.objectStore("retirees").clear();
            await new Promise((resolve) => txRet.oncomplete = resolve);

            const txBen = db.transaction("beneficiaries", "readwrite");
            txBen.objectStore("beneficiaries").clear();
            await new Promise((resolve) => txBen.oncomplete = resolve);
        }

        // 3. Import Retirees
        const retireeIdMap = new Map(); // Keep track of ID mapping in case of collisions or updates
        const retireesStore = await window.retireesRepo.getStore("readwrite");

        for (const ret of backupData.retirees) {
            const originalId = ret.id;
            delete ret.id; // Allow auto-increment to handle new key if needed, or explicitly overwrite

            // Check if insuranceNumber exists (duplicate prevention)
            const existing = await window.retireesRepo.getRetireeByInsuranceNumber(ret.insuranceNumber);
            if (existing) {
                if (mode === "merge") {
                    // Update existing
                    ret.id = existing.id;
                    await window.retireesRepo.updateRetiree(ret);
                    retireeIdMap.set(originalId, existing.id);
                    continue;
                } else {
                    // Overwrite/Replace (existing is already cleared so this won't happen, but safety fallback)
                    const newId = await window.retireesRepo.addRetiree(ret);
                    retireeIdMap.set(originalId, newId);
                    continue;
                }
            }

            const newId = await window.retireesRepo.addRetiree(ret);
            retireeIdMap.set(originalId, newId);
        }

        // 4. Import Beneficiaries
        const beneficiariesStore = await window.beneficiariesRepo.getStore("readwrite");

        for (const ben of backupData.beneficiaries) {
            delete ben.id; // Auto-increment key

            // Remap retireeId in case the retiree got a new primary key during duplicate prevention
            const mappedRetireeId = retireeIdMap.get(ben.retireeId);
            if (mappedRetireeId) {
                ben.retireeId = mappedRetireeId;
            } else if (mode === "merge") {
                // If the parent retiree doesn't exist, skip orphan beneficiary
                continue;
            }

            await window.beneficiariesRepo.addBeneficiary(ben);
        }

        return {
            importedRetirees: backupData.retirees.length,
            importedBeneficiaries: backupData.beneficiaries.length
        };
    }
};
