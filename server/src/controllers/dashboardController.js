import { Group } from '../models/Group.js';
import { Expense } from '../models/Expense.js';
import { Settlement } from '../models/Settlement.js';
import { Activity } from '../models/Activity.js';
import { calculateGroupBalances } from '../services/balanceEngine.js';

// @desc    Get aggregated analytics & summary for user dashboard
// @route   GET /api/dashboard/stats
// @access  Private
export const getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user._id.toString();

    // 1. Get user groups
    const groups = await Group.find({
      'members.user': req.user._id,
      archived: { $ne: true },
    }).populate('members.user', 'name email avatar');

    const groupIds = groups.map((g) => g._id);

    // 2. Fetch all expenses & settlements within those groups
    const [expenses, settlements, recentActivities] = await Promise.all([
      Expense.find({ group: { $in: groupIds } })
        .populate('paidBy', 'name email avatar')
        .populate('participants.user', 'name email avatar')
        .populate('group', 'name currency')
        .sort({ date: -1 })
        .limit(100),
      Settlement.find({ group: { $in: groupIds } })
        .populate('fromUser', 'name email avatar')
        .populate('toUser', 'name email avatar')
        .populate('group', 'name')
        .sort({ date: -1 })
        .limit(20),
      Activity.find({ group: { $in: groupIds } })
        .populate('user', 'name email avatar')
        .populate('group', 'name')
        .sort({ createdAt: -1 })
        .limit(15),
    ]);

    // 3. Overall Balance calculations
    let totalYouOwe = 0;
    let totalYouAreOwed = 0;
    let totalGroupExpensesAll = 0;

    // Per group balance summary
    const groupSummaries = [];

    for (const group of groups) {
      const gExpenses = expenses.filter((e) => e.group._id.toString() === group._id.toString());
      const gSettlements = settlements.filter((s) => s.group._id.toString() === group._id.toString());

      const groupTotal = gExpenses.reduce((sum, e) => sum + e.amount, 0);
      totalGroupExpensesAll += groupTotal;

      const balanceData = calculateGroupBalances({
        expenses: gExpenses,
        settlements: gSettlements,
        members: group.members,
      });

      const myNet = balanceData.netBalances[userId] || 0;
      if (myNet > 0.01) {
        totalYouAreOwed += myNet;
      } else if (myNet < -0.01) {
        totalYouOwe += Math.abs(myNet);
      }

      groupSummaries.push({
        _id: group._id,
        name: group.name,
        category: group.category,
        currency: group.currency,
        membersCount: group.members.length,
        totalExpenses: groupTotal,
        myBalance: myNet,
      });
    }

    // 4. Monthly Spending Analytics (Past 6 months)
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlySpendingMap = {};

    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${monthNames[d.getMonth()]} ${d.getFullYear() % 100}`;
      monthlySpendingMap[key] = { month: key, totalSpending: 0, yourShare: 0 };
    }

    // 5. Category-wise Spending
    const categoryMap = {};

    expenses.forEach((exp) => {
      const expDate = new Date(exp.date);
      const key = `${monthNames[expDate.getMonth()]} ${expDate.getFullYear() % 100}`;

      // Calculate user's individual share for this expense
      const userShareItem = exp.participants.find(
        (p) => (p.user?._id || p.user).toString() === userId
      );
      const userShare = userShareItem ? userShareItem.shareAmount : 0;

      if (monthlySpendingMap[key]) {
        monthlySpendingMap[key].totalSpending += exp.amount;
        monthlySpendingMap[key].yourShare += userShare;
      }

      // Category breakdown
      const cat = exp.category || 'General & Other';
      if (!categoryMap[cat]) {
        categoryMap[cat] = { name: cat, total: 0, yourShare: 0, count: 0 };
      }
      categoryMap[cat].total += exp.amount;
      categoryMap[cat].yourShare += userShare;
      categoryMap[cat].count += 1;
    });

    const monthlyChartData = Object.values(monthlySpendingMap);
    const categoryChartData = Object.values(categoryMap).map((c) => ({
      ...c,
      total: Math.round(c.total * 100) / 100,
      yourShare: Math.round(c.yourShare * 100) / 100,
    }));

    res.json({
      success: true,
      data: {
        summary: {
          totalGroupExpenses: Math.round(totalGroupExpensesAll * 100) / 100,
          totalYouOwe: Math.round(totalYouOwe * 100) / 100,
          totalYouAreOwed: Math.round(totalYouAreOwed * 100) / 100,
          netBalance: Math.round((totalYouAreOwed - totalYouOwe) * 100) / 100,
          activeGroupsCount: groups.length,
          totalExpensesCount: expenses.length,
        },
        monthlyChartData,
        categoryChartData,
        groupSummaries,
        recentExpenses: expenses.slice(0, 8),
        recentSettlements: settlements.slice(0, 8),
        recentActivities,
      },
    });
  } catch (error) {
    next(error);
  }
};
