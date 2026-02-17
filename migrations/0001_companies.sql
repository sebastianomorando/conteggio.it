CREATE TABLE companies (
  id uuid NOT NULL,
  name varchar(255) NOT NULL,
  vat_code varchar(32) NULL,
  tax_code varchar(32) NULL,
  owner_user_id uuid NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT companies_pkey PRIMARY KEY (id),
  CONSTRAINT companies_owner_user_id_fkey FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX companies_owner_user_id_idx ON companies(owner_user_id);
CREATE INDEX companies_name_idx ON companies(name);

CREATE TABLE company_users (
  id uuid NOT NULL,
  company_id uuid NOT NULL,
  user_id uuid NOT NULL,
  role varchar(32) NOT NULL DEFAULT 'member',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT company_users_pkey PRIMARY KEY (id),
  CONSTRAINT company_users_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
  CONSTRAINT company_users_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT company_users_role_check CHECK (role IN ('owner', 'admin', 'member')),
  CONSTRAINT company_users_unique UNIQUE (company_id, user_id)
);

CREATE INDEX company_users_company_id_idx ON company_users(company_id);
CREATE INDEX company_users_user_id_idx ON company_users(user_id);

ALTER TABLE users
  ADD COLUMN default_company_id uuid NULL;

ALTER TABLE users
  ADD CONSTRAINT users_default_company_id_fkey
  FOREIGN KEY (default_company_id) REFERENCES companies(id) ON DELETE SET NULL;

CREATE INDEX users_default_company_id_idx ON users(default_company_id);
