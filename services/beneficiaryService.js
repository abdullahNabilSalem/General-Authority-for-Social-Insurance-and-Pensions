/* ==========================================================================
   BENEFICIARY BUSINESS LOGIC SERVICE
   Coordinates validations, relationships, and data store CRUD actions
   ========================================================================== */

window.beneficiaryService = {
    /**
     * Get beneficiaries linked to a specific retiree ID
     * @param {Number} retireeId 
     * @returns {Promise<Array>}
     */
    async getBeneficiariesForRetiree(retireeId) {
        if (!retireeId) return [];
        return await window.beneficiariesRepo.getBeneficiariesByRetireeId(retireeId);
    },

    /**
     * Validate and save a beneficiary link
     * @param {Object} beneficiary 
     * @returns {Promise<Number>} Key of the saved beneficiary
     */
    async saveBeneficiary(beneficiary) {
        // Validation
        if (!window.Validators.isValidFullName(beneficiary.fullName)) {
            throw new Error(t("err-invalid-name") || "Beneficiary Full Name must include at least 3 names.");
        }
        if (!window.Validators.isValidDOB(beneficiary.dob)) {
            throw new Error(t("err-invalid-dob") || "Date of Birth must be in the past.");
        }
        if (!beneficiary.retireeId) {
            throw new Error("Missing parent Retiree ID binding.");
        }

        // Gender rules (if Male, Divorce/Widowhood date is not applicable)
        if (beneficiary.gender === "Male" || beneficiary.gender === "ذكر") {
            beneficiary.divorceWidowhoodDate = "";
        }

        if (beneficiary.id) {
            await window.beneficiariesRepo.updateBeneficiary(beneficiary);
            return beneficiary.id;
        } else {
            return await window.beneficiariesRepo.addBeneficiary(beneficiary);
        }
    },

    /**
     * Safely delete a beneficiary by their primary key ID
     * @param {Number} id 
     */
    async removeBeneficiary(id) {
        await window.beneficiariesRepo.deleteBeneficiary(id);
    }
};
