/* ==========================================================================
   DATA FORMATTING HELPERS
   Reusable formatting and status mapping operations
   ========================================================================== */

window.Formatters = {
    /**
     * Format raw YYYY-MM-DD date into localized Arabic date text
     * @param {String} dateString 
     * @param {String} locale 'ar' or 'en'
     * @returns {String}
     */
    formatDate(dateString, locale = "ar") {
        if (!dateString) return locale === "ar" ? "غير محدد" : "N/A";
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return dateString;

        return date.toLocaleDateString(locale === "ar" ? "ar-YE" : "en-US", {
            year: "numeric",
            month: "long",
            day: "numeric"
        });
    },

    /**
     * Map numeric category codes to standard strings (1: Heirs, 2: Living)
     * @param {String|Number} code 
     * @returns {String}
     */
    mapCategoryCodeToString(code) {
        const strCode = String(code).trim();
        if (strCode === "1") return "Heirs";
        if (strCode === "2") return "Living";
        return code; // Fallback
    },

    /**
     * Map category strings back to numeric codes for inputs
     * @param {String} label 
     * @returns {Number}
     */
    mapCategoryStringToCode(label) {
        if (label === "Heirs" || label === "Civilian") return 1;
        if (label === "Living" || label === "Military" || label === "Security Force") return 2;
        return label;
    },

    /**
     * Map status strings to custom status badge theme CSS classes
     * @param {String} status 
     * @returns {String}
     */
    getStatusBadgeClass(status) {
        switch (status) {
            case "Eligible":
            case "نشط":
            case "مستحق الأهلية":
                return "badge-eligible";
            case "Suspended":
            case "موقف مؤقتاً":
            case "موقوف مؤقتاً":
                return "badge-not-eligible";
            case "Deceased":
            case "متوفى":
                return "badge-neutral";
            case "Pending":
            case "قيد المراجعة":
            default:
                return "badge-pending";
        }
    }
};
