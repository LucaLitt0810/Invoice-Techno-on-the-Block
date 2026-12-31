ALTER TABLE companies
  ADD COLUMN IF NOT EXISTS qr_iban TEXT;

CREATE INDEX IF NOT EXISTS idx_companies_qr_iban ON companies(qr_iban);
