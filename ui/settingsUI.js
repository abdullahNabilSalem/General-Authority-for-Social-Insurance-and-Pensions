/* ==========================================================================
   SYSTEM CONFIGURATIONS & SETTINGS UI CONTROLLER
   Manages user preferences, pension rules, visual theme toggles, and session locks
   ========================================================================== */

window.settingsUI = {
    initialized: false,
    idleTimer: null,

    // Default settings values
    defaults: {
        branch: "Sana'a",
        timeout: "0", // Disabled by default
        requireSecondLevel: false,
        enableRealSync: false,
        theme: "light"
    },

    init() {
        this.cacheDOM();
        this.bindEvents();
        this.loadSettings();
        this.applyTheme(this.getSetting("theme") || "light");
        this.setupIdleTimer();
        this.initialized = true;
    },

    cacheDOM() {
        this.defaultBranchSelect = document.getElementById("settingsDefaultBranch");
        this.timeoutSelect = document.getElementById("settingsTimeout");
        this.requireSecondLevelChk = document.getElementById("settingsRequireSecondLevel");
        this.enableRealSyncChk = document.getElementById("settingsEnableRealSync");

        this.btnSave = document.getElementById("settingsBtnSave");
        this.btnResetSystem = document.getElementById("settingsBtnResetSystem");
    },

    bindEvents() {
        if (this.initialized) return;

        // Save settings event
        if (this.btnSave) {
            this.btnSave.addEventListener("click", (e) => {
                e.preventDefault();
                this.saveSettings();
            });
        }

        // Wipe system event
        if (this.btnResetSystem) {
            this.btnResetSystem.addEventListener("click", (e) => {
                e.preventDefault();
                this.resetSystem();
            });
        }

        // Theme radio click listeners (immediate preview for amazing UX)
        const themeRadios = document.querySelectorAll('input[name="settingsTheme"]');
        themeRadios.forEach(radio => {
            radio.addEventListener("change", (e) => {
                this.applyTheme(e.target.value);
            });
        });
    },

    /**
     * Retrieve setting from localStorage with default fallback
     */
    getSetting(key) {
        const stored = localStorage.getItem(`gassp_${key}`);
        if (stored === null) {
            return this.defaults[key];
        }
        try {
            return JSON.parse(stored);
        } catch (e) {
            return stored;
        }
    },

    /**
     * Persist setting in localStorage
     */
    setSetting(key, value) {
        localStorage.setItem(`gassp_${key}`, JSON.stringify(value));
    },

    /**
     * Load stored values and display in form fields
     */
    loadSettings() {
        if (this.defaultBranchSelect) this.defaultBranchSelect.value = this.getSetting("branch");
        if (this.timeoutSelect) this.timeoutSelect.value = this.getSetting("timeout");
        
        if (this.requireSecondLevelChk) this.requireSecondLevelChk.checked = this.getSetting("requireSecondLevel");
        if (this.enableRealSyncChk) this.enableRealSyncChk.checked = this.getSetting("enableRealSync");

        const activeTheme = this.getSetting("theme");
        const activeRadio = document.querySelector(`input[name="settingsTheme"][value="${activeTheme}"]`);
        if (activeRadio) activeRadio.checked = true;
    },

    /**
     * Save all settings parameters
     */
    saveSettings() {
        try {
            // Read inputs
            const branch = this.defaultBranchSelect ? this.defaultBranchSelect.value : this.defaults.branch;
            const timeout = this.timeoutSelect ? this.timeoutSelect.value : this.defaults.timeout;
            const requireSecondLevel = this.requireSecondLevelChk ? this.requireSecondLevelChk.checked : this.defaults.requireSecondLevel;
            const enableRealSync = this.enableRealSyncChk ? this.enableRealSyncChk.checked : this.defaults.enableRealSync;

            const selectedRadio = document.querySelector('input[name="settingsTheme"]:checked');
            const theme = selectedRadio ? selectedRadio.value : this.defaults.theme;

            // Save to storage
            this.setSetting("branch", branch);
            this.setSetting("timeout", timeout);
            this.setSetting("requireSecondLevel", requireSecondLevel);
            this.setSetting("enableRealSync", enableRealSync);
            this.setSetting("theme", theme);

            // Apply immediately
            this.applyTheme(theme);
            this.setupIdleTimer();

            App.showToast(t("toast-settings-saved-title"), t("toast-settings-saved-desc"), "success");
        } catch (err) {
            App.showToast(t("toast-save-failed-title") || "فشل الحفظ", err.message, "error");
        }
    },

    /**
     * Apply Light/Dark visual theme to document shell
     */
    applyTheme(theme) {
        document.documentElement.setAttribute("data-theme", theme);
    },

    /**
     * Configures the user activity inactivity lock timeout
     */
    setupIdleTimer() {
        // Clear any existing listener hooks
        if (this.idleEventsBound) {
            this.idleEventsBound.forEach(item => {
                document.removeEventListener(item.event, item.handler);
            });
        }
        if (this.idleTimer) clearTimeout(this.idleTimer);
        
        const timeoutSeconds = parseInt(this.getSetting("timeout"));
        if (timeoutSeconds <= 0) {
            this.idleEventsBound = null;
            return; // Disabled
        }

        const resetTimer = () => {
            if (this.idleTimer) clearTimeout(this.idleTimer);
            this.idleTimer = setTimeout(() => {
                this.lockPortalSession();
            }, timeoutSeconds * 1000);
        };

        const events = ["mousemove", "mousedown", "keypress", "touchstart", "scroll"];
        this.idleEventsBound = events.map(evtName => {
            const boundHandler = () => resetTimer();
            document.addEventListener(evtName, boundHandler);
            return { event: evtName, handler: boundHandler };
        });

        resetTimer();
    },

    /**
     * Terminate session on inactivity timeout
     */
    lockPortalSession() {
        if (this.idleTimer) clearTimeout(this.idleTimer);
        
        // Log out user
        if (window.authService.getCurrentUser()) {
            window.authService.logout();
            App.checkAuthState(true); // Switch to logout success screen
            App.showToast(t("toast-security-alert-title"), t("toast-security-alert-desc"), "warning");
        }
    },

    /**
     * Formats custom pension calculation values for reports table based on settings rules
     */
    calculatePension(category, heirsCount) {
        const rules = {
            Heirs: 50000,
            Living: 55000,
            Civilian: 45000,
            Military: 60000,
            "Security Force": 55000,
            heirAllowance: 5000,
            deductionRate: 1.5
        };

        const base = rules[category] || rules.Civilian;
        const allowance = heirsCount * rules.heirAllowance;
        const gross = base + allowance;
        const deduction = gross * (rules.deductionRate / 100);
        const net = gross - deduction;

        return Math.round(net);
    },

    /**
     * Clear local cached databases & IndexedDB store
     */
    async resetSystem() {
        const confirmWipe = confirm(t("confirm-reset-db"));
        if (!confirmWipe) return;

        try {
            if (this.idleTimer) clearTimeout(this.idleTimer);
            
            // Clear localStorage settings
            const keys = Object.keys(localStorage);
            keys.forEach(k => {
                if (k.startsWith("gassp_")) localStorage.removeItem(k);
            });

            // Wipe IndexedDB tables
            const db = await window.DBConnection.open();
            
            const wipeTable = (storeName) => {
                return new Promise((resolve, reject) => {
                    const transaction = db.transaction(storeName, "readwrite");
                    const store = transaction.objectStore(storeName);
                    const req = store.clear();
                    req.onsuccess = () => resolve();
                    req.onerror = (e) => reject(e.target.error);
                });
            };

            await wipeTable("retirees");
            await wipeTable("beneficiaries");
            await wipeTable("users");

            App.showToast(t("toast-db-reset-title"), t("toast-db-reset-desc"), "success");
            
            setTimeout(() => {
                window.location.reload();
            }, 1500);

        } catch (err) {
            App.showToast(t("toast-db-reset-failed-title") || "فشل مسح النظام", err.message, "error");
        }
    }
};
