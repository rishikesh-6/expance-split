import React, { useState, useEffect } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import { Receipt, Plus, Search, Filter, Calendar } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatINRCompact } from '../utils/currency';

const Expenses = () => {
  const { openExpenseModal } = useOutletContext();
  const { error: toastError } = useToast();
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  const fetchExpenses = async () => {
    try {
      const res = await api.get('/dashboard/stats');
      setExpenses(res.data.data.recentExpenses || []);
    } catch (err) {
      toastError('Failed to load expenses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, []);

  const filteredExpenses = expenses.filter((e) => {
    const matchesSearch = e.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.group?.name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'ALL' || e.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Expenses Master Record
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Global view of all recorded bills, splits, and categories.
          </p>
        </div>
        <button
          onClick={() => openExpenseModal()}
          className="fintech-btn-primary"
        >
          <Plus className="w-4 h-4" />
          <span>Record Expense</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="fintech-card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by title, merchant, group name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 dark:text-slate-200"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="fintech-input sm:w-56 text-xs"
        >
          <option value="ALL">All Categories</option>
          <option value="Food & Dining">Food & Dining</option>
          <option value="Groceries">Groceries</option>
          <option value="Transportation">Transportation</option>
          <option value="Housing & Rent">Housing & Rent</option>
          <option value="Utilities">Utilities</option>
          <option value="Entertainment">Entertainment</option>
          <option value="Travel">Travel</option>
        </select>
      </div>

      {/* Expenses Table */}
      <div className="fintech-card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading expenses...</div>
        ) : filteredExpenses.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">
            No expenses found matching the criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">Expense Details</th>
                  <th className="px-6 py-3.5">Group</th>
                  <th className="px-6 py-3.5">Paid By</th>
                  <th className="px-6 py-3.5">Split Type</th>
                  <th className="px-6 py-3.5">Date</th>
                  <th className="px-6 py-3.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredExpenses.map((exp) => (
                  <tr key={exp._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-900 dark:text-white">{exp.title}</p>
                      <p className="text-[11px] text-slate-400">{exp.category}</p>
                    </td>
                    <td className="px-6 py-4">
                      <Link
                        to={`/groups/${exp.group?._id}`}
                        className="font-medium text-blue-600 hover:underline"
                      >
                        {exp.group?.name}
                      </Link>
                    </td>
                    <td className="px-6 py-4 text-slate-700 dark:text-slate-300">
                      {exp.paidBy?.name}
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                        {exp.splitType}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {new Date(exp.date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right font-extrabold text-slate-900 dark:text-white">
                      {formatINRCompact(exp.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Expenses;
