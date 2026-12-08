import React, { useState } from 'react';
import { X, UserPlus, Copy, Check, Search } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

const AddMemberModal = ({ isOpen, onClose, onSuccess, group }) => {
  const { success, error: toastError } = useToast();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // Search registered users
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const handleSearchUsers = async (q) => {
    setSearchQuery(q);
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const res = await api.get(`/auth/search?q=${encodeURIComponent(q)}`);
      // Filter out users already in group
      const existingIds = new Set(group.members.map((m) => m.user._id));
      setSearchResults(res.data.data.filter((u) => !existingIds.has(u._id)));
    } catch (err) {
      console.error(err);
    } finally {
      setSearching(false);
    }
  };

  const handleAddDirect = async (userId = null, userEmail = null) => {
    setLoading(true);
    try {
      await api.post(`/groups/${group._id}/members`, {
        userId,
        email: userEmail || email,
        role,
      });
      success('Member added to group successfully!');
      onSuccess();
    } catch (err) {
      toastError(err.response?.data?.message || 'Failed to add member');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyInviteLink = () => {
    const inviteLink = `${window.location.origin}/groups/join/${group.inviteCode}`;
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    success('Invite link copied to clipboard!');
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <UserPlus className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Add Members to Group
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Shareable Invite Code banner */}
          <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-900">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                Shareable Group Code
              </span>
              <span className="text-xs font-mono font-bold bg-white dark:bg-slate-900 px-2.5 py-1 rounded-lg border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400">
                {group.inviteCode}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-3">
              Anyone with this invitation code can join this group instantly.
            </p>
            <button
              onClick={handleCopyInviteLink}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 rounded-xl text-xs font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-slate-800 transition"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Link Copied!' : 'Copy Direct Invitation Link'}</span>
            </button>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200 dark:border-slate-800" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white dark:bg-slate-900 px-2 text-slate-400 font-semibold">
                Or Add Directly
              </span>
            </div>
          </div>

          {/* Quick search user */}
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Search by Name or Email
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="e.g. sarah@splitmate.io or Alex"
                value={searchQuery}
                onChange={(e) => handleSearchUsers(e.target.value)}
                className="fintech-input pl-9 text-xs"
              />
            </div>

            {/* Results dropdown */}
            {searchResults.length > 0 && (
              <div className="mt-2 border border-slate-200 dark:border-slate-800 rounded-xl max-h-40 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {searchResults.map((u) => (
                  <div
                    key={u._id}
                    className="p-2.5 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <div>
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {u.name}
                      </p>
                      <p className="text-[11px] text-slate-400">{u.email}</p>
                    </div>
                    <button
                      onClick={() => handleAddDirect(u._id)}
                      disabled={loading}
                      className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold"
                    >
                      Add
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddMemberModal;
