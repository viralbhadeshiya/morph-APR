-- Migration: Fix numeric field overflow for large wei values
-- Changes DECIMAL columns to NUMERIC (unlimited precision)

-- Loan positions
ALTER TABLE loan_positions 
  ALTER COLUMN principal TYPE NUMERIC USING principal::numeric,
  ALTER COLUMN collateral TYPE NUMERIC USING collateral::numeric,
  ALTER COLUMN shares TYPE NUMERIC USING shares::numeric;

-- Interest history
ALTER TABLE interest_history
  ALTER COLUMN interest_accrued TYPE NUMERIC USING interest_accrued::numeric,
  ALTER COLUMN interest_capped TYPE NUMERIC USING interest_capped::numeric,
  ALTER COLUMN excess_interest TYPE NUMERIC USING excess_interest::numeric,
  ALTER COLUMN principal_snapshot TYPE NUMERIC USING principal_snapshot::numeric;

-- Reimbursements
ALTER TABLE reimbursements
  ALTER COLUMN amount TYPE NUMERIC USING amount::numeric;

-- Market snapshots
ALTER TABLE market_snapshots
  ALTER COLUMN total_supply TYPE NUMERIC USING total_supply::numeric,
  ALTER COLUMN total_borrow TYPE NUMERIC USING total_borrow::numeric;

-- Note: NUMERIC without precision/scale can store values of any size
-- This is necessary for handling wei-denominated values from Morpho

