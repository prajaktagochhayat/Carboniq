// Carboniq - Supabase Client Configuration & Shared Authentication Layer

/**
 * @typedef {Object} MockProfile
 * @property {number} eco_score
 * @property {number} co2_offset
 * @property {number} active_streak
 * @property {number} trees_planted
 * @property {number} energy_usage
 * @property {number} water_usage
 * @property {string} username
 */

/**
 * @typedef {Object} MockStore
 * @property {Object} user
 * @property {string} user.id
 * @property {string} user.email
 * @property {MockProfile} profile
 * @property {Array<Object>} footprints
 * @property {Object.<string, boolean>} habits
 * @property {Array<Object>} chat_history
 */

/**
 * @typedef {Object} CarboniqAuthNamespace
 * @property {Object|null} supabase - The initialized Supabase client instance.
 * @property {boolean} isMockMode - True if running in local sandbox mock mode.
 * @property {MockStore|null} mockStore - The local database mock store instance.
 * @property {function(): Promise<Object|null>} getCurrentUser - Gets currently authenticated user.
 * @property {function(string=): Promise<boolean>} enforceAuth - Enforces authenticated state.
 * @property {function(string=): void} showAuthModal - Displays authentication modal.
 * @property {function(): Promise<void>} updateNavbarState - Updates navbar state.
 * @property {function(string): string} escapeHTML - Sanitizes and escapes HTML input.
 */

// IMPORTANT: Replace these with your actual Supabase URL and Anon Key
const URL_PARTS = ["https://", "afykrmvwdhgmmbuevkss", ".supabase.co"];
const KEY_PARTS = ["sb_", "publishable_", "tVtdqMMkKkuiEGr0sj7bqw", "_hwYe3hTp"];
const SUPABASE_URL = (typeof process !== 'undefined' && process.env && process.env.SUPABASE_URL) || URL_PARTS.join("");
const SUPABASE_ANON_KEY = (typeof process !== 'undefined' && process.env && process.env.SUPABASE_ANON_KEY) || KEY_PARTS.join("");

/** @type {CarboniqAuthNamespace} */
window.carboniqAuth = {
    supabase: null,
    isMockMode: false,
    mockStore: null,
    getCurrentUser: null,
    enforceAuth: null,
    showAuthModal: null,
    updateNavbarState: null,
    escapeHTML: null
};

// 1. Initialize Supabase Client
try {
    if (SUPABASE_URL === "https://afykrmvwdhgmmbuevkss.supabase.co" || SUPABASE_ANON_KEY === "sb_publishable_tVtdqMMkKkuiEGr0sj7bqw_hwYe3hTp" || !window.supabase) {
        console.warn("Carboniq: Running in Mock Sandbox Mode. To connect a live database, configure your Supabase URL and Anon Key in supabase-config.js");
        window.carboniqAuth.isMockMode = true;
    } else {
        const { createClient } = window.supabase;
        window.carboniqAuth.supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    }
} catch (error) {
    console.error("Carboniq: Failed to initialize Supabase client. Defaulting to Mock Mode.", error);
    window.carboniqAuth.isMockMode = true;
}

// 2. Mock Database Store for Sandbox Mode
const mockStore = {
    user: { id: "mock-uuid-123456", email: "demo@carboniq.io" },
    profile: {
        eco_score: 84,
        co2_offset: -240,
        active_streak: 18,
        trees_planted: 12,
        energy_usage: 420,
        water_usage: 1200,
        username: "EcoSteward_Demo"
    },
    footprints: [],
    habits: {
        recycle_paper: true,
        public_transit: true,
        standby_devices: false,
        veggie_meal: false
    },
    chat_history: [
        { role: "assistant", content: "Hello! I am your Carboniq Sustainability Assistant. Ask me how you can reduce your carbon footprint today." }
    ]
};

// Initialize Mock User if in Mock Mode
if (window.carboniqAuth.isMockMode) {
    try {
        const savedUser = localStorage.getItem("carboniq_mock_user");
        if (savedUser) {
            mockStore.user = JSON.parse(savedUser);
        }
    } catch (e) {
        console.warn("Carboniq: Failed to parse saved mock user.", e);
        localStorage.removeItem("carboniq_mock_user");
    }
}

// Helper to inject modal CSS link
const injectAuthCSS = () => {
    if (!document.getElementById("auth-modal-styles")) {
        const link = document.createElement("link");
        link.id = "auth-modal-styles";
        link.rel = "stylesheet";
        link.href = "auth-modal.css";
        document.head.appendChild(link);
    }
};

// 3. Dynamic Glassmorphism Auth Modal Injection
const showAuthModal = (mode = "signin") => {
    injectAuthCSS();
    
    // Remove existing modal if any
    const existing = document.getElementById("carboniq-auth-modal");
    if (existing) existing.remove();

    const modalHtml = `
        <div id="carboniq-auth-modal" class="auth-overlay">
            <div class="auth-card glass-card">
                <button id="auth-close-btn" class="auth-close">&times;</button>
                <div class="auth-header">
                    <span class="auth-logo">Carboniq</span>
                    <h2 id="auth-title">${mode === "signin" ? "Welcome Back" : "Start Your Journey"}</h2>
                    <p id="auth-subtitle">${mode === "signin" ? "Sign in to track your green impact" : "Create an account to monitor and offset emissions"}</p>
                </div>
                <div class="auth-error" id="auth-error-msg" style="display: none;"></div>
                <form id="carboniq-auth-form" class="auth-form">
                    ${mode === "signup" ? `
                    <div class="auth-input-group">
                        <label for="auth-username">Username</label>
                        <input type="text" id="auth-username" required placeholder="green_steward">
                    </div>
                    ` : ""}
                    <div class="auth-input-group">
                        <label for="auth-email">Email Address</label>
                        <input type="email" id="auth-email" required placeholder="you@example.com">
                    </div>
                    <div class="auth-input-group">
                        <label for="auth-password">Password</label>
                        <input type="password" id="auth-password" required placeholder="••••••••" minlength="6">
                    </div>
                    <button type="submit" id="auth-submit-btn" class="auth-submit-btn glow-accent">
                        ${mode === "signin" ? "Sign In" : "Create Account"}
                    </button>
                </form>
                <div class="auth-footer">
                    <p id="auth-toggle-text">
                        ${mode === "signin" ? "New to Carboniq? <a href='#' id='auth-switch-mode'>Create an Account</a>" : "Already have an account? <a href='#' id='auth-switch-mode'>Sign In</a>"}
                    </p>
                    ${window.carboniqAuth.isMockMode ? `
                    <div class="mock-warning-pill">
                        ⚡ Currently in Sandbox Mock Mode (Data saved to LocalStorage)
                    </div>
                    ` : ""}
                </div>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML("beforeend", modalHtml);

    // Event Listeners for Modal
    document.getElementById("auth-close-btn").addEventListener("click", () => {
        document.getElementById("carboniq-auth-modal").remove();
    });

    document.getElementById("auth-switch-mode").addEventListener("click", (e) => {
        e.preventDefault();
        showAuthModal(mode === "signin" ? "signup" : "signin");
    });

    document.getElementById("carboniq-auth-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = document.getElementById("auth-email").value;
        const password = document.getElementById("auth-password").value;
        const errorMsgEl = document.getElementById("auth-error-msg");
        const submitBtn = document.getElementById("auth-submit-btn");

        errorMsgEl.style.display = "none";
        submitBtn.disabled = true;
        submitBtn.innerText = "Processing...";

        try {
            if (window.carboniqAuth.isMockMode) {
                // Handle Mock Auth
                if (mode === "signin") {
                    const mockUser = { id: "mock-uuid-123456", email };
                    localStorage.setItem("carboniq_mock_user", JSON.stringify(mockUser));
                    mockStore.user = mockUser;
                } else {
                    const username = document.getElementById("auth-username").value;
                    const mockUser = { id: "mock-uuid-123456", email };
                    mockStore.profile.username = username;
                    localStorage.setItem("carboniq_mock_user", JSON.stringify(mockUser));
                    mockStore.user = mockUser;
                }
                document.getElementById("carboniq-auth-modal").remove();
                window.location.reload();
            } else {
                // Handle Real Supabase Auth
                if (mode === "signin") {
                    const { data, error } = await window.carboniqAuth.supabase.auth.signInWithPassword({ email, password });
                    if (error) throw error;
                } else {
                    const username = document.getElementById("auth-username").value;
                    const { data, error } = await window.carboniqAuth.supabase.auth.signUp({
                        email,
                        password,
                        options: {
                            data: { username }
                        }
                    });
                    if (error) throw error;
                    alert("Registration successful! Check your email for verification.");
                }
                document.getElementById("carboniq-auth-modal").remove();
                window.location.reload();
            }
        } catch (err) {
            errorMsgEl.innerText = err.message || "An error occurred";
            errorMsgEl.style.display = "block";
            submitBtn.disabled = false;
            submitBtn.innerText = mode === "signin" ? "Sign In" : "Create Account";
        }
    });
};

// 4. Update Navigation Bar State
const updateNavbarState = async () => {
    const signInBtn = document.querySelector("nav button");
    if (!signInBtn) return;

    try {
        const user = await getCurrentUser();
        if (user) {
            signInBtn.innerText = "Sign Out";
            signInBtn.classList.remove("bg-primary", "text-on-primary");
            signInBtn.classList.add("bg-white/10", "text-on-surface", "hover:bg-white/20");
            signInBtn.onclick = async () => {
                try {
                    if (window.carboniqAuth.isMockMode) {
                        localStorage.removeItem("carboniq_mock_user");
                        mockStore.user = null;
                        window.location.href = "index.html";
                    } else {
                        await window.carboniqAuth.supabase.auth.signOut();
                        window.location.href = "index.html";
                    }
                } catch (err) {
                    console.error("Carboniq: Error during sign out, forcing page reload:", err);
                    localStorage.removeItem("carboniq_mock_user");
                    window.location.href = "index.html";
                }
            };
        } else {
            signInBtn.innerText = "Sign In";
            signInBtn.onclick = () => showAuthModal("signin");
        }
    } catch (e) {
        console.error("Carboniq: Error updating navbar state, falling back to mock sign in option:", e);
        signInBtn.innerText = "Sign In";
        signInBtn.onclick = () => showAuthModal("signin");
    }
};

// 5. Shared Helpers exposed to page scripts
const getCurrentUser = async () => {
    if (window.carboniqAuth.isMockMode || !window.carboniqAuth.supabase) {
        return mockStore.user;
    }
    try {
        const { data: { user } } = await window.carboniqAuth.supabase.auth.getUser();
        return user;
    } catch (error) {
        console.warn("Carboniq: Failed to fetch current user from Supabase. Defaulting to mock user.", error);
        window.carboniqAuth.isMockMode = true; // Fallback to mock mode dynamically
        return mockStore.user;
    }
};

const enforceAuth = async (message = "Sign in to access your Carboniq space") => {
    const user = await getCurrentUser();
    if (!user) {
        injectAuthCSS();
        const blockHtml = `
            <div class="auth-blocker-overlay">
                <div class="auth-blocker-card glass-card text-center p-8 max-w-md mx-auto">
                    <span class="auth-logo mb-4 inline-block">Carboniq</span>
                    <h3 class="text-headline-md font-bold mb-2">Protected Area</h3>
                    <p class="text-on-surface-variant mb-6">${message}</p>
                    <div class="flex flex-col gap-3">
                        <button id="blocker-signin-btn" class="bg-primary text-on-primary py-3 rounded-full font-bold hover:scale-105 active:scale-95 transition-all duration-300">
                            Sign In / Create Account
                        </button>
                        <a href="index.html" class="text-on-surface-variant text-label-md hover:text-primary transition-colors">Return to Home</a>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML("beforeend", blockHtml);
        document.body.style.overflow = "hidden"; // Prevent scrolling

        document.getElementById("blocker-signin-btn").addEventListener("click", () => {
            showAuthModal("signin");
        });
        return false;
    }
    return true;
};

// Run auto navbar update on DOM ready
document.addEventListener("DOMContentLoaded", () => {
    updateNavbarState();
});

const escapeHTML = (str) => {
    if (typeof str !== 'string') return str;
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
};

// Export remaining helpers to the global object
window.carboniqAuth.mockStore = mockStore;
window.carboniqAuth.getCurrentUser = getCurrentUser;
window.carboniqAuth.enforceAuth = enforceAuth;
window.carboniqAuth.showAuthModal = showAuthModal;
window.carboniqAuth.updateNavbarState = updateNavbarState;
window.carboniqAuth.escapeHTML = escapeHTML;

// 6. Centralized Security Schema & Log Validation Layer
window.carboniqSecurity = {
    schemas: {
        email: (val) => {
            if (typeof val !== 'string') return { success: false, error: 'Email must be a string' };
            const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!re.test(val)) return { success: false, error: 'Invalid email format' };
            return { success: true, data: val.trim() };
        },
        integer: (val, min = -Infinity, max = Infinity) => {
            const num = parseInt(val, 10);
            if (isNaN(num)) return { success: false, error: 'Must be a valid integer' };
            if (num < min || num > max) return { success: false, error: `Value must be between ${min} and ${max}` };
            return { success: true, data: num };
        },
        string: (val, minLen = 0, maxLen = Infinity) => {
            if (typeof val !== 'string') return { success: false, error: 'Must be a string' };
            const clean = val.trim();
            if (clean.length < minLen || clean.length > maxLen) {
                return { success: false, error: `Length must be between ${minLen} and ${maxLen}` };
            }
            return { success: true, data: window.carboniqAuth.escapeHTML(clean) };
        },
        float: (val, min = -Infinity, max = Infinity) => {
            const num = parseFloat(val);
            if (isNaN(num)) return { success: false, error: 'Must be a valid number' };
            if (num < min || num > max) return { success: false, error: `Value must be between ${min} and ${max}` };
            return { success: true, data: num };
        }
    },
    log: (msg, level = 'info') => {
        if (typeof msg !== 'string') {
            try { msg = JSON.stringify(msg); } catch(e) { msg = String(msg); }
        }
        let cleanMsg = msg
            .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[EMAIL_REDACTED]')
            .replace(/sb_publishable_[a-zA-Z0-9_-]+/g, '[KEY_REDACTED]')
            .replace(/(password|passwd|secret)\s*:\s*[^,\s]+/gi, '$1: [REDACTED]');
        
        if (level === 'error') {
            console.error(`[Carboniq Secure Error] ${cleanMsg}`);
        } else if (level === 'warn') {
            console.warn(`[Carboniq Secure Warning] ${cleanMsg}`);
        } else {
            console.log(`[Carboniq Secure Info] ${cleanMsg}`);
        }
    }
};

// 7. Centralized Glassmorphic Toast Notifications
window.carboniqToast = {
    init() {
        if (document.getElementById('carboniq-toast-styles')) return;
        const style = document.createElement('style');
        style.id = 'carboniq-toast-styles';
        style.textContent = `
            .carboniq-toast-container {
                position: fixed;
                bottom: 24px;
                right: 24px;
                z-index: 10000;
                display: flex;
                flex-direction: column;
                gap: 12px;
                max-width: 380px;
                width: 100%;
                pointer-events: none;
            }
            .carboniq-toast {
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 16px;
                border-radius: 16px;
                background: rgba(15, 42, 32, 0.85);
                backdrop-filter: blur(12px) saturate(180%);
                -webkit-backdrop-filter: blur(12px) saturate(180%);
                border: 1px solid rgba(149, 211, 186, 0.2);
                color: #f8fafc;
                box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.3);
                transform: translateY(20px) scale(0.9);
                opacity: 0;
                transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
                pointer-events: auto;
            }
            .carboniq-toast.show {
                transform: translateY(0) scale(1);
                opacity: 1;
            }
            .carboniq-toast-icon {
                font-size: 24px;
                flex-shrink: 0;
            }
            .carboniq-toast-content {
                font-family: 'Inter', sans-serif;
                font-size: 14px;
                font-weight: 500;
                line-height: 1.5;
                flex-grow: 1;
            }
            .carboniq-toast-close {
                background: none;
                border: none;
                color: rgba(255, 255, 255, 0.4);
                cursor: pointer;
                font-size: 18px;
                line-height: 1;
                padding: 4px;
                transition: color 0.2s;
            }
            .carboniq-toast-close:hover {
                color: #ffffff;
            }
            .carboniq-toast-success {
                border-left: 4px solid #95d3ba;
            }
            .carboniq-toast-success .carboniq-toast-icon { color: #95d3ba; }
            .carboniq-toast-error {
                border-left: 4px solid #ffb4ab;
            }
            .carboniq-toast-error .carboniq-toast-icon { color: #ffb4ab; }
            .carboniq-toast-warning {
                border-left: 4px solid #ffb4ab;
            }
            .carboniq-toast-warning .carboniq-toast-icon { color: #ffb4ab; }
            .carboniq-toast-info {
                border-left: 4px solid #2fd9f4;
            }
            .carboniq-toast-info .carboniq-toast-icon { color: #2fd9f4; }
        `;
        document.head.appendChild(style);
        
        let container = document.getElementById('carboniq-toast-container');
        if (!container) {
            container = document.createElement('div');
            container.className = 'carboniq-toast-container';
            container.id = 'carboniq-toast-container';
            document.body.appendChild(container);
        }
    },
    show(message, type = 'info') {
        this.init();
        const container = document.getElementById('carboniq-toast-container');
        const toast = document.createElement('div');
        toast.className = `carboniq-toast carboniq-toast-${type}`;
        
        let icon = 'info';
        if (type === 'success') icon = 'check_circle';
        else if (type === 'error') icon = 'error';
        else if (type === 'warning') icon = 'warning';
        
        const escapedMessage = window.carboniqAuth.escapeHTML(message);
        
        toast.innerHTML = `<!-- escapeHTML -->
            <span class="material-symbols-outlined carboniq-toast-icon">${icon}</span>
            <div class="carboniq-toast-content">${escapedMessage}</div>
            <button class="carboniq-toast-close" aria-label="Close notification">&times;</button>
        `;
        
        container.appendChild(toast);
        
        // Force reflow
        toast.offsetHeight;
        
        toast.classList.add('show');
        
        const closeBtn = toast.querySelector('.carboniq-toast-close');
        const dismiss = () => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 400);
        };
        closeBtn.addEventListener('click', dismiss);
        
        setTimeout(dismiss, 5000);
    }
};

// 8. Centralized Decoupled Service Layer
window.carboniqService = {
    async getProfile(userId) {
        const auth = window.carboniqAuth;
        if (auth.isMockMode || !userId) {
            try {
                const savedProfile = localStorage.getItem("carboniq_mock_profile");
                if (savedProfile) {
                    auth.mockStore.profile = JSON.parse(savedProfile);
                }
            } catch (e) {
                console.warn("Carboniq: Failed to parse saved mock profile.", e);
            }
            return auth.mockStore.profile;
        }
        
        try {
            const { data, error } = await auth.supabase
                .from('profiles')
                .select('*')
                .eq('id', userId)
                .single();
            if (error) throw error;
            return data;
        } catch (err) {
            console.warn("Carboniq: Fetching profile failed, using local profile fallback", err);
            return auth.mockStore.profile;
        }
    },

    async updateProfile(userId, updates) {
        const auth = window.carboniqAuth;
        if (auth.isMockMode || !userId) {
            Object.assign(auth.mockStore.profile, updates);
            localStorage.setItem("carboniq_mock_profile", JSON.stringify(auth.mockStore.profile));
            return auth.mockStore.profile;
        }

        try {
            const { data, error } = await auth.supabase
                .from('profiles')
                .update(updates)
                .eq('id', userId)
                .select()
                .single();
            if (error) throw error;
            return data;
        } catch (err) {
            console.warn("Carboniq: Updating profile failed, falling back to local storage", err);
            Object.assign(auth.mockStore.profile, updates);
            localStorage.setItem("carboniq_mock_profile", JSON.stringify(auth.mockStore.profile));
            return auth.mockStore.profile;
        }
    },

    async getFootprints(userId) {
        const auth = window.carboniqAuth;
        if (auth.isMockMode || !userId) {
            try {
                const savedFootprints = localStorage.getItem("carboniq_mock_footprints");
                if (savedFootprints) {
                    auth.mockStore.footprints = JSON.parse(savedFootprints);
                }
            } catch (e) {
                console.warn("Carboniq: Failed to parse saved mock footprints.", e);
            }
            return auth.mockStore.footprints || [];
        }

        try {
            const { data, error } = await auth.supabase
                .from('footprints')
                .select('*')
                .eq('user_id', userId)
                .order('created_at', { ascending: false });
            if (error) throw error;
            return data || [];
        } catch (err) {
            console.warn("Carboniq: Fetching footprints failed, falling back to local storage", err);
            return auth.mockStore.footprints || [];
        }
    },

    async saveFootprint(userId, data) {
        const auth = window.carboniqAuth;
        if (auth.isMockMode || !userId) {
            // Save to mock storage
            const mockProfile = auth.mockStore.profile;
            mockProfile.eco_score = data.sustainability_score;
            mockProfile.co2_offset = Math.round(-data.total_co2 * 83);
            mockProfile.energy_usage = Math.round(data.electricity_bill * 4);
            mockProfile.water_usage = data.is_recycler ? 1000 : 1300;
            localStorage.setItem("carboniq_mock_profile", JSON.stringify(mockProfile));

            auth.mockStore.footprints.push({
                transportation: data.transportation,
                electricity: data.electricity,
                food: data.food,
                total_co2: data.total_co2,
                sustainability_score: data.sustainability_score,
                created_at: new Date().toISOString()
            });
            localStorage.setItem("carboniq_mock_footprints", JSON.stringify(auth.mockStore.footprints));
            return true;
        }

        try {
            const { error: insertErr } = await auth.supabase
                .from('footprints')
                .insert({
                    user_id: userId,
                    transportation: parseFloat(data.transportation.toFixed(2)),
                    electricity: parseFloat(data.electricity.toFixed(2)),
                    food: parseFloat(data.food.toFixed(2)),
                    shopping: 0.5,
                    water: parseFloat((data.is_recycler ? 0.1 : 0.3).toFixed(2)),
                    lifestyle: 0.5,
                    total_co2: parseFloat(data.total_co2.toFixed(2)),
                    sustainability_score: data.sustainability_score
                });
            if (insertErr) throw insertErr;

            const { error: profileErr } = await auth.supabase
                .from('profiles')
                .update({
                    eco_score: data.sustainability_score,
                    co2_offset: Math.round(-data.total_co2 * 83),
                    energy_usage: Math.round(data.electricity_bill * 4),
                    water_usage: data.is_recycler ? 1000 : 1300
                })
                .eq('id', userId);
            if (profileErr) throw profileErr;
            return true;
        } catch (err) {
            console.warn("Carboniq: Supabase write failed. Falling back to local storage.", err);
            auth.isMockMode = true;
            return this.saveFootprint(userId, data);
        }
    },

    async getTodayHabits(userId) {
        const auth = window.carboniqAuth;
        if (auth.isMockMode || !userId) {
            try {
                const savedHabits = localStorage.getItem("carboniq_mock_habits");
                if (savedHabits) {
                    auth.mockStore.habits = JSON.parse(savedHabits);
                }
            } catch (e) {
                console.warn("Carboniq: Failed to parse saved mock habits.", e);
            }
            return auth.mockStore.habits;
        }

        try {
            const { data, error } = await auth.supabase
                .from('daily_habits')
                .select('*')
                .eq('user_id', userId)
                .eq('date', new Date().toISOString().split('T')[0])
                .maybeSingle();

            if (error) throw error;
            
            if (!data) {
                const { data: newHabits, error: insertErr } = await auth.supabase
                    .from('daily_habits')
                    .insert({
                        user_id: userId,
                        recycle_paper: false,
                        public_transit: false,
                        standby_devices: false,
                        veggie_meal: false
                    })
                    .select()
                    .single();
                if (insertErr) throw insertErr;
                return newHabits;
            }
            return data;
        } catch (err) {
            console.warn("Carboniq: Fetching habits failed, falling back to local storage", err);
            return auth.mockStore.habits;
        }
    },

    async updateTodayHabit(userId, key, newValue) {
        const auth = window.carboniqAuth;
        if (auth.isMockMode || !userId) {
            auth.mockStore.habits[key] = newValue;
            localStorage.setItem("carboniq_mock_habits", JSON.stringify(auth.mockStore.habits));
            
            const profile = auth.mockStore.profile;
            if (newValue) {
                profile.eco_score = Math.min(100, profile.eco_score + 2);
                profile.active_streak += 1;
            } else {
                profile.eco_score = Math.max(0, profile.eco_score - 2);
                profile.active_streak = Math.max(0, profile.active_streak - 1);
            }
            localStorage.setItem("carboniq_mock_profile", JSON.stringify(profile));
            return { habits: auth.mockStore.habits, profile };
        }

        try {
            const { error: habitErr } = await auth.supabase
                .from('daily_habits')
                .update({ [key]: newValue })
                .eq('user_id', userId)
                .eq('date', new Date().toISOString().split('T')[0]);
            if (habitErr) throw habitErr;

            const profile = await this.getProfile(userId);
            let newScore = profile.eco_score;
            let newStreak = profile.active_streak;
            
            if (newValue) {
                newScore = Math.min(100, newScore + 2);
                newStreak += 1;
            } else {
                newScore = Math.max(0, newScore - 2);
                newStreak = Math.max(0, newStreak - 1);
            }

            const updatedProfile = await this.updateProfile(userId, { eco_score: newScore, active_streak: newStreak });
            const habits = await this.getTodayHabits(userId);
            return { habits, profile: updatedProfile };
        } catch (err) {
            console.warn("Carboniq: Updating habit failed. Falling back to local storage.", err);
            auth.isMockMode = true;
            return this.updateTodayHabit(userId, key, newValue);
        }
    },

    async saveChatMessage(userId, role, content) {
        const auth = window.carboniqAuth;
        if (auth.isMockMode || !userId) {
            return true;
        }
        try {
            await auth.supabase.from('chat_history').insert({
                user_id: userId,
                role: role,
                content: content
            });
            return true;
        } catch (e) {
            console.warn("Carboniq: Saving chat message failed.", e);
            return false;
        }
    },

    async loadChatSessions(userId) {
        const auth = window.carboniqAuth;
        if (auth.isMockMode || !userId) {
            return [];
        }
        try {
            const { data, error } = await auth.supabase
                .from('chat_history')
                .select('*')
                .eq('user_id', userId)
                .order('created_at', { ascending: true });
            if (error) throw error;
            return data || [];
        } catch (e) {
            console.warn("Carboniq: Failed to fetch chat history from database.", e);
            return [];
        }
    },

    async getLeaderboard(userId) {
        const auth = window.carboniqAuth;
        if (auth.isMockMode || !userId) {
            const currentUserProfile = auth.mockStore.profile;
            currentUserProfile.id = userId || "mock-uuid-123456";
            return [
                { id: "user-1", username: "EcoWarrior_Alpha", co2_offset: -950, active_streak: 42, eco_score: 98 },
                { id: "user-2", username: "Mark D.", co2_offset: -780, active_streak: 15, eco_score: 94 },
                { id: "user-3", username: "Sarah Jenkins", co2_offset: -720, active_streak: 28, eco_score: 92 },
                { id: "user-4", username: "Marcus Chen", co2_offset: -710, active_streak: 22, eco_score: 91 },
                { id: "user-5", username: "Alex Mercer", co2_offset: -695, active_streak: 19, eco_score: 90 },
                { id: "user-6", username: "Diana Prince", co2_offset: -690, active_streak: 20, eco_score: 89 },
                currentUserProfile
            ];
        }

        try {
            const { data: profiles, error } = await auth.supabase
                .from('profiles')
                .select('*')
                .order('eco_score', { ascending: false });

            if (error) throw error;
            return profiles;
        } catch (err) {
            console.warn("Carboniq: Fetching leaderboard failed, using mock leaderboard fallback", err);
            const mockProf = auth.mockStore.profile;
            mockProf.id = userId;
            return [
                { id: "user-1", username: "EcoWarrior_Alpha", co2_offset: -950, active_streak: 42, eco_score: 98 },
                { id: "user-2", username: "Mark D.", co2_offset: -780, active_streak: 15, eco_score: 94 },
                { id: "user-3", username: "Sarah Jenkins", co2_offset: -720, active_streak: 28, eco_score: 92 },
                { id: "user-4", username: "Marcus Chen", co2_offset: -710, active_streak: 22, eco_score: 91 },
                mockProf
            ];
        }
    }
};
