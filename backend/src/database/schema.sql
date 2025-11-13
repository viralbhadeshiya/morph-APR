-- Markets table
CREATE TABLE IF NOT EXISTS markets (
    id VARCHAR(66) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    collateral_asset VARCHAR(50) NOT NULL,
    loan_asset VARCHAR(50) NOT NULL,
    lltv DECIMAL(5, 2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Borrowers table
CREATE TABLE IF NOT EXISTS borrowers (
    id SERIAL PRIMARY KEY,
    address VARCHAR(42) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Loan positions table
CREATE TABLE IF NOT EXISTS loan_positions (
    id SERIAL PRIMARY KEY,
    borrower_id INTEGER NOT NULL REFERENCES borrowers(id),
    market_id VARCHAR(66) NOT NULL REFERENCES markets(id),
    principal DECIMAL(50, 18) NOT NULL,
    collateral DECIMAL(36, 18) NOT NULL,
    shares DECIMAL(36, 18) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(borrower_id, market_id)
);

-- Interest history table
CREATE TABLE IF NOT EXISTS interest_history (
    id SERIAL PRIMARY KEY,
    loan_position_id INTEGER NOT NULL REFERENCES loan_positions(id),
    date DATE NOT NULL,
    current_apr DECIMAL(8, 4) NOT NULL,
    capped_apr DECIMAL(8, 4) NOT NULL,
    interest_accrued DECIMAL(36, 18) NOT NULL,
    interest_capped DECIMAL(36, 18) NOT NULL,
    excess_interest DECIMAL(36, 18) NOT NULL,
    principal_snapshot DECIMAL(50, 18) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(loan_position_id, date)
);

-- Reimbursements table
CREATE TABLE IF NOT EXISTS reimbursements (
    id SERIAL PRIMARY KEY,
    loan_position_id INTEGER NOT NULL REFERENCES loan_positions(id),
    interest_history_id INTEGER NOT NULL REFERENCES interest_history(id),
    amount DECIMAL(36, 18) NOT NULL,
    amount_usd DECIMAL(30, 2),
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    transaction_hash VARCHAR(66),
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    processed_at TIMESTAMP
);

-- Alerts table
CREATE TABLE IF NOT EXISTS alerts (
    id SERIAL PRIMARY KEY,
    market_id VARCHAR(66) REFERENCES markets(id),
    alert_type VARCHAR(50) NOT NULL,
    severity VARCHAR(20) NOT NULL,
    message TEXT NOT NULL,
    is_resolved BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP
);

-- Market snapshots table (for historical tracking)
CREATE TABLE IF NOT EXISTS market_snapshots (
    id SERIAL PRIMARY KEY,
    market_id VARCHAR(66) NOT NULL REFERENCES markets(id),
    date DATE NOT NULL,
    total_supply DECIMAL(36, 18) NOT NULL,
    total_borrow DECIMAL(36, 18) NOT NULL,
    supply_apr DECIMAL(8, 4) NOT NULL,
    borrow_apr DECIMAL(8, 4) NOT NULL,
    utilization_rate DECIMAL(5, 2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(market_id, date)
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_loan_positions_borrower ON loan_positions(borrower_id);
CREATE INDEX IF NOT EXISTS idx_loan_positions_market ON loan_positions(market_id);
CREATE INDEX IF NOT EXISTS idx_loan_positions_active ON loan_positions(is_active);
CREATE INDEX IF NOT EXISTS idx_interest_history_date ON interest_history(date);
CREATE INDEX IF NOT EXISTS idx_interest_history_loan ON interest_history(loan_position_id);
CREATE INDEX IF NOT EXISTS idx_reimbursements_status ON reimbursements(status);
CREATE INDEX IF NOT EXISTS idx_reimbursements_created ON reimbursements(created_at);
CREATE INDEX IF NOT EXISTS idx_alerts_unresolved ON alerts(is_resolved);
CREATE INDEX IF NOT EXISTS idx_market_snapshots_date ON market_snapshots(date);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add triggers for updated_at
CREATE TRIGGER update_markets_updated_at BEFORE UPDATE ON markets
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_borrowers_updated_at BEFORE UPDATE ON borrowers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_loan_positions_updated_at BEFORE UPDATE ON loan_positions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

