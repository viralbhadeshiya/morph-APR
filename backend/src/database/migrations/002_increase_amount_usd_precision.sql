-- Migration: Increase amount_usd precision to handle larger values
-- Date: 2025-11-13
-- Description: Change amount_usd from DECIMAL(18,2) to DECIMAL(30,2) to handle very large reimbursement amounts

ALTER TABLE reimbursements 
ALTER COLUMN amount_usd TYPE DECIMAL(30, 2);

-- Also increase interest_history amounts for consistency
ALTER TABLE interest_history
ALTER COLUMN principal_snapshot TYPE DECIMAL(50, 18);

-- Update loan_positions principal for consistency
ALTER TABLE loan_positions
ALTER COLUMN principal TYPE DECIMAL(50, 18);

