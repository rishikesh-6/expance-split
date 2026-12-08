import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Users,
  Plus,
  Receipt,
  ArrowLeftRight,
  TrendingUp,
  TrendingDown,
  Scale,
  Sparkles,
  Share2,
  Trash2,
  LogOut,
  CheckCircle2,
  Calendar,
  DollarSign,
  Copy,
  Check,
  Edit2
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatINRCompact } from '../utils/currency';
import ExpenseModal from '../components/expenses/ExpenseModal';
import SettlementModal from '../components/settlements/SettlementModal';
import AddMemberModal from '../components/groups/AddMemberModal';

const GroupDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { success, error: toastError } = useToast();

  const [groupData, setGroupData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('expenses'); // expenses | balances | settlements | activity

  // Modals state
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [expenseToEdit, setExpenseToEdit] = useState(null);
  const [settleModalOpen, setSettleModalOpen] = useState(false);
  const [selectedDebtForSettle, setSelectedDebtForSettle] = useState(null);
  const [addMemberOpen, setAddMemberOpen] = useState(false);

  const fetchGroupDetails = async () => {
    try {
      const res = await api.get(`/groups/${id}`);
      setGroupData(res.data.data);
    } catch (err) {
      toastError(err.response?.data?.message || 'Failed to load group details');
      navigate('/groups');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroupDetails();
  }, [id]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded-lg w-1/3" />
        <div className="h-36 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
        <div className="h-96 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
      </div>
    );
  }

  const { group, expenses, settlements, activities, balances, totalSpent } = groupData;
  const currentMember = group.members.find((m) => m.user._id === user?._id);
  const isAdmin = currentMember?.role === 'admin';
  const myNetBalance = balances.netBalances[user?._id] || 0;

  const handleDeleteExpense = async (expenseId) => {
    if (!window.confirm('Are you sure you want to delete this expense record?')) return;
    try {
      await api.delete(`/expenses/${expenseId}`);
      success('Expense deleted');
      fetchGroupDetails();
    } catch (err) {
      toastError(err.response?.data?.message || 'Could not delete expense');
    }
  };

  const handleLeaveGroup = async () => {
    if (!window.confirm('Are you sure you want to leave this group?')) return;
    try {
      await api.post(`/groups/${group._id}/leave`);
      success('You have left the group.');
      navigate('/groups');
    } catch (err) {
      toastError(err.response?.data?.message || 'Failed to leave group');
    }
  };

  const handleDeleteGroup = async () => {
    if (!window.confirm('DANGER: This will permanently delete the group and all its expenses. Continue?')) return;
    try {
      await api.delete(`/groups/${group._id}`);
      success('Group deleted');
      navigate('/groups');
    } catch (err) {
      toastError(err.response?.data?.message || 'Failed to delete group');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="fintech-card p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold text-2xl shadow-md shadow-blue-500/20">
              {group.name.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                  {group.name}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                  {group.category}
                </span>
                {isAdmin && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                    Admin
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-xl">
                {group.description || 'Shared expense pool.'}
              </p>
              <div className="flex items-center gap-2 mt-2 text-xs text-slate-400">
                <span>Code: <strong className="font-mono text-slate-700 dark:text-slate-300">{group.inviteCode}</strong></span>
                <span>•</span>
                <span>{group.members.length} members</span>
                <span>•</span>
                <span>Currency: {group.currency || 'USD'}</span>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setAddMemberOpen(true)}
              className="fintech-btn-secondary text-xs"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Add Member</span>
            </button>
            <button
              onClick={() => {
                setSelectedDebtForSettle(null);
                setSettleModalOpen(true);
              }}
              className="fintech-btn-secondary text-xs text-emerald-600 dark:text-emerald-400"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Settle Up</span>
            </button>
            <button
              onClick={() => {
                setExpenseToEdit(null);
                setExpenseModalOpen(true);
              }}
              className="fintech-btn-primary text-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Expense</span>
            </button>

            {isAdmin ? (
              <button
                onClick={handleDeleteGroup}
                title="Delete group"
                className="p-2.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleLeaveGroup}
                title="Leave group"
                className="p-2.5 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-slate-100 transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Balance Status Banner */}
        <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40">
            <span className="text-[11px] font-bold uppercase text-slate-400">Total Group Spending</span>
            <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
              {formatINRCompact(totalSpent)}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40">
            <span className="text-[11px] font-bold uppercase text-slate-400">Your Current Status</span>
            <p className={`text-xl font-extrabold mt-1 ${
              myNetBalance > 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : myNetBalance < 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-600 dark:text-slate-400'
            }`}>
              {myNetBalance > 0 ? `Gets back ${formatINRCompact(myNetBalance)}` : myNetBalance < 0 ? `Owes ${formatINRCompact(Math.abs(myNetBalance))}` : 'Fully Settled (₹0.00)'}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-blue-50/60 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase text-blue-600 dark:text-blue-400">Smart Debt Engine</span>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                {balances.simplifiedDebts.length} simplified transfer{balances.simplifiedDebts.length === 1 ? '' : 's'} needed
              </p>
            </div>
            <Sparkles className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-6 text-sm font-semibold">
        {[
          { id: 'expenses', label: `Expenses (${expenses.length})`, icon: Receipt },
          { id: 'balances', label: 'Balances & Settlement Engine', icon: Scale },
          { id: 'settlements', label: `Payments (${settlements.length})`, icon: ArrowLeftRight },
          { id: 'activity', label: 'Audit Trail', icon: Users },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 flex items-center gap-2 transition-all cursor-pointer border-b-2 ${
                activeTab === tab.id
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Expenses List */}
      {activeTab === 'expenses' && (
        <div className="space-y-3">
          {expenses.length === 0 ? (
            <div className="fintech-card p-12 text-center">
              <Receipt className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-700 dark:text-slate-200">
                No expenses in this group yet
              </h3>
              <p className="text-xs text-slate-400 max-w-xs mx-auto mt-1 mb-4">
                Record your first shared expense to start automatically splitting bills.
              </p>
              <button
                onClick={() => setExpenseModalOpen(true)}
                className="fintech-btn-primary text-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Expense</span>
              </button>
            </div>
          ) : (
            expenses.map((exp) => (
              <div
                key={exp._id}
                className="fintech-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 font-bold shrink-0">
                    <Receipt className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {exp.title}
                      </h3>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 font-medium">
                        {exp.splitType}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Paid by <strong className="text-slate-700 dark:text-slate-300 font-medium">{exp.paidBy?.name}</strong> • {new Date(exp.date).toLocaleDateString()} • {exp.category}
                    </p>
                    {/* Participant Shares details */}
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      {exp.participants?.map((p) => (
                        <span
                          key={p.user?._id || p.user}
                          className="text-[10px] bg-slate-50 dark:bg-slate-800/60 px-2 py-0.5 rounded-md border border-slate-200/60 dark:border-slate-700/60 text-slate-600 dark:text-slate-300"
                        >
                          {p.user?.name || 'Member'}: {formatINRCompact(p.shareAmount)}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100 dark:border-slate-800">
                  <div className="sm:text-right">
                    <p className="text-base font-extrabold text-slate-900 dark:text-white">
                      {formatINRCompact(exp.amount)}
                    </p>
                    <p className="text-[10px] text-slate-400">Total Bill</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setExpenseToEdit(exp);
                        setExpenseModalOpen(true);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteExpense(exp._id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 2: Balances & Smart Settlement Engine */}
      {activeTab === 'balances' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Member Net Balances */}
          <div className="fintech-card p-6">
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
              Individual Member Balances
            </h2>
            <div className="space-y-3">
              {balances.memberBalances.map((mb) => (
                <div
                  key={mb.user._id}
                  className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 dark:border-slate-800/80"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 font-bold text-xs flex items-center justify-center">
                      {mb.user.name?.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {mb.user.name} {mb.user._id === user?._id ? '(You)' : ''}
                      </p>
                      <p className="text-[11px] text-slate-400">{mb.user.email}</p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className={`text-sm font-bold ${
                      mb.netBalance > 0.01
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : mb.netBalance < -0.01
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-slate-400'
                    }`}>
                      {mb.netBalance > 0.01
                        ? `Gets back ${formatINRCompact(mb.netBalance)}`
                        : mb.netBalance < -0.01
                        ? `Owes ${formatINRCompact(Math.abs(mb.netBalance))}`
                        : 'Settled'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Optimized Debt Transfer Engine */}
          <div className="fintech-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-blue-600" />
                  <span>Optimized Settlement Plan</span>
                </h2>
                <p className="text-xs text-slate-500">
                  Calculated using greedy graph net-debt minimization algorithm
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {balances.simplifiedDebts.length === 0 ? (
                <div className="p-8 text-center bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/50 rounded-2xl">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                  <p className="text-sm font-bold text-emerald-800 dark:text-emerald-200">
                    All balances are cleared!
                  </p>
                  <p className="text-xs text-slate-500 mt-1">No outstanding debts exist in this group.</p>
                </div>
              ) : (
                balances.simplifiedDebts.map((debt, index) => (
                  <div
                    key={index}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs font-medium text-slate-500">
                        <strong className="text-rose-600 dark:text-rose-400 font-semibold">{debt.fromUser.name}</strong> owes <strong className="text-emerald-600 dark:text-emerald-400 font-semibold">{debt.toUser.name}</strong>
                      </p>
                      <p className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">
                        {formatINRCompact(debt.amount)}
                      </p>
                    </div>

                    <button
                      onClick={() => {
                        setSelectedDebtForSettle(debt);
                        setSettleModalOpen(true);
                      }}
                      className="fintech-btn-primary text-xs py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700"
                    >
                      Settle Debt
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Settlements History */}
      {activeTab === 'settlements' && (
        <div className="space-y-3">
          {settlements.length === 0 ? (
            <div className="fintech-card p-12 text-center text-slate-400 text-xs">
              No settlements recorded yet. Use the "Settle Up" button when someone pays back their debt.
            </div>
          ) : (
            settlements.map((set) => (
              <div
                key={set._id}
                className="fintech-card p-4 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {set.fromUser?.name} paid {set.toUser?.name}
                    </p>
                    <p className="text-xs text-slate-400">
                      via {set.paymentMethod} • {new Date(set.date).toLocaleDateString()} {set.referenceNote && `• "${set.referenceNote}"`}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                    {formatINRCompact(set.amount)}
                  </p>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Settled</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 4: Audit Activity Stream */}
      {activeTab === 'activity' && (
        <div className="fintech-card p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
            Group Audit Log
          </h2>
          <div className="space-y-3">
            {activities.map((act) => (
              <div key={act._id} className="flex items-start gap-3 text-xs border-b border-slate-100 dark:border-slate-800 pb-2.5">
                <div className="w-2 h-2 rounded-full bg-blue-600 mt-1.5 shrink-0" />
                <div className="flex-1">
                  <p className="text-slate-800 dark:text-slate-200">
                    <strong className="font-semibold text-slate-900 dark:text-white">{act.user?.name}</strong>: {act.details}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{new Date(act.createdAt).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modals */}
      {expenseModalOpen && (
        <ExpenseModal
          isOpen={expenseModalOpen}
          initialGroupId={group._id}
          expenseToEdit={expenseToEdit}
          onClose={() => {
            setExpenseModalOpen(false);
            setExpenseToEdit(null);
          }}
          onSuccess={() => {
            setExpenseModalOpen(false);
            setExpenseToEdit(null);
            fetchGroupDetails();
          }}
        />
      )}

      {settleModalOpen && (
        <SettlementModal
          isOpen={settleModalOpen}
          group={group}
          defaultDebt={selectedDebtForSettle}
          onClose={() => {
            setSettleModalOpen(false);
            setSelectedDebtForSettle(null);
          }}
          onSuccess={() => {
            setSettleModalOpen(false);
            setSelectedDebtForSettle(null);
            fetchGroupDetails();
          }}
        />
      )}

      {addMemberOpen && (
        <AddMemberModal
          isOpen={addMemberOpen}
          group={group}
          onClose={() => setAddMemberOpen(false)}
          onSuccess={() => {
            setAddMemberOpen(false);
            fetchGroupDetails();
          }}
        />
      )}
    </div>
  );
};

export default GroupDetails;
