import { User } from '../models/User.js';
import { Group } from '../models/Group.js';
import { Expense } from '../models/Expense.js';
import { Settlement } from '../models/Settlement.js';
import { Activity } from '../models/Activity.js';
import { calculateSplitShares } from '../services/balanceEngine.js';

export const seedDatabase = async () => {
  try {
    const existingUsers = await User.countDocuments();
    if (existingUsers > 0) {
      console.log('[Seed] Database already contains records. Skipping seed.');
      return;
    }

    console.log('[Seed] Seeding realistic fintech academic demo data...');

    // 1. Create Users
    const alex = await User.create({
      name: 'Aarav Sharma',
      email: 'aarav@splitmate.in',
      password: 'password123',
      phone: '+91 98765 43210',
      defaultCurrency: 'INR',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    });

    const sarah = await User.create({
      name: 'Sneha Patel',
      email: 'sneha@splitmate.in',
      password: 'password123',
      phone: '+91 98765 43211',
      defaultCurrency: 'INR',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150',
    });

    const marcus = await User.create({
      name: 'Rohan Verma',
      email: 'rohan@splitmate.in',
      password: 'password123',
      phone: '+91 98765 43212',
      defaultCurrency: 'INR',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    });

    const priya = await User.create({
      name: 'Priya Iyer',
      email: 'priya@splitmate.in',
      password: 'password123',
      phone: '+91 98765 43213',
      defaultCurrency: 'INR',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
    });

    // 2. Create Groups
    const group1 = await Group.create({
      name: 'Goa Trip 2026',
      description: 'Beach resort, scooty rentals, seafood shacks, and water sports',
      category: 'Trip',
      currency: 'INR',
      createdBy: alex._id,
      members: [
        { user: alex._id, role: 'admin' },
        { user: sarah._id, role: 'member' },
        { user: marcus._id, role: 'member' },
        { user: priya._id, role: 'member' },
      ],
      inviteCode: 'GOA2026',
    });

    const group2 = await Group.create({
      name: 'Koramangala Flat 302',
      description: 'Monthly flat rent, Wi-Fi fiber broadband, and cook / grocery bills',
      category: 'Apartment',
      currency: 'INR',
      createdBy: sarah._id,
      members: [
        { user: alex._id, role: 'member' },
        { user: sarah._id, role: 'admin' },
        { user: marcus._id, role: 'member' },
      ],
      inviteCode: 'FLAT302BLR',
    });

    // 3. Create Expenses for Group 1 (Goa Trip)
    // Expense 1: Beach Villa Stay (₹24,000, Equal Split 4 ways = ₹6,000 each)
    const exp1Shares = calculateSplitShares({
      amount: 24000,
      splitType: 'EQUAL',
      participants: [
        { user: alex._id },
        { user: sarah._id },
        { user: marcus._id },
        { user: priya._id },
      ],
      paidById: alex._id,
    });

    await Expense.create({
      title: 'Beach Villa Stay (3 Nights)',
      description: 'Private 3BHK villa with pool near Candolim',
      amount: 24000,
      currency: 'INR',
      category: 'Housing & Rent',
      date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
      group: group1._id,
      paidBy: alex._id,
      splitType: 'EQUAL',
      participants: exp1Shares,
      createdBy: alex._id,
    });

    // Expense 2: Seafood Shack Dinner (₹4,800, Equal Split = ₹1,200 each)
    const exp2Shares = calculateSplitShares({
      amount: 4800,
      splitType: 'EQUAL',
      participants: [
        { user: alex._id },
        { user: sarah._id },
        { user: marcus._id },
        { user: priya._id },
      ],
      paidById: sarah._id,
    });

    await Expense.create({
      title: 'Fisherman’s Wharf Dinner',
      description: 'King prawns, fish curry rice, and mocktails',
      amount: 4800,
      currency: 'INR',
      category: 'Food & Dining',
      date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      group: group1._id,
      paidBy: sarah._id,
      splitType: 'EQUAL',
      participants: exp2Shares,
      createdBy: sarah._id,
    });

    // Expense 3: Scooty Rental & Petrol (₹3,200, Exact Split)
    const exp3Shares = calculateSplitShares({
      amount: 3200,
      splitType: 'EXACT',
      participants: [
        { user: marcus._id, exactAmount: 1000 },
        { user: alex._id, exactAmount: 800 },
        { user: sarah._id, exactAmount: 700 },
        { user: priya._id, exactAmount: 700 },
      ],
      paidById: marcus._id,
    });

    await Expense.create({
      title: 'Scooter Rentals & Fuel',
      description: '4 Activas for 3 days sightseeing',
      amount: 3200,
      currency: 'INR',
      category: 'Transportation',
      date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      group: group1._id,
      paidBy: marcus._id,
      splitType: 'EXACT',
      participants: exp3Shares,
      createdBy: marcus._id,
    });

    // 4. Create a Settlement (Sneha paid Aarav ₹3,000 via Google Pay UPI)
    await Settlement.create({
      group: group1._id,
      fromUser: sarah._id,
      toUser: alex._id,
      amount: 3000,
      currency: 'INR',
      paymentMethod: 'UPI',
      referenceNote: 'UPI ref GPay-7492104820',
      date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      createdBy: sarah._id,
    });

    // 5. Record activities
    await Activity.create([
      {
        group: group1._id,
        user: alex._id,
        action: 'GROUP_CREATED',
        details: 'Created group "Goa Trip 2026"',
      },
      {
        group: group1._id,
        user: alex._id,
        action: 'EXPENSE_CREATED',
        details: 'Added expense "Beach Villa Stay" (₹24,000.00)',
      },
      {
        group: group1._id,
        user: sarah._id,
        action: 'SETTLEMENT_RECORDED',
        details: 'Sneha Patel paid Aarav Sharma ₹3,000.00 via UPI',
      },
    ]);

    console.log('[Seed] Database successfully seeded with Indian Rupee accounts:');
    console.log('       aarav@splitmate.in / password123 (Main Demo Account)');
    console.log('       sneha@splitmate.in / password123');
    console.log('       rohan@splitmate.in / password123');
    console.log('       priya@splitmate.in / password123');
  } catch (error) {
    console.error('[Seed] Error seeding database:', error.message);
  }
};
