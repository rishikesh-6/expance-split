import React, { useState } from 'react';
import { X, CheckCircle2, ArrowRight } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

const SettlementModal = ({ isOpen, onClose, onSuccess, group, defaultDebt = null }) => {
  const { success, error: toastError } = useToast();
  const [fromUser, setFromUser] = useState(defaultDebt?.fromUser?._id || '');
  const [toUser, setToUser] = useState(defaultDebt?.toUser?._id || '');
  const [amount, setAmount] = useState(defaultDebt?.amount || '');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [referenceNote, setReferenceNote] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fromUser || !toUser || !amount) {
      toastError('Please fill in payer, payee, and amount.');
      return;
    }

    if (fromUser === toUser) {
      toastError('Payer and Payee cannot be the same person.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/settlements', {
        group: group._id,
        fromUser,
        toUser,
        amount: parseFloat(amount),
        paymentMethod,
        referenceNote,
      });

      success('Payment recorded and balance updated successfully!');
      onSuccess();
    } catch (err) {
      toastError(err.response?.data?.message || 'Failed to record settlement');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Settle Debt Payment
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Members selector */}
          <div className="grid grid-cols-2 gap-3 items-center">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Payer (Who Paid)
              </label>
              <select
                value={fromUser}
                onChange={(e) => setFromUser(e.target.value)}
                className="fintech-input text-xs"
                required
              >
                <option value="">Select Member</option>
                {group?.members?.map((m) => (
                  <option key={m.user._id} value={m.user._id}>
                    {m.user.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Payee (Recipient)
              </label>
              <select
                value={toUser}
                onChange={(e) => setToUser(e.target.value)}
                className="fintech-input text-xs"
                required
              >
                <option value="">Select Member</option>
                {group?.members?.map((m) => (
                  <option key={m.user._id} value={m.user._id}>
                    {m.user.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Amount Paid ({group?.currency || 'INR'})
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

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="fintech-input"
            >
              <option value="UPI">UPI (Google Pay / PhonePe / Paytm)</option>
              <option value="Cash">Cash Handover</option>
              <option value="Bank Transfer">NEFT / IMPS / NetBanking</option>
              <option value="Other">Other Gateway</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Reference / Note
            </label>
            <input
              type="text"
              placeholder="e.g. UPI Ref / UTR #4829104 or Cash"
              value={referenceNote}
              onChange={(e) => setReferenceNote(e.target.value)}
              className="fintech-input"
            />
          </div>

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
              disabled={loading}
              className="fintech-btn-primary bg-emerald-600 hover:bg-emerald-700"
            >
              {loading ? 'Recording...' : 'Record Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SettlementModal;
