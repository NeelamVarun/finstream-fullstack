
ALTER TABLE autopay_instructions
ADD COLUMN last_executed_at TIMESTAMPTZ,
ADD COLUMN last_failure_reason VARCHAR(500),
ADD COLUMN version BIGINT NOT NULL DEFAULT 0;
