/* ==========================================================================
   REPORTS & ADVANCED QUERIES UI CONTROLLER
   Manages multi-criteria filtering, real-time financial stats, exports, and printing
   ========================================================================== */

window.reportsUI = {
    initialized: false,
    filters: {
        searchQuery: "",
        category: "",
        addressGovernorate: "",
        status: "",
        ageRange: "",
        heirsCount: "",
        startDate: "",
        endDate: ""
    },
    pagination: {
        currentPage: 1,
        itemsPerPage: 10
    },

    init() {
        if (this.initialized) {
            this.render();
            return;
        }
        this.cacheDOM();
        this.bindEvents();
        document.addEventListener("gassp:language:change", () => {
            this.render();
        });
        this.render();
        this.initialized = true;
    },

    cacheDOM() {
        this.tableBody = document.getElementById("reportsTableBody");
        this.paginationContainer = document.getElementById("reportsPagination");
        this.paginationSummary = document.getElementById("reportsPaginationSummary");

        // Filter Inputs
        this.searchField = document.getElementById("reportSearch");
        this.categorySelect = document.getElementById("reportCategory");
        this.govSelect = document.getElementById("reportGov");
        this.statusSelect = document.getElementById("reportStatus");
        this.ageRangeSelect = document.getElementById("reportAgeRange");
        this.heirsSelect = document.getElementById("reportHeirsCount");
        
        this.startDateField = document.getElementById("reportStartDate");
        this.endDateField = document.getElementById("reportEndDate");

        this.btnReset = document.getElementById("reportsBtnReset");
        this.btnPrint = document.getElementById("reportsBtnPrint");
        this.btnExport = document.getElementById("reportsBtnExport");

        // Stat widgets
        this.repKpiRetirees = document.getElementById("repKpiRetirees");
        this.repKpiBeneficiaries = document.getElementById("repKpiBeneficiaries");
        this.repKpiAvgAge = document.getElementById("repKpiAvgAge");
        this.repKpiDisbursement = document.getElementById("repKpiDisbursement");
    },

    bindEvents() {
        if (this.initialized) return;

        // Search inputs
        if (this.searchField) {
            this.searchField.addEventListener("input", () => {
                this.filters.searchQuery = this.searchField.value;
                this.pagination.currentPage = 1;
                this.render();
            });
        }

        // Dropdown change listeners
        const filtersList = [
            { el: this.categorySelect, key: "category" },
            { el: this.govSelect, key: "addressGovernorate" },
            { el: this.statusSelect, key: "status" },
            { el: this.ageRangeSelect, key: "ageRange" },
            { el: this.heirsSelect, key: "heirsCount" }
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

        if (this.startDateField) {
            this.startDateField.addEventListener("change", () => {
                this.filters.startDate = this.startDateField.value;
                this.pagination.currentPage = 1;
                this.render();
            });
        }

        if (this.endDateField) {
            this.endDateField.addEventListener("change", () => {
                this.filters.endDate = this.endDateField.value;
                this.pagination.currentPage = 1;
                this.render();
            });
        }

        // Button events
        if (this.btnReset) {
            this.btnReset.addEventListener("click", (e) => {
                e.preventDefault();
                this.resetFilters();
            });
        }

        if (this.btnPrint) {
            this.btnPrint.addEventListener("click", (e) => {
                e.preventDefault();
                this.printFilteredReport();
            });
        }

        if (this.btnExport) {
            this.btnExport.addEventListener("click", (e) => {
                e.preventDefault();
                this.exportCSV();
            });
        }
    },

    resetFilters() {
        if (this.searchField) this.searchField.value = "";
        if (this.categorySelect) this.categorySelect.value = "";
        if (this.govSelect) this.govSelect.value = "";
        if (this.statusSelect) this.statusSelect.value = "";
        if (this.ageRangeSelect) this.ageRangeSelect.value = "";
        if (this.heirsSelect) this.heirsSelect.value = "";
        if (this.startDateField) this.startDateField.value = "";
        if (this.endDateField) this.endDateField.value = "";

        this.filters = {
            searchQuery: "",
            category: "",
            addressGovernorate: "",
            status: "",
            ageRange: "",
            heirsCount: "",
            startDate: "",
            endDate: ""
        };
        this.pagination.currentPage = 1;
        this.render();
        App.showToast(t("toast-filters-reset-title"), t("toast-filters-reset-desc"), "info");
    },

    /**
     * Fetch, filter, and process all records from DB
     */
    async getFilteredData() {
        const allRetirees = await window.retireesRepo.getAllRetirees();
        const allBeneficiaries = await window.beneficiariesRepo.getAllBeneficiaries();

        // Map beneficiaries to retireeId lists for quick lookup
        const benefMap = {};
        allBeneficiaries.forEach(b => {
            if (!benefMap[b.retireeId]) {
                benefMap[b.retireeId] = [];
            }
            benefMap[b.retireeId].push(b);
        });

        const currentYear = new Date().getFullYear();

        // Apply filters
        let list = allRetirees.map(r => {
            const heirs = benefMap[r.id] || [];
            const activeHeirs = heirs.filter(h => h.eligibilityStatus === "Eligible");
            
            // Age calculation
            let age = 0;
            if (r.dob) {
                const birthYear = new Date(r.dob).getFullYear();
                age = currentYear - birthYear;
            }

            // Estimate Pension
            let estimatedPension = 0;
            if (r.status === "Suspended") {
                estimatedPension = 0;
            } else if (r.status === "Deceased" && activeHeirs.length === 0) {
                estimatedPension = 0;
            } else {
                estimatedPension = window.settingsUI.calculatePension(r.category, activeHeirs.length);
            }

            return {
                ...r,
                heirsCount: heirs.length,
                activeHeirsCount: activeHeirs.length,
                age: age,
                estimatedPension: estimatedPension
            };
        });

        // 1. Search Query
        if (this.filters.searchQuery) {
            const q = this.filters.searchQuery.toLowerCase().trim();
            list = list.filter(r => 
                r.name.toLowerCase().includes(q) ||
                r.insuranceNumber.includes(q) ||
                r.linkingNumber.includes(q)
            );
        }

        // 2. Category
        if (this.filters.category) {
            list = list.filter(r => r.category === this.filters.category);
        }

        // 3. Governorate
        if (this.filters.addressGovernorate) {
            list = list.filter(r => r.addressGovernorate === this.filters.addressGovernorate);
        }

        // 4. Status
        if (this.filters.status) {
            list = list.filter(r => r.status === this.filters.status);
        }

        // 5. Age Range
        if (this.filters.ageRange) {
            list = list.filter(r => {
                if (this.filters.ageRange === "under60") return r.age < 60;
                if (this.filters.ageRange === "60-70") return r.age >= 60 && r.age <= 70;
                if (this.filters.ageRange === "70-80") return r.age > 70 && r.age <= 80;
                if (this.filters.ageRange === "above80") return r.age > 80;
                return true;
            });
        }

        // 6. Heirs Count
        if (this.filters.heirsCount) {
            list = list.filter(r => {
                if (this.filters.heirsCount === "none") return r.activeHeirsCount === 0;
                if (this.filters.heirsCount === "1-2") return r.activeHeirsCount >= 1 && r.activeHeirsCount <= 2;
                if (this.filters.heirsCount === "3+") return r.activeHeirsCount >= 3;
                return true;
            });
        }

        // 7. Date Range (Start Date / End Date) for retirees and beneficiaries
        if (this.filters.startDate || this.filters.endDate) {
            const start = this.filters.startDate ? new Date(this.filters.startDate) : null;
            const end = this.filters.endDate ? new Date(this.filters.endDate) : null;

            list = list.filter(r => {
                // Check retiree dob/dod
                const rDob = r.dob ? new Date(r.dob) : null;
                const rDod = r.dod ? new Date(r.dod) : null;

                const retireeMatches = (
                    (start === null || (rDob && rDob >= start) || (rDod && rDod >= start)) &&
                    (end === null || (rDob && rDob <= end) || (rDod && rDod <= end))
                );

                if (retireeMatches) return true;

                // Check beneficiaries dob/divorce date
                const heirs = benefMap[r.id] || [];
                const heirMatches = heirs.some(h => {
                    const hDob = h.dob ? new Date(h.dob) : null;
                    const hDiv = h.divorceWidowhoodDate ? new Date(h.divorceWidowhoodDate) : null;
                    return (
                        (start === null || (hDob && hDob >= start) || (hDiv && hDiv >= start)) &&
                        (end === null || (hDob && hDob <= end) || (hDiv && hDiv <= end))
                    );
                });

                return heirMatches;
            });
        }

        return { list, allBeneficiaries };
    },

    /**
     * Compute statistics and update KPI blocks
     */
    updateStats(list) {
        const totalRetirees = list.length;
        
        let totalBeneficiaries = 0;
        let sumAge = 0;
        let totalDisbursement = 0;

        list.forEach(r => {
            totalBeneficiaries += r.activeHeirsCount;
            sumAge += r.age;
            totalDisbursement += r.estimatedPension;
        });

        const avgAge = totalRetirees > 0 ? Math.round(sumAge / totalRetirees) : 0;

        const lang = document.documentElement.getAttribute("lang") || "ar";
        const locale = lang === "ar" ? "ar-YE" : "en-US";
        const currency = lang === "ar" ? " ريال" : " YER";

        if (this.repKpiRetirees) this.repKpiRetirees.innerText = totalRetirees;
        if (this.repKpiBeneficiaries) this.repKpiBeneficiaries.innerText = totalBeneficiaries;
        if (this.repKpiAvgAge) this.repKpiAvgAge.innerText = avgAge + " " + t("years");
        if (this.repKpiDisbursement) this.repKpiDisbursement.innerText = totalDisbursement.toLocaleString(locale) + currency;
    },

    /**
     * Render the paginated data table and pagination buttons
     */
    async render() {
        const { list } = await this.getFilteredData();
        
        // Update stats
        this.updateStats(list);

        const total = list.length;
        const itemsPerPage = this.pagination.itemsPerPage;
        const totalPages = Math.ceil(total / itemsPerPage) || 1;
        const currentPage = Math.min(this.pagination.currentPage, totalPages);
        this.pagination.currentPage = currentPage;

        const startIdx = (currentPage - 1) * itemsPerPage;
        const paginatedData = list.slice(startIdx, startIdx + itemsPerPage);

        // Render rows
        let html = "";
        if (paginatedData.length === 0) {
            html = `<tr><td colspan="7" class="text-center" style="padding: 30px; color: var(--color-neutral-light);">${t("no-benef-found")}</td></tr>`;
        } else {
            paginatedData.forEach(r => {
                const statusBadge = window.Formatters.getStatusBadgeClass(r.status);
                html += `
                    <tr>
                        <td style="font-weight: 600;">${r.insuranceNumber}</td>
                        <td style="font-weight: 600; color: var(--color-primary);">${r.name}</td>
                        <td>${t(r.category)}</td>
                        <td>${t(r.addressGovernorate)}</td>
                        <td><span class="badge ${statusBadge}">${t(r.status)}</span></td>
                        <td style="font-weight: 600; text-align: center;">${r.activeHeirsCount}</td>
                        <td style="font-weight: 600; color: var(--color-success);">${r.estimatedPension.toLocaleString()} ${t("yer-abbrev")}</td>
                    </tr>
                `;
            });
        }

        if (this.tableBody) this.tableBody.innerHTML = html;

        // Render footer stats summary
        if (this.paginationSummary) {
            const displayStart = total === 0 ? 0 : startIdx + 1;
            const displayEnd = Math.min(currentPage * itemsPerPage, total);
            this.paginationSummary.textContent = t("showing-records", { start: displayStart, end: displayEnd, total: total });
        }

        // Render pagination buttons
        this.renderPaginationUI(total, currentPage, totalPages);
    },

    renderPaginationUI(total, current, totalPages) {
        if (!this.paginationContainer) return;

        const lang = document.documentElement.getAttribute("lang") || "ar";
        const prevIcon = lang === "ar" ? "fa-chevron-right" : "fa-chevron-left";
        const nextIcon = lang === "ar" ? "fa-chevron-left" : "fa-chevron-right";

        let html = `
            <button class="page-btn" ${current === 1 ? 'disabled' : ''} onclick="window.reportsUI.setPage(${current - 1})">
                <i class="fas ${prevIcon}"></i>
            </button>
        `;

        for (let i = 1; i <= totalPages; i++) {
            html += `
                <button class="page-btn ${current === i ? 'active' : ''}" onclick="window.reportsUI.setPage(${i})">
                    ${i}
                </button>
            `;
        }

        html += `
            <button class="page-btn" ${current === totalPages ? 'disabled' : ''} onclick="window.reportsUI.setPage(${current + 1})">
                <i class="fas ${nextIcon}"></i>
            </button>
        `;

        this.paginationContainer.innerHTML = html;
    },

    setPage(page) {
        this.pagination.currentPage = page;
        this.render();
    },

    /**
     * Compiles report records into CSV text file and downloads it
     */
    async exportCSV() {
        try {
            const { list } = await this.getFilteredData();
            if (list.length === 0) {
                App.showToast(t("toast-export-warn-title"), t("toast-export-warn-desc"), "warning");
                return;
            }

            // Define CSV header depending on active language
            const lang = document.documentElement.getAttribute("lang") || "ar";
            let csvContent = "\ufeff"; // BOM for excel to detect UTF-8
            const headers = lang === "ar" 
                ? "الرقم التأميني,الاسم الكامل للمتقاعد,الفئة,المحافظة,الحالة,الورثة المستحقين,المعاش التقاعدي المقدر (ريال)\n"
                : "Insurance Code,Retiree Name,Category,Governorate,Status,Active Heirs,Estimated Pension (YER)\n";
            csvContent += headers;

            // Add rows
            list.forEach(r => {
                const categoryLabel = t(r.category);
                const govLabel = t(r.addressGovernorate);
                const statusLabel = t(r.status);
                
                const row = [
                    `"${r.insuranceNumber}"`,
                    `"${r.name}"`,
                    `"${categoryLabel}"`,
                    `"${govLabel}"`,
                    `"${statusLabel}"`,
                    r.activeHeirsCount,
                    r.estimatedPension
                ];
                csvContent += row.join(",") + "\n";
            });

            // Create download link
            const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            
            const dateStr = new Date().toISOString().slice(0,10);
            link.setAttribute("href", url);
            link.setAttribute("download", `GASSP_Report_${dateStr}.csv`);
            link.style.visibility = 'hidden';
            
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            App.showToast(t("toast-export-success-title"), t("toast-export-success-desc", { count: list.length }), "success");
        } catch (err) {
            App.showToast(t("toast-export-failed-title") || "فشل التصدير", err.message, "error");
        }
    },

    async printFilteredReport() {
        const { list, allBeneficiaries } = await this.getFilteredData();
        if (list.length === 0) {
            App.showToast("تنبيه", "لا توجد بيانات مطابقة لطباعتها", "warning");
            return;
        }

        // Map beneficiaries to retireeId lists for quick lookup in print template
        const benefMap = {};
        allBeneficiaries.forEach(b => {
            if (!benefMap[b.retireeId]) {
                benefMap[b.retireeId] = [];
            }
            benefMap[b.retireeId].push(b);
        });

        let totalBeneficiaries = 0;
        let sumAge = 0;
        let totalDisbursement = 0;

        list.forEach(r => {
            totalBeneficiaries += r.activeHeirsCount;
            sumAge += r.age;
            totalDisbursement += r.estimatedPension;
        });

        const avgAge = list.length > 0 ? Math.round(sumAge / list.length) : 0;

        const lang = document.documentElement.getAttribute("lang") || "ar";
        const locale = lang === "ar" ? "ar-YE" : "en-US";
        const currency = lang === "ar" ? " ريال" : " YER";
        const formattedDate = new Date().toLocaleDateString("ar-YE", {
            year: "numeric",
            month: "long",
            day: "numeric"
        });

        // Generate current user
        let currentUserStr = "";
        if (window.authService && typeof window.authService.getCurrentUser === "function") {
            const user = window.authService.getCurrentUser();
            if (user) {
                currentUserStr = user.fullName || user.username || "";
            }
        }

        // Build HTML
        let html = `
            <div class="print-header">
                <div class="print-header-right">
                    الجمهورية اليمنية<br>
                    الهيئة العامة للتأمينات والمعاشات<br>
                    إدارة البحوث الاجتماعية
                </div>
                <div class="print-header-center">
                    <img src="image/image-one.png" alt="GASSP Logo">
                </div>
                <div class="print-header-left">
                    Republic of Yemen<br>
                    General Authority for Social Insurance and Pensions<br>
                    Social Research Department
                </div>
            </div>
            
            <div class="print-title">
                تقرير كشف المتقاعدين والورثة المستحقين (المطابقين للفلاتر)
            </div>

            <div class="print-section-title">ملخص إحصائيات التقرير</div>
            <table class="retiree-info-table" style="margin-bottom: 20px;">
                <tr>
                    <td class="label">إجمالي المتقاعدين المطابقين</td>
                    <td class="value" style="font-weight: bold;">${list.length} متقاعد</td>
                    <td class="label">إجمالي المستفيدين (الورثة)</td>
                    <td class="value" style="font-weight: bold;">${totalBeneficiaries} مستحق</td>
                </tr>
                <tr>
                    <td class="label">متوسط عمر المتقاعدين</td>
                    <td class="value">${avgAge} سنة</td>
                    <td class="label">إجمالي المستحقات شهرياً</td>
                    <td class="value" style="font-weight: bold; color: #000;">${totalDisbursement.toLocaleString(locale)} ${currency}</td>
                </tr>
            </table>

            <div class="print-section-title">بيانات الكشف التفصيلي</div>
            <table class="benef-table">
                <thead>
                    <tr style="background-color: #f2f2f2 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact;">
                        <th style="width: 15%;">الرقم التأميني</th>
                        <th style="width: 30%;">اسم المتقاعد / الوريث</th>
                        <th style="width: 12%;">صلة القرابة / الفئة</th>
                        <th style="width: 13%;">تاريخ الميلاد / المحافظة</th>
                        <th style="width: 12%;">الحالة الاجتماعية / حالة الملف</th>
                        <th style="width: 8%; text-align: center;">العدد</th>
                        <th style="width: 10%;">المعاش المقدر</th>
                    </tr>
                </thead>
                <tbody>
        `;

        list.forEach(r => {
            const cat = t(r.category) || r.category;
            const gov = t(r.addressGovernorate) || r.addressGovernorate;
            const stat = t(r.status) || r.status;
            
            // Get beneficiaries for this retiree
            const heirs = benefMap[r.id] || [];

            // Retiree main row
            html += `
                <tr style="background-color: #f8f9fa !important; font-weight: bold; -webkit-print-color-adjust: exact; print-color-adjust: exact; border-top: 2px solid #000000;">
                    <td>${r.insuranceNumber}</td>
                    <td style="color: var(--color-primary);">${r.name}</td>
                    <td>${cat}</td>
                    <td>${gov}</td>
                    <td>${stat}</td>
                    <td style="text-align: center;">${heirs.length}</td>
                    <td>${r.estimatedPension.toLocaleString(locale)} ${t("yer-abbrev")}</td>
                </tr>
            `;

            // Beneficiaries list
            if (heirs.length > 0) {
                // Header for heirs
                html += `
                    <tr style="font-size: 8.5pt; font-weight: bold; color: #444444; background-color: #ffffff !important;">
                        <td style="border-bottom: 1px dashed #cccccc; padding-inline-start: 20px; border-inline-start: 3px solid var(--color-secondary);">└─ اسم الوريث رباعياً</td>
                        <td style="border-bottom: 1px dashed #cccccc;">صلة القرابة</td>
                        <td style="border-bottom: 1px dashed #cccccc;">تاريخ الميلاد</td>
                        <td style="border-bottom: 1px dashed #cccccc;">الحالة الاجتماعية</td>
                        <td colspan="3" style="border-bottom: 1px dashed #cccccc;">الحالة المهنية والصحية / الاستحقاق</td>
                    </tr>
                `;

                heirs.forEach(h => {
                    const hRel = t(h.relationship) || h.relationship;
                    const hDob = window.Formatters ? window.Formatters.formatDate(h.dob) : h.dob;
                    const hMarital = t(h.maritalStatus) || h.maritalStatus;
                    const hEmp = (t(h.employmentStatus) || h.employmentStatus) + (h.levelAttachment ? ` (${h.levelAttachment})` : "");
                    const hHealth = t(h.healthStatus) || h.healthStatus;
                    const hElig = h.eligibilityStatus === "Eligible" ? "مستحق المعاش" : "غير مستحق (مستبعد)";

                    html += `
                        <tr style="font-size: 8.5pt; color: #555555; background-color: #ffffff !important;">
                            <td style="padding-inline-start: 20px; border-inline-start: 3px solid var(--color-secondary);">• ${h.fullName}</td>
                            <td>${hRel}</td>
                            <td>${hDob || "-"}</td>
                            <td>${hMarital}</td>
                            <td colspan="3">${hEmp} - ${hHealth} [<strong>${hElig}</strong>]</td>
                        </tr>
                    `;
                });
            } else {
                html += `
                    <tr style="font-size: 8.5pt; color: #777777; background-color: #ffffff !important; font-style: italic;">
                        <td colspan="7" style="padding-inline-start: 20px; border-inline-start: 3px dashed #cccccc;">لا يوجد مستحقين مسجلين لهذا المتقاعد في قاعدة البيانات.</td>
                    </tr>
                `;
            }
        });

        html += `
                </tbody>
            </table>

            <div class="signature-section" style="margin-top: 30px;">
                <div class="signature-box">
                    <div class="signature-box-title">تعميد الإدارة والمراجعة</div>
                    <div class="signature-line" style="margin-top: 15px;">المراجع المختص: _____________________</div>
                    <div class="signature-line">التوقيع: _____________________</div>
                </div>
                <div class="signature-box">
                    <div class="signature-box-title">المدير العام المعتمد</div>
                    <div class="signature-line" style="margin-top: 15px;">توقيع المدير: _____________________</div>
                    <div class="signature-line">ختم الهيئة: _____________________</div>
                </div>
            </div>

            <div class="print-footer">
                <div>تاريخ الطباعة: ${formattedDate}</div>
                <div>الهيئة العامة للتأمينات والمعاشات</div>
                <div>اسم المستخدم: ${currentUserStr || "غير متوفر"}</div>
            </div>
        `;

        const printArea = document.getElementById("printReportArea");
        if (printArea) {
            printArea.innerHTML = html;
            window.print();
        } else {
            console.error("Print area container not found.");
        }
    }
};
