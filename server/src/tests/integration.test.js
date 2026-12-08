import test from 'node:test';
import assert from 'node:assert/strict';
import { connectDB, closeDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Group } from '../models/Group.js';
import { Expense } from '../models/Expense.js';
import { Settlement } from '../models/Settlement.js';
import { calculateSplitShares, calculateGroupBalances } from '../services/balanceEngine.js';

test('Full Integration Test Suite: Auth, Group, Expense Splits, and Debt Engine', async (t) => {
  await connectDB();

  await t.test('1. Password Hashing and Authentication Verification', async () => {
    const user = await User.create({
      name: 'Integration User',
      email: 'integ@test.io',
      password: 'mypassword123',
    });

    assert.notEqual(user.password, 'mypassword123'); // Ensure password was hashed
    const isMatch = await user.matchPassword('mypassword123');
    assert.equal(isMatch, true);
    const isFail = await user.matchPassword('wrongpass');
    assert.equal(isFail, false);
  });

  await t.test('2. Group Creation with Default Admin Role', async () => {
    const adminUser = await User.findOne({ email: 'integ@test.io' });
    const group = await Group.create({
      name: 'Test Apartment',
      category: 'Apartment',
      currency: 'USD',
      createdBy: adminUser._id,
      members: [{ user: adminUser._id, role: 'admin' }],
    });

    assert.equal(group.name, 'Test Apartment');
    assert.equal(group.members[0].role, 'admin');
    assert.ok(group.inviteCode);
  });

  await t.test('3. Splitting Calculations: Unequal / Exact Splits', () => {
    const shares = calculateSplitShares({
      amount: 150,
      splitType: 'EXACT',
      participants: [
        { user: 'u1', exactAmount: 50 },
        { user: 'u2', exactAmount: 60 },
        { user: 'u3', exactAmount: 40 },
      ],
      paidById: 'u1',
    });

    assert.equal(shares.reduce((s, p) => s + p.shareAmount, 0), 150);
  });

  await t.test('4. End-to-End Debt Settlement Engine Balance Resolution', () => {
    const members = [
      { user: { _id: 'u1', name: 'Alice' } },
      { user: { _id: 'u2', name: 'Bob' } },
    ];
    const expenses = [
      {
        amount: 100,
        paidBy: { _id: 'u1' },
        participants: [
          { user: { _id: 'u1' }, shareAmount: 50 },
          { user: { _id: 'u2' }, shareAmount: 50 },
        ],
      },
    ];

    // Initial: Bob owes Alice 50
    let balance = calculateGroupBalances({ expenses, settlements: [], members });
    assert.equal(balance.netBalances['u1'], 50);
    assert.equal(balance.netBalances['u2'], -50);
    assert.equal(balance.simplifiedDebts[0].amount, 50);

    // Bob settles $50
    const settlements = [
      {
        fromUser: { _id: 'u2' },
        toUser: { _id: 'u1' },
        amount: 50,
      },
    ];

    balance = calculateGroupBalances({ expenses, settlements, members });
    assert.equal(balance.netBalances['u1'], 0);
    assert.equal(balance.netBalances['u2'], 0);
    assert.equal(balance.simplifiedDebts.length, 0); // Completely settled!
  });

  await closeDB();
});
