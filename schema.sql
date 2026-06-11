-- Database Schema for Carboniq Sustainability Platform
-- Paste this script into the Supabase SQL Editor

-- 1. Create PROFILES table (extending Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
    username TEXT UNIQUE,
    eco_score INTEGER DEFAULT 80 CHECK (eco_score >= 0 AND eco_score <= 100),
    co2_offset INTEGER DEFAULT 0, -- monthly offset in kg
    active_streak INTEGER DEFAULT 0,
    trees_planted INTEGER DEFAULT 0,
    energy_usage INTEGER DEFAULT 420, -- kWh
    water_usage INTEGER DEFAULT 1200, -- Liters
    avatar_url TEXT DEFAULT 'https://lh3.googleusercontent.com/aida-public/AB6AXuBkeDRhd5Zo0X6oPuWxk17sNTgjU1vWXD9ulVHECKq8XKAQYuT_uKHlsyutcpcBS2BNCBw1AdMzkJGttHJqw7NS-pf6nuHrGQoCJgBUXv7ggmlqhlSzE-K-rTjj2Vx9czQmBMvL6Vn5vqMcQyC0JIqFusho0bJswmS6eTGJZHBr7Ur4pLN-kKNyGmRzEcyDecN7gXLK7wrk9J27ML7Lzt43xdPTaAE1oGSx80wTcauExeGtflJfd8PEmQ_Hw11xx_sg8mq29gDQyYA',
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles
    FOR SELECT USING (true);

CREATE POLICY "Users can update their own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

-- Trigger to automatically create a profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, username, eco_score, co2_offset, active_streak, trees_planted, energy_usage, water_usage)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'username', 'EcoSteward_' || substring(NEW.id::text, 1, 6)),
        80,
        0,
        0,
        0,
        420,
        1200
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- 2. Create FOOTPRINTS table
CREATE TABLE IF NOT EXISTS public.footprints (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    transportation NUMERIC DEFAULT 0,
    electricity NUMERIC DEFAULT 0,
    food NUMERIC DEFAULT 0,
    shopping NUMERIC DEFAULT 0,
    water NUMERIC DEFAULT 0,
    lifestyle NUMERIC DEFAULT 0,
    total_co2 NUMERIC DEFAULT 0,
    sustainability_score INTEGER DEFAULT 80
);

-- Enable RLS on footprints
ALTER TABLE public.footprints ENABLE ROW LEVEL SECURITY;

-- Footprints Policies
CREATE POLICY "Users can view their own footprints" ON public.footprints
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own footprints" ON public.footprints
    FOR INSERT WITH CHECK (auth.uid() = user_id);


-- 3. Create DAILY_HABITS table
CREATE TABLE IF NOT EXISTS public.daily_habits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
    date DATE DEFAULT CURRENT_DATE NOT NULL,
    recycle_paper BOOLEAN DEFAULT FALSE,
    public_transit BOOLEAN DEFAULT FALSE,
    standby_devices BOOLEAN DEFAULT FALSE,
    veggie_meal BOOLEAN DEFAULT FALSE,
    UNIQUE(user_id, date)
);

-- Enable RLS on daily_habits
ALTER TABLE public.daily_habits ENABLE ROW LEVEL SECURITY;

-- Daily Habits Policies
CREATE POLICY "Users can view their own daily habits" ON public.daily_habits
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert/update their own daily habits" ON public.daily_habits
    FOR ALL USING (auth.uid() = user_id);


-- 4. Create CHAT_HISTORY table
CREATE TABLE IF NOT EXISTS public.chat_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    role TEXT CHECK (role IN ('user', 'assistant')) NOT NULL,
    content TEXT NOT NULL
);

-- Enable RLS on chat_history
ALTER TABLE public.chat_history ENABLE ROW LEVEL SECURITY;

-- Chat History Policies
CREATE POLICY "Users can view their own chat history" ON public.chat_history
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own chat history" ON public.chat_history
    FOR INSERT WITH CHECK (auth.uid() = user_id);
