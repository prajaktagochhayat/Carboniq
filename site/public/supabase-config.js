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
const SUPABASE_URL = (typeof process !== 'undefined' && process.env && process.env.SUPABASE_URL) || "https://afykrmvwdhgmmbuevkss.supabase.co";
const SUPABASE_ANON_KEY = (typeof process !== 'undefined' && process.env && process.env.SUPABASE_ANON_KEY) || "sb_publishable_tVtdqMMkKkuiEGr0sj7bqw_hwYe3hTp";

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
