import { Expense } from '../models/Expense.js';
import { Group } from '../models/Group.js';
import { Activity } from '../models/Activity.js';
import { calculateSplitShares } from '../services/balanceEngine.js';

// @desc    Create new expense
// @route   POST /api/expenses
// @access  Private
export const createExpense = async (req, res, next) => {
  try {
    const {
      title,
      description,
      amount,
      category,
      date,
      group: groupId,
      paidBy,
      splitType,
      participants,
      notes,
    } = req.body;

    if (!title || !amount || !groupId) {
      return res.status(400).json({
        success: false,
        message: 'Title, amount, and group ID are required.',
      });
    }

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    // Authorization: User must be a member of the group
    const isMember = group.members.some((m) => m.user.toString() === req.user._id.toString());
    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to post expenses to this group',
      });
    }

    // Verify payer is in the group
    const payerId = paidBy || req.user._id;
    const isPayerMember = group.members.some((m) => m.user.toString() === payerId.toString());
    if (!isPayerMember) {
      return res.status(400).json({
        success: false,
        message: 'Payer must be a member of the group',
      });
    }

    // Validate participants are group members
    const validParticipants = participants && participants.length > 0
      ? participants
      : group.members.map((m) => ({ user: m.user }));

    const groupMemberIds = new Set(group.members.map((m) => m.user.toString()));
    for (const p of validParticipants) {
      const pUserId = (p.user?._id || p.user).toString();
      if (!groupMemberIds.has(pUserId)) {
        return res.status(400).json({
          success: false,
          message: `Participant ${pUserId} is not a member of this group`,
        });
      }
    }

    // Calculate split shares using balance engine
    const calculatedParticipants = calculateSplitShares({
      amount: Number(amount),
      splitType: splitType || 'EQUAL',
      participants: validParticipants,
      paidById: payerId,
    });

    const expense = await Expense.create({
      title: title.trim(),
      description: description || '',
      amount: Number(amount),
      currency: group.currency || 'INR',
      category: category || 'General & Other',
      date: date ? new Date(date) : new Date(),
      group: group._id,
      paidBy: payerId,
      splitType: splitType || 'EQUAL',
      participants: calculatedParticipants,
      createdBy: req.user._id,
      notes: notes || '',
    });

    await Activity.create({
      group: group._id,
      user: req.user._id,
      action: 'EXPENSE_CREATED',
      details: `Added expense "${expense.title}" for $${Number(expense.amount).toFixed(2)}`,
    });

    const populated = await Expense.findById(expense._id)
      .populate('paidBy', 'name email avatar')
      .populate('participants.user', 'name email avatar')
      .populate('createdBy', 'name email');

    res.status(201).json({
      success: true,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get expense details by ID
// @route   GET /api/expenses/:id
// @access  Private
export const getExpenseById = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.id)
      .populate('paidBy', 'name email avatar phone')
      .populate('participants.user', 'name email avatar')
      .populate('group', 'name currency members')
      .populate('createdBy', 'name email');

    if (!expense) {
      return res.status(404).json({ success: false, message: 'Expense not found' });
    }

    const isMember = expense.group.members.some(
      (m) => m.user.toString() === req.user._id.toString()
    );
    if (!isMember) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    res.json({ success: true, data: expense });
  } catch (error) {
    next(error);
  }
};

// @desc    Update expense
// @route   PUT /api/expenses/:id
// @access  Private
export const updateExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.id).populate('group');
    if (!expense) {
      return res.status(404).json({ success: false, message: 'Expense not found' });
    }

    const group = await Group.findById(expense.group._id);
    const isMember = group.members.some((m) => m.user.toString() === req.user._id.toString());
    if (!isMember) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const {
      title,
      description,
      amount,
      category,
      date,
      paidBy,
      splitType,
      participants,
      notes,
    } = req.body;

    if (title) expense.title = title.trim();
    if (description !== undefined) expense.description = description;
    if (category) expense.category = category;
    if (date) expense.date = new Date(date);
    if (notes !== undefined) expense.notes = notes;
    if (paidBy) expense.paidBy = paidBy;

    const currentAmount = amount ? Number(amount) : expense.amount;
    const currentSplitType = splitType || expense.splitType;
    const currentParticipants = participants || expense.participants;

    const calculatedParticipants = calculateSplitShares({
      amount: currentAmount,
      splitType: currentSplitType,
      participants: currentParticipants,
      paidById: expense.paidBy,
    });

    expense.amount = currentAmount;
    expense.splitType = currentSplitType;
    expense.participants = calculatedParticipants;

    await expense.save();

    await Activity.create({
      group: group._id,
      user: req.user._id,
      action: 'EXPENSE_UPDATED',
      details: `Updated expense "${expense.title}"`,
    });

    const populated = await Expense.findById(expense._id)
      .populate('paidBy', 'name email avatar')
      .populate('participants.user', 'name email avatar');

    res.json({ success: true, data: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete expense
// @route   DELETE /api/expenses/:id
// @access  Private
export const deleteExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ success: false, message: 'Expense not found' });
    }

    const group = await Group.findById(expense.group);
    const isMember = group.members.some((m) => m.user.toString() === req.user._id.toString());
    if (!isMember) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    await Activity.create({
      group: group._id,
      user: req.user._id,
      action: 'EXPENSE_DELETED',
      details: `Deleted expense "${expense.title}" of $${expense.amount.toFixed(2)}`,
    });

    await Expense.findByIdAndDelete(expense._id);

    res.json({ success: true, message: 'Expense deleted successfully' });
  } catch (error) {
    next(error);
  }
};
