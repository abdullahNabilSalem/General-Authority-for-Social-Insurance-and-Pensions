/* ==========================================================================
   BENEFICIARIES WORKSPACE UI CONTROLLER
   Coordinates workspace profile loading, staged list grids, and form modals
   ========================================================================== */

window.beneficiaryUI = {
    selectedRetiree: null,
    stagedHeirs: [],
    currentEditId: null,

    init() {
        if (this.initialized) {
            this.resetWorkspace();
            return;
        }
        this.cacheDOM();
        this.bindEvents();
        this.resetWorkspace();
        this.initialized = true;
    },

    cacheDOM() {
        // Search
        this.searchInput = document.getElementById("benefRetireeSearchInput");
        this.btnSearch = document.getElementById("benefBtnRetireeSearch");

        // Layout structures
        this.emptyState = document.getElementById("benefEmptyState");
        this.profileContainer = document.getElementById("benefRetireeProfileContainer");
        this.workspaceContainer = document.getElementById("addBeneficiaryFormContainer");

        // Profile Cards
        this.profName = document.getElementById("profName");
        this.profInsNo = document.getElementById("profInsNo");
        this.profEmployer = document.getElementById("profEmployer");
        this.profStatus = document.getElementById("profStatus");
        this.profResearch = document.getElementById("profResearch");
        this.profLinkingNo = document.getElementById("profLinkingNo");
        this.profCategory = document.getElementById("profCategory");
        this.profDistrict = document.getElementById("profDistrict");
        this.profAddress = document.getElementById("profAddress");
        this.profDod = document.getElementById("profDod");
        this.profDob = document.getElementById("profDob");
        this.profDodGroup = document.getElementById("profDodGroup");

        // Staged & Existing lists
        this.tempTableBody = document.getElementById("tempBenefTableBody");
        this.existingTableBody = document.getElementById("existingBenefTableBody");

        // Modal & Form elements
        this.benefModal = document.getElementById("beneficiaryModal");
        this.benefForm = document.getElementById("benefForm");
        this.btnOpenAddModal = document.getElementById("btnOpenAddBenefModal");
        this.btnCloseModal = document.getElementById("btnCloseBenefModal");
        this.btnCommit = document.getElementById("benefBtnCommit");

        // Print elements
        this.btnPrintReport = document.getElementById("btnPrintReport");
        this.opinionModal = document.getElementById("opinionModal");
        this.btnCloseOpinionModal = document.getElementById("btnCloseOpinionModal");
        this.btnCancelOpinion = document.getElementById("btnCancelOpinion");
        this.btnSubmitOpinionPrint = document.getElementById("btnSubmitOpinionPrint");
        this.opinionTextarea = document.getElementById("opinionTextarea");
        this.printReportArea = document.getElementById("printReportArea");
    },

    bindEvents() {
        // Workspace Search Toggles
        if (this.btnSearch) {
            this.btnSearch.addEventListener("click", (e) => {
                e.preventDefault();
                this.handleRetireeLookup();
            });
        }
        if (this.searchInput) {
            this.searchInput.addEventListener("keydown", (e) => {
                if (e.key === "Enter") {
                    e.preventDefault();
                    this.handleRetireeLookup();
                }
            });
        }

        // Modal triggers
        if (this.btnOpenAddModal) {
            this.btnOpenAddModal.addEventListener("click", () => this.openModal());
        }
        if (this.btnCloseModal) {
            this.btnCloseModal.addEventListener("click", () => this.closeModal());
        }

        // Gender & Marital Date rule logic
        const chkMale = document.getElementById("modalBenefMaleChk");
        const selectMarital = document.getElementById("modalBenefMarital");
        if (chkMale) chkMale.addEventListener("change", () => this.evaluateGenderRules());
        if (selectMarital) selectMarital.addEventListener("change", () => this.evaluateGenderRules());

        // Save Form
        if (this.benefForm) {
            this.benefForm.addEventListener("submit", (e) => this.handleFormSubmit(e));
        }

        // Commit All Changes Button
        if (this.btnCommit) {
            this.btnCommit.addEventListener("click", (e) => {
                e.preventDefault();
                this.commitWorkspaceHeirs();
            });
        }

        // Language Change Event listener
        document.addEventListener("gassp:language:change", () => {
            this.render();
        });

        // Print events
        if (this.btnPrintReport) {
            this.btnPrintReport.addEventListener("click", () => this.printReport());
        }
        if (this.btnCloseOpinionModal) {
            this.btnCloseOpinionModal.addEventListener("click", () => this.closeOpinionModal());
        }
        if (this.btnCancelOpinion) {
            this.btnCancelOpinion.addEventListener("click", () => this.closeOpinionModal());
        }
        if (this.btnSubmitOpinionPrint) {
            this.btnSubmitOpinionPrint.addEventListener("click", () => {
                const opinion = this.opinionTextarea.value.trim();
                if (!opinion) {
                    App.showToast("خطأ في التحقق", "يرجى إدخال رأي الباحث أولاً", "error");
                    return;
                }
                this.closeOpinionModal();
                this.executePrint(opinion);
            });
        }
    },

    evaluateGenderRules() {
        const isMale = document.getElementById("modalBenefMaleChk").checked;
        const maritalStatus = document.getElementById("modalBenefMarital").value;
        const divField = document.getElementById("modalBenefDivorceDate");
        const divGroup = document.getElementById("modalBenefDivorceGroup");

        if (isMale) {
            divField.disabled = true;
            divField.value = "";
            divField.required = false;
            if (divGroup) divGroup.querySelector(".form-label").classList.remove("required");
        } else {
            if (maritalStatus === "Widow" || maritalStatus === "Divorced" || maritalStatus === "أرمل" || maritalStatus === "مطلق") {
                divField.disabled = false;
                divField.required = true;
                if (divGroup) divGroup.querySelector(".form-label").classList.add("required");
            } else {
                divField.disabled = true;
                divField.value = "";
                divField.required = false;
                if (divGroup) divGroup.querySelector(".form-label").classList.remove("required");
            }
        }
    },

    async handleRetireeLookup() {
        const query = this.searchInput.value.trim();
        if (!query) {
            App.showToast(t("toast-query-error-title"), t("toast-query-error-desc"), "error");
            return;
        }

        const retiree = await window.retireesRepo.getRetireeByInsuranceNumber(query);
        if (retiree) {
            this.loadRetireeWorkspace(retiree);
        } else {
            App.showToast(t("toast-not-found-title"), t("toast-not-found-desc", { code: query }), "warning");
            this.resetWorkspace();
        }
    },

    async loadWorkspaceByInsNo(insNo) {
        if (this.searchInput) {
            this.searchInput.value = insNo;
            await this.handleRetireeLookup();
        }
    },

    loadRetireeWorkspace(retiree) {
        this.selectedRetiree = retiree;
        this.stagedHeirs = [];

        // Profile mapping
        this.profName.textContent = retiree.name;
        this.profInsNo.textContent = retiree.insuranceNumber;
        this.profEmployer.textContent = retiree.employerName;
        this.profStatus.textContent = t(retiree.status);
        this.profResearch.textContent = t(retiree.researchType);

        if (this.profLinkingNo) this.profLinkingNo.textContent = retiree.linkingNumber || "-";
        if (this.profCategory) this.profCategory.textContent = t(retiree.category) || "-";
        if (this.profDistrict) this.profDistrict.textContent = retiree.addressDistrict || "-";
        if (this.profAddress) this.profAddress.textContent = retiree.addressStreetHouse || "-";
        if (this.profDob) this.profDob.textContent = window.Formatters.formatDate(retiree.dob) || "-";

        if (retiree.status === "Deceased" || retiree.status === "متوفى" || retiree.dod) {
            if (this.profDod) this.profDod.textContent = window.Formatters.formatDate(retiree.dod) || "-";
            if (this.profDodGroup) this.profDodGroup.style.display = "block";
        } else {
            if (this.profDod) this.profDod.textContent = "-";
            if (this.profDodGroup) this.profDodGroup.style.display = "none";
        }


        // Status styling badge
        const badgeClass = window.Formatters.getStatusBadgeClass(retiree.status);
        this.profStatus.className = "profile-value badge " + badgeClass;

        // Visual layouts toggle
        if (this.emptyState) this.emptyState.style.display = "none";
        if (this.profileContainer) this.profileContainer.style.display = "block";
        if (this.workspaceContainer) this.workspaceContainer.style.display = "block";

        this.render();
        App.showToast(t("toast-workspace-loaded-title"), t("toast-workspace-loaded-desc", { name: retiree.name }), "success");
    },

    resetWorkspace() {
        this.selectedRetiree = null;
        this.stagedHeirs = [];

        if (this.searchInput) this.searchInput.value = "";
        if (this.emptyState) this.emptyState.style.display = "block";
        if (this.profileContainer) this.profileContainer.style.display = "none";
        if (this.workspaceContainer) this.workspaceContainer.style.display = "none";
    },

    openModal(benefData = null) {
        this.currentEditId = benefData ? benefData.id : null;

        if (this.benefForm) {
            this.benefForm.reset();
            if (benefData) {
                document.getElementById("modalBenefName").value = benefData.fullName;
                document.getElementById("modalBenefDob").value = benefData.dob;
                document.getElementById("modalBenefRelation").value = benefData.relationship;
                document.getElementById("modalBenefMarital").value = benefData.maritalStatus;
                document.getElementById("modalBenefEmployment").value = benefData.employmentStatus;
                document.getElementById("modalBenefLevelAttachment").value = benefData.levelAttachment || "";
                document.getElementById("modalBenefHealth").value = benefData.healthStatus;

                const isMale = (benefData.gender === "Male" || benefData.gender === "ذكر");
                document.getElementById("modalBenefMaleChk").checked = isMale;

                document.getElementById("modalBenefDivorceDate").value = benefData.divorceWidowhoodDate || "";

                if (benefData.eligibilityStatus === "Eligible") {
                    document.getElementById("eligEligible").checked = true;
                } else {
                    document.getElementById("eligExcluded").checked = true;
                }
                this.evaluateGenderRules();
            } else {
                document.getElementById("modalBenefMaleChk").checked = false;
                document.getElementById("modalBenefLevelAttachment").value = "";
                document.getElementById("eligEligible").checked = true;
                this.evaluateGenderRules();
            }
        }

        const modalTitle = document.getElementById("benefModalTitle");
        if (modalTitle) {
            modalTitle.textContent = benefData ? t("modal-benef-edit-title") : t("modal-benef-add-title");
        }

        if (this.benefModal) {
            this.benefModal.style.display = "flex";
        }
    },

    closeModal() {
        if (this.benefModal) {
            this.benefModal.style.display = "none";
        }
        this.currentEditId = null;
    },

    handleFormSubmit(e) {
        e.preventDefault();

        const name = document.getElementById("modalBenefName").value.trim();
        const dob = document.getElementById("modalBenefDob").value;

        // Form field level validation
        if (!window.Validators.isValidFullName(name)) {
            App.showToast(t("toast-validation-error-title"), t("err-invalid-name"), "error");
            return;
        }
        if (!window.Validators.isValidDOB(dob)) {
            App.showToast(t("toast-validation-error-title"), t("err-invalid-dob"), "error");
            return;
        }

        const isMale = document.getElementById("modalBenefMaleChk").checked;
        const eligibilityValue = document.querySelector('input[name="benefEligibility"]:checked').value;

        const heirData = {
            fullName: name,
            dob: dob,
            relationship: document.getElementById("modalBenefRelation").value,
            maritalStatus: document.getElementById("modalBenefMarital").value,
            employmentStatus: document.getElementById("modalBenefEmployment").value,
            levelAttachment: document.getElementById("modalBenefLevelAttachment").value.trim(),
            healthStatus: document.getElementById("modalBenefHealth").value,
            gender: isMale ? "Male" : "Female",
            divorceWidowhoodDate: document.getElementById("modalBenefDivorceDate").value || "",
            eligibilityStatus: eligibilityValue
        };

        if (this.currentEditId) {
            // Editing staged item
            if (String(this.currentEditId).startsWith("stage_")) {
                const idx = this.stagedHeirs.findIndex(h => h.id === this.currentEditId);
                if (idx !== -1) {
                    heirData.id = this.currentEditId;
                    this.stagedHeirs[idx] = heirData;
                }
            } else {
                // Persistent edit
                heirData.id = this.currentEditId;
                heirData.retireeId = this.selectedRetiree.id;
                this.updatePersistentBeneficiary(heirData);
                this.closeModal();
                return;
            }
        } else {
            // Add to Staged memory
            heirData.id = "stage_" + Date.now();
            this.stagedHeirs.push(heirData);
        }

        App.showToast(t("toast-staged-success-title"), t("toast-staged-success-desc"), "info");
        this.closeModal();
        this.render();
    },

    async updatePersistentBeneficiary(heirData) {
        try {
            await window.beneficiaryService.saveBeneficiary(heirData);
            App.showToast(t("toast-saved-success"), t("toast-deleted-benef-desc"), "success");
            this.render();
        } catch (err) {
            App.showToast(t("toast-save-failed-title") || "فشل الحفظ", err.message, "error");
        }
    },

    deleteStaged(id) {
        this.stagedHeirs = this.stagedHeirs.filter(h => h.id !== id);
        this.render();
        App.showToast(t("toast-unstaged-success-title"), t("toast-unstaged-success-desc"), "info");
    },

    async deletePersistent(id) {
        if (confirm(t("confirm-delete-beneficiary"))) {
            try {
                await window.beneficiaryService.removeBeneficiary(id);
                App.showToast(t("toast-unlinked-success-title"), t("toast-unlinked-success-desc"), "success");
                this.render();
            } catch (err) {
                App.showToast(t("toast-unlink-failed-title") || "فشل الفك", err.message, "error");
            }
        }
    },

    async commitWorkspaceHeirs() {
        if (this.stagedHeirs.length === 0) return;

        try {
            for (const heir of this.stagedHeirs) {
                delete heir.id; // Allow db auto-increment keying
                heir.retireeId = this.selectedRetiree.id;
                await window.beneficiaryService.saveBeneficiary(heir);
            }
            this.stagedHeirs = [];
            App.showToast(t("toast-commit-success-title"), t("toast-commit-success-desc"), "success");
            this.render();
        } catch (err) {
            App.showToast(t("toast-commit-failed-title") || "فشل الترحيل", err.message, "error");
        }
    },

    async render() {
        if (!this.selectedRetiree) return;

        // 1. Render Staged Grid
        let stagedHtml = "";
        if (this.stagedHeirs.length === 0) {
            stagedHtml = `<tr><td colspan="7" class="text-center" style="padding: 20px; color: var(--color-neutral-light);">${t("staged-empty")}</td></tr>`;
            if (this.btnCommit) this.btnCommit.disabled = true;
        } else {
            this.stagedHeirs.forEach(h => {
                const elBadge = h.eligibilityStatus === "Eligible" ? "badge-eligible" : "badge-not-eligible";
                stagedHtml += `
                    <tr>
                        <td style="font-weight:600;">${h.fullName}</td>
                        <td>${t(h.relationship)}</td>
                        <td>${t(h.maritalStatus)}</td>
                        <td>${t(h.employmentStatus)}${h.levelAttachment ? ` (${h.levelAttachment})` : ''}</td>
                        <td>${t(h.healthStatus)}</td>
                        <td><span class="badge ${elBadge}">${t(h.eligibilityStatus)}</span></td>
                        <td>
                            <div style="display:flex; gap: var(--sp-2);">
                                <button class="btn btn-outline btn-sm" onclick="window.beneficiaryUI.openModal(${JSON.stringify(h).replace(/"/g, '&quot;')})">
                                    <i class="fas fa-edit"></i>
                                </button>
                                <button class="btn btn-danger btn-sm" onclick="window.beneficiaryUI.deleteStaged('${h.id}')">
                                    <i class="fas fa-trash-alt"></i>
                                </button>
                            </div>
                        </td>
                    </tr>
                `;
            });
            if (this.btnCommit) this.btnCommit.disabled = false;
        }
        if (this.tempTableBody) this.tempTableBody.innerHTML = stagedHtml;

        // 2. Render Existing Permanent Heirs
        const existingHeirs = await window.beneficiaryService.getBeneficiariesForRetiree(this.selectedRetiree.id);
        let existHtml = "";
        if (existingHeirs.length === 0) {
            existHtml = `<tr><td colspan="7" class="text-center" style="padding: 20px; color: var(--color-neutral-light);">${t("no-registered-heirs")}</td></tr>`;
        } else {
            existingHeirs.forEach(h => {
                const elBadge = h.eligibilityStatus === "Eligible" ? "badge-eligible" : "badge-not-eligible";
                existHtml += `
                    <tr>
                        <td style="font-weight:600;">${h.fullName}</td>
                        <td>${t(h.relationship)}</td>
                        <td>${t(h.maritalStatus)}</td>
                        <td>${t(h.employmentStatus)}${h.levelAttachment ? ` (${h.levelAttachment})` : ''}</td>
                        <td>${t(h.healthStatus)}</td>
                        <td><span class="badge ${elBadge}">${t(h.eligibilityStatus)}</span></td>
                        <td>
                            <div style="display:flex; gap: var(--sp-2);">
                                <button class="btn btn-outline btn-sm" onclick="window.beneficiaryUI.openModal(${JSON.stringify(h).replace(/"/g, '&quot;')})">
                                    <i class="fas fa-edit"></i> ${t("action-edit")}
                                </button>
                                <button class="btn btn-outline btn-sm" onclick="window.beneficiaryUI.deletePersistent(${h.id})">
                                    <i class="fas fa-unlink"></i> ${t("action-unlink")}
                                </button>
                            </div>
                        </td>
                    </tr>
                `;
            });
        }
        if (this.existingTableBody) this.existingTableBody.innerHTML = existHtml;
    },

    printReport() {
        if (!this.selectedRetiree) {
            App.showToast("خطأ", "لا يوجد متقاعد محدد لطباعة تقريره", "error");
            return;
        }
        if (this.opinionTextarea) {
            this.opinionTextarea.value = "";
        }
        if (this.opinionModal) {
            this.opinionModal.style.display = "flex";
        }
    },

    closeOpinionModal() {
        if (this.opinionModal) {
            this.opinionModal.style.display = "none";
        }
    },

    async executePrint(opinionText) {
        try {
            await this.generatePrintReport(opinionText);
            window.print();
        } catch (error) {
            console.error("Print error:", error);
            App.showToast("خطأ في الطباعة", "حدث خطأ أثناء إعداد التقرير للطباعة", "error");
        }
    },

    async generatePrintReport(opinionText) {
        const retiree = this.selectedRetiree;
        if (!retiree) return;

        // Fetch all beneficiaries belonging to the retiree
        const beneficiaries = await window.beneficiaryService.getBeneficiariesForRetiree(retiree.id);
        
        // Generate current user
        let currentUserStr = "";
        if (window.authService && typeof window.authService.getCurrentUser === "function") {
            const user = window.authService.getCurrentUser();
            if (user) {
                currentUserStr = user.fullName || user.username || "";
            }
        }

        const formattedDate = new Date().toLocaleDateString("ar-YE", {
            year: "numeric",
            month: "long",
            day: "numeric"
        });

        // Build main report HTML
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
                تقرير الحالة الاجتماعية والمستفيدين للمتقاعد
            </div>
        `;

        // Add Retiree section
        html += `<div class="print-section-title">بيانات المتقاعد / المؤمن عليه</div>`;
        html += this.renderRetireeSection(retiree);

        // Add Beneficiaries table
        html += `<div class="print-section-title">جدول المستحقين (الورثة)</div>`;
        html += this.renderBeneficiariesTable(beneficiaries);

        // Add Researcher Opinion
        html += this.renderResearcherOpinion(opinionText);

        // Add Signatures Section
        html += `
            <div class="signature-section">
                <div class="signature-box">
                    <div class="signature-box-title">تعميد الإدارة</div>
                    <div class="signature-line">يوكل من يراه مناسباً للباحث</div>
                    <div style="margin-top: 15px;">
                        <div class="signature-line">اسم المشرف: _____________________</div>
                        <div class="signature-line">التوقيع: _____________________</div>
                    </div>
                </div>
                <div class="signature-box">
                    <div class="signature-box-title">الباحث المختص</div>
                    <div class="signature-line">اسم الباحث: _____________________</div>
                    <div class="signature-line">التوقيع: _____________________</div>
                </div>
            </div>
        `;

        // Add Footer
        html += `
            <div class="print-footer">
                <div>تاريخ الطباعة: ${formattedDate}</div>
                <div>الهيئة العامة للتأمينات والمعاشات</div>
                <div>اسم المستخدم: ${currentUserStr || "غير متوفر"}</div>
            </div>
        `;

        if (this.printReportArea) {
            this.printReportArea.innerHTML = html;
        }
    },

    renderRetireeSection(retiree) {
        const researchType = t(retiree.researchType) || retiree.researchType || "-";
        const category = retiree.category === "1" || retiree.category === "Heirs" ? "ورثة" : 
                         (retiree.category === "2" || retiree.category === "Living" ? "أحياء" : (t(retiree.category) || retiree.category || "-"));
        const dob = window.Formatters ? window.Formatters.formatDate(retiree.dob) : retiree.dob;
        const dod = retiree.dod ? (window.Formatters ? window.Formatters.formatDate(retiree.dod) : retiree.dod) : "-";
        const gov = t(retiree.addressGovernorate) || retiree.addressGovernorate || "-";

        return `
            <table class="retiree-info-table">
                <tr>
                    <td class="label">اسم المؤمن عليه / المتقاعد</td>
                    <td class="value" colspan="3" style="font-weight: bold; font-size: 11pt;">${retiree.name}</td>
                </tr>
                <tr>
                    <td class="label">الرقم التأميني</td>
                    <td class="value">${retiree.insuranceNumber}</td>
                    <td class="label">رقم الربط</td>
                    <td class="value">${retiree.linkingNumber || "-"}</td>
                </tr>
                <tr>
                    <td class="label">جهة العمل</td>
                    <td class="value">${retiree.employerName}</td>
                    <td class="label">نوع البحث</td>
                    <td class="value">${researchType}</td>
                </tr>
                <tr>
                    <td class="label">اسم أم المتوفي</td>
                    <td class="value">${retiree.motherName || "-"}</td>
                    <td class="label">جهة الصرف</td>
                    <td class="value">${retiree.paymentAuthority || "-"}</td>
                </tr>
                <tr>
                    <td class="label">فرع المحافظة</td>
                    <td class="value">${retiree.govBranch || "-"}</td>
                    <td class="label">الفئة</td>
                    <td class="value">${category}</td>
                </tr>
                <tr>
                    <td class="label">تاريخ الميلاد</td>
                    <td class="value">${dob || "-"}</td>
                    <td class="label">تاريخ الوفاة</td>
                    <td class="value">${dod}</td>
                </tr>
                <tr>
                    <td class="label">المحافظة</td>
                    <td class="value">${gov}</td>
                    <td class="label">المديرية</td>
                    <td class="value">${retiree.addressDistrict || "-"}</td>
                </tr>
                <tr>
                    <td class="label">المنزل والحارة</td>
                    <td class="value" colspan="3">${retiree.addressStreetHouse || "-"}</td>
                </tr>
            </table>
        `;
    },

    renderBeneficiariesTable(beneficiaries) {
        if (!beneficiaries || beneficiaries.length === 0) {
            return `
                <table class="benef-table">
                    <thead>
                        <tr>
                            <th>اسم المستحق رباعياً</th>
                            <th>صلة القرابة</th>
                            <th>تاريخ الميلاد</th>
                            <th>الحالة الاجتماعية</th>
                            <th>تاريخ الطلاق / الترمل</th>
                            <th>الحالة المهنية</th>
                            <th>الحالة الصحية</th>
                            <th>الاستحقاق</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td colspan="8" style="text-align: center; padding: 15px; color: #666;">لا يوجد مستحقين مسجلين لهذا المتقاعد</td>
                        </tr>
                    </tbody>
                </table>
            `;
        }

        let rows = "";
        beneficiaries.forEach(b => {
            const rel = t(b.relationship) || b.relationship || "-";
            const dob = window.Formatters ? window.Formatters.formatDate(b.dob) : b.dob;
            const marital = t(b.maritalStatus) || b.maritalStatus || "-";
            const divDate = b.divorceWidowhoodDate ? (window.Formatters ? window.Formatters.formatDate(b.divorceWidowhoodDate) : b.divorceWidowhoodDate) : "-";
            const emp = (t(b.employmentStatus) || b.employmentStatus || "-") + (b.levelAttachment ? ` (${b.levelAttachment})` : "");
            const health = t(b.healthStatus) || b.healthStatus || "-";
            const elig = b.eligibilityStatus === "Eligible" ? "مستحق" : "غير مستحق";

            rows += `
                <tr>
                    <td style="font-weight: bold;">${b.fullName}</td>
                    <td>${rel}</td>
                    <td>${dob || "-"}</td>
                    <td>${marital}</td>
                    <td>${divDate}</td>
                    <td>${emp}</td>
                    <td>${health}</td>
                    <td>${elig}</td>
                </tr>
            `;
        });

        return `
            <table class="benef-table">
                <thead>
                    <tr>
                        <th>اسم المستحق رباعياً</th>
                        <th>صلة القرابة</th>
                        <th>تاريخ الميلاد</th>
                        <th>الحالة الاجتماعية</th>
                        <th>تاريخ الطلاق / الترمل</th>
                        <th>الحالة المهنية</th>
                        <th>الحالة الصحية</th>
                        <th>الاستحقاق</th>
                    </tr>
                </thead>
                <tbody>
                    ${rows}
                </tbody>
            </table>
        `;
    },

    renderResearcherOpinion(opinionText) {
        return `
            <div class="opinion-section">
                <div class="opinion-title">رأي الباحث</div>
                <div class="opinion-content">${opinionText || "لم يتم تدوين أي رأي للباحث."}</div>
            </div>
        `;
    }
};
