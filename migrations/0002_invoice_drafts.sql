CREATE TABLE invoice_drafts (
  id uuid NOT NULL,
  user_id uuid NOT NULL,
  company_id uuid NOT NULL,
  status varchar(32) NOT NULL DEFAULT 'draft',
  payload jsonb NOT NULL,
  validation_errors jsonb NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT invoice_drafts_pkey PRIMARY KEY (id),
  CONSTRAINT invoice_drafts_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT invoice_drafts_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
  CONSTRAINT invoice_drafts_status_check CHECK (status IN ('draft', 'validated', 'ready-to-send', 'sent'))
);

CREATE INDEX invoice_drafts_user_id_idx ON invoice_drafts(user_id);
CREATE INDEX invoice_drafts_company_id_idx ON invoice_drafts(company_id);
CREATE INDEX invoice_drafts_status_idx ON invoice_drafts(status);
CREATE INDEX invoice_drafts_updated_at_idx ON invoice_drafts(updated_at DESC);
