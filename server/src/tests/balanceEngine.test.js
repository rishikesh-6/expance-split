import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateSplitShares, calculateGroupBalances } from '../services/balanceEngine.js';

test('Balance Engine - Equal Split with 1-cent rounding adjustment', () => {
  const participants = [{ user: 'u1' }, { user: 'u2' }, { user: 'u3' }];
  const shares = calculateSplitShares({
    amount: 100,
    splitType: 'EQUAL',
    participants,
    paidById: 'u1',
  });

  assert.equal(shares.length, 3);
  const totalShares = shares.reduce((sum, p) => sum + p.shareAmount, 0);
  assert.equal(Math.round(totalShares * 100) / 100, 100.00);
  assert.equal(shares[0].shareAmount, 33.34); // absorbed remainder
  assert.equal(shares[1].shareAmount, 33.33);
  assert.equal(shares[2].shareAmount, 33.33);
});

test('Balance Engine - Percentage Split Validation & Calculation', () => {
  const participants = [
    { user: 'u1', percentage: 50 },
    { user: 'u2', percentage: 30 },
    { user: 'u3', percentage: 20 },
  ];
  const shares = calculateSplitShares({
    amount: 250,
    splitType: 'PERCENTAGE',
    participants,
    paidById: 'u1',
  });

  assert.equal(shares[0].shareAmount, 125);
  assert.equal(shares[1].shareAmount, 75);
  assert.equal(shares[2].shareAmount, 50);
});

test('Balance Engine - Debt Minimization and Simplification', () => {
  // Scenario:
  // Alice (u1) pays $60 for Alice, Bob (u2), Charlie (u3) equally -> $20 each
  // Net: Alice +40, Bob -20, Charlie -20
  const members = [{ user: { _id: 'u1', name: 'Alice' } }, { user: { _id: 'u2', name: 'Bob' } }, { user: { _id: 'u3', name: 'Charlie' } }];
  const expenses = [
    {
      amount: 60,
      paidBy: { _id: 'u1', name: 'Alice' },
      participants: [
        { user: { _id: 'u1' }, shareAmount: 20 },
        { user: { _id: 'u2' }, shareAmount: 20 },
        { user: { _id: 'u3' }, shareAmount: 20 },
      ],
    },
  ];

  const result = calculateGroupBalances({ expenses, settlements: [], members });
  assert.equal(result.netBalances['u1'], 40);
  assert.equal(result.netBalances['u2'], -20);
  assert.equal(result.netBalances['u3'], -20);

  // Simplified debts should state Bob owes Alice $20 and Charlie owes Alice $20
  assert.equal(result.simplifiedDebts.length, 2);
});
