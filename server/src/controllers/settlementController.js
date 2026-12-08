import { Settlement } from '../models/Settlement.js';
import { Group } from '../models/Group.js';
import { Activity } from '../models/Activity.js';

// @desc    Record a settlement payment between two group members
// @route   POST /api/settlements
// @access  Private
export const recordSettlement = async (req, res, next) => {
  try {
    const { group: groupId, fromUser, toUser, amount, paymentMethod, referenceNote, date } = req.body;

    if (!groupId || !fromUser || !toUser || !amount) {
      return res.status(400).json({
        success: false,
        message: 'Group, payer, payee, and amount are required.',
      });
    }

    if (fromUser.toString() === toUser.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Payer and payee cannot be the same user.',
      });
    }

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    const isMember = group.members.some((m) => m.user.toString() === req.user._id.toString());
    if (!isMember) {
      return res.status(403).json({ success: false, message: 'You are not a member of this group' });
    }

    const settlement = await Settlement.create({
      group: groupId,
      fromUser,
      toUser,
      amount: Number(amount),
      currency: group.currency || 'INR',
      paymentMethod: paymentMethod || 'UPI',
      referenceNote: referenceNote || '',
      date: date ? new Date(date) : new Date(),
      createdBy: req.user._id,
    });

    const populated = await Settlement.findById(settlement._id)
      .populate('fromUser', 'name email avatar')
      .populate('toUser', 'name email avatar');

    await Activity.create({
      group: group._id,
      user: req.user._id,
      action: 'SETTLEMENT_RECORDED',
      details: `${populated.fromUser.name} paid ${populated.toUser.name} $${Number(amount).toFixed(2)}`,
    });

    res.status(201).json({
      success: true,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a settlement
// @route   DELETE /api/settlements/:id
// @access  Private
export const deleteSettlement = async (req, res, next) => {
  try {
    const settlement = await Settlement.findById(req.params.id);
    if (!settlement) {
      return res.status(404).json({ success: false, message: 'Settlement not found' });
    }

    const group = await Group.findById(settlement.group);
    const isMember = group.members.some((m) => m.user.toString() === req.user._id.toString());
    if (!isMember) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    await Settlement.findByIdAndDelete(settlement._id);
    res.json({ success: true, message: 'Settlement deleted successfully' });
  } catch (error) {
    next(error);
  }
};
