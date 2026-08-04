/* ==========================================================================
   GASSP ENTERPRISE PORTAL - FIELD SOCIAL RESEARCH FORM CONTROLLER
   Manages dropdown cascading, death date toggle, and add/edit/delete/clear actions
   ========================================================================= */

document.addEventListener("gassp:page:research", () => {
    ResearchController.init();
});

document.addEventListener("gassp:language:change", () => {
    if (typeof ResearchController !== "undefined" && ResearchController.form) {
        const currentType = ResearchController.researchType.value;
        const currentGov = ResearchController.governorate.value;
        const currentDist = ResearchController.district.value;
        const currentPay = ResearchController.paymentAuthority.value;
        const currentBranch = ResearchController.governorateBranch.value;

        ResearchController.populateDropdowns();

        ResearchController.researchType.value = currentType;
        ResearchController.governorate.value = currentGov;
        ResearchController.handleGovernorateChange();
        ResearchController.district.value = currentDist;
        ResearchController.paymentAuthority.value = currentPay;
        ResearchController.governorateBranch.value = currentBranch;
    }
});

const ResearchController = {
    init() {
        this.cacheDOM();
        this.populateDropdowns();
        this.bindEvents();
        this.resetForm();
    },

    cacheDOM() {
        this.form = document.getElementById("researchForm");
        
        // Form Fields
        this.retireeName = document.getElementById("researchRetireeName");
        this.employerName = document.getElementById("researchEmployerName");
        this.insuranceNumber = document.getElementById("researchInsuranceNumber");
        this.researchType = document.getElementById("researchType");
        this.deceasedMotherName = document.getElementById("researchMotherName");
        this.paymentAuthority = document.getElementById("researchPaymentAuthority");
        this.governorateBranch = document.getElementById("researchGovBranch");
        this.linkingNumber = document.getElementById("researchLinkingNumber");
        this.category = document.getElementById("researchCategory");
        this.dob = document.getElementById("researchDob");
        this.dod = document.getElementById("researchDod");
        this.governorate = document.getElementById("researchGov");
        this.district = document.getElementById("researchDistrict");
        this.streetHouse = document.getElementById("researchStreet");

        // Action Buttons
        this.btnAdd = document.getElementById("researchBtnAdd");
        this.btnEdit = document.getElementById("researchBtnEdit");
        this.btnDelete = document.getElementById("researchBtnDelete");
        this.btnClear = document.getElementById("researchBtnClear");
        
        // Search Lookup Group for Editing
        this.btnLookup = document.getElementById("researchBtnLookup");
    },

    populateDropdowns() {
        // 1. Populate Research Types
        if (this.researchType) {
            this.researchType.innerHTML = `<option value="">-- ${t("field-research-type")} --</option>`;
            RESEARCH_TYPES.forEach(type => {
                const opt = document.createElement("option");
                opt.value = type;
                opt.textContent = t(type);
                this.researchType.appendChild(opt);
            });
        }

        // 2. Populate Governorates
        if (this.governorate && this.governorate.tagName === "SELECT") {
            this.governorate.innerHTML = `<option value="">-- ${t("field-gov")} --</option>`;
            Object.keys(GOVERNORATES).forEach(gov => {
                const opt = document.createElement("option");
                opt.value = gov;
                opt.textContent = t(gov);
                this.governorate.appendChild(opt);
            });
        }

        // 3. Populate Payment Authorities
        if (this.paymentAuthority && this.paymentAuthority.tagName === "SELECT") {
            this.paymentAuthority.innerHTML = `<option value="">-- ${t("field-payment-auth")} --</option>`;
            PAYMENT_AUTHORITIES.forEach(pa => {
                const opt = document.createElement("option");
                opt.value = pa;
                opt.textContent = t(pa);
                this.paymentAuthority.appendChild(opt);
            });
        }

        // 4. Populate Governorate Branches
        if (this.governorateBranch && this.governorateBranch.tagName === "SELECT") {
            this.governorateBranch.innerHTML = `<option value="">-- ${t("field-gov-branch")} --</option>`;
            GOVERNORATE_BRANCHES.forEach(br => {
                const opt = document.createElement("option");
                opt.value = br;
                opt.textContent = t(br);
                this.governorateBranch.appendChild(opt);
            });
        }
    },

    bindEvents() {
        // Governorate -> District cascading
        if (this.governorate) {
            this.governorate.addEventListener("change", () => this.handleGovernorateChange());
        }

        // Research Type Change -> Toggle Date of Death requirement/visibility
        if (this.researchType) {
            this.researchType.addEventListener("change", () => this.handleResearchTypeChange());
        }

        // Action Buttons
        if (this.btnAdd) this.btnAdd.addEventListener("click", (e) => this.handleAdd(e));
        if (this.btnEdit) this.btnEdit.addEventListener("click", (e) => this.handleEdit(e));
        if (this.btnDelete) this.btnDelete.addEventListener("click", (e) => this.handleDelete(e));
        if (this.btnClear) this.btnClear.addEventListener("click", (e) => {
            e.preventDefault();
            this.resetForm();
            App.showToast("Form Cleared", "The research form inputs have been reset.", "info");
        });

        // Lookup Retiree by Insurance Number (Enables easy Editing/Deletion flow)
        if (this.btnLookup) {
            this.btnLookup.addEventListener("click", (e) => {
                e.preventDefault();
                this.lookupRetiree();
            });
        }
    },

    handleGovernorateChange() {
        if (this.district && this.district.tagName === "SELECT") {
            const selectedGov = this.governorate.value;
            this.district.innerHTML = `<option value="">-- ${t("field-district")} --</option>`;
            if (selectedGov && GOVERNORATES[selectedGov]) {
                GOVERNORATES[selectedGov].forEach(dist => {
                    const opt = document.createElement("option");
                    opt.value = dist;
                    opt.textContent = t(dist);
                    this.district.appendChild(opt);
                });
                this.district.disabled = false;
            } else {
                this.district.disabled = true;
            }
        }
    },

    handleResearchTypeChange() {
        const type = this.researchType.value;
        const dodGroup = this.dod.closest(".form-group");
        
        // Show/Highlight Date of Death for Deceased research types
        if (type === "متقاعد متوفي" || type === "أسقاط معاش" || type === "تقسيم معاش") {
            dodGroup.style.display = "flex";
            this.dod.required = true;
            this.dod.closest(".form-group").querySelector(".form-label").classList.add("required");
        } else {
            this.dod.required = false;
            this.dod.closest(".form-group").querySelector(".form-label").classList.remove("required");
            // If they had a value but changed research type, we can keep it or hide it
            if (!this.dod.value) {
                dodGroup.style.display = "none";
            } else {
                dodGroup.style.display = "flex";
            }
        }
    },

    validateForm() {
        let isValid = true;
        const fields = [
            this.retireeName, this.employerName, this.insuranceNumber, 
            this.researchType, this.deceasedMotherName, this.paymentAuthority, 
            this.governorateBranch, this.linkingNumber, this.category, 
            this.dob, this.governorate, this.district, this.streetHouse
        ];

        // Reset all error states
        fields.forEach(field => {
            if (field) {
                const group = field.closest(".form-group");
                if (group) group.classList.remove("has-error");
            }
        });

        // Basic Required Validations
        fields.forEach(field => {
            if (field && !field.value.trim()) {
                this.setError(field, "This field is required.");
                isValid = false;
            }
        });

        // Check if Date of Death is required based on type
        const type = this.researchType.value;
        if ((type === "متقاعد متوفي" || type === "أسقاط معاش") && !this.dod.value) {
            this.setError(this.dod, "Date of Death is required for this research type.");
            isValid = false;
        }

        // Validate Insurance Number (Format: 9 digits)
        if (this.insuranceNumber.value && !/^\d{9}$/.test(this.insuranceNumber.value.trim())) {
            this.setError(this.insuranceNumber, "Insurance Number must be exactly 9 digits.");
            isValid = false;
        }

        // Validate Linking Number (Format: 8 digits)
        if (this.linkingNumber.value && !/^\d{8}$/.test(this.linkingNumber.value.trim())) {
            this.setError(this.linkingNumber, "Linking Number must be exactly 8 digits.");
            isValid = false;
        }

        // Validate Retiree Name (Must look like an official fullname: at least 3 names)
        if (this.retireeName.value) {
            const parts = this.retireeName.value.trim().split(/\s+/);
            if (parts.length < 3) {
                this.setError(this.retireeName, "Retiree Name must include at least 3 names (First, Father, Grandfather/Family name).");
                isValid = false;
            }
        }

        return isValid;
    },

    setError(element, message) {
        if (!element) return;
        const group = element.closest(".form-group");
        if (group) {
            group.classList.add("has-error");
            const errDiv = group.querySelector(".error-message");
            if (errDiv) {
                errDiv.textContent = message;
            }
        }
    },

    lookupRetiree() {
        const insNo = this.insuranceNumber.value.trim();
        if (!insNo) {
            App.showToast("Lookup Error", "Please enter an Insurance Number to lookup.", "error");
            this.setError(this.insuranceNumber, "Enter an Insurance Number first.");
            return;
        }

        const retiree = DataStore.getRetireeByInsuranceNumber(insNo);
        if (retiree) {
            // Load values to fields
            this.retireeName.value = retiree.name;
            this.employerName.value = retiree.employerName;
            this.researchType.value = retiree.researchType;
            this.deceasedMotherName.value = retiree.deceasedMotherName;
            this.paymentAuthority.value = retiree.paymentAuthority;
            this.governorateBranch.value = retiree.governorateBranch;
            this.linkingNumber.value = retiree.linkingNumber;
            const catMap = { "Civilian": 1, "Military": 2, "Security Force": 3 };
            this.category.value = catMap[retiree.category] || retiree.category;
            this.dob.value = retiree.dob;
            this.dod.value = retiree.dod || "";
            this.governorate.value = retiree.addressGovernorate;
            
            // Trigger cascaded district list
            this.handleGovernorateChange();
            this.district.value = retiree.addressDistrict;
            this.streetHouse.value = retiree.addressStreetHouse;

            this.handleResearchTypeChange();
            
            App.showToast("Record Loaded", `Loaded profile for: ${retiree.name}`, "success");
            
            // Enable Edit/Delete, Disable Add temporarily to show current operation is editing
            this.btnAdd.disabled = true;
            this.btnEdit.disabled = false;
            this.btnDelete.disabled = false;
        } else {
            App.showToast("Not Found", `No retiree found with Insurance Number: ${insNo}`, "warning");
        }
    },

    handleAdd(e) {
        e.preventDefault();
        if (!this.validateForm()) {
            App.showToast("Validation Failed", "Please check form fields and correct errors.", "error");
            return;
        }

        const insNo = this.insuranceNumber.value.trim();
        const existing = DataStore.getRetireeByInsuranceNumber(insNo);
        if (existing) {
            App.showToast("Duplicate Record", `A retiree with Insurance Number ${insNo} already exists.`, "error");
            this.setError(this.insuranceNumber, "This insurance number is already registered.");
            return;
        }

        const retiree = {
            insuranceNumber: insNo,
            name: this.retireeName.value.trim(),
            employerName: this.employerName.value.trim(),
            researchType: this.researchType.value,
            deceasedMotherName: this.deceasedMotherName.value.trim(),
            paymentAuthority: this.paymentAuthority.value,
            governorateBranch: this.governorateBranch.value,
            linkingNumber: this.linkingNumber.value.trim(),
            category: this.category.value === "1" ? "Civilian" : (this.category.value === "2" ? "Military" : (this.category.value === "3" ? "Security Force" : this.category.value)),
            dob: this.dob.value,
            dod: this.dod.value || null,
            addressGovernorate: this.governorate.value,
            addressDistrict: this.district.value,
            addressStreetHouse: this.streetHouse.value.trim(),
            status: this.dod.value ? "Deceased" : "Eligible"
        };

        DataStore.addRetiree(retiree);
        App.showToast("Success", "Field research record added successfully.", "success");
        this.resetForm();
    },

    handleEdit(e) {
        e.preventDefault();
        if (!this.validateForm()) {
            App.showToast("Validation Failed", "Please check form fields and correct errors.", "error");
            return;
        }

        const insNo = this.insuranceNumber.value.trim();
        
        const updatedData = {
            name: this.retireeName.value.trim(),
            employerName: this.employerName.value.trim(),
            researchType: this.researchType.value,
            deceasedMotherName: this.deceasedMotherName.value.trim(),
            paymentAuthority: this.paymentAuthority.value,
            governorateBranch: this.governorateBranch.value,
            linkingNumber: this.linkingNumber.value.trim(),
            category: this.category.value === "1" ? "Civilian" : (this.category.value === "2" ? "Military" : (this.category.value === "3" ? "Security Force" : this.category.value)),
            dob: this.dob.value,
            dod: this.dod.value || null,
            addressGovernorate: this.governorate.value,
            addressDistrict: this.district.value,
            addressStreetHouse: this.streetHouse.value.trim(),
            status: this.dod.value ? "Deceased" : "Eligible"
        };

        const success = DataStore.updateRetiree(insNo, updatedData);
        if (success) {
            App.showToast("Record Updated", `Successfully modified details for ${updatedData.name}`, "success");
            this.resetForm();
        } else {
            App.showToast("Error", "Could not complete update. Check insurance identifier.", "error");
        }
    },

    handleDelete(e) {
        e.preventDefault();
        const insNo = this.insuranceNumber.value.trim();
        if (!insNo) {
            App.showToast("Error", "Please input an Insurance Number to perform delete.", "error");
            return;
        }

        if (confirm(`Are you sure you want to permanently delete the retiree record (Ins. No: ${insNo})? All associated beneficiaries will be unlinked.`)) {
            const success = DataStore.deleteRetiree(insNo);
            if (success) {
                App.showToast("Deleted", `Record ${insNo} has been removed.`, "success");
                this.resetForm();
            } else {
                App.showToast("Error", "Record not found.", "error");
            }
        }
    },

    resetForm() {
        if (this.form) this.form.reset();
        
        // Toggle action availability
        if (this.btnAdd) this.btnAdd.disabled = false;
        if (this.btnEdit) this.btnEdit.disabled = true;
        if (this.btnDelete) this.btnDelete.disabled = true;

        if (this.district && this.district.tagName === "SELECT") {
            this.district.innerHTML = `<option value="">-- Select District --</option>`;
            this.district.disabled = true;
        }

        // Hide death date group
        if (this.dod) {
            const dodGroup = this.dod.closest(".form-group");
            if (dodGroup) dodGroup.style.display = "none";
        }

        // Remove error displays
        const groups = document.querySelectorAll("#researchForm .form-group");
        groups.forEach(g => g.classList.remove("has-error"));
    }
};
