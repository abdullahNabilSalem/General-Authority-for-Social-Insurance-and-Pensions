/* ==========================================================================
   GASSP ENTERPRISE PORTAL - CORE CO-ORDINATOR
   Initializes page navigation, database structures, and backing integrations
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    App.init();
});

const App = {
    async init() {
        this.cacheDOM();
        this.initLanguage();
        this.bindEvents();

        // 1. Initialize IndexedDB database and seed default users
        try {
            await window.DBConnection.open();
            await window.authService.seedDefaultUser();
        } catch (err) {
            this.showToast(t("toast-db-failed-title"), t("toast-db-failed-desc"), "error");
        }

        // 2. Check and enforce authentication status
        this.checkAuthState();

        // 3. Initialize visual theme and settings controllers
        if (window.settingsUI) {
            window.settingsUI.init();
        }
    },

    cacheDOM() {
        this.menuItems = document.querySelectorAll(".menu-item");
        this.sections = document.querySelectorAll(".app-section");
        this.breadcrumbCurrentPage = document.getElementById("breadcrumbCurrentPage");
        this.toastContainer = document.getElementById("toastContainer");
        this.importFileInput = document.getElementById("importFile");
        this.languageSwitchBtn = document.getElementById("languageSwitchBtn");

        // Authentication Elements
        this.appContainer = document.getElementById("appContainer");
        this.loginSection = document.getElementById("loginSection");
        this.logoutSection = document.getElementById("logoutSection");
        this.loginForm = document.getElementById("loginForm");
        this.btnTogglePassword = document.getElementById("btnTogglePassword");
        this.btnSidebarLogout = document.getElementById("btnSidebarLogout");
        this.btnRelogin = document.getElementById("btnRelogin");
        this.sidebarUserName = document.getElementById("sidebarUserName");
        this.sidebarUserRole = document.getElementById("sidebarUserRole");

        // Registration Elements
        this.loginCard = document.getElementById("loginCard");
        this.registerCard = document.getElementById("registerCard");
        this.registerForm = document.getElementById("registerForm");
        this.linkToRegister = document.getElementById("linkToRegister");
        this.linkToLogin = document.getElementById("linkToLogin");
        this.btnToggleRegPassword = document.getElementById("btnToggleRegPassword");
    },

    bindEvents() {
        // Language Switcher Button
        if (this.languageSwitchBtn) {
            this.languageSwitchBtn.addEventListener("click", (e) => {
                e.preventDefault();
                this.toggleLanguage();
            });
        }

        // SPA Sidebar navigation links
        this.menuItems.forEach(item => {
            item.addEventListener("click", (e) => {
                e.preventDefault();
                const target = item.getAttribute("data-section");
                this.navigateTo(target);
            });
        });

        // Authentication Form Submit
        if (this.loginForm) {
            this.loginForm.addEventListener("submit", async (e) => {
                e.preventDefault();
                const username = document.getElementById("loginUsername").value;
                const password = document.getElementById("loginPassword").value;
                try {
                    const sessionUser = await window.authService.login(username, password);
                    this.showToast(t("toast-login-success-title"), t("toast-welcome-msg", { name: sessionUser.fullName }), "success");
                    this.checkAuthState();
                    // Clear inputs
                    document.getElementById("loginUsername").value = "";
                    document.getElementById("loginPassword").value = "";
                } catch (err) {
                    this.showToast(t("toast-login-failed-title"), t(err.message), "error");
                }
            });
        }

        // Password Visibility Toggle
        if (this.btnTogglePassword) {
            this.btnTogglePassword.addEventListener("click", (e) => {
                e.preventDefault();
                const passInput = document.getElementById("loginPassword");
                const icon = this.btnTogglePassword.querySelector("i");
                if (passInput.type === "password") {
                    passInput.type = "text";
                    icon.className = "fas fa-eye-slash";
                } else {
                    passInput.type = "password";
                    icon.className = "fas fa-eye";
                }
            });
        }

        // Toggle view between Login and Register Cards
        if (this.linkToRegister) {
            this.linkToRegister.addEventListener("click", (e) => {
                e.preventDefault();
                if (this.loginCard) this.loginCard.style.display = "none";
                if (this.registerCard) this.registerCard.style.display = "flex";
            });
        }
        if (this.linkToLogin) {
            this.linkToLogin.addEventListener("click", (e) => {
                e.preventDefault();
                if (this.registerCard) this.registerCard.style.display = "none";
                if (this.loginCard) this.loginCard.style.display = "flex";
            });
        }

        // Register Password Visibility Toggle
        if (this.btnToggleRegPassword) {
            this.btnToggleRegPassword.addEventListener("click", (e) => {
                e.preventDefault();
                const passInput = document.getElementById("registerPassword");
                const icon = this.btnToggleRegPassword.querySelector("i");
                if (passInput.type === "password") {
                    passInput.type = "text";
                    icon.className = "fas fa-eye-slash";
                } else {
                    passInput.type = "password";
                    icon.className = "fas fa-eye";
                }
            });
        }

        // Registration Form Submit
        if (this.registerForm) {
            this.registerForm.addEventListener("submit", async (e) => {
                e.preventDefault();
                const fullName = document.getElementById("registerFullName").value.trim();
                const username = document.getElementById("registerUsername").value.trim();
                const password = document.getElementById("registerPassword").value;
                const role = document.getElementById("registerRole").value;

                try {
                    await window.authService.register({ username, password, fullName, role });
                    this.showToast(t("toast-register-success-title"), t("toast-register-success-desc"), "success");
                    this.registerForm.reset();
                    // Switch back to Login card
                    if (this.registerCard) this.registerCard.style.display = "none";
                    if (this.loginCard) this.loginCard.style.display = "flex";
                } catch (err) {
                    this.showToast(t("toast-register-failed-title"), t(err.message), "error");
                }
            });
        }

        // Sidebar Logout Button click listener
        if (this.btnSidebarLogout) {
            this.btnSidebarLogout.addEventListener("click", (e) => {
                e.preventDefault();
                window.authService.logout();
                this.showToast(t("toast-logout-title"), t("toast-logout-desc"), "info");
                this.checkAuthState(true); // display logged out screen
            });
        }

        // Relogin Button on Logout screen
        if (this.btnRelogin) {
            this.btnRelogin.addEventListener("click", (e) => {
                e.preventDefault();
                if (this.logoutSection) this.logoutSection.style.display = "none";
                if (this.loginSection) this.loginSection.style.display = "flex";
                // Reset card displays
                if (this.loginCard) this.loginCard.style.display = "flex";
                if (this.registerCard) this.registerCard.style.display = "none";
            });
        }
    },

    initLanguage() {
        const savedLang = localStorage.getItem("gassp_lang") || "ar";
        document.documentElement.setAttribute("lang", savedLang);
        document.documentElement.setAttribute("dir", savedLang === "ar" ? "rtl" : "ltr");
        this.translatePage();
    },

    toggleLanguage() {
        const currentLang = document.documentElement.getAttribute("lang") || "ar";
        const newLang = currentLang === "ar" ? "en" : "ar";
        document.documentElement.setAttribute("lang", newLang);
        document.documentElement.setAttribute("dir", newLang === "ar" ? "rtl" : "ltr");
        localStorage.setItem("gassp_lang", newLang);
        this.translatePage();
        document.dispatchEvent(new CustomEvent("gassp:language:change", { detail: { language: newLang } }));
    },

    translatePage() {
        const els = document.querySelectorAll("[data-i18n]");
        els.forEach(el => {
            const key = el.getAttribute("data-i18n");
            const icon = el.querySelector("i");
            let translated = t(key);
            if (icon) {
                el.innerHTML = "";
                el.appendChild(icon);
                el.appendChild(document.createTextNode(" " + translated));
            } else {
                el.textContent = translated;
            }
        });

        const placeholders = document.querySelectorAll("[data-i18n-placeholder]");
        placeholders.forEach(el => {
            const key = el.getAttribute("data-i18n-placeholder");
            el.setAttribute("placeholder", t(key));
        });

        const titles = document.querySelectorAll("[data-i18n-title]");
        titles.forEach(el => {
            const key = el.getAttribute("data-i18n-title");
            el.setAttribute("title", t(key));
        });

        if (this.languageSwitchBtn) {
            const icon = this.languageSwitchBtn.querySelector("i") || document.createElement("i");
            icon.className = "fas fa-globe";
            this.languageSwitchBtn.innerHTML = "";
            this.languageSwitchBtn.appendChild(icon);
            this.languageSwitchBtn.appendChild(document.createTextNode(" " + t("language-switch")));
        }

        const separatorIcon = document.querySelector(".breadcrumb-separator i");
        if (separatorIcon) {
            const currentLang = document.documentElement.getAttribute("lang") || "ar";
            if (currentLang === "ar") {
                separatorIcon.className = "fas fa-chevron-left";
            } else {
                separatorIcon.className = "fas fa-chevron-right";
            }
        }

        this.updateBreadcrumbs();
    },

    updateBreadcrumbs() {
        if (!this.activeSection) this.activeSection = "dashboard";
        if (this.breadcrumbCurrentPage) {
            const activeMenuItem = document.querySelector(`.menu-item[data-section="${this.activeSection}"] span[data-i18n]`);
            if (activeMenuItem) {
                const key = activeMenuItem.getAttribute("data-i18n");
                this.breadcrumbCurrentPage.textContent = t(key);
            }
        }
    },

    checkAuthState(isLoggedOut = false) {
        const user = window.authService.getCurrentUser();
        if (user) {
            // Authenticated: hide overlays, show app
            if (this.loginSection) this.loginSection.style.display = "none";
            if (this.logoutSection) this.logoutSection.style.display = "none";
            if (this.appContainer) this.appContainer.style.display = "grid";

            // Populate user details in sidebar
            if (this.sidebarUserName) this.sidebarUserName.textContent = user.fullName;
            if (this.sidebarUserRole) this.sidebarUserRole.textContent = t(user.role) || user.role;

            // Load default view
            this.navigateTo("dashboard");
        } else {
            // Not authenticated: hide app container, show login/logout screen
            if (this.appContainer) this.appContainer.style.display = "none";

            if (isLoggedOut) {
                if (this.loginSection) this.loginSection.style.display = "none";
                if (this.logoutSection) this.logoutSection.style.display = "flex";
            } else {
                if (this.logoutSection) this.logoutSection.style.display = "none";
                if (this.loginSection) this.loginSection.style.display = "flex";
                // Reset login view to show login card by default
                if (this.loginCard) this.loginCard.style.display = "flex";
                if (this.registerCard) this.registerCard.style.display = "none";
            }
        }
    },

    navigateTo(sectionId) {
        this.activeSection = sectionId;
        // Toggle view sections
        this.sections.forEach(sec => {
            if (sec.id === `${sectionId}-section`) {
                sec.style.display = "block";
            } else {
                sec.style.display = "none";
            }
        });

        // Toggle active menu items
        this.menuItems.forEach(item => {
            if (item.getAttribute("data-section") === sectionId) {
                item.classList.add("active");
            } else {
                item.classList.remove("active");
            }
        });

        this.updateBreadcrumbs();

        // Load page-specific datasets
        if (sectionId === "dashboard") {
            this.updateDashboardKPIs();
        } else if (sectionId === "retirees") {
            window.retireeUI.init();
        } else if (sectionId === "beneficiaries") {
            window.beneficiaryUI.init();
        } else if (sectionId === "reports") {
            window.reportsUI.init();
        } else if (sectionId === "settings") {
            window.settingsUI.init();
        }
    },

    async updateDashboardKPIs() {
        try {
            const retireesList = await window.retireesRepo.getAllRetirees();
            const beneficiariesList = await window.beneficiariesRepo.getAllBeneficiaries();

            document.getElementById("kpiTotalRetirees").innerText = retireesList.length;
            document.getElementById("kpiTotalBeneficiaries").innerText = beneficiariesList.length;
        } catch (err) {
            console.error("Failed to load dashboard KPIs:", err);
        }
    },

    /**
     * Display a floating custom toast notification alerts
     * @param {String} title 
     * @param {String} message 
     * @param {String} type "success", "error", "warning", "info"
     */
    showToast(title, message, type = "success") {
        if (!this.toastContainer) return;

        const toast = document.createElement("div");
        toast.className = `toast toast-${type}`;

        const iconClass = {
            success: "fa-check-circle",
            error: "fa-exclamation-circle",
            warning: "fa-exclamation-triangle",
            info: "fa-info-circle"
        }[type];

        toast.innerHTML = `
            <i class="fas ${iconClass} toast-icon"></i>
            <div class="toast-body">
                <span class="toast-title">${title}</span>
                <span class="toast-message">${message}</span>
            </div>
        `;

        this.toastContainer.appendChild(toast);

        // Auto remove toast after 4 seconds
        setTimeout(() => {
            toast.style.opacity = "0";
            setTimeout(() => toast.remove(), 500);
        }, 4000);
    },

    /**
     * Handles clicking the backup import process button
     */
    async handleImportBackup() {
        const file = this.importFileInput.files[0];
        if (!file) {
            this.showToast(t("toast-import-warn-title"), t("toast-import-warn-desc"), "warning");
            return;
        }

        const mode = document.querySelector('input[name="importMode"]:checked').value;

        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const parsedData = JSON.parse(e.target.result);
                const result = await window.backupService.importBackup(parsedData, mode);
                this.showToast(t("toast-import-success-title"), t("toast-import-success-desc", { retirees: result.importedRetirees, beneficiaries: result.importedBeneficiaries }), "success");
                this.importFileInput.value = ""; // Clear file selector
            } catch (err) {
                this.showToast(t("toast-import-failed-title"), err.message, "error");
            }
        };
        reader.readAsText(file);
    },

    /**
     * Seeds mock database with 1000 retirees and 2000 beneficiaries for verification
     */
    async seedData() {
        const confirmSeed = confirm(t("confirm-seed-demo"));
        if (!confirmSeed) return;

        try {
            // Dropdowns categories and governors
            const categories = ["Heirs", "Living"];
            const govs = ["Sanaa", "Aden", "Taiz", "Ibb", "Hodeidah", "Mukalla", "Sayun", "Shabwah", "AlMahrah", "Lahj", "AlDhale", "Marib", "Socotra", "Abyan", "Amran", "Dhamar", "Saada", "AlJawf", "AlBayda", "AlMahwit", "Hajjah"];
            const firstNames = ["علي", "محمد", "عبدالله", "أحمد", "حسين", "خالد", "حسن", "ياسر", "سعيد", "صالح"];
            const middleNames = ["صالح", "حسين", "ناصر", "علي", "سالم", "مقبل", "محسن", "عبده", "عادل", "ماجد"];
            const lastNames = ["الكاف", "اليماني", "الحداد", "العولقي", "الحبيشي", "الديلمي", "الخولاني", "القدسي", "الشعبي"];

            const rels = ["Wife", "Son", "Daughter", "Mother", "Father"];
            const employment = ["Housewife", "Student", "Unemployed", "Minor"];

            this.showToast(t("toast-seed-in-progress"), t("toast-seed-in-progress-desc"), "info");

            for (let i = 1; i <= 1000; i++) {
                const insNo = String(100000000 + i);
                const linkNo = String(80000000 + i);
                const name = `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${middleNames[Math.floor(Math.random() * middleNames.length)]} ${lastNames[Math.floor(Math.random() * lastNames.length)]}`;

                const retiree = {
                    insuranceNumber: insNo,
                    name: name,
                    linkingNumber: linkNo,
                    category: categories[Math.floor(Math.random() * categories.length)],
                    employerName: "المؤسسة العامة للكهرباء",
                    dob: "1960-05-15",
                    addressGovernorate: govs[Math.floor(Math.random() * govs.length)],
                    addressDistrict: "المديرية الافتراضية",
                    addressStreetHouse: "الشارع العام، منزل 5",
                    status: "Eligible",
                    dod: null
                };

                const retireeId = await window.retireesRepo.addRetiree(retiree);

                // Add 2 beneficiaries under this retiree
                for (let b = 1; b <= 2; b++) {
                    const bName = `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${middleNames[Math.floor(Math.random() * middleNames.length)]} ${lastNames[Math.floor(Math.random() * lastNames.length)]}`;
                    const beneficiary = {
                        retireeId: retireeId,
                        fullName: bName,
                        dob: "2005-08-20",
                        relationship: rels[Math.floor(Math.random() * rels.length)],
                        maritalStatus: "Single",
                        employmentStatus: employment[Math.floor(Math.random() * employment.length)],
                        levelAttachment: "",
                        healthStatus: "Healthy",
                        gender: Math.random() > 0.5 ? "Male" : "Female",
                        divorceWidowhoodDate: "",
                        eligibilityStatus: "Eligible"
                    };
                    await window.beneficiariesRepo.addBeneficiary(beneficiary);
                }
            }

            this.showToast(t("toast-seed-success-title"), t("toast-seed-success"), "success");
            this.updateDashboardKPIs();
        } catch (err) {
            this.showToast(t("toast-seed-failed-title"), err.message, "error");
        }
    }
};
