-- Local development seed data only. Demo credentials are documented in README.md.
INSERT INTO users (id, email, full_name, password_hash, mpin_hash, monthly_budget, role)
VALUES
    ('10000000-0000-0000-0000-000000000001', 'alice@finstream.local', 'Alice Johnson',
     '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 50000.00, 'CUSTOMER'),
    ('10000000-0000-0000-0000-000000000002', 'bob@finstream.local', 'Bob Williams',
     '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 40000.00, 'CUSTOMER'),
    ('10000000-0000-0000-0000-000000000003', 'system@finstream.local', 'FinStream System Reserve',
     '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 0.00, 'SYSTEM');

INSERT INTO accounts
    (id, user_id, account_number, account_type, balance, per_txn_limit,
     daily_transfer_limit, status, kyc_status, version)
VALUES
    ('20000000-0000-0000-0000-000000000001',
     '10000000-0000-0000-0000-000000000001',
     '100000000001', 'SAVINGS', 50000.00, 100000.00, 200000.00, 'ACTIVE', 'VERIFIED', 0),
    ('20000000-0000-0000-0000-000000000002',
     '10000000-0000-0000-0000-000000000002',
     '100000000002', 'SAVINGS', 30000.00, 100000.00, 200000.00, 'ACTIVE', 'VERIFIED', 0),
    ('20000000-0000-0000-0000-000000000003',
     '10000000-0000-0000-0000-000000000003',
     '999999999999', 'SYSTEM_RESERVE', 80000.00, 100000000.00, 100000000.00, 'ACTIVE', 'VERIFIED', 0);

-- Opening balances are represented as paired ledger credits against the system reserve.
INSERT INTO transactions
    (id, from_account_id, to_account_id, amount, category, description, status, idempotency_key)
VALUES
    ('30000000-0000-0000-0000-000000000001',
     '20000000-0000-0000-0000-000000000003',
     '20000000-0000-0000-0000-000000000001',
     50000.00, 'OPENING_BALANCE', 'Alice opening balance', 'SETTLED', 'seed-opening-alice'),
    ('30000000-0000-0000-0000-000000000002',
     '20000000-0000-0000-0000-000000000003',
     '20000000-0000-0000-0000-000000000002',
     30000.00, 'OPENING_BALANCE', 'Bob opening balance', 'SETTLED', 'seed-opening-bob');

INSERT INTO ledger_entries (transaction_id, account_id, entry_type, amount, balance_after)
VALUES
    ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000003', 'DEBIT', 50000.00, 30000.00),
    ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'CREDIT', 50000.00, 50000.00),
    ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000003', 'DEBIT', 30000.00, 0.00),
    ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', 'CREDIT', 30000.00, 30000.00);

INSERT INTO beneficiaries
    (owner_user_id, beneficiary_name, account_number, bank_name, ifsc_code, nickname, is_favorite)
VALUES
    ('10000000-0000-0000-0000-000000000001', 'Bob Williams', '100000000002',
     'FinStream Demo Bank', 'FSTR0000001', 'Bob', TRUE),
    ('10000000-0000-0000-0000-000000000002', 'Alice Johnson', '100000000001',
     'FinStream Demo Bank', 'FSTR0000001', 'Alice', TRUE);

INSERT INTO security_audit_logs (user_id, event_type, event_status, details)
VALUES
    ('10000000-0000-0000-0000-000000000001', 'ACCOUNT_SEEDED', 'SUCCESS',
     '{"source":"V2__seed_demo_data.sql"}'::jsonb),
    ('10000000-0000-0000-0000-000000000002', 'ACCOUNT_SEEDED', 'SUCCESS',
     '{"source":"V2__seed_demo_data.sql"}'::jsonb);
