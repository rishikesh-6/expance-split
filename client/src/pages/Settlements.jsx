import React, { useState, useEffect } from 'react';
import { ArrowLeftRight, CheckCircle2, DollarSign, Calendar, Trash2 } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatINRCompact } from '../utils/currency';

const Settlements = () => {
  const { error: toastError, success } = useToast();
  const [settlements, setSettlements] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchSettlements = async () => {
    try {
      const res = await api.get('/dashboard/stats');
      setSettlements(res.data.data.recentSettlements || []);
    } catch (err) {
      toastError('Failed to fetch settlements');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettlements();
  }, []);

  const handleDeleteSettlement = async (id) => {
    if (!window.confirm('Are you sure you want to revert this settlement?')) return;
    try {
      await api.delete(`/settlements/${id}`);
      success('Settlement record removed');
      fetchSettlements();
    } catch (err) {
      toastError(err.response?.data?.message || 'Failed to delete');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Settlement Records & History
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Historical record of all debts cleared between friends and group members.
        </p>
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading payments...</div>
        ) : settlements.length === 0 ? (
          <div className="fintech-card p-12 text-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
              No settlements recorded yet
            </h3>
            <p className="text-xs text-slate-400 max-w-xs mx-auto mt-1">
              Whenever you pay someone back via Cash, Venmo, UPI or Bank, record it inside the group to balance debts.
            </p>
          </div>
        ) : (
          settlements.map((set) => (
            <div
              key={set._id}
              className="fintech-card p-4 sm:p-5 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold shrink-0">
                  <ArrowLeftRight className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {set.fromUser?.name} paid {set.toUser?.name}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {set.group?.name} • via <span className="font-semibold text-slate-700 dark:text-slate-300">{set.paymentMethod}</span> • {new Date(set.date).toLocaleDateString()}
                  </p>
                  {set.referenceNote && (
                    <p className="text-xs italic text-slate-500 mt-1">"{set.referenceNote}"</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                    {formatINRCompact(set.amount)}
                  </p>
                  <span className="text-[10px] uppercase font-bold text-emerald-700 dark:text-emerald-300">
                    Settled
                  </span>
                </div>
                <button
                  onClick={() => handleDeleteSettlement(set._id)}
                  title="Remove settlement"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Settlements;
