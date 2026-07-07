-- Add extra applicant / Bewerbung fields
ALTER TABLE applicants
  ADD COLUMN IF NOT EXISTS birth_date DATE,
  ADD COLUMN IF NOT EXISTS hobbies TEXT,
  ADD COLUMN IF NOT EXISTS drugs TEXT,
  ADD COLUMN IF NOT EXISTS rave_change TEXT,
  ADD COLUMN IF NOT EXISTS motivation TEXT,
  ADD COLUMN IF NOT EXISTS availability TEXT,
  ADD COLUMN IF NOT EXISTS other_info TEXT;
