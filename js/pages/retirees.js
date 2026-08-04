/* ==========================================================================
   GASSP ENTERPRISE PORTAL - RETIREES MANAGEMENT CONTROLLER
   Manages grid renders, advanced filter drawer, column sorting, and pagination
   ========================================================================== */

document.addEventListener("gassp:page:retirees", () => {
    RetireesController.init();
});

document.addEventListener("gassp:language:change", () => {
    if (typeof RetireesController !== "undefined" && RetireesController.tableBody) {
        const currentGov = RetireesController.filterGovSelect.value;
        RetireesController.populateFilterDropdowns();
        RetireesController.filterGovSelect.value = currentGov;
        RetireesController.render();
    }
});

const RetireesController = {
    init() {
        this.cacheDOM();
        this.initStates();
        this.populateFilterDropdowns();
        this.bindEvents();
        this.render();
    },

    cacheDOM() {
        // Grid elements
        this.tableBody = document.getElementById("retireesTableBody");
        this.paginationContainer = document.getElementById("retireesPagination");
        this.paginationSummary = document.getElementById("retireesPaginationSummary");

        // Advanced Filter Fields
        this.filterNameInput = document.getElementById("retireeSearchName");
        this.filterCategorySelect = document.getElementById("retireeFilterCategory");
        this.filterGovSelect = document.getElementById("retireeFilterGov");
        this.filterStatusSelect = document.getElementById("retireeFilterStatus");
        
        // Buttons
        this.btnResetFilters = document.getElementById("retireesBtnResetFilters");
        this.btnExportPdf = document.getElementById("retireesExportPdf");
        this.btnExportExcel = document.getElementById("retireesExportExcel");
        this.btnExportPrint = document.getElementById("retireesExportPrint");

        // KPI elements on retirees page
        this.cardTotalRetirees = document.getElementById("retireesKpiTotal");
        this.cardTotalBeneficiaries = document.getElementById("retireesKpiBeneficiaries");
        this.cardConfirmations = document.getElementById("retireesKpiConfirmations");
        this.cardTerminations = document.getElementById("retireesKpiTerminations");
    },

    initStates() {
        this.filters = {
            searchQuery: "",
            category: "",
            governorate: "",
            status: ""
        };
        this.sort = {
            column: "insuranceNumber",
            direction: "asc" // asc or desc
        };
        this.pagination = {
            currentPage: 1,
            itemsPerPage: 10
        };
    },

    populateFilterDropdowns() {
        // Populate Governorates Filter
        if (this.filterGovSelect) {
            this.filterGovSelect.innerHTML = `<option value="">-- ${t("all-govs")} --</option>`;
            Object.keys(GOVERNORATES).forEach(gov => {
                const opt = document.createElement("option");
                opt.value = gov;
                opt.textContent = t(gov);
                this.filterGovSelect.appendChild(opt);
            });
        }
    },

    bindEvents() {
        // Search Input (Real-time keystroke searching)
        if (this.filterNameInput) {
            this.filterNameInput.addEventListener("input", () => {
                this.filters.searchQuery = this.filterNameInput.value.trim().toLowerCase();
                this.pagination.currentPage = 1;
                this.render();
            });
        }

        // Filter Selects
        const selects = [
            { el: this.filterCategorySelect, field: "category" },
            { el: this.filterGovSelect, field: "governorate" },
            { el: this.filterStatusSelect, field: "status" }
        ];

        selects.forEach(sel => {
            if (sel.el) {
                sel.el.addEventListener("change", () => {
                    this.filters[sel.field] = sel.el.value;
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

        // Sorting Headers Clicks
        const headers = document.querySelectorAll("#retireesTable th.sortable");
        headers.forEach(th => {
            th.addEventListener("click", () => {
                const column = th.getAttribute("data-sort");
                if (this.sort.column === column) {
                    this.sort.direction = this.sort.direction === "asc" ? "desc" : "asc";
                } else {
                    this.sort.column = column;
                    this.sort.direction = "asc";
                }
                
                // Update sorting icons UI
                headers.forEach(h => {
                    const icon = h.querySelector(".sort-icon");
                    if (icon) icon.className = "sort-icon fas fa-sort";
                });

                const curIcon = th.querySelector(".sort-icon");
                if (curIcon) {
                    curIcon.className = `sort-icon fas fa-sort-${this.sort.direction === "asc" ? "up" : "down"}`;
                }

                this.render();
            });
        });

        // Export Handles
        if (this.btnExportPdf) this.btnExportPdf.addEventListener("click", () => this.handleExport("PDF"));
        if (this.btnExportExcel) this.btnExportExcel.addEventListener("click", () => this.handleExport("Excel"));
        if (this.btnExportPrint) this.btnExportPrint.addEventListener("click", () => window.print());
    },

    resetFilters() {
        if (this.filterNameInput) this.filterNameInput.value = "";
        if (this.filterCategorySelect) this.filterCategorySelect.value = "";
        if (this.filterGovSelect) this.filterGovSelect.value = "";
        if (this.filterStatusSelect) this.filterStatusSelect.value = "";

        this.initStates();
        this.render();
        App.showToast("Filters Reset", "Search parameters have been cleared.", "info");
    },

    getFilteredData() {
        let list = DataStore.getRetirees();

        // Apply filters
        if (this.filters.searchQuery) {
            const query = this.filters.searchQuery;
            list = list.filter(r => 
                r.name.toLowerCase().includes(query) ||
                r.insuranceNumber.includes(query) ||
                r.linkingNumber.includes(query)
            );
        }

        if (this.filters.category) {
            list = list.filter(r => r.category === this.filters.category);
        }

        if (this.filters.governorate) {
            list = list.filter(r => r.addressGovernorate === this.filters.governorate);
        }

        if (this.filters.status) {
            list = list.filter(r => r.status === this.filters.status);
        }

        // Apply sorting
        const col = this.sort.column;
        const dir = this.sort.direction === "asc" ? 1 : -1;

        list.sort((a, b) => {
            let valA = a[col];
            let valB = b[col];

            if (typeof valA === "string") {
                return valA.localeCompare(valB) * dir;
            }
            return (valA - valB) * dir;
        });

        return list;
    },

    render() {
        this.renderKPIs();
        
        const filteredList = this.getFilteredData();
        const totalItems = filteredList.length;

        // Pagination indices
        const startIdx = (this.pagination.currentPage - 1) * this.pagination.itemsPerPage;
        const endIdx = startIdx + this.pagination.itemsPerPage;
        const paginatedList = filteredList.slice(startIdx, endIdx);

        // Render table body rows
        let html = "";
        if (paginatedList.length === 0) {
            html = `<tr><td colspan="7" class="text-center" style="padding: 40px; text-align: center; color: var(--color-neutral-light);">${t("no-recent-records")}</td></tr>`;
        } else {
            paginatedList.forEach(r => {
                const badgeClass = r.status === "Eligible" ? "badge-eligible" :
                                    r.status === "Deceased" ? "badge-neutral" :
                                    r.status === "Suspended" ? "badge-not-eligible" : "badge-pending";

                html += `
                    <tr>
                        <td style="font-weight: 600; color: var(--color-neutral-dark);">${r.insuranceNumber}</td>
                        <td>
                            <div style="font-weight: 600; color: var(--color-neutral-dark);">${r.name}</div>
                            <div style="font-size: 0.75rem; color: var(--color-neutral-light);">${r.employerName}</div>
                        </td>
                        <td>${r.linkingNumber}</td>
                        <td>${t(r.category)}</td>
                        <td>${t(r.addressGovernorate)}</td>
                        <td><span class="badge ${badgeClass}">${t(r.status)}</span></td>
                        <td>
                            <div class="table-actions">
                                <button class="btn btn-outline btn-sm" title="Field Social Research details" 
                                    onclick="App.navigateTo('research'); setTimeout(() => { ResearchController.insuranceNumber.value = '${r.insuranceNumber}'; ResearchController.lookupRetiree(); }, 150);">
                                    <i class="fas fa-edit"></i> ${t("action-edit")}
                                </button>
                                <button class="btn btn-secondary btn-sm" title="Manage Family Members" 
                                    onclick="App.navigateTo('beneficiaries'); setTimeout(() => { BeneficiariesController.selectRetireeByInsNo('${r.insuranceNumber}'); }, 150);">
                                    <i class="fas fa-user-friends"></i> ${t("heirs")}
                                </button>
                            </div>
                        </td>
                    </tr>
                `;
            });
        }
        
        if (this.tableBody) {
            this.tableBody.innerHTML = html;
        }

        // Render pagination UI
        this.renderPaginationUI(totalItems, startIdx, endIdx);
    },

    renderKPIs() {
        const list = DataStore.getRetirees();
        
        if (this.cardTotalRetirees) this.cardTotalRetirees.innerText = list.length;
        if (this.cardTotalBeneficiaries) this.cardTotalBeneficiaries.innerText = DataStore.getBeneficiaries().length;
        if (this.cardConfirmations) this.cardConfirmations.innerText = list.filter(r => r.researchType === "تأكيد أستحقاق").length;
        if (this.cardTerminations) this.cardTerminations.innerText = list.filter(r => r.researchType === "أسقاط معاش").length;
    },

    renderPaginationUI(totalItems, start, end) {
        if (!this.paginationContainer || !this.paginationSummary) return;

        const totalPages = Math.ceil(totalItems / this.pagination.itemsPerPage) || 1;
        const current = this.pagination.currentPage;

        // Ensure current page doesn't exceed total pages after filtering
        if (current > totalPages) {
            this.pagination.currentPage = totalPages;
            this.render();
            return;
        }

        // 1. Update pagination text summary
        const displayStart = totalItems === 0 ? 0 : start + 1;
        const displayEnd = end > totalItems ? totalItems : end;
        this.paginationSummary.textContent = t("showing-retirees", { start: displayStart, end: displayEnd, total: totalItems });

        // 2. Build button page sequence
        let html = `
            <button class="page-btn" ${current === 1 ? 'disabled' : ''} onclick="RetireesController.setPage(${current - 1})">
                <i class="fas fa-chevron-left"></i>
            </button>
        `;

        for (let i = 1; i <= totalPages; i++) {
            // Draw brief truncated page sequence if a massive amount of pages exist
            html += `
                <button class="page-btn ${current === i ? 'active' : ''}" onclick="RetireesController.setPage(${i})">
                    ${i}
                </button>
            `;
        }

        html += `
            <button class="page-btn" ${current === totalPages ? 'disabled' : ''} onclick="RetireesController.setPage(${current + 1})">
                <i class="fas fa-chevron-right"></i>
            </button>
        `;

        this.paginationContainer.innerHTML = html;
    },

    setPage(pageNo) {
        this.pagination.currentPage = pageNo;
        this.render();
    },

    handleExport(format) {
        // Custom animated feedback showing a government file export
        const data = this.getFilteredData();
        App.showToast(
            `${format} Export Initiated`, 
            `Preparing dataset of ${data.length} retirees records for download.`, 
            "success"
        );
        
        // Simulate a delay before triggering a nice fake document download
        setTimeout(() => {
            const tempLink = document.createElement("a");
            tempLink.setAttribute("href", "data:text/plain;charset=utf-8," + encodeURIComponent(JSON.stringify(data, null, 2)));
            tempLink.setAttribute("download", `gassp_retirees_export_${Date.now()}.${format === "Excel" ? "csv" : "json"}`);
            document.body.appendChild(tempLink);
            tempLink.click();
            document.body.removeChild(tempLink);
            
            App.showToast(
                "Export Complete", 
                `Successfully downloaded GASSP_Retirees_List.${format === "Excel" ? "csv" : "json"}`, 
                "success"
            );
        }, 1500);
    }
};
