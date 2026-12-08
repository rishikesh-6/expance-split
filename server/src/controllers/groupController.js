import crypto from 'crypto';
import { Group } from '../models/Group.js';
import { Expense } from '../models/Expense.js';
import { Settlement } from '../models/Settlement.js';
import { Invitation } from '../models/Invitation.js';
import { Activity } from '../models/Activity.js';
import { User } from '../models/User.js';
import { calculateGroupBalances } from '../services/balanceEngine.js';

// @desc    Create a new group
// @route   POST /api/groups
// @access  Private
export const createGroup = async (req, res, next) => {
  try {
    const { name, description, category, currency } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Group name is required' });
    }

    const group = await Group.create({
      name: name.trim(),
      description: description || '',
      category: category || 'Other',
      currency: currency || req.user.defaultCurrency || 'INR',
      createdBy: req.user._id,
      members: [
        {
          user: req.user._id,
          role: 'admin',
          joinedAt: new Date(),
        },
      ],
      inviteCode: crypto.randomBytes(4).toString('hex').toUpperCase(),
    });

    await Activity.create({
      group: group._id,
      user: req.user._id,
      action: 'GROUP_CREATED',
      details: `Created group "${group.name}"`,
    });

    const populatedGroup = await Group.findById(group._id)
      .populate('members.user', 'name email avatar')
      .populate('createdBy', 'name email');

    res.status(201).json({
      success: true,
      data: populatedGroup,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all groups current user belongs to
// @route   GET /api/groups
// @access  Private
export const getMyGroups = async (req, res, next) => {
  try {
    const groups = await Group.find({
      'members.user': req.user._id,
      archived: { $ne: true },
    })
      .populate('members.user', 'name email avatar')
      .populate('createdBy', 'name email')
      .sort({ updatedAt: -1 });

    // Calculate user balance for each group in summary
    const enhancedGroups = await Promise.all(
      groups.map(async (group) => {
        const expenses = await Expense.find({ group: group._id });
        const settlements = await Settlement.find({ group: group._id });
        const balanceData = calculateGroupBalances({
          expenses,
          settlements,
          members: group.members,
        });

        const myNet = balanceData.netBalances[req.user._id.toString()] || 0;
        const totalExpensesAmount = expenses.reduce((sum, e) => sum + e.amount, 0);

        return {
          ...group.toObject(),
          myBalance: myNet,
          totalExpenses: totalExpensesAmount,
          expenseCount: expenses.length,
        };
      })
    );

    res.json({
      success: true,
      data: enhancedGroups,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get group details by ID
// @route   GET /api/groups/:id
// @access  Private (members only)
export const getGroupById = async (req, res, next) => {
  try {
    const group = await Group.findById(req.params.id)
      .populate('members.user', 'name email avatar phone')
      .populate('createdBy', 'name email');

    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    const isMember = group.members.some(
      (m) => m.user && m.user._id.toString() === req.user._id.toString()
    );
    if (!isMember) {
      return res.status(403).json({ success: false, message: 'You are not a member of this group' });
    }

    const expenses = await Expense.find({ group: group._id })
      .populate('paidBy', 'name email avatar')
      .populate('participants.user', 'name email avatar')
      .sort({ date: -1, createdAt: -1 });

    const settlements = await Settlement.find({ group: group._id })
      .populate('fromUser', 'name email avatar')
      .populate('toUser', 'name email avatar')
      .sort({ date: -1, createdAt: -1 });

    const activities = await Activity.find({ group: group._id })
      .populate('user', 'name email avatar')
      .sort({ createdAt: -1 })
      .limit(30);

    const balanceData = calculateGroupBalances({
      expenses,
      settlements,
      members: group.members,
    });

    const totalSpent = expenses.reduce((acc, curr) => acc + curr.amount, 0);

    res.json({
      success: true,
      data: {
        group,
        expenses,
        settlements,
        activities,
        balances: balanceData,
        totalSpent,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update group information
// @route   PUT /api/groups/:id
// @access  Private (admin only)
export const updateGroup = async (req, res, next) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    const memberRecord = group.members.find(
      (m) => m.user.toString() === req.user._id.toString()
    );

    if (!memberRecord || memberRecord.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only group admins can update details' });
    }

    const { name, description, category, currency } = req.body;
    if (name) group.name = name.trim();
    if (description !== undefined) group.description = description;
    if (category) group.category = category;
    if (currency) group.currency = currency;

    await group.save();

    await Activity.create({
      group: group._id,
      user: req.user._id,
      action: 'GROUP_UPDATED',
      details: `Updated group settings`,
    });

    const updated = await Group.findById(group._id).populate('members.user', 'name email avatar');

    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a group (Admin only, balance must be settled)
// @route   DELETE /api/groups/:id
// @access  Private (admin only)
export const deleteGroup = async (req, res, next) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    const memberRecord = group.members.find(
      (m) => m.user.toString() === req.user._id.toString()
    );

    if (!memberRecord || memberRecord.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only group admins can delete the group' });
    }

    // Delete associated resources
    await Promise.all([
      Expense.deleteMany({ group: group._id }),
      Settlement.deleteMany({ group: group._id }),
      Activity.deleteMany({ group: group._id }),
      Invitation.deleteMany({ group: group._id }),
      Group.findByIdAndDelete(group._id),
    ]);

    res.json({ success: true, message: 'Group and all associated records deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Add member to group directly by user ID or email
// @route   POST /api/groups/:id/members
// @access  Private
export const addMember = async (req, res, next) => {
  try {
    const { userId, email, role } = req.body;
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    // Check if requester is in the group
    const requester = group.members.find((m) => m.user.toString() === req.user._id.toString());
    if (!requester) {
      return res.status(403).json({ success: false, message: 'You must be a member of this group' });
    }

    let userToAdd;
    if (userId) {
      userToAdd = await User.findById(userId);
    } else if (email) {
      userToAdd = await User.findOne({ email: email.toLowerCase().trim() });
    }

    if (!userToAdd) {
      return res.status(404).json({
        success: false,
        message: 'No user registered with that email or ID. Send an invitation link instead.',
      });
    }

    const alreadyMember = group.members.some(
      (m) => m.user.toString() === userToAdd._id.toString()
    );
    if (alreadyMember) {
      return res.status(400).json({ success: false, message: 'User is already a member of this group' });
    }

    group.members.push({
      user: userToAdd._id,
      role: role === 'admin' ? 'admin' : 'member',
      joinedAt: new Date(),
    });

    await group.save();

    await Activity.create({
      group: group._id,
      user: req.user._id,
      action: 'MEMBER_ADDED',
      details: `Added ${userToAdd.name} to the group`,
    });

    const populated = await Group.findById(group._id).populate('members.user', 'name email avatar phone');
    res.json({ success: true, data: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Join group via Invite Code
// @route   POST /api/groups/join/:inviteCode
// @access  Private
export const joinByInviteCode = async (req, res, next) => {
  try {
    const { inviteCode } = req.params;
    const group = await Group.findOne({ inviteCode: inviteCode.toUpperCase().trim() });

    if (!group) {
      return res.status(404).json({ success: false, message: 'Invalid or expired invitation code' });
    }

    const alreadyMember = group.members.some(
      (m) => m.user.toString() === req.user._id.toString()
    );
    if (alreadyMember) {
      return res.status(400).json({
        success: false,
        message: 'You are already a member of this group',
        groupId: group._id,
      });
    }

    group.members.push({
      user: req.user._id,
      role: 'member',
      joinedAt: new Date(),
    });

    await group.save();

    await Activity.create({
      group: group._id,
      user: req.user._id,
      action: 'MEMBER_ADDED',
      details: `${req.user.name} joined via invite code`,
    });

    res.json({
      success: true,
      message: `Successfully joined ${group.name}`,
      data: group,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Leave a group
// @route   POST /api/groups/:id/leave
// @access  Private
export const leaveGroup = async (req, res, next) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    const expenses = await Expense.find({ group: group._id });
    const settlements = await Settlement.find({ group: group._id });
    const balanceData = calculateGroupBalances({
      expenses,
      settlements,
      members: group.members,
    });

    const myBalance = balanceData.netBalances[req.user._id.toString()] || 0;
    if (Math.abs(myBalance) > 0.01) {
      return res.status(400).json({
        success: false,
        message: `Cannot leave group with an active balance (${myBalance > 0 ? 'You are owed ' : 'You owe '} $${Math.abs(myBalance).toFixed(2)}). Please settle first.`,
      });
    }

    // Check if user is the last admin
    const admins = group.members.filter((m) => m.role === 'admin');
    const isCurrentAdmin = admins.some((a) => a.user.toString() === req.user._id.toString());
    if (isCurrentAdmin && admins.length === 1 && group.members.length > 1) {
      // Transfer admin to next member
      const nextMember = group.members.find((m) => m.user.toString() !== req.user._id.toString());
      if (nextMember) nextMember.role = 'admin';
    }

    group.members = group.members.filter((m) => m.user.toString() !== req.user._id.toString());

    if (group.members.length === 0) {
      await Group.findByIdAndDelete(group._id);
    } else {
      await group.save();
      await Activity.create({
        group: group._id,
        user: req.user._id,
        action: 'MEMBER_REMOVED',
        details: `${req.user.name} left the group`,
      });
    }

    res.json({ success: true, message: 'Successfully left the group' });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove member from group (Admin only)
// @route   DELETE /api/groups/:id/members/:memberId
// @access  Private
export const removeMember = async (req, res, next) => {
  try {
    const { id, memberId } = req.params;
    const group = await Group.findById(id);

    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    const currentMember = group.members.find((m) => m.user.toString() === req.user._id.toString());
    if (!currentMember || currentMember.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin privileges required' });
    }

    const expenses = await Expense.find({ group: group._id });
    const settlements = await Settlement.find({ group: group._id });
    const balanceData = calculateGroupBalances({
      expenses,
      settlements,
      members: group.members,
    });

    const memberBalance = balanceData.netBalances[memberId] || 0;
    if (Math.abs(memberBalance) > 0.01) {
      return res.status(400).json({
        success: false,
        message: `Cannot remove member with unsettled balance ($${Math.abs(memberBalance).toFixed(2)}).`,
      });
    }

    group.members = group.members.filter((m) => m.user.toString() !== memberId);
    await group.save();

    await Activity.create({
      group: group._id,
      user: req.user._id,
      action: 'MEMBER_REMOVED',
      details: `Removed a member from the group`,
    });

    res.json({ success: true, message: 'Member removed successfully' });
  } catch (error) {
    next(error);
  }
};
