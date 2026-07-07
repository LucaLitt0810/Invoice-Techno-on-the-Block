-- Applicants / Bewerbungen table
CREATE TABLE applicants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'screening', 'interview', 'offer', 'hired', 'rejected')),
  desired_department_id UUID REFERENCES departments(id) ON DELETE SET NULL,

  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  street TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  city TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'DE',
  entry_date DATE NOT NULL,

  nda_link TEXT,
  nda_pdf TEXT,
  job_desc_link TEXT,
  job_desc_pdf TEXT,
  data_storage_link TEXT,
  data_storage_pdf TEXT,

  bank_name TEXT,
  iban TEXT,
  bic TEXT,

  signature_verein TEXT,
  signature_vertragsnehmer TEXT,
  signature_ort TEXT,
  signature_datum DATE,

  consent_signature_verein TEXT,
  consent_signature_vertragsnehmer TEXT,
  consent_signature_ort TEXT,
  consent_signature_datum DATE,

  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE applicants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access" ON applicants FOR ALL USING (true) WITH CHECK (true);

CREATE INDEX idx_applicants_status ON applicants(status);
CREATE INDEX idx_applicants_desired_department ON applicants(desired_department_id);
