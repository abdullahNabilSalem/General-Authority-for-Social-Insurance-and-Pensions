/* ==========================================================================
   RETIREE BUSINESS LOGIC SERVICE
   Coordinates validations, duplicate checks, and data store CRUD actions
   ========================================================================== */

window.retireeService = {
    /**
     * Get a paginated and filtered list of retirees
     * @param {Object} options { searchQuery, category, addressGovernorate, status, page, itemsPerPage, sortBy, sortDir }
     * @returns {Promise<Object>} { data, total, totalPages, currentPage }
     */
    async getRetireesList({
        searchQuery = "",
        category = "",
        addressGovernorate = "",
        status = "",
        page = 1,
        itemsPerPage = 10,
        sortBy = "name",
        sortDir = "asc"
    }) {
        let list = await window.retireesRepo.getAllRetirees();

        // 1. Apply Filters
        if (searchQuery) {
            const q = searchQuery.toLowerCase().trim();
            list = list.filter(r => 
                r.name.toLowerCase().includes(q) ||
                r.insuranceNumber.includes(q) ||
                r.linkingNumber.includes(q)
            );
        }

        if (category) {
            list = list.filter(r => r.category === category);
        }

        if (addressGovernorate) {
            list = list.filter(r => r.addressGovernorate === addressGovernorate);
        }

        if (status) {
            list = list.filter(r => r.status === status);
        }

        // 2. Sort Records
        const dir = sortDir === "asc" ? 1 : -1;
        list.sort((a, b) => {
            const valA = String(a[sortBy] || "").toLowerCase();
            const valB = String(b[sortBy] || "").toLowerCase();
            return valA.localeCompare(valB) * dir;
        });

        // 3. Paginate
        const total = list.length;
        const totalPages = Math.ceil(total / itemsPerPage) || 1;
        const currentPage = Math.min(page, totalPages);
        const startIdx = (currentPage - 1) * itemsPerPage;
        const paginatedData = list.slice(startIdx, startIdx + itemsPerPage);

        return {
            data: paginatedData,
            total,
            totalPages,
            currentPage
        };
    },

    /**
     * Validate and save a new retiree
     * @param {Object} retireeData 
     * @returns {Promise<Number>} New record ID
     */
    async saveRetiree(retireeData) {
        // Validation
        if (!window.Validators.isValidFullName(retireeData.name)) {
            throw new Error(t("err-invalid-name") || "Retiree Name must include at least 3 names.");
        }
        if (!window.Validators.isValidInsuranceNumber(retireeData.insuranceNumber)) {
            throw new Error(t("err-invalid-ins") || "Insurance Code must be exactly 9 digits.");
        }
        if (!window.Validators.isValidLinkingNumber(retireeData.linkingNumber)) {
            throw new Error(t("err-invalid-link") || "Linking ID must be exactly 8 digits.");
        }
        if (!window.Validators.isValidDOB(retireeData.dob)) {
            throw new Error(t("err-invalid-dob") || "Date of Birth must be in the past.");
        }
        if (retireeData.dod && !window.Validators.isValidDOD(retireeData.dob, retireeData.dod)) {
            throw new Error(t("err-invalid-dod") || "Date of Death must be after Date of Birth.");
        }

        // Check duplicates for Insurance Number index
        const existing = await window.retireesRepo.getRetireeByInsuranceNumber(retireeData.insuranceNumber);
        if (existing && existing.id !== retireeData.id) {
            throw new Error(t("err-duplicate-ins") || "A retiree with this Insurance Code is already registered.");
        }

        // Map Category numerical values
        retireeData.category = window.Formatters.mapCategoryCodeToString(retireeData.category);

        if (retireeData.id) {
            await window.retireesRepo.updateRetiree(retireeData);
            return retireeData.id;
        } else {
            return await window.retireesRepo.addRetiree(retireeData);
        }
    },

    /**
     * Safely delete a retiree and all linked beneficiaries (cascade delete)
     * @param {Number} id 
     */
    async removeRetiree(id) {
        // 1. Cascade delete beneficiaries first
        await window.beneficiariesRepo.deleteBeneficiariesByRetireeId(id);
        // 2. Delete retiree
        await window.retireesRepo.deleteRetiree(id);
    }
};
