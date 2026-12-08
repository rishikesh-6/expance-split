/**
 * Round a currency number strictly to 2 decimal places to avoid floating point drift.
 */
export const round2 = (num) => {
  return Math.round((Number(num) + Number.EPSILON) * 100) / 100;
};

/**
 * Validate and calculate participant shares based on the selected split type.
 * Ensures the sum of participants' shares equals the total amount exactly,
 * adjusting any 1-cent rounding difference to the payer or first participant.
 * 
 * @param {Object} params
 * @param {number} params.amount Total expense amount
 * @param {string} params.splitType EQUAL | UNEQUAL | PERCENTAGE | EXACT
 * @param {Array<{user: string, exactAmount?: number, percentage?: number}>} params.participants
 * @param {string} params.paidById
 * @returns {Array<{user: string, shareAmount: number, percentage?: number, exactAmount?: number}>}
 */
export const calculateSplitShares = ({ amount, splitType, participants, paidById }) => {
  const totalAmount = round2(amount);
  if (totalAmount <= 0) {
    throw new Error('Expense amount must be greater than zero.');
  }

  if (!participants || participants.length === 0) {
    throw new Error('Expense must have at least one participant.');
  }

  const n = participants.length;

  if (splitType === 'EQUAL') {
    // Equal split: divide total by n and adjust remaining cents
    const baseShare = Math.floor((totalAmount / n) * 100) / 100;
    let remainder = Math.round((totalAmount - (baseShare * n)) * 100);

    return participants.map((p, idx) => {
      let share = baseShare;
      if (remainder > 0) {
        share = round2(share + 0.01);
        remainder--;
      }
      return {
        user: p.user,
        shareAmount: share,
      };
    });
  }

  if (splitType === 'EXACT' || splitType === 'UNEQUAL') {
    let sum = 0;
    const computed = participants.map((p) => {
      const val = round2(p.exactAmount || 0);
      if (val < 0) {
        throw new Error('Participant share amount cannot be negative.');
      }
      sum = round2(sum + val);
      return {
        user: p.user,
        exactAmount: val,
        shareAmount: val,
      };
    });

    if (Math.abs(round2(sum - totalAmount)) > 0.01) {
      throw new Error(
        `Sum of exact shares (${sum.toFixed(2)}) must match total expense amount (${totalAmount.toFixed(2)}). Difference: ${(totalAmount - sum).toFixed(2)}`
      );
    }

    // Auto-balance micro cent drift
    const diff = round2(totalAmount - sum);
    if (diff !== 0 && computed.length > 0) {
      computed[0].shareAmount = round2(computed[0].shareAmount + diff);
      computed[0].exactAmount = computed[0].shareAmount;
    }

    return computed;
  }

  if (splitType === 'PERCENTAGE') {
    let percentSum = 0;
    participants.forEach((p) => {
      const pct = Number(p.percentage || 0);
      if (pct < 0) throw new Error('Percentage cannot be negative.');
      percentSum = round2(percentSum + pct);
    });

    if (Math.abs(percentSum - 100) > 0.1) {
      throw new Error(`Total percentage must equal 100%. Current total: ${percentSum}%`);
    }

    let calculatedSum = 0;
    const computed = participants.map((p) => {
      const pct = Number(p.percentage || 0);
      const share = round2((totalAmount * pct) / 100);
      calculatedSum = round2(calculatedSum + share);
      return {
        user: p.user,
        percentage: pct,
        shareAmount: share,
      };
    });

    // Absorb 1-cent rounding difference into first participant or payer
    const diff = round2(totalAmount - calculatedSum);
    if (diff !== 0 && computed.length > 0) {
      computed[0].shareAmount = round2(computed[0].shareAmount + diff);
    }

    return computed;
  }

  throw new Error(`Unsupported split type: ${splitType}`);
};

/**
 * Advanced Debt Simplification Engine (Minimizing transactions with Greedy Net-Balances)
 * 
 * Computes:
 * 1. Individual Net Balances (+ = is owed money, - = owes money)
 * 2. Pairwise raw debt matrix
 * 3. Simplified minimum transaction settlement graph
 * 
 * @param {Array<Object>} expenses List of expenses with paidBy and participants
 * @param {Array<Object>} settlements List of recorded settlements with fromUser, toUser, amount
 * @param {Array<Object>} members List of group members
 */
export const calculateGroupBalances = ({ expenses = [], settlements = [], members = [] }) => {
  // Map of userId string -> net balance
  const netBalances = {};
  // Map of userId -> user details
  const userMap = {};

  // Initialize members in maps
  members.forEach((m) => {
    const id = (m._id || m.user?._id || m.user || m).toString();
    netBalances[id] = 0;
    const userObj = m.user && typeof m.user === 'object' ? m.user : (typeof m === 'object' ? m : { _id: id });
    userMap[id] = {
      _id: id,
      name: userObj.name || 'Member',
      email: userObj.email || '',
      avatar: userObj.avatar || '',
    };
  });

  // Pairwise directed transactions: who owes whom how much directly
  // pairwise[debtor][creditor] = amount
  const pairwise = {};

  const ensurePairwise = (u1, u2) => {
    if (!pairwise[u1]) pairwise[u1] = {};
    if (!pairwise[u1][u2]) pairwise[u1][u2] = 0;
  };

  // 1. Process Expenses
  expenses.forEach((exp) => {
    const payerId = (exp.paidBy?._id || exp.paidBy).toString();
    const amount = round2(exp.amount);

    if (netBalances[payerId] === undefined) {
      netBalances[payerId] = 0;
      if (exp.paidBy && typeof exp.paidBy === 'object') {
        userMap[payerId] = {
          _id: payerId,
          name: exp.paidBy.name || 'Member',
          email: exp.paidBy.email || '',
          avatar: exp.paidBy.avatar || '',
        };
      }
    }

    // Payer paid the full amount: +amount
    netBalances[payerId] = round2(netBalances[payerId] + amount);

    // Each participant consumed their shareAmount: -shareAmount
    (exp.participants || []).forEach((part) => {
      const partId = (part.user?._id || part.user).toString();
      const share = round2(part.shareAmount);

      if (netBalances[partId] === undefined) {
        netBalances[partId] = 0;
        if (part.user && typeof part.user === 'object') {
          userMap[partId] = {
            _id: partId,
            name: part.user.name || 'Member',
            email: part.user.email || '',
            avatar: part.user.avatar || '',
          };
        }
      }

      netBalances[partId] = round2(netBalances[partId] - share);

      // Direct pairwise: if participant is not payer, they owe payer their share
      if (partId !== payerId && share > 0) {
        ensurePairwise(partId, payerId);
        pairwise[partId][payerId] = round2(pairwise[partId][payerId] + share);
      }
    });
  });

  // 2. Process Settlements
  settlements.forEach((set) => {
    const fromId = (set.fromUser?._id || set.fromUser).toString();
    const toId = (set.toUser?._id || set.toUser).toString();
    const amount = round2(set.amount);

    if (netBalances[fromId] === undefined) netBalances[fromId] = 0;
    if (netBalances[toId] === undefined) netBalances[toId] = 0;

    // fromUser paid back money: net balance increases (+amount)
    netBalances[fromId] = round2(netBalances[fromId] + amount);
    // toUser received payback: net balance decreases (-amount)
    netBalances[toId] = round2(netBalances[toId] - amount);

    // Offset pairwise debt
    ensurePairwise(fromId, toId);
    pairwise[fromId][toId] = round2(pairwise[fromId][toId] - amount);
  });

  // Clean up pairwise net debts: A owes B $20 and B owes A $15 => A owes B $5
  const directDebts = [];
  const processedPairs = new Set();

  Object.keys(pairwise).forEach((u1) => {
    Object.keys(pairwise[u1]).forEach((u2) => {
      const pairKey = [u1, u2].sort().join(':');
      if (processedPairs.has(pairKey)) return;
      processedPairs.add(pairKey);

      const d12 = round2((pairwise[u1] && pairwise[u1][u2]) || 0);
      const d21 = round2((pairwise[u2] && pairwise[u2][u1]) || 0);
      const netDebt = round2(d12 - d21);

      if (netDebt > 0.01) {
        directDebts.push({
          fromUser: userMap[u1] || { _id: u1, name: 'User' },
          toUser: userMap[u2] || { _id: u2, name: 'User' },
          amount: netDebt,
        });
      } else if (netDebt < -0.01) {
        directDebts.push({
          fromUser: userMap[u2] || { _id: u2, name: 'User' },
          toUser: userMap[u1] || { _id: u1, name: 'User' },
          amount: Math.abs(netDebt),
        });
      }
    });
  });

  // 3. Simplified Settlement Plan using Greedy Algorithm on Net Balances
  // Positive balance = Creditor (is owed money)
  // Negative balance = Debtor (owes money)
  const debtors = [];
  const creditors = [];

  Object.entries(netBalances).forEach(([userId, bal]) => {
    const roundedBal = round2(bal);
    if (roundedBal < -0.01) {
      debtors.push({ userId, amount: Math.abs(roundedBal) });
    } else if (roundedBal > 0.01) {
      creditors.push({ userId, amount: roundedBal });
    }
  });

  // Sort descending by amount to minimize total transaction count
  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const simplifiedDebts = [];
  let dIdx = 0;
  let cIdx = 0;

  while (dIdx < debtors.length && cIdx < creditors.length) {
    const debtor = debtors[dIdx];
    const creditor = creditors[cIdx];
    const settlementAmount = round2(Math.min(debtor.amount, creditor.amount));

    if (settlementAmount > 0.01) {
      simplifiedDebts.push({
        fromUser: userMap[debtor.userId] || { _id: debtor.userId, name: 'User' },
        toUser: userMap[creditor.userId] || { _id: creditor.userId, name: 'User' },
        amount: settlementAmount,
      });
    }

    debtor.amount = round2(debtor.amount - settlementAmount);
    creditor.amount = round2(creditor.amount - settlementAmount);

    if (debtor.amount <= 0.01) dIdx++;
    if (creditor.amount <= 0.01) cIdx++;
  }

  // Format individual member balance cards
  const memberBalances = Object.entries(netBalances).map(([userId, net]) => {
    const rounded = round2(net);
    return {
      user: userMap[userId] || { _id: userId, name: 'User' },
      netBalance: rounded,
      status: rounded > 0.01 ? 'GETS_BACK' : rounded < -0.01 ? 'OWES' : 'SETTLED',
      absAmount: Math.abs(rounded),
    };
  });

  return {
    netBalances,
    memberBalances,
    directDebts,
    simplifiedDebts,
  };
};
