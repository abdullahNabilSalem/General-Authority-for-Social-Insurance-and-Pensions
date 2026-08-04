/* ==========================================================================
   RETIREES PAGE UI CONTROLLER
   Coordinates event listeners, rendering tables, paginations, and CRUD modals
   ========================================================================== */

window.retireeUI = {
    filters: {
        searchQuery: "",
        category: "",
        addressGovernorate: "",
        status: ""
    },
    pagination: {
        currentPage: 1,
        itemsPerPage: 10
    },
    currentEditId: null,

    init() {
        if (this.initialized) {
            this.render();
            return;
        }
        this.cacheDOM();
        this.bindEvents();
        this.render();
        this.initialized = true;
    },

    cacheDOM() {
        this.tableBody = document.getElementById("retireesTableBody");
        this.paginationContainer = document.getElementById("retireesPagination");
        this.paginationSummary = document.getElementById("retireesPaginationSummary");

        // Filter Elements
        this.searchField = document.getElementById("retireeSearchName");
        this.categoryFilter = document.getElementById("retireeFilterCategory");
        this.govFilter = document.getElementById("retireeFilterGov");
        this.statusFilter = document.getElementById("retireeFilterStatus");
        this.btnResetFilters = document.getElementById("retireesBtnResetFilters");

        // Stats Elements
        this.kpiTotal = document.getElementById("kpiTotalRetirees");
        this.kpiBeneficiaries = document.getElementById("kpiTotalBeneficiaries");

        // Add Retiree Modal & Form
        this.retireeModal = document.getElementById("retireeModal");
        this.retireeForm = document.getElementById("retireeForm");
        this.btnOpenAddModal = document.getElementById("btnOpenAddRetireeModal");
        this.btnCloseModal = document.getElementById("btnCloseRetireeModal");
    },

    bindEvents() {
        // Real-time Search Input
        if (this.searchField) {
            this.searchField.addEventListener("input", () => {
                this.filters.searchQuery = this.searchField.value;
                this.pagination.currentPage = 1;
                this.render();
            });
        }

        // Change Dropdown Filters
        const filtersList = [
            { el: this.categoryFilter, key: "category" },
            { el: this.govFilter, key: "addressGovernorate" },
            { el: this.statusFilter, key: "status" }
        ];

        filtersList.forEach(f => {
            if (f.el) {
                f.el.addEventListener("change", () => {
                    this.filters[f.key] = f.el.value;
                    this.pagination.currentPage = 1;
                    this.render();
                });
            }
        });

        // Reset Filters Button
        if (this.btnResetFilters) {
            this.btnResetFilters.addEventListener("click", (e) => {
                e.preventDefault();
                this.resetFilters();
            });
        }

        // Modal triggers
        if (this.btnOpenAddModal) {
            this.btnOpenAddModal.addEventListener("click", () => this.openModal());
        }
        if (this.btnCloseModal) {
            this.btnCloseModal.addEventListener("click", () => this.closeModal());
        }

        // Form Submission
        if (this.retireeForm) {
            this.retireeForm.addEventListener("submit", (e) => this.handleFormSubmit(e));
        }

        // Toggle Date of Death display when status is changed
        const modalStatusSelect = document.getElementById("modalStatus");
        if (modalStatusSelect) {
            modalStatusSelect.addEventListener("change", (e) => {
                this.toggleDodDisplay(e.target.value);
            });
        }

        // Language Change Event listener
        document.addEventListener("gassp:language:change", () => {
            this.render();
        });
    },

    resetFilters() {
        if (this.searchField) this.searchField.value = "";
        if (this.categoryFilter) this.categoryFilter.value = "";
        if (this.govFilter) this.govFilter.value = "";
        if (this.statusFilter) this.statusFilter.value = "";

        this.filters = { searchQuery: "", category: "", addressGovernorate: "", status: "" };
        this.pagination.currentPage = 1;
        this.render();
        App.showToast(t("toast-filters-reset-title"), t("toast-filters-reset-desc"), "info");
    },

    openModal(retireeData = null) {
        this.currentEditId = retireeData ? retireeData.id : null;
        if (this.retireeForm) {
            this.retireeForm.reset();
            // Load editing values if provided
            if (retireeData) {
                document.getElementById("modalRetireeName").value = retireeData.name;
                document.getElementById("modalInsNo").value = retireeData.insuranceNumber;
                document.getElementById("modalLinkingNo").value = retireeData.linkingNumber;
                document.getElementById("modalCategory").value = window.Formatters.mapCategoryStringToCode(retireeData.category);
                document.getElementById("modalEmployer").value = retireeData.employerName;
                document.getElementById("modalDob").value = retireeData.dob;
                document.getElementById("modalGov").value = retireeData.addressGovernorate;
                document.getElementById("modalDistrict").value = retireeData.addressDistrict;
                document.getElementById("modalStreet").value = retireeData.addressStreetHouse;
                document.getElementById("modalStatus").value = retireeData.status || "Eligible";
                document.getElementById("modalDod").value = retireeData.dod || "";
                
                // Load new government fields
                document.getElementById("modalResearchType").value = retireeData.researchType || "";
                document.getElementById("modalMotherName").value = retireeData.motherName || "";
                document.getElementById("modalPaymentAuthority").value = retireeData.paymentAuthority || "";
                document.getElementById("modalGovBranch").value = retireeData.govBranch || "";
                
                // Toggle DOD display on load
                this.toggleDodDisplay(retireeData.status);
            } else {
                document.getElementById("modalStatus").value = "Eligible";
                this.toggleDodDisplay("Eligible");
            }
        }

        const modalTitle = document.getElementById("retireeModalTitle");
        if (modalTitle) {
            modalTitle.textContent = retireeData ? t("modal-retiree-edit-title") : t("modal-retiree-add-title");
        }

        if (this.retireeModal) {
            this.retireeModal.style.display = "flex";
        }
    },

    closeModal() {
        if (this.retireeModal) {
            this.retireeModal.style.display = "none";
        }
        this.currentEditId = null;
    },

    toggleDodDisplay(status) {
        const dodGroup = document.getElementById("modalDodGroup");
        if (dodGroup) {
            const isDeceased = (status === "Deceased" || status === "متوفى");
            dodGroup.style.display = isDeceased ? "block" : "none";
            if (!isDeceased) {
                const dodInput = document.getElementById("modalDod");
                if (dodInput) dodInput.value = "";
            }
        }
    },

    async handleFormSubmit(e) {
        e.preventDefault();

        const retireeData = {
            name: document.getElementById("modalRetireeName").value.trim(),
            insuranceNumber: document.getElementById("modalInsNo").value.trim(),
            linkingNumber: document.getElementById("modalLinkingNo").value.trim(),
            category: document.getElementById("modalCategory").value,
            employerName: document.getElementById("modalEmployer").value.trim(),
            dob: document.getElementById("modalDob").value,
            addressGovernorate: document.getElementById("modalGov").value,
            addressDistrict: document.getElementById("modalDistrict").value.trim(),
            addressStreetHouse: document.getElementById("modalStreet").value.trim(),
            status: document.getElementById("modalStatus").value,
            dod: document.getElementById("modalDod").value || null,
            // New government fields
            researchType: document.getElementById("modalResearchType").value,
            motherName: document.getElementById("modalMotherName").value.trim(),
            paymentAuthority: document.getElementById("modalPaymentAuthority").value.trim(),
            govBranch: document.getElementById("modalGovBranch").value.trim()
        };

        if (this.currentEditId) {
            retireeData.id = this.currentEditId;
        }

        // Custom validation check: if status is Deceased, Date of Death must be present
        if (retireeData.status === "Deceased" && !retireeData.dod) {
            App.showToast(t("toast-validation-error-title"), t("err-required-dod"), "error");
            return;
        }

        try {
            await window.retireeService.saveRetiree(retireeData);
            App.showToast(t("toast-saved-success"), t("toast-saved-desc"), "success");
            this.closeModal();
            this.render();
        } catch (err) {
            App.showToast(t("toast-validation-error-title"), err.message, "error");
        }
    },

    async deleteRetiree(id) {
        if (confirm(t("confirm-delete-retiree"))) {
            try {
                await window.retireeService.removeRetiree(id);
                App.showToast(t("toast-deleted-title"), t("toast-deleted-desc"), "success");
                this.render();
            } catch (err) {
                App.showToast(t("toast-deleted-failed-title") || "خطأ في الحذف", err.message, "error");
            }
        }
    },

    async render() {
        const { data, total, totalPages, currentPage } = await window.retireeService.getRetireesList({
            ...this.filters,
            page: this.pagination.currentPage,
            itemsPerPage: this.pagination.itemsPerPage
        });

        // 1. Render Stats
        if (this.kpiTotal) this.kpiTotal.innerText = total;
        
        const allBeneficiaries = await window.beneficiariesRepo.getAllBeneficiaries();
        if (this.kpiBeneficiaries) this.kpiBeneficiaries.innerText = allBeneficiaries.length;

        // 2. Render Table Rows
        let html = "";
        if (data.length === 0) {
            html = `<tr><td colspan="7" class="text-center" style="padding: 30px; color: var(--color-neutral-light);">${t("no-benef-found")}</td></tr>`;
        } else {
            data.forEach(r => {
                const statusBadge = window.Formatters.getStatusBadgeClass(r.status);
                html += `
                    <tr>
                        <td style="font-weight: 600;">${r.insuranceNumber}</td>
                        <td style="font-weight: 600; color: var(--color-primary);">${r.name}</td>
                        <td>${r.linkingNumber}</td>
                        <td>${t(r.category)}</td>
                        <td>${t(r.addressGovernorate)}</td>
                        <td><span class="badge ${statusBadge}">${t(r.status)}</span></td>
                        <td>
                            <div style="display: flex; gap: var(--sp-2);">
                                <button class="btn btn-outline btn-sm" onclick="App.navigateTo('beneficiaries'); window.beneficiaryUI.loadWorkspaceByInsNo('${r.insuranceNumber}');">
                                    <i class="fas fa-users"></i> ${t("heirs")}
                                </button>
                                <button class="btn btn-outline btn-sm" onclick="window.retireeUI.openModal(${JSON.stringify(r).replace(/"/g, '&quot;')})">
                                    <i class="fas fa-edit"></i> ${t("action-edit")}
                                </button>
                                <button class="btn btn-danger btn-sm" onclick="window.retireeUI.deleteRetiree(${r.id})">
                                    <i class="fas fa-trash-alt"></i> ${t("action-delete")}
                                </button>
                            </div>
                        </td>
                    </tr>
                `;
            });
        }

        if (this.tableBody) this.tableBody.innerHTML = html;

        // 3. Render Pagination
        this.renderPaginationUI(total, currentPage, totalPages);
    },

    renderPaginationUI(total, current, totalPages) {
        if (!this.paginationContainer || !this.paginationSummary) return;

        const displayStart = total === 0 ? 0 : (current - 1) * this.pagination.itemsPerPage + 1;
        const displayEnd = Math.min(current * this.pagination.itemsPerPage, total);

        const lang = document.documentElement.getAttribute("lang") || "ar";
        const prevIcon = lang === "ar" ? "fa-chevron-right" : "fa-chevron-left";
        const nextIcon = lang === "ar" ? "fa-chevron-left" : "fa-chevron-right";

        this.paginationSummary.textContent = t("showing-retirees", { start: displayStart, end: displayEnd, total: total });

        let html = `
            <button class="page-btn" ${current === 1 ? 'disabled' : ''} onclick="window.retireeUI.setPage(${current - 1})">
                <i class="fas ${prevIcon}"></i>
            </button>
        `;

        for (let i = 1; i <= totalPages; i++) {
            html += `
                <button class="page-btn ${current === i ? 'active' : ''}" onclick="window.retireeUI.setPage(${i})">
                    ${i}
                </button>
            `;
        }

        html += `
            <button class="page-btn" ${current === totalPages ? 'disabled' : ''} onclick="window.retireeUI.setPage(${current + 1})">
                <i class="fas ${nextIcon}"></i>
            </button>
        `;

        this.paginationContainer.innerHTML = html;
    },

    setPage(page) {
        this.pagination.currentPage = page;
        this.render();
    }
};
