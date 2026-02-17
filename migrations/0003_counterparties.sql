CREATE TABLE counterparties (
  id uuid NOT NULL,
  user_id uuid NOT NULL,
  company_id uuid NULL,
  name varchar(255) NOT NULL,
  vat_code varchar(32) NULL,
  tax_code varchar(32) NULL,
  street varchar(255) NULL,
  city varchar(128) NULL,
  zip_code varchar(16) NULL,
  province varchar(8) NULL,
  country_code varchar(8) NULL,
  is_supplier bool NOT NULL DEFAULT false,
  is_customer bool NOT NULL DEFAULT true,
  source varchar(32) NOT NULL DEFAULT 'manual',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT counterparties_pkey PRIMARY KEY (id),
  CONSTRAINT counterparties_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT counterparties_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL,
  CONSTRAINT counterparties_source_check CHECK (source IN ('manual', 'invoice-draft', 'company-sync'))
);

CREATE INDEX counterparties_user_id_idx ON counterparties(user_id);
CREATE INDEX counterparties_company_id_idx ON counterparties(company_id);
CREATE INDEX counterparties_name_idx ON counterparties(name);
CREATE INDEX counterparties_vat_code_idx ON counterparties(vat_code);
CREATE INDEX counterparties_updated_at_idx ON counterparties(updated_at DESC);
