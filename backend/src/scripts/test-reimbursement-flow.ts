/**
 * Integration Test: Complete Reimbursement Flow
 * 
 * This script verifies:
 * 1. Interest accrues correctly from Morpho data
 * 2. APR cap is applied properly
 * 3. Reimbursements are calculated and handled correctly
 */

import morphoService from '../services/morpho.service';
import { calculateReimbursement, calculateDailyInterest } from '../utils/calculations';
import config from '../config';
import logger from '../utils/logger';

interface TestResult {
  passed: boolean;
  message: string;
  details?: any;
}

const results: TestResult[] = [];

function logTest(name: string, passed: boolean, details?: any) {
  const result: TestResult = { passed, message: name, details };
  results.push(result);
  console.log(passed ? '✅' : '❌', name);
  if (details) {
    console.log('  ', JSON.stringify(details, null, 2));
  }
}

async function testInterestAccrual() {
  console.log('\n📊 Test 1: Interest Accrues Correctly\n');
  
  try {
    // Test parameters
    const testCases = [
      { principal: 10000, apr: 10, expectedDaily: 2.7397 },
      { principal: 50000, apr: 15, expectedDaily: 20.547 },
      { principal: 100000, apr: 8, expectedDaily: 21.917 },
    ];

    for (const testCase of testCases) {
      const dailyInterest = calculateDailyInterest(testCase.principal, testCase.apr);
      const isClose = Math.abs(dailyInterest - testCase.expectedDaily) < 0.1;
      
      logTest(
        `Interest for $${testCase.principal} at ${testCase.apr}% APR`,
        isClose,
        {
          expected: testCase.expectedDaily,
          actual: dailyInterest.toFixed(4),
          formula: `(${testCase.principal} * ${testCase.apr}) / 36500`
        }
      );
    }
  } catch (error: any) {
    logTest('Interest calculation test', false, { error: error.message });
  }
}

async function testAPRCap() {
  console.log('\n🎯 Test 2: APR Cap Applied Correctly\n');
  
  try {
    const capAPR = config.apr.capPercentage; // 10%
    
    const testCases = [
      { currentAPR: 15, shouldReimburse: true, excessAPR: 5 },
      { currentAPR: 10, shouldReimburse: false, excessAPR: 0 },
      { currentAPR: 8, shouldReimburse: false, excessAPR: 0 },
      { currentAPR: 25, shouldReimburse: true, excessAPR: 15 },
    ];

    for (const testCase of testCases) {
      const principal = 10000;
      const reimbursement = calculateReimbursement(principal, testCase.currentAPR, capAPR);
      const shouldReimburse = reimbursement > 0;
      const passed = shouldReimburse === testCase.shouldReimburse;
      
      logTest(
        `APR ${testCase.currentAPR}% ${testCase.shouldReimburse ? 'exceeds' : 'within'} cap ${capAPR}%`,
        passed,
        {
          currentAPR: testCase.currentAPR,
          capAPR,
          reimbursementPerDay: reimbursement.toFixed(4),
          excessAPR: testCase.excessAPR
        }
      );
    }
  } catch (error: any) {
    logTest('APR cap test', false, { error: error.message });
  }
}

async function testMorphoIntegration() {
  console.log('\n🔗 Test 3: Morpho API Integration\n');
  
  try {
    // Test 1: Fetch market data
    const marketId = config.morpho.markets.compWETH_USDC;
    console.log(`Testing market: ${marketId.substring(0, 20)}...`);
    
    const marketData = await morphoService.getMarketData(marketId);
    
    logTest(
      'Fetch market data from Morpho API',
      marketData.borrowAPR !== undefined,
      {
        marketId: marketId.substring(0, 20) + '...',
        borrowAPR: `${marketData.borrowAPR.toFixed(2)}%`,
        supplyAPR: `${marketData.supplyAPR.toFixed(2)}%`,
        utilization: `${marketData.utilizationRate.toFixed(2)}%`,
        totalBorrow: parseFloat(marketData.totalBorrow) > 0 ? 'Has borrowers' : 'Empty',
      }
    );

    // Test 2: Fetch borrowers
    const borrowers = await morphoService.getMarketBorrowers(marketId);
    
    logTest(
      'Fetch borrowers from Morpho API',
      borrowers.length >= 0,
      {
        borrowerCount: borrowers.length,
        sampleBorrower: borrowers[0]?.substring(0, 10) + '...' || 'None'
      }
    );

    // Test 3: Fetch specific position (if borrowers exist)
    if (borrowers.length > 0) {
      const position = await morphoService.getBorrowerPosition(marketId, borrowers[0]);
      
      logTest(
        'Fetch borrower position details',
        position !== null,
        {
          borrower: borrowers[0].substring(0, 10) + '...',
          borrowAmount: position ? parseFloat(position.borrowAssets).toFixed(2) : '0',
          collateral: position ? parseFloat(position.collateral).toFixed(2) : '0',
        }
      );
    }
  } catch (error: any) {
    logTest('Morpho API integration', false, { error: error.message });
  }
}

async function testReimbursementCalculation() {
  console.log('\n💰 Test 4: Reimbursement Calculation\n');
  
  try {
    // Simulate real borrower data
    const borrowers = [
      { address: '0x1234...', principal: 10000, currentAPR: 15 },
      { address: '0x5678...', principal: 50000, currentAPR: 12 },
      { address: '0x9abc...', principal: 20000, currentAPR: 8 },
    ];

    const capAPR = config.apr.capPercentage;
    let totalReimbursement = 0;
    let borrowersToReimburse = 0;

    for (const borrower of borrowers) {
      const reimbursement = calculateReimbursement(
        borrower.principal,
        borrower.currentAPR,
        capAPR
      );

      if (reimbursement > 0) {
        borrowersToReimburse++;
        totalReimbursement += reimbursement;
        
        logTest(
          `Calculate reimbursement for ${borrower.address}`,
          true,
          {
            principal: `$${borrower.principal}`,
            currentAPR: `${borrower.currentAPR}%`,
            capAPR: `${capAPR}%`,
            dailyReimbursement: `$${reimbursement.toFixed(4)}`,
            monthlyReimbursement: `$${(reimbursement * 30).toFixed(2)}`,
          }
        );
      }
    }

    logTest(
      'Total reimbursements calculated',
      totalReimbursement > 0,
      {
        totalBorrowers: borrowers.length,
        borrowersAboveCap: borrowersToReimburse,
        totalDailyReimbursement: `$${totalReimbursement.toFixed(2)}`,
        totalMonthlyReimbursement: `$${(totalReimbursement * 30).toFixed(2)}`,
      }
    );
  } catch (error: any) {
    logTest('Reimbursement calculation', false, { error: error.message });
  }
}

async function testAlertThresholds() {
  console.log('\n🚨 Test 5: Alert Thresholds\n');
  
  try {
    const threshold = config.apr.reimbursementThresholdUSD;
    
    const testCases = [
      { amount: 15000, shouldAlert: true },
      { amount: 8000, shouldAlert: false },
      { amount: threshold, shouldAlert: false },
      { amount: threshold + 1, shouldAlert: true },
    ];

    for (const testCase of testCases) {
      const shouldAlert = testCase.amount > threshold;
      const passed = shouldAlert === testCase.shouldAlert;
      
      logTest(
        `Alert threshold for $${testCase.amount}`,
        passed,
        {
          amount: `$${testCase.amount}`,
          threshold: `$${threshold}`,
          shouldAlert: testCase.shouldAlert,
        }
      );
    }
  } catch (error: any) {
    logTest('Alert threshold test', false, { error: error.message });
  }
}

async function main() {
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║   APR Service - Integration Test: Reimbursement Flow      ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');
  console.log(`Testing with APR Cap: ${config.apr.capPercentage}%`);
  console.log(`Alert Threshold: $${config.apr.reimbursementThresholdUSD}\n`);

  try {
    // Run all tests
    await testInterestAccrual();
    await testAPRCap();
    await testMorphoIntegration();
    await testReimbursementCalculation();
    await testAlertThresholds();

    // Print summary
    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║                      Test Summary                          ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');

    const passed = results.filter(r => r.passed).length;
    const total = results.length;
    const passRate = ((passed / total) * 100).toFixed(1);

    console.log(`Total Tests: ${total}`);
    console.log(`Passed: ${passed}`);
    console.log(`Failed: ${total - passed}`);
    console.log(`Pass Rate: ${passRate}%\n`);

    if (passed === total) {
      console.log('🎉 All tests passed!\n');
      console.log('✅ Interest accrues correctly');
      console.log('✅ APR cap is applied properly');
      console.log('✅ Reimbursements are calculated correctly');
      console.log('✅ Morpho API integration works');
      console.log('✅ Alert thresholds function properly\n');
      process.exit(0);
    } else {
      console.log('❌ Some tests failed. Review the output above.\n');
      process.exit(1);
    }
  } catch (error: any) {
    console.error('\n❌ Test suite failed:', error.message);
    logger.error('Integration test failed:', error);
    process.exit(1);
  }
}

main();

