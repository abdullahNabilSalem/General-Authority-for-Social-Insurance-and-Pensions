/* ==========================================================================
   GASSP ENTERPRISE PORTAL - MAIN APPLICATION CONTROLLER
   Coordinates SPA transitions, toast management, responsive layouts, and visual states
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    App.init();
});

const App = {
    init() {
        this.cacheDOM();
        this.bindEvents();
        this.initTheme();
        this.initLanguage();
        
        // Show default section (Dashboard)
        this.navigateTo("dashboard");
    },

    cacheDOM() {
        this.sidebarLinks = document.querySelectorAll(".menu-item");
        this.sections = document.querySelectorAll(".app-section");
        this.menuToggle = document.querySelector(".menu-toggle");
        this.sidebar = document.querySelector(".app-sidebar");
        this.overlay = document.querySelector(".sidebar-overlay");
        this.breadcrumbList = document.querySelector(".breadcrumb-list");
        this.toastContainer = document.getElementById("toastContainer");
        this.themeBtn = document.getElementById("themeToggleBtn");
        this.themeIcon = this.themeBtn ? this.themeBtn.querySelector("i") : null;
        this.globalSearchInput = document.getElementById("globalSearchInput");
        this.langBtn = document.getElementById("languageSwitchBtn");
    },

    bindEvents() {
        // Navigation clicks
        this.sidebarLinks.forEach(link => {
            link.addEventListener("click", (e) => {
                e.preventDefault();
                const targetSection = link.getAttribute("data-section");
                if (targetSection) {
                    this.navigateTo(targetSection);
                    this.closeSidebarDrawer();
                }
            });
        });

        // Mobile drawer toggles
        if (this.menuToggle) {
            this.menuToggle.addEventListener("click", () => this.toggleSidebarDrawer());
        }
        if (this.overlay) {
            this.overlay.addEventListener("click", () => this.closeSidebarDrawer());
        }

        // Theme toggle
        if (this.themeBtn) {
            this.themeBtn.addEventListener("click", () => this.toggleTheme());
        }

        // Language switch
        if (this.langBtn) {
            this.langBtn.addEventListener("click", (e) => {
                e.preventDefault();
                this.toggleLanguage();
            });
        }

        // Global search redirect
        if (this.globalSearchInput) {
            this.globalSearchInput.addEventListener("keydown", (e) => {
                if (e.key === "Enter") {
                    const query = this.globalSearchInput.value.trim();
                    if (query) {
                        this.handleGlobalSearch(query);
                    }
                }
            });
        }
    },

    // SPA Navigation Controller
    navigateTo(sectionId) {
        // Toggle pages visibility
        this.sections.forEach(section => {
            if (section.id === `${sectionId}-section`) {
                section.style.display = "block";
            } else {
                section.style.display = "none";
            }
        });

        // Toggle active menu link
        this.sidebarLinks.forEach(link => {
            if (link.getAttribute("data-section") === sectionId) {
                link.classList.add("active");
            } else {
                link.classList.remove("active");
            }
        });

        // Update breadcrumb navigation
        this.updateBreadcrumbs(sectionId);

        // Notify controllers to refresh views
        this.dispatchPageLoadEvent(sectionId);
    },

    updateBreadcrumbs(sectionId) {
        if (!this.breadcrumbList) return;

        const mapping = {
            "dashboard": t("dashboard"),
            "research": t("research"),
            "retirees": t("retirees"),
            "beneficiaries": t("beneficiaries"),
            "beneficiaries-list": t("beneficiaries-list"),
            "reports": t("reports"),
            "statistics": t("statistics"),
            "settings": t("settings")
        };

        const pageLabel = mapping[sectionId] || t("home");
        
        let html = `
            <li class="breadcrumb-item"><a href="#" onclick="App.navigateTo('dashboard'); return false;"><i class="fas fa-home"></i> ${t("home")}</a></li>
            <li class="breadcrumb-separator"><i class="fas fa-chevron-right"></i></li>
        `;

        if (sectionId !== "dashboard") {
            html += `<li class="breadcrumb-item active">${pageLabel}</li>`;
        } else {
            html = `<li class="breadcrumb-item active"><i class="fas fa-home"></i> ${t("dashboard-summary")}</li>`;
        }

        this.breadcrumbList.innerHTML = html;
    },

    initLanguage() {
        const savedLang = localStorage.getItem("gassp-lang") || "en";
        document.documentElement.setAttribute("lang", savedLang);
        document.documentElement.setAttribute("dir", savedLang === "ar" ? "rtl" : "ltr");
        this.translatePage();
    },

    toggleLanguage() {
        const currentLang = document.documentElement.getAttribute("lang") || "en";
        const newLang = currentLang === "en" ? "ar" : "en";
        
        document.documentElement.setAttribute("lang", newLang);
        document.documentElement.setAttribute("dir", newLang === "ar" ? "rtl" : "ltr");
        localStorage.setItem("gassp-lang", newLang);
        
        this.translatePage();
        
        // Notify other components to re-translate and re-draw their lists
        document.dispatchEvent(new CustomEvent("gassp:language:change", { detail: { lang: newLang } }));
        
        const successMsg = newLang === "ar" ? "تم تحويل لغة الواجهة إلى العربية." : "Interface language changed to English.";
        const successTitle = newLang === "ar" ? "تم تغيير اللغة" : "Language Swapped";
        this.showToast(successTitle, successMsg, "success");
    },

    translatePage() {
        // Find all elements with data-i18n
        const els = document.querySelectorAll("[data-i18n]");
        els.forEach(el => {
            const key = el.getAttribute("data-i18n");
            const icon = el.querySelector("i");
            const textVal = t(key);
            
            if (icon) {
                // Keep the icon structure
                el.innerHTML = "";
                el.appendChild(icon);
                if (textVal && textVal !== key) {
                    const textNode = document.createTextNode(" " + textVal);
                    el.appendChild(textNode);
                }
            } else {
                el.textContent = textVal;
            }
        });

        // Translate placeholders
        const placeholders = document.querySelectorAll("[data-i18n-placeholder]");
        placeholders.forEach(el => {
            const key = el.getAttribute("data-i18n-placeholder");
            el.placeholder = t(key);
        });

        // Translate titles
        const titles = document.querySelectorAll("[data-i18n-title]");
        titles.forEach(el => {
            const key = el.getAttribute("data-i18n-title");
            el.title = t(key);
        });
        
        // Redo active page breadcrumb
        const activeItem = document.querySelector(".menu-item.active");
        if (activeItem) {
            this.updateBreadcrumbs(activeItem.getAttribute("data-section"));
        }
    },

    dispatchPageLoadEvent(sectionId) {
        const eventName = `gassp:page:${sectionId}`;
        const event = new CustomEvent(eventName);
        document.dispatchEvent(event);
    },

    // Mobile Sidebar Drawer Control
    toggleSidebarDrawer() {
        if (this.sidebar && this.overlay) {
            this.sidebar.classList.toggle("open");
            this.overlay.classList.toggle("active");
        }
    },

    closeSidebarDrawer() {
        if (this.sidebar && this.overlay) {
            this.sidebar.classList.remove("open");
            this.overlay.classList.remove("active");
        }
    },

    // Theme Controller (Light/Dark Mode)
    initTheme() {
        const savedTheme = localStorage.getItem("gassp-theme") || "light";
        document.documentElement.setAttribute("data-theme", savedTheme);
        this.updateThemeUI(savedTheme);
    },

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute("data-theme");
        const newTheme = currentTheme === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", newTheme);
        localStorage.setItem("gassp-theme", newTheme);
        this.updateThemeUI(newTheme);
        this.showToast("Theme Updated", `Switched to ${newTheme} interface mode.`, "info");
    },

    updateThemeUI(theme) {
        if (!this.themeIcon) return;
        if (theme === "dark") {
            this.themeIcon.className = "fas fa-sun";
            document.body.style.setProperty("--color-neutral-bg", "#121212");
            document.body.style.setProperty("--color-neutral-surface", "#1E1E1E");
            document.body.style.setProperty("--color-neutral-border", "#2D2D2D");
            document.body.style.setProperty("--color-neutral-dark", "#FFFFFF");
            document.body.style.setProperty("--color-neutral-gray", "#B3B3B3");
            document.body.style.setProperty("--color-neutral-hover", "#292929");
        } else {
            this.themeIcon.className = "fas fa-moon";
            document.body.style.setProperty("--color-neutral-bg", "#FDFBF7");
            document.body.style.setProperty("--color-neutral-surface", "#FFFFFF");
            document.body.style.setProperty("--color-neutral-border", "#E8E6E0");
            document.body.style.setProperty("--color-neutral-dark", "#1E1E1E");
            document.body.style.setProperty("--color-neutral-gray", "#4A4A4A");
            document.body.style.setProperty("--color-neutral-hover", "#F5F3ED");
        }
    },

    // Toast Alert Dispatcher
    showToast(title, message, type = "success") {
        if (!this.toastContainer) return;

        const toast = document.createElement("div");
        toast.className = `toast toast-${type}`;

        const icons = {
            success: "fas fa-check-circle",
            error: "fas fa-exclamation-circle",
            warning: "fas fa-exclamation-triangle",
            info: "fas fa-info-circle"
        };

        toast.innerHTML = `
            <div class="toast-icon"><i class="${icons[type] || icons.info}"></i></div>
            <div class="toast-content">
                <div class="toast-title">${title}</div>
                <div class="toast-message">${message}</div>
            </div>
            <div class="toast-close"><i class="fas fa-times"></i></div>
        `;

        this.toastContainer.appendChild(toast);

        // Bind close button click
        toast.querySelector(".toast-close").addEventListener("click", () => {
            toast.remove();
        });

        // Auto remove toast after 4 seconds
        setTimeout(() => {
            if (toast.parentNode) {
                toast.style.animation = "toastSlideIn 0.3s reverse forwards";
                setTimeout(() => toast.remove(), 300);
            }
        }, 4000);
    },

    // Global Search Bar Handler
    handleGlobalSearch(query) {
        // Determine whether search term fits a number (insurance/linking number) or name
        // Set search field and redirect to retirees management
        this.navigateTo("retirees");
        
        // Wait briefly for retirees page controller to initialize
        setTimeout(() => {
            const retireesFilterInput = document.getElementById("retireeSearchName");
            const filterForm = document.getElementById("retireesFilterForm");
            
            if (retireesFilterInput) {
                retireesFilterInput.value = query;
                // Dispatch input event to trigger automatic filtering
                retireesFilterInput.dispatchEvent(new Event("input"));
                this.showToast("Search Executed", `Filtering retirees for "${query}"`, "info");
            }
        }, 100);
    }
};
