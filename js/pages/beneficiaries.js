/* ==========================================================================
   GASSP ENTERPRISE PORTAL - BENEFICIARIES MANAGEMENT CONTROLLER
   Manages search workspace, staging tables, checkbox disable logic, and global grid
   ========================================================================== */

document.addEventListener("gassp:page:beneficiaries", () => {
    BeneficiariesController.initWorkspace();
});

document.addEventListener("gassp:page:beneficiaries-list", () => {
    BeneficiariesController.initGlobalList();
});

document.addEventListener("gassp:language:change", () => {
    if (typeof BeneficiariesController !== "undefined") {
        if (BeneficiariesController.relationship) {
            const currentRel = BeneficiariesController.relationship.value;
            const currentMar = BeneficiariesController.maritalStatus.value;
            const currentHlt = BeneficiariesController.healthStatus.value;
            const currentEmp = BeneficiariesController.employmentStatus.value;

            BeneficiariesController.populateWorkspaceDropdowns();

            BeneficiariesController.relationship.value = currentRel;
            BeneficiariesController.maritalStatus.value = currentMar;
            BeneficiariesController.healthStatus.value = currentHlt;
            BeneficiariesController.employmentStatus.value = currentEmp;
        }

        if (BeneficiariesController.selectedRetireeInsNo) {
            BeneficiariesController.renderHeirsLists();
        }

        if (BeneficiariesController.globalTableBody) {
            BeneficiariesController.renderGlobalList();
        }
    }
});

const BeneficiariesController = {
    // ----------------------------------------------------------------------
    // 1. Retiree Workspace Logic (Page 3 workspace)
    // ----------------------------------------------------------------------
    initWorkspace() {
        this.cacheWorkspaceDOM();
        this.populateWorkspaceDropdowns();
        this.bindWorkspaceEvents();
        this.resetWorkspace();
    },

    cacheWorkspaceDOM() {
        // Retiree Lookup Section
        this.retireeSearchInput = document.getElementById("benefRetireeSearchInput");
        this.btnRetireeSearch = document.getElementById("benefBtnRetireeSearch");
        this.retireeProfileContainer = document.getElementById("benefRetireeProfileContainer");

        // Profile fields elements
        this.profileName = document.getElementById("profName");
        this.profileInsNo = document.getElementById("profInsNo");
        this.profileEmployer = document.getElementById("profEmployer");
        this.profileStatus = document.getElementById("profStatus");
        this.profileResearch = document.getElementById("profResearch");

        // Beneficiary Form Container (Enabled only when retiree is selected)
        this.formContainer = document.getElementById("addBeneficiaryFormContainer");
        this.form = document.getElementById("addBeneficiaryForm");

        // Form Fields
        this.fullName = document.getElementById("benefFullName");
        this.dob = document.getElementById("benefDob");
        this.divorceDate = document.getElementById("benefDivorceDate");
        this.chkMale = document.getElementById("benefMaleChk");
        this.relationship = document.getElementById("benefRelationship");
        this.maritalStatus = document.getElementById("benefMaritalStatus");
        this.healthStatus = document.getElementById("benefHealthStatus");
        this.employmentStatus = document.getElementById("benefEmploymentStatus");
        this.levelAttachment = document.getElementById("benefLevelAttachment");
        this.btnAddTemp = document.getElementById("benefBtnAddTemp");
        this.btnCommitAll = document.getElementById("benefBtnCommit");

        // Tables
        this.tempTableBody = document.getElementById("tempBenefTableBody");
        this.existingTableBody = document.getElementById("existingBenefTableBody");
    },

    populateWorkspaceDropdowns() {
        const relationships = ["Husband", "Wife", "Son", "Daughter", "Brother", "Sister", "Grandson", "Mother", "Father"];
        const marital = ["Single", "Married", "Widow", "Divorced", "Engaged"];
        const health = ["Healthy", "Unfit for Work by Medical Decision", "Down Syndrome", "Bedridden", "Deceased"];
        const employment = ["Employee", "Retired", "Housewife", "Military", "Unemployed", "Self-employed", "Student", "Minor", "Expatriate"];

        if (this.relationship) {
            this.relationship.innerHTML = `<option value="">-- ${t("field-relationship")} --</option>`;
            relationships.forEach(r => {
                const opt = document.createElement("option");
                opt.value = r; opt.textContent = t(r);
                this.relationship.appendChild(opt);
            });
        }
        if (this.maritalStatus) {
            this.maritalStatus.innerHTML = `<option value="">-- ${t("field-marital-status")} --</option>`;
            marital.forEach(m => {
                const opt = document.createElement("option");
                opt.value = m; opt.textContent = t(m);
                this.maritalStatus.appendChild(opt);
            });
        }
        if (this.healthStatus) {
            this.healthStatus.innerHTML = `<option value="">-- ${t("field-health-status")} --</option>`;
            health.forEach(h => {
                const opt = document.createElement("option");
                opt.value = h; opt.textContent = t(h);
                this.healthStatus.appendChild(opt);
            });
        }
        if (this.employmentStatus) {
            this.employmentStatus.innerHTML = `<option value="">-- ${t("field-employment-status")} --</option>`;
            employment.forEach(e => {
                const opt = document.createElement("option");
                opt.value = e; opt.textContent = t(e);
                this.employmentStatus.appendChild(opt);
            });
        }
    },

    bindWorkspaceEvents() {
        // Retiree Lookup Action
        if (this.btnRetireeSearch) {
            this.btnRetireeSearch.addEventListener("click", (e) => {
                e.preventDefault();
                this.handleRetireeLookup();
            });
        }
        if (this.retireeSearchInput) {
            this.retireeSearchInput.addEventListener("keydown", (e) => {
                if (e.key === "Enter") {
                    e.preventDefault();
                    this.handleRetireeLookup();
                }
            });
        }

        // Male Checkbox logic: Disables Divorce Date
        if (this.chkMale) {
            this.chkMale.addEventListener("change", () => this.handleGenderOrMaritalRules());
        }

        // Marital Status logic: Divorce Date enabled only for Widow / Divorced females
        if (this.maritalStatus) {
            this.maritalStatus.addEventListener("change", () => this.handleGenderOrMaritalRules());
        }

        // Add Temporary Beneficiary Action
        if (this.btnAddTemp) {
            this.btnAddTemp.addEventListener("click", (e) => {
                e.preventDefault();
                this.handleAddTemporary();
            });
        }

        // Save & Commit All Temporary Staged Beneficiaries
        if (this.btnCommitAll) {
            this.btnCommitAll.addEventListener("click", (e) => {
                e.preventDefault();
                this.handleCommitHeirs();
            });
        }
    },

    handleGenderOrMaritalRules() {
        const isMale = this.chkMale.checked;
        const marital = this.maritalStatus.value;
        const divGroup = this.divorceDate.closest(".form-group");

        if (isMale) {
            // Male Beneficiary - Divorce/Widowhood Date Not Applicable
            this.divorceDate.disabled = true;
            this.divorceDate.value = "";
            this.divorceDate.required = false;
            divGroup.querySelector(".form-label").classList.remove("required");
        } else {
            // Female: Requires divorce date ONLY if widow/divorced
            if (marital === "Widow" || marital === "Divorced") {
                this.divorceDate.disabled = false;
                this.divorceDate.required = true;
                divGroup.querySelector(".form-label").classList.add("required");
            } else {
                this.divorceDate.disabled = true;
                this.divorceDate.value = "";
                this.divorceDate.required = false;
                divGroup.querySelector(".form-label").classList.remove("required");
            }
        }
    },

    handleRetireeLookup() {
        const query = this.retireeSearchInput.value.trim();
        if (!query) {
            App.showToast("Lookup Error", "Please enter an insurance number to search.", "error");
            return;
        }

        const retiree = DataStore.getRetireeByInsuranceNumber(query) || DataStore.getRetireeByLinkingNumber(query);
        if (retiree) {
            this.loadRetireeWorkspace(retiree);
        } else {
            App.showToast("No Record Found", `No retiree matches code ${query}`, "warning");
            this.resetWorkspace();
        }
    },

    selectRetireeByInsNo(insNo) {
        if (this.retireeSearchInput) {
            this.retireeSearchInput.value = insNo;
            this.handleRetireeLookup();
        }
    },

    loadRetireeWorkspace(retiree) {
        this.selectedRetireeInsNo = retiree.insuranceNumber;

        // Populate Profile Card
        this.profileName.textContent = retiree.name;
        this.profileInsNo.textContent = retiree.insuranceNumber;
        this.profileEmployer.textContent = retiree.employerName;
        this.profileStatus.textContent = retiree.status;
        this.profileResearch.textContent = retiree.researchType;

        // Apply badges style to profile status
        const statusBadge = this.profileStatus;
        statusBadge.className = "profile-value badge " +
            (retiree.status === "Eligible" ? "badge-eligible" :
                retiree.status === "Deceased" ? "badge-neutral" :
                    retiree.status === "Suspended" ? "badge-not-eligible" : "badge-pending");

        // Make profile card & form workspace visible
        this.retireeProfileContainer.style.display = "block";
        this.formContainer.style.display = "block";

        // Hide empty state card
        const emptyState = document.getElementById("benefEmptyState");
        if (emptyState) emptyState.style.display = "none";

        // Refresh lists
        this.renderHeirsLists();

        App.showToast("Workspace Active", `Retiree workspace loaded for ${retiree.name}`, "success");
    },

    handleAddTemporary() {
        // Validation
        let isValid = true;
        const requiredFields = [this.fullName, this.dob, this.relationship, this.maritalStatus, this.healthStatus, this.employmentStatus];

        requiredFields.forEach(f => {
            const grp = f.closest(".form-group");
            if (grp) grp.classList.remove("has-error");

            if (!f.value) {
                if (grp) {
                    grp.classList.add("has-error");
                    const err = grp.querySelector(".error-message");
                    if (err) err.textContent = "This field is required.";
                }
                isValid = false;
            }
        });

        // Specific Divorce Date validation for widows/divorced females
        if (!this.chkMale.checked && (this.maritalStatus.value === "Widow" || this.maritalStatus.value === "Divorced")) {
            const grp = this.divorceDate.closest(".form-group");
            if (grp) grp.classList.remove("has-error");

            if (!this.divorceDate.value) {
                if (grp) {
                    grp.classList.add("has-error");
                    const err = grp.querySelector(".error-message");
                    if (err) err.textContent = "Divorce/Widowhood date is required.";
                }
                isValid = false;
            }
        }

        if (!isValid) {
            App.showToast("Validation Failed", "Check beneficiary form fields.", "error");
            return;
        }

        // Get eligibility option from radio selection
        const eligibilityValue = document.querySelector('input[name="benefEligibility"]:checked').value;

        // Assemble object
        const tempB = {
            fullName: this.fullName.value.trim(),
            dob: this.dob.value,
            divorceWidowhoodDate: this.divorceDate.value || "N/A (Male / Single)",
            relationship: this.relationship.value,
            maritalStatus: this.maritalStatus.value,
            healthStatus: this.healthStatus.value,
            employmentStatus: this.employmentStatus.value,
            levelAttachment: this.levelAttachment ? this.levelAttachment.value.trim() : "",
            eligibilityStatus: eligibilityValue
        };

        DataStore.addTemporaryBeneficiary(tempB);

        // Reset inputs but keep retiree loaded
        this.fullName.value = "";
        this.dob.value = "";
        this.divorceDate.value = "";
        this.chkMale.checked = false;
        this.relationship.value = "";
        this.maritalStatus.value = "";
        this.healthStatus.value = "";
        this.employmentStatus.value = "";
        if (this.levelAttachment) this.levelAttachment.value = "";
        document.getElementById("eligEligible").checked = true; // reset to eligible
        this.handleGenderOrMaritalRules();

        this.renderHeirsLists();
        App.showToast("Beneficiary Staged", "Family member added to the temporary table. Scroll down to review.", "info");
    },

    handleCommitHeirs() {
        const tempCount = DataStore.getTemporaryBeneficiaries().length;
        if (tempCount === 0) {
            App.showToast("Staging Empty", "No temporary beneficiaries staged to save.", "warning");
            return;
        }

        DataStore.commitTemporaryBeneficiaries(this.selectedRetireeInsNo);
        App.showToast("Saved", `Successfully linked ${tempCount} new heir(s) to Retiree ID: ${this.selectedRetireeInsNo}`, "success");
        this.renderHeirsLists();
    },

    deleteTemporary(idx) {
        DataStore.removeTemporaryBeneficiary(idx);
        this.renderHeirsLists();
        App.showToast("Removed", "Staged beneficiary removed.", "info");
    },

    deletePersistent(id) {
        if (confirm("Are you sure you want to delete this registered beneficiary permanently?")) {
            DataStore.deleteBeneficiary(id);
            this.renderHeirsLists();
            App.showToast("Deleted", "Registered beneficiary has been removed from database.", "success");
        }
    },

    renderHeirsLists() {
        // 1. Render Temporary Grid
        const temps = DataStore.getTemporaryBeneficiaries();
        let tempHtml = "";

        if (temps.length === 0) {
            tempHtml = `<tr><td colspan="7" class="text-center" style="padding: 20px; text-align: center; color: var(--color-neutral-light);">${t("staged-empty")}</td></tr>`;
            if (this.btnCommitAll) this.btnCommitAll.disabled = true;
        } else {
            temps.forEach((b, index) => {
                const elBadge = b.eligibilityStatus === "Eligible" ? "badge-eligible" : "badge-not-eligible";
                tempHtml += `
                    <tr>
                        <td style="font-weight: 600;">${b.fullName}</td>
                        <td>${t(b.relationship)}</td>
                        <td>${t(b.maritalStatus)}</td>
                        <td>${t(b.employmentStatus)}</td>
                        <td>${t(b.healthStatus)}</td>
                        <td><span class="badge ${elBadge}">${t(b.eligibilityStatus)}</span></td>
                        <td>
                            <button class="btn btn-danger btn-sm" onclick="BeneficiariesController.deleteTemporary(${index})">
                                <i class="fas fa-trash-alt"></i> ${t("action-delete")}
                            </button>
                        </td>
                    </tr>
                `;
            });
            if (this.btnCommitAll) this.btnCommitAll.disabled = false;
        }
        if (this.tempTableBody) this.tempTableBody.innerHTML = tempHtml;

        // 2. Render Existing Permanent Heirs
        const existings = DataStore.getBeneficiariesForRetiree(this.selectedRetireeInsNo);
        let existHtml = "";

        if (existings.length === 0) {
            existHtml = `<tr><td colspan="7" class="text-center" style="padding: 20px; text-align: center; color: var(--color-neutral-light);">${t("no-registered-heirs")}</td></tr>`;
        } else {
            existings.forEach(b => {
                const elBadge = b.eligibilityStatus === "Eligible" ? "badge-eligible" : "badge-not-eligible";
                existHtml += `
                    <tr>
                        <td style="font-weight: 600;">${b.fullName}</td>
                        <td>${t(b.relationship)}</td>
                        <td>${t(b.maritalStatus)}</td>
                        <td>${t(b.employmentStatus)}</td>
                        <td>${t(b.healthStatus)}</td>
                        <td><span class="badge ${elBadge}">${t(b.eligibilityStatus)}</span></td>
                        <td>
                            <button class="btn btn-outline btn-sm" onclick="BeneficiariesController.deletePersistent('${b.id}')">
                                <i class="fas fa-unlink"></i> ${t("action-unlink")}
                            </button>
                        </td>
                    </tr>
                `;
            });
        }
        if (this.existingTableBody) this.existingTableBody.innerHTML = existHtml;
    },

    resetWorkspace() {
        this.selectedRetireeInsNo = null;
        DataStore.clearTemporaryBeneficiaries();

        if (this.retireeSearchInput) this.retireeSearchInput.value = "";
        if (this.retireeProfileContainer) this.retireeProfileContainer.style.display = "none";
        if (this.formContainer) this.formContainer.style.display = "none";

        // Show empty state card
        const emptyState = document.getElementById("benefEmptyState");
        if (emptyState) emptyState.style.display = "block";

        if (this.form) this.form.reset();
        this.handleGenderOrMaritalRules();
    },


    // ----------------------------------------------------------------------
    // 2. Global Beneficiary List View Logic (Page 4 list)
    // ----------------------------------------------------------------------
    initGlobalList() {
        this.cacheGlobalDOM();
        this.initGlobalStates();
        this.bindGlobalEvents();
        this.renderGlobalList();
    },

    cacheGlobalDOM() {
        this.globalTableBody = document.getElementById("globalBenefTableBody");
        this.globalSearchInput = document.getElementById("globalBenefSearch");
        this.globalFilterRel = document.getElementById("globalBenefFilterRel");
        this.globalFilterMarital = document.getElementById("globalBenefFilterMarital");
        this.globalFilterStatus = document.getElementById("globalBenefFilterStatus");
        this.globalBtnReset = document.getElementById("globalBenefBtnReset");
        this.globalPagination = document.getElementById("globalBenefPagination");
        this.globalPaginationSummary = document.getElementById("globalBenefPaginationSummary");

        this.btnGlobPdf = document.getElementById("globalBenefExportPdf");
        this.btnGlobExcel = document.getElementById("globalBenefExportExcel");
    },

    initGlobalStates() {
        this.listFilters = {
            searchQuery: "",
            relationship: "",
            maritalStatus: "",
            eligibilityStatus: ""
        };
        this.listSort = {
            column: "fullName",
            direction: "asc"
        };
        this.listPagination = {
            currentPage: 1,
            itemsPerPage: 10
        };
    },

    bindGlobalEvents() {
        if (this.globalSearchInput) {
            this.globalSearchInput.addEventListener("input", () => {
                this.listFilters.searchQuery = this.globalSearchInput.value.trim().toLowerCase();
                this.listPagination.currentPage = 1;
                this.renderGlobalList();
            });
        }

        const filtersMap = [
            { el: this.globalFilterRel, field: "relationship" },
            { el: this.globalFilterMarital, field: "maritalStatus" },
            { el: this.globalFilterStatus, field: "eligibilityStatus" }
        ];

        filtersMap.forEach(f => {
            if (f.el) {
                f.el.addEventListener("change", () => {
                    this.listFilters[f.field] = f.el.value;
                    this.listPagination.currentPage = 1;
                    this.renderGlobalList();
                });
            }
        });

        if (this.globalBtnReset) {
            this.globalBtnReset.addEventListener("click", (e) => {
                e.preventDefault();
                this.resetGlobalFilters();
            });
        }

        // Sorting
        const headers = document.querySelectorAll("#globalBenefTable th.sortable");
        headers.forEach(th => {
            th.addEventListener("click", () => {
                const col = th.getAttribute("data-sort");
                if (this.listSort.column === col) {
                    this.listSort.direction = this.listSort.direction === "asc" ? "desc" : "asc";
                } else {
                    this.listSort.column = col;
                    this.listSort.direction = "asc";
                }

                // Icons update
                headers.forEach(h => {
                    const icon = h.querySelector(".sort-icon");
                    if (icon) icon.className = "sort-icon fas fa-sort";
                });

                const curIcon = th.querySelector(".sort-icon");
                if (curIcon) {
                    curIcon.className = `sort-icon fas fa-sort-${this.listSort.direction === "asc" ? "up" : "down"}`;
                }

                this.renderGlobalList();
            });
        });

        if (this.btnGlobPdf) this.btnGlobPdf.addEventListener("click", () => this.handleGlobalExport("PDF"));
        if (this.btnGlobExcel) this.btnGlobExcel.addEventListener("click", () => this.handleGlobalExport("Excel"));
    },

    resetGlobalFilters() {
        if (this.globalSearchInput) this.globalSearchInput.value = "";
        if (this.globalFilterRel) this.globalFilterRel.value = "";
        if (this.globalFilterMarital) this.globalFilterMarital.value = "";
        if (this.globalFilterStatus) this.globalFilterStatus.value = "";

        this.initGlobalStates();
        this.renderGlobalList();
        App.showToast("Filters Cleared", "Beneficiary list filtering reset.", "info");
    },

    getFilteredGlobalList() {
        let list = DataStore.getBeneficiaries();

        if (this.listFilters.searchQuery) {
            const q = this.listFilters.searchQuery;
            list = list.filter(b =>
                b.fullName.toLowerCase().includes(q) ||
                b.retireeInsuranceNumber.includes(q)
            );
        }

        if (this.listFilters.relationship) {
            list = list.filter(b => b.relationship === this.listFilters.relationship);
        }

        if (this.listFilters.maritalStatus) {
            list = list.filter(b => b.maritalStatus === this.listFilters.maritalStatus);
        }

        if (this.listFilters.eligibilityStatus) {
            list = list.filter(b => b.eligibilityStatus === this.listFilters.eligibilityStatus);
        }

        // Sort
        const col = this.listSort.column;
        const dir = this.listSort.direction === "asc" ? 1 : -1;

        list.sort((a, b) => {
            const vA = a[col];
            const vB = b[col];
            if (typeof vA === "string") {
                return vA.localeCompare(vB) * dir;
            }
            return (vA - vB) * dir;
        });

        return list;
    },

    renderGlobalList() {
        const list = this.getFilteredGlobalList();
        const total = list.length;

        const startIdx = (this.listPagination.currentPage - 1) * this.listPagination.itemsPerPage;
        const endIdx = startIdx + this.listPagination.itemsPerPage;
        const paginated = list.slice(startIdx, endIdx);

        let html = "";
        if (paginated.length === 0) {
            html = `<tr><td colspan="7" class="text-center" style="padding: 40px; text-align: center; color: var(--color-neutral-light);">${t("no-benef-found")}</td></tr>`;
        } else {
            paginated.forEach(b => {
                const elBadge = b.eligibilityStatus === "Eligible" ? "badge-eligible" : "badge-not-eligible";
                const retiree = DataStore.getRetireeByInsuranceNumber(b.retireeInsuranceNumber);
                const retireeName = retiree ? retiree.name : "Unknown Retiree";

                html += `
                    <tr>
                        <td style="font-weight: 600; color: var(--color-neutral-dark);">${b.fullName}</td>
                        <td>${t(b.relationship)}</td>
                        <td>${t(b.maritalStatus)}</td>
                        <td>${t(b.employmentStatus)}</td>
                        <td>${t(b.healthStatus)}</td>
                        <td>
                            <div style="font-weight:600;">${b.retireeInsuranceNumber}</div>
                            <div style="font-size:0.75rem; color:var(--color-neutral-light); max-width:200px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${retireeName}</div>
                        </td>
                        <td><span class="badge ${elBadge}">${t(b.eligibilityStatus)}</span></td>
                    </tr>
                `;
            });
        }

        if (this.globalTableBody) this.globalTableBody.innerHTML = html;

        this.renderGlobalPaginationUI(total, startIdx, endIdx);
    },

    renderGlobalPaginationUI(total, start, end) {
        if (!this.globalPagination || !this.globalPaginationSummary) return;

        const totalPages = Math.ceil(total / this.listPagination.itemsPerPage) || 1;
        const current = this.listPagination.currentPage;

        const displayStart = total === 0 ? 0 : start + 1;
        const displayEnd = end > total ? total : end;
        this.globalPaginationSummary.textContent = t("showing-beneficiaries", { start: displayStart, end: displayEnd, total: total });

        let html = `
            <button class="page-btn" ${current === 1 ? 'disabled' : ''} onclick="BeneficiariesController.setGlobalPage(${current - 1})">
                <i class="fas fa-chevron-left"></i>
            </button>
        `;

        for (let i = 1; i <= totalPages; i++) {
            html += `
                <button class="page-btn ${current === i ? 'active' : ''}" onclick="BeneficiariesController.setGlobalPage(${i})">
                    ${i}
                </button>
            `;
        }

        html += `
            <button class="page-btn" ${current === totalPages ? 'disabled' : ''} onclick="BeneficiariesController.setGlobalPage(${current + 1})">
                <i class="fas fa-chevron-right"></i>
            </button>
        `;

        this.globalPagination.innerHTML = html;
    },

    setGlobalPage(p) {
        this.listPagination.currentPage = p;
        this.renderGlobalList();
    },

    handleGlobalExport(format) {
        const data = this.getFilteredGlobalList();
        App.showToast(
            `${format} Export Initiated`,
            `Preparing dataset of ${data.length} registered heirs for download.`,
            "success"
        );

        setTimeout(() => {
            const tempLink = document.createElement("a");
            tempLink.setAttribute("href", "data:text/plain;charset=utf-8," + encodeURIComponent(JSON.stringify(data, null, 2)));
            tempLink.setAttribute("download", `gassp_beneficiaries_export_${Date.now()}.${format === "Excel" ? "csv" : "json"}`);
            document.body.appendChild(tempLink);
            tempLink.click();
            document.body.removeChild(tempLink);

            App.showToast(
                "Export Complete",
                `Successfully downloaded GASSP_Beneficiaries_List.${format === "Excel" ? "csv" : "json"}`,
                "success"
            );
        }, 1200);
    }
};
