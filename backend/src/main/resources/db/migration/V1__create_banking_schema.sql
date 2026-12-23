CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    full_name VARCHAR(120) NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    mpin_hash VARCHAR(100) NOT NULL,
    mpin_failed_attempts INTEGER NOT NULL DEFAULT 0 CHECK (mpin_failed_attempts >= 0),
    mpin_locked_until TIMESTAMPTZ,
    monthly_budget NUMERIC(19,2) NOT NULL DEFAULT 50000.00 CHECK (monthly_budget >= 0),
    role VARCHAR(20) NOT NULL DEFAULT 'CUSTOMER'
        CHECK (role IN ('CUSTOMER', 'ADMIN', 'SYSTEM')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    account_number VARCHAR(20) NOT NULL UNIQUE,
    account_type VARCHAR(30) NOT NULL DEFAULT 'SAVINGS',
    balance NUMERIC(19,2) NOT NULL DEFAULT 0.00 CHECK (balance >= 0),
    per_txn_limit NUMERIC(19,2) NOT NULL DEFAULT 100000.00 CHECK (per_txn_limit > 0),
    daily_transfer_limit NUMERIC(19,2) NOT NULL DEFAULT 200000.00 CHECK (daily_transfer_limit > 0),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
        CHECK (status IN ('ACTIVE', 'FROZEN', 'CLOSED')),
    kyc_status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (kyc_status IN ('PENDING', 'VERIFIED', 'REJECTED')),
    version BIGINT NOT NULL DEFAULT 0,
    currency VARCHAR(3) NOT NULL DEFAULT 'INR',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_accounts_user_id ON accounts(user_id);

CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    from_account_id UUID REFERENCES accounts(id),
    to_account_id UUID REFERENCES accounts(id),
    amount NUMERIC(19,2) NOT NULL CHECK (amount > 0),
    category VARCHAR(40) NOT NULL DEFAULT 'TRANSFER',
    description VARCHAR(255),
    status VARCHAR(24) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'PROCESSING', 'SETTLED', 'FAILED', 'FRAUD_REJECTED')),
    idempotency_key VARCHAR(100) NOT NULL UNIQUE,
    failure_reason VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_transaction_has_account
        CHECK (from_account_id IS NOT NULL OR to_account_id IS NOT NULL)
);

CREATE INDEX idx_transactions_from_created
    ON transactions(from_account_id, created_at DESC);
CREATE INDEX idx_transactions_to_created
    ON transactions(to_account_id, created_at DESC);
CREATE INDEX idx_transactions_status_created
    ON transactions(status, created_at);

CREATE TABLE ledger_entries (
    id BIGSERIAL PRIMARY KEY,
    transaction_id UUID NOT NULL REFERENCES transactions(id),
    account_id UUID NOT NULL REFERENCES accounts(id),
    entry_type VARCHAR(10) NOT NULL CHECK (entry_type IN ('DEBIT', 'CREDIT')),
    amount NUMERIC(19,2) NOT NULL CHECK (amount > 0),
    balance_after NUMERIC(19,2) NOT NULL CHECK (balance_after >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_ledger_transaction_account_type
        UNIQUE (transaction_id, account_id, entry_type)
);

CREATE INDEX idx_ledger_account_created
    ON ledger_entries(account_id, created_at DESC);

CREATE TABLE beneficiaries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_user_id UUID NOT NULL REFERENCES users(id),
    beneficiary_name VARCHAR(120) NOT NULL,
    account_number VARCHAR(20) NOT NULL,
    bank_name VARCHAR(120),
    ifsc_code VARCHAR(11),
    nickname VARCHAR(60),
    is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_beneficiary_owner_account UNIQUE (owner_user_id, account_number)
);

CREATE INDEX idx_beneficiaries_owner ON beneficiaries(owner_user_id);

CREATE TABLE autopay_instructions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    source_account_id UUID NOT NULL REFERENCES accounts(id),
    destination_account_number VARCHAR(20) NOT NULL,
    amount NUMERIC(19,2) NOT NULL CHECK (amount > 0),
    frequency VARCHAR(20) NOT NULL
        CHECK (frequency IN ('ONCE', 'DAILY', 'WEEKLY', 'MONTHLY')),
    next_run_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
        CHECK (status IN ('ACTIVE', 'PAUSED', 'CANCELLED', 'COMPLETED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_autopay_due
    ON autopay_instructions(status, next_run_date);

CREATE TABLE security_audit_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id),
    event_type VARCHAR(60) NOT NULL,
    event_status VARCHAR(30) NOT NULL,
    ip_address INET,
    user_agent VARCHAR(500),
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_security_audit_user_created
    ON security_audit_logs(user_id, created_at DESC);
