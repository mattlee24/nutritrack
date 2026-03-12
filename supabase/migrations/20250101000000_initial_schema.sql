-- Profiles (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name TEXT,
  last_name TEXT,
  avatar_url TEXT,
  date_of_birth DATE,
  biological_sex TEXT CHECK (biological_sex IN ('male', 'female', 'other')),
  height_cm DECIMAL,
  weight_kg DECIMAL,
  goal_type TEXT CHECK (goal_type IN ('lose', 'maintain', 'gain')),
  target_weight_kg DECIMAL,
  weekly_pace_kg DECIMAL,
  activity_level TEXT,
  calorie_goal INTEGER,
  protein_goal_g INTEGER,
  carbs_goal_g INTEGER,
  fat_goal_g INTEGER,
  water_goal_ml INTEGER DEFAULT 2000,
  step_goal INTEGER DEFAULT 10000,
  unit_system TEXT DEFAULT 'metric',
  dark_mode BOOLEAN DEFAULT true,
  onboarding_complete BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS profiles_updated_at ON profiles;
CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Trigger to create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id) VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Food items
CREATE TABLE IF NOT EXISTS food_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  name TEXT NOT NULL,
  brand TEXT,
  barcode TEXT,
  image_url TEXT,
  serving_size_g DECIMAL,
  serving_unit TEXT DEFAULT 'g',
  calories_per_100g DECIMAL NOT NULL,
  protein_per_100g DECIMAL DEFAULT 0,
  carbs_per_100g DECIMAL DEFAULT 0,
  fat_per_100g DECIMAL DEFAULT 0,
  fibre_per_100g DECIMAL,
  sugar_per_100g DECIMAL,
  sodium_per_100mg DECIMAL,
  source TEXT DEFAULT 'manual',
  is_favourite BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE food_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own and global food_items" ON food_items
  FOR SELECT USING (user_id IS NULL OR user_id = auth.uid());
CREATE POLICY "Users can insert own food_items" ON food_items
  FOR INSERT WITH CHECK (user_id = auth.uid() OR user_id IS NULL);
CREATE POLICY "Users can update own food_items" ON food_items
  FOR UPDATE USING (user_id = auth.uid());
CREATE POLICY "Users can delete own food_items" ON food_items
  FOR DELETE USING (user_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_food_items_user_id ON food_items(user_id);

-- Food log entries
CREATE TABLE IF NOT EXISTS food_log_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  food_item_id UUID REFERENCES food_items(id),
  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  meal_type TEXT CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')) NOT NULL,
  serving_amount DECIMAL NOT NULL,
  serving_unit TEXT NOT NULL,
  calories DECIMAL NOT NULL,
  protein_g DECIMAL DEFAULT 0,
  carbs_g DECIMAL DEFAULT 0,
  fat_g DECIMAL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE food_log_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own food_log_entries" ON food_log_entries
  FOR ALL USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_food_log_entries_user_date ON food_log_entries(user_id, log_date);

-- Water log
CREATE TABLE IF NOT EXISTS water_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  amount_ml INTEGER NOT NULL,
  logged_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE water_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own water_log" ON water_log FOR ALL USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_water_log_user_date ON water_log(user_id, log_date);

-- Weight log
CREATE TABLE IF NOT EXISTS weight_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  weight_kg DECIMAL NOT NULL,
  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT,
  logged_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE weight_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own weight_log" ON weight_log FOR ALL USING (auth.uid() = user_id);

-- Fasting sessions
CREATE TABLE IF NOT EXISTS fasting_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  target_duration_hours DECIMAL,
  protocol TEXT,
  completed BOOLEAN DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE fasting_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own fasting_sessions" ON fasting_sessions FOR ALL USING (auth.uid() = user_id);

-- Fasting config
CREATE TABLE IF NOT EXISTS fasting_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL UNIQUE,
  protocol TEXT NOT NULL DEFAULT '16:8',
  eating_window_start TIME,
  eating_window_end TIME,
  fasting_days JSONB,
  is_active BOOLEAN DEFAULT true,
  notifications_enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE fasting_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own fasting_config" ON fasting_config FOR ALL USING (auth.uid() = user_id);

-- Fitbit connections
CREATE TABLE IF NOT EXISTS fitbit_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL UNIQUE,
  fitbit_user_id TEXT,
  access_token TEXT,
  refresh_token TEXT,
  token_expires_at TIMESTAMPTZ,
  last_synced_at TIMESTAMPTZ,
  is_connected BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE fitbit_connections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own fitbit_connections" ON fitbit_connections FOR ALL USING (auth.uid() = user_id);

-- Fitbit daily data
CREATE TABLE IF NOT EXISTS fitbit_daily_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  data_date DATE NOT NULL,
  steps INTEGER,
  calories_burned INTEGER,
  active_minutes INTEGER,
  distance_km DECIMAL,
  resting_heart_rate INTEGER,
  sleep_minutes INTEGER,
  sleep_score INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, data_date)
);

ALTER TABLE fitbit_daily_data ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own fitbit_daily_data" ON fitbit_daily_data FOR ALL USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_fitbit_daily_data_user_date ON fitbit_daily_data(user_id, data_date);
