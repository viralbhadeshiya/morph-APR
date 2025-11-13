import {
  calculateDailyInterest,
  calculateReimbursement,
  calculateAPRFromRate,
  calculateUtilizationRate,
  isThresholdExceeded,
  convertToUSD,
  formatBigInt,
  parseBigInt,
} from './calculations';

describe('Calculations Utility', () => {
  describe('calculateDailyInterest', () => {
    it('should calculate daily interest correctly', () => {
      const principal = 10000;
      const aprPercentage = 10; // 10%
      const dailyInterest = calculateDailyInterest(principal, aprPercentage);
      
      // 10000 * 10 / 36500 = 2.739726...
      expect(dailyInterest).toBeCloseTo(2.7397, 4);
    });

    it('should return 0 for 0% APR', () => {
      expect(calculateDailyInterest(10000, 0)).toBe(0);
    });
  });

  describe('calculateReimbursement', () => {
    it('should calculate reimbursement when APR exceeds cap', () => {
      const principal = 10000;
      const currentAPR = 15; // 15%
      const capAPR = 10; // 10%
      
      const reimbursement = calculateReimbursement(principal, currentAPR, capAPR);
      
      // Excess interest per day: (10000 * 5) / 36500 = 1.3698...
      expect(reimbursement).toBeCloseTo(1.3699, 4);
    });

    it('should return 0 when APR is below cap', () => {
      const reimbursement = calculateReimbursement(10000, 8, 10);
      expect(reimbursement).toBe(0);
    });

    it('should return 0 when APR equals cap', () => {
      const reimbursement = calculateReimbursement(10000, 10, 10);
      expect(reimbursement).toBe(0);
    });
  });

  describe('calculateAPRFromRate', () => {
    it('should convert per-second rate to APR', () => {
      // Example: 1% per year = 1/31536000 per second
      const ratePerSecond = BigInt('316880878'); // ~1% APR in 18 decimals
      const apr = calculateAPRFromRate(ratePerSecond, 18);
      
      expect(apr).toBeCloseTo(1, 0);
    });
  });

  describe('calculateUtilizationRate', () => {
    it('should calculate utilization rate correctly', () => {
      const utilization = calculateUtilizationRate(8000, 10000);
      expect(utilization).toBe(80);
    });

    it('should return 0 when total supply is 0', () => {
      const utilization = calculateUtilizationRate(1000, 0);
      expect(utilization).toBe(0);
    });

    it('should handle 100% utilization', () => {
      const utilization = calculateUtilizationRate(10000, 10000);
      expect(utilization).toBe(100);
    });
  });

  describe('isThresholdExceeded', () => {
    it('should return true when amount exceeds threshold', () => {
      expect(isThresholdExceeded(15000, 10000)).toBe(true);
    });

    it('should return false when amount is below threshold', () => {
      expect(isThresholdExceeded(8000, 10000)).toBe(false);
    });

    it('should return false when amount equals threshold', () => {
      expect(isThresholdExceeded(10000, 10000)).toBe(false);
    });
  });

  describe('convertToUSD', () => {
    it('should convert asset amount to USD', () => {
      const amount = 100;
      const price = 2500;
      expect(convertToUSD(amount, price)).toBe(250000);
    });

    it('should handle decimal prices', () => {
      const amount = 1000;
      const price = 1.5;
      expect(convertToUSD(amount, price)).toBe(1500);
    });
  });

  describe('BigInt formatting', () => {
    it('should parse string to BigInt with decimals', () => {
      const result = parseBigInt('1.5', 18);
      expect(result).toBe(BigInt('1500000000000000000'));
    });

    it('should format BigInt to string with decimals', () => {
      const result = formatBigInt(BigInt('1500000000000000000'), 18);
      expect(result).toBe('1.5');
    });

    it('should handle whole numbers', () => {
      const result = formatBigInt(BigInt('1000000000000000000'), 18);
      expect(result).toBe('1');
    });
  });
});

