/* ==========================================================================
   VALIDATION HELPERS
   Reusable data validation functions for retirees and beneficiaries
   ========================================================================== */

window.Validators = {
    /**
     * Checks if a name is valid (at least 3 words separated by spaces)
     * @param {String} name 
     * @returns {Boolean}
     */
    isValidFullName(name) {
        if (!name) return false;
        const trimmed = name.trim();
        const parts = trimmed.split(/\s+/);
        return parts.length >= 3 && parts.every(part => part.length >= 2);
    },

    /**
     * Checks if an insurance number matches the 9-digit criteria
     * @param {String} insuranceNumber 
     * @returns {Boolean}
     */
    isValidInsuranceNumber(insuranceNumber) {
        if (!insuranceNumber) return false;
        return /^\d{9}$/.test(insuranceNumber.trim());
    },

    /**
     * Checks if a linking number matches the 8-digit criteria
     * @param {String} linkingNumber 
     * @returns {Boolean}
     */
    isValidLinkingNumber(linkingNumber) {
        if (!linkingNumber) return false;
        return /^\d{8}$/.test(linkingNumber.trim());
    },

    /**
     * Validates date of birth (must be in the past)
     * @param {String} dateString YYYY-MM-DD
     * @returns {Boolean}
     */
    isValidDOB(dateString) {
        if (!dateString) return false;
        const dob = new Date(dateString);
        const today = new Date();
        return dob < today;
    },

    /**
     * Validates relationship date of death (must be after date of birth)
     * @param {String} dobString 
     * @param {String} dodString 
     * @returns {Boolean}
     */
    isValidDOD(dobString, dodString) {
        if (!dodString) return true; // Optional field
        if (!dobString) return false;
        const dob = new Date(dobString);
        const dod = new Date(dodString);
        const today = new Date();
        return dod >= dob && dod <= today;
    }
};
