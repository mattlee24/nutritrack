-- Add per-measurement unit preference columns
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS weight_unit TEXT DEFAULT 'kg';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS height_unit TEXT DEFAULT 'cm';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS water_unit TEXT DEFAULT 'ml';

-- Backfill from existing unit_system for users who chose imperial
UPDATE profiles
SET weight_unit = 'lbs', height_unit = 'ft', water_unit = 'oz'
WHERE unit_system = 'imperial';
