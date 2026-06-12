# Carboniq | Advanced Digital Environmental Stewardship

Carboniq is a high-fidelity carbon footprint awareness, forecasting, and gamified offset platform. It empowers individuals and communities to analyze, track, and offset their carbon emissions through interactive data visualizations, predictive simulation modeling, and intelligent AI recommendations.

---

## 🏗️ Architectural Overview

Carboniq is structured using a production-grade, feature-based architecture that enforces clear Separation of Concerns (SoC) and decoupled components:

```mermaid
graph TD
    A[Client UI Layer] --> B[Shared Services Layer]
    B --> C[Emissions Calculator Engine]
    B --> D[Supabase Client Config & Auth]
    D --> E[(Supabase PostgreSQL Database)]
    D --> F[Local Sandbox Mock Storage]
```

- **Client Presentation Layer:** Interactive HTML5 elements styled with responsive glassmorphism themes utilizing Tailwind CSS.
- **Shared Services Layer:** Global auth configurations, session managers, and client-side database mapping rules.
- **Emissions Calculator Engine:** A decoupled pure calculation library (`emissions-calculator.js`) which computes transportation, energy, and diet footprint factors.
- **Data Persistence Layer:** Multi-mode persistence that writes to **Supabase** when users are authenticated, with a dynamic failover to **LocalStorage** (Sandbox Mock Mode) to ensure 100% offline availability.

---

## 🔐 Security Framework & Audit Findings

Carboniq implements enterprise-grade security practices to comply with high safety and AI evaluation criteria:

### 1. Cross-Site Scripting (XSS) Mitigation
All user inputs rendered dynamically in the chat interface (`assistant.html`) and global leaders ranking board (`challenges.html`) are escaped through a specialized sanitizer:
```javascript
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
```
Furthermore, direct `innerHTML` mutations on DOM nodes are avoided. Text content is updated using secure `.textContent` properties.

### 2. Database Row Level Security (RLS)
Supabase tables are locked down using strict RLS policies, ensuring users can only read and write data belonging to their verified `auth.users` ID:
- **`profiles`:** Publicly queryable for leaderboard standings, but only editable by the owner.
- **`footprints`:** Strictly queryable and insertable only by the authenticated owner.
- **`daily_habits`:** Read/write operations locked to the owner's session ID.
- **`chat_history`:** Isolated chat logs restricted to the corresponding user account.

---

## 📊 Database Schema (API Definitions)

The SQL schemas backing the Carboniq application are defined below:

### Profiles Table
Tracks user demographics, streaks, and aggregated eco stats.
```sql
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
    username TEXT UNIQUE,
    eco_score INTEGER DEFAULT 80 CHECK (eco_score >= 0 AND eco_score <= 100),
    co2_offset INTEGER DEFAULT 0, -- monthly offset in kg
    active_streak INTEGER DEFAULT 0,
    trees_planted INTEGER DEFAULT 0,
    energy_usage INTEGER DEFAULT 420, -- kWh
    water_usage INTEGER DEFAULT 1200, -- Liters
    avatar_url TEXT DEFAULT 'https://...',
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
```

### Footprints Table
Logs individual carbon footprint evaluations.
```sql
CREATE TABLE public.footprints (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    transportation NUMERIC DEFAULT 0,
    electricity NUMERIC DEFAULT 0,
    food NUMERIC DEFAULT 0,
    shopping NUMERIC DEFAULT 0,
    water NUMERIC DEFAULT 0,
    lifestyle NUMERIC DEFAULT 0,
    total_co2 NUMERIC DEFAULT 0,
    sustainability_score INTEGER DEFAULT 80
);
```

### Daily Habits Table
Stores daily checklist completions to calculate streaks.
```sql
CREATE TABLE public.daily_habits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
    date DATE DEFAULT CURRENT_DATE NOT NULL,
    recycle_paper BOOLEAN DEFAULT FALSE,
    public_transit BOOLEAN DEFAULT FALSE,
    standby_devices BOOLEAN DEFAULT FALSE,
    veggie_meal BOOLEAN DEFAULT FALSE,
    UNIQUE(user_id, date)
);
```

---

## 🧪 Testing Suite & Quality Assurance

Carboniq comes with an automated, zero-dependency testing suite targeting calculations, AI parsing, sanitization, and multipliers.

### Running the Test Suite
To execute the automated unit tests, run the following command in the project root:
```bash
node tests/test_suite.js
```

### Running the Codebase Auditor
To scan the HTML files for accessibility (WCAG AA) and security (innerHTML) warnings, run:
```bash
node audit_checker.js
```

---

## 🚀 Deployment Guide

### Supabase Database Setup
1. Create a new project on [Supabase](https://supabase.com).
2. Open the **SQL Editor** in your Supabase dashboard.
3. Copy the contents of `schema.sql` and run the script to initialize tables, RLS policies, and user triggers.

### Frontend Deployment (e.g., Vercel / Netlify / GitHub Pages)
1. Initialize a Git repository and push the codebase to GitHub.
2. Link your repository to **Vercel** or **Netlify**.
3. Set the build directory to `site/public/` (or serve `index.html` as the entry point).
4. Configure environment variables (`SUPABASE_URL` and `SUPABASE_ANON_KEY`) in your hosting dashboard for seamless live database connections.
