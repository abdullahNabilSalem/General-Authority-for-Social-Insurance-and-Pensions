/* ==========================================================================
   AUTHENTICATION BUSINESS LOGIC SERVICE
   Coordinates user credentials validation, session persistence, and data seeding
   ========================================================================== */

window.authService = {
    async getStore(mode = "readonly") {
        const db = await window.DBConnection.open();
        const transaction = db.transaction("users", mode);
        return transaction.objectStore("users");
    },

    /**
     * Seeds the default admin account if the users store is empty
     */
    async seedDefaultUser() {
        const store = await this.getStore("readwrite");
        return new Promise((resolve, reject) => {
            const countRequest = store.count();
            countRequest.onsuccess = () => {
                if (countRequest.result === 0) {
                    const defaultAdmin = {
                        username: "admin",
                        password: "admin", // Standard plaintext matching prototype requirement
                        fullName: "أحمد الديلمي",
                        role: "مدير النظام"
                    };
                    const addRequest = store.add(defaultAdmin);
                    addRequest.onsuccess = () => {
                        console.log("Default admin account seeded successfully.");
                        resolve();
                    };
                    addRequest.onerror = (e) => reject(e.target.error);
                } else {
                    resolve();
                }
            };
            countRequest.onerror = (e) => reject(e.target.error);
        });
    },

    /**
     * Authenticate a user by username and password
     * @param {String} username 
     * @param {String} password 
     * @returns {Promise<Object>} Authenticated user object (without password)
     */
    async login(username, password) {
        const store = await this.getStore("readonly");
        return new Promise((resolve, reject) => {
            const request = store.get(username.trim());
            request.onsuccess = () => {
                const user = request.result;
                if (user && user.password === password) {
                    const sessionUser = {
                        username: user.username,
                        fullName: user.fullName,
                        role: user.role
                    };
                    sessionStorage.setItem("currentUser", JSON.stringify(sessionUser));
                    resolve(sessionUser);
                } else {
                    reject(new Error("err-auth-failed"));
                }
            };
            request.onerror = (e) => reject(e.target.error);
        });
    },

    /**
     * Register a new user
     * @param {Object} userData { username, password, fullName, role }
     * @returns {Promise<String>} Registered username
     */
    async register(userData) {
        const store = await this.getStore("readwrite");
        return new Promise((resolve, reject) => {
            const checkRequest = store.get(userData.username.trim());
            checkRequest.onsuccess = () => {
                if (checkRequest.result) {
                    reject(new Error("err-username-exists"));
                } else {
                    const addRequest = store.add(userData);
                    addRequest.onsuccess = () => resolve(userData.username);
                    addRequest.onerror = (e) => reject(e.target.error);
                }
            };
            checkRequest.onerror = (e) => reject(e.target.error);
        });
    },

    /**
     * Logs out the current user, clearing session storage
     */
    logout() {
        sessionStorage.removeItem("currentUser");
    },

    /**
     * Retrieves the currently authenticated user session details
     * @returns {Object|null} User session object
     */
    getCurrentUser() {
        const session = sessionStorage.getItem("currentUser");
        if (!session) return null;
        try {
            return JSON.parse(session);
        } catch (e) {
            return null;
        }
    }
};
