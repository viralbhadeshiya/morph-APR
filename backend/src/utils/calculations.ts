/**
 * Core APR and reimbursement calculation utilities
 */

/**
 * Calculate daily interest based on principal and APR
 * @param principal - The principal amount
 * @param aprPercentage - Annual percentage rate (e.g., 15 for 15%)
 * @returns Daily interest amount
 */
export function calculateDailyInterest(
  principal: number,
  aprPercentage: number
): number {
  return (principal * aprPercentage) / 36500; // 365 days * 100 for percentage
}

/**
 * Calculate reimbursement amount (excess interest above cap)
 * @param principal - The principal amount
 * @param currentAPR - Current APR percentage
 * @param capAPR - Capped APR percentage
 * @returns Reimbursement amount for one day
 */
export function calculateReimbursement(
  principal: number,
  currentAPR: number,
  capAPR: number
): number {
  if (currentAPR <= capAPR) {
    return 0;
  }

  const actualInterest = calculateDailyInterest(principal, currentAPR);
  const cappedInterest = calculateDailyInterest(principal, capAPR);
  
  return actualInterest - cappedInterest;
}

/**
 * Calculate APR from borrow rate (usually in per-second format from contracts)
 * @param borrowRatePerSecond - Borrow rate per second (in wei or similar)
 * @param decimals - Number of decimals (default 18)
 * @returns APR as percentage
 */
export function calculateAPRFromRate(
  borrowRatePerSecond: bigint,
  decimals: number = 18
): number {
  const SECONDS_PER_YEAR = 365 * 24 * 60 * 60;
  const rate = Number(borrowRatePerSecond) / Math.pow(10, decimals);
  return rate * SECONDS_PER_YEAR * 100;
}

/**
 * Convert asset amount to USD based on price
 * @param amount - Amount in asset
 * @param price - Price per unit in USD
 * @returns Amount in USD
 */
export function convertToUSD(amount: number, price: number): number {
  return amount * price;
}

/**
 * Calculate utilization rate
 * @param totalBorrow - Total borrowed amount
 * @param totalSupply - Total supplied amount
 * @returns Utilization rate as percentage
 */
export function calculateUtilizationRate(
  totalBorrow: number,
  totalSupply: number
): number {
  if (totalSupply === 0) return 0;
  return (totalBorrow / totalSupply) * 100;
}

/**
 * Check if reimbursement threshold is exceeded
 * @param reimbursementAmount - Reimbursement amount in USD
 * @param threshold - Threshold in USD
 * @returns Whether threshold is exceeded
 */
export function isThresholdExceeded(
  reimbursementAmount: number,
  threshold: number
): boolean {
  return reimbursementAmount > threshold;
}

/**
 * Format number to fixed decimal places
 * @param num - Number to format
 * @param decimals - Number of decimal places
 * @returns Formatted number string
 */
export function formatNumber(num: number, decimals: number = 2): string {
  return num.toFixed(decimals);
}

/**
 * Parse BigInt from string with decimals
 * @param value - String value
 * @param decimals - Number of decimals
 * @returns BigInt value
 */
export function parseBigInt(value: string, decimals: number = 18): bigint {
  const [whole, fraction = ''] = value.split('.');
  const paddedFraction = fraction.padEnd(decimals, '0').slice(0, decimals);
  return BigInt(whole + paddedFraction);
}

/**
 * Format BigInt to string with decimals
 * @param value - BigInt value
 * @param decimals - Number of decimals
 * @returns Formatted string
 */
export function formatBigInt(value: bigint, decimals: number = 18): string {
  const str = value.toString().padStart(decimals + 1, '0');
  const whole = str.slice(0, -decimals) || '0';
  const fraction = str.slice(-decimals).replace(/0+$/, '');
  return fraction ? `${whole}.${fraction}` : whole;
}

