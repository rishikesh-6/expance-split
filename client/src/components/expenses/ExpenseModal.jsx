import React, { useState, useEffect } from 'react';
import { X, Calculator, Users, DollarSign, Calendar, Tag, FileText } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';

const CATEGORIES = [
  'Food & Dining',
  'Groceries',
  'Transportation',
  'Housing & Rent',
  'Utilities',
  'Entertainment',
  'Travel',
  'Shopping',
  'Health',
  'General & Other',
];

const ExpenseModal = ({ isOpen, onClose, onSuccess, initialGroupId = null, expenseToEdit = null }) => {
  const { user } = useAuth();
  const { success, error: toastError } = useToast();

  const [groups, setGroups] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState(initialGroupId || '');
  const [selectedGroup, setSelectedGroup] = useState(null);

  const [title, setTitle] = useState(expenseToEdit?.title || '');
  const [amount, setAmount] = useState(expenseToEdit?.amount || '');
  const [category, setCategory] = useState(expenseToEdit?.category || 'Food & Dining');
  const [date, setDate] = useState(
    expenseToEdit?.date ? new Date(expenseToEdit.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]
  );
  const [paidBy, setPaidBy] = useState(expenseToEdit?.paidBy?._id || user?._id || '');
  const [splitType, setSplitType] = useState(expenseToEdit?.splitType || 'EQUAL');
  const [notes, setNotes] = useState(expenseToEdit?.notes || '');
  const [description, setDescription] = useState(expenseToEdit?.description || '');

  // Participant selection and custom inputs
  const [participantState, setParticipantState] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchingGroups, setFetchingGroups] = useState(true);

  // Fetch groups on mount
  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const res = await api.get('/groups');
        setGroups(res.data.data);
        if (!selectedGroupId && res.data.data.length > 0) {
          setSelectedGroupId(initialGroupId || res.data.data[0]._id);
        }
      } catch (err) {
        toastError('Failed to load groups list');
      } finally {
        setFetchingGroups(false);
      }
    };
    fetchGroups();
  }, [initialGroupId]);

  // When selectedGroupId changes, populate participants
  useEffect(() => {
    if (!selectedGroupId || groups.length === 0) return;
    const grp = groups.find((g) => g._id === selectedGroupId);
    setSelectedGroup(grp);

    if (grp && grp.members) {
      if (!paidBy) setPaidBy(user?._id || grp.members[0].user._id);

      // Initialize participants state
      const initialParts = grp.members.map((m) => {
        const u = m.user;
        const existing = expenseToEdit?.participants?.find((p) => (p.user?._id || p.user) === u._id);
        return {
          user: u._id,
          name: u.name,
          email: u.email,
          avatar: u.avatar,
          selected: expenseToEdit ? !!existing : true,
          exactAmount: existing?.exactAmount || '',
          percentage: existing?.percentage || '',
        };
      });
      setParticipantState(initialParts);
    }
  }, [selectedGroupId, groups]);

  const handleToggleParticipant = (userId) => {
    setParticipantState((prev) =>
      prev.map((p) => (p.user === userId ? { ...p, selected: !p.selected } : p))
    );
  };

  const handleParticipantChange = (userId, field, value) => {
    setParticipantState((prev) =>
      prev.map((p) => (p.user === userId ? { ...p, [field]: value } : p))
    );
  };

  // Compute live validation feedback
  const numAmount = parseFloat(amount) || 0;
  const selectedParticipants = participantState.filter((p) => p.selected);

  let validationMessage = null;
  if (splitType === 'EXACT' || splitType === 'UNEQUAL') {
    const sumExact = selectedParticipants.reduce((sum, p) => sum + (parseFloat(p.exactAmount) || 0), 0);
    const diff = Math.round((numAmount - sumExact) * 100) / 100;
    if (Math.abs(diff) > 0.01) {
      validationMessage = `Exact sum (₹${sumExact.toFixed(2)}) must equal total (₹${numAmount.toFixed(2)}). Remainder: ₹${diff.toFixed(2)}`;
    }
  } else if (splitType === 'PERCENTAGE') {
    const sumPct = selectedParticipants.reduce((sum, p) => sum + (parseFloat(p.percentage) || 0), 0);
    const diff = Math.round((100 - sumPct) * 10) / 10;
    if (Math.abs(diff) > 0.01) {
      validationMessage = `Percentages sum (${sumPct}%) must equal 100%. Remainder: ${diff}%`;
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !amount || !selectedGroupId) {
      toastError('Please fill in title, total amount, and choose a group.');
      return;
    }

    if (selectedParticipants.length === 0) {
      toastError('Please select at least one participant.');
      return;
    }

    if (validationMessage) {
      toastError(validationMessage);
      return;
    }

    setLoading(true);
    try {
      const payload = {
        title: title.trim(),
        description,
        amount: numAmount,
        category,
        date,
        group: selectedGroupId,
        paidBy,
        splitType,
        notes,
        participants: selectedParticipants.map((p) => ({
          user: p.user,
          exactAmount: parseFloat(p.exactAmount) || 0,
          percentage: parseFloat(p.percentage) || 0,
        })),
      };

      if (expenseToEdit) {
        await api.put(`/expenses/${expenseToEdit._id}`, payload);
        success('Expense updated successfully!');
      } else {
        await api.post('/expenses', payload);
        success('Expense added successfully!');
      }

      onSuccess();
    } catch (err) {
      toastError(err.response?.data?.message || 'Failed to save expense');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-xl w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Calculator className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {expenseToEdit ? 'Edit Shared Expense' : 'Record New Expense'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Group Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Select Group
            </label>
            <select
              value={selectedGroupId}
              onChange={(e) => setSelectedGroupId(e.target.value)}
              className="fintech-input"
              required
            >
              {groups.map((g) => (
                <option key={g._id} value={g._id}>
                  {g.name} ({g.currency || 'USD'})
                </option>
              ))}
            </select>
          </div>

          {/* Title & Amount Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Expense Title
              </label>
              <input
                type="text"
                placeholder="e.g. Dinner, Uber, Groceries"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="fintech-input"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Amount ({selectedGroup?.currency || 'INR'})
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-slate-400 text-sm font-semibold">₹</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="fintech-input pl-7"
                  required
                />
              </div>
            </div>
          </div>

          {/* Category & Date Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="fintech-input"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="fintech-input"
              />
            </div>
          </div>

          {/* Paid By Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Paid By
            </label>
            <select
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
              className="fintech-input"
            >
              {selectedGroup?.members?.map((m) => (
                <option key={m.user._id} value={m.user._id}>
                  {m.user.name} {m.user._id === user?._id ? '(You)' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Split Type Tabs */}
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-2">
              Splitting Method
            </label>
            <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-medium text-center">
              {[
                { id: 'EQUAL', label: 'Equal (÷)' },
                { id: 'EXACT', label: 'Exact ($)' },
                { id: 'PERCENTAGE', label: 'Percent (%)' },
                { id: 'UNEQUAL', label: 'Unequal' },
              ].map((tab) => (
                <button
                  type="button"
                  key={tab.id}
                  onClick={() => setSplitType(tab.id)}
                  className={`py-2 rounded-lg transition-all ${
                    splitType === tab.id
                      ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Participants Breakdown */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-slate-50/50 dark:bg-slate-800/30">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
                Split with ({selectedParticipants.length} selected)
              </span>
              {splitType === 'EQUAL' && numAmount > 0 && selectedParticipants.length > 0 && (
                <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                  ₹{(numAmount / selectedParticipants.length).toFixed(2)} / person
                </span>
              )}
            </div>

            <div className="space-y-2">
              {participantState.map((p) => (
                <div
                  key={p.user}
                  className={`flex items-center justify-between p-2.5 rounded-xl border transition ${
                    p.selected
                      ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                      : 'bg-transparent border-transparent opacity-50'
                  }`}
                >
                  <label className="flex items-center gap-3 cursor-pointer select-none flex-1">
                    <input
                      type="checkbox"
                      checked={p.selected}
                      onChange={() => handleToggleParticipant(p.user)}
                      className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                    />
                    <div>
                      <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                        {p.name} {p.user === user?._id ? '(You)' : ''}
                      </p>
                      <p className="text-[11px] text-slate-400">{p.email}</p>
                    </div>
                  </label>

                  {/* Custom inputs depending on split type */}
                  {p.selected && (splitType === 'EXACT' || splitType === 'UNEQUAL') && (
                    <div className="w-28 relative">
                      <span className="absolute left-2.5 top-1.5 text-xs text-slate-400">₹</span>
                      <input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        value={p.exactAmount}
                        onChange={(e) => handleParticipantChange(p.user, 'exactAmount', e.target.value)}
                        className="w-full pl-6 pr-2 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-right focus:outline-none focus:ring-1 focus:ring-blue-600"
                      />
                    </div>
                  )}

                  {p.selected && splitType === 'PERCENTAGE' && (
                    <div className="w-24 relative">
                      <span className="absolute right-2.5 top-1.5 text-xs text-slate-400">%</span>
                      <input
                        type="number"
                        step="1"
                        min="0"
                        max="100"
                        placeholder="0"
                        value={p.percentage}
                        onChange={(e) => handleParticipantChange(p.user, 'percentage', e.target.value)}
                        className="w-full pl-2 pr-6 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-right focus:outline-none focus:ring-1 focus:ring-blue-600"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Validation alert banner */}
            {validationMessage && (
              <div className="mt-3 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 font-medium">
                ⚠️ {validationMessage}
              </div>
            )}
          </div>

          {/* Notes / Description */}
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Notes (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Receipt #4928, split excluding alcoholic beverages"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="fintech-input"
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="fintech-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !!validationMessage}
              className="fintech-btn-primary"
            >
              {loading ? 'Saving...' : expenseToEdit ? 'Save Changes' : 'Record Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ExpenseModal;
