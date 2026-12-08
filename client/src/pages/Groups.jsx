import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  Plus,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Scale,
  KeyRound,
  Shield,
  Layers
} from 'lucide-react';
import api from '../services/api';
import CreateGroupModal from '../components/groups/CreateGroupModal';
import { useToast } from '../context/ToastContext';
import { formatINRCompact } from '../utils/currency';

const Groups = () => {
  const navigate = useNavigate();
  const { error: toastError, success } = useToast();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joining, setJoining] = useState(false);

  const fetchGroups = async () => {
    try {
      const res = await api.get('/groups');
      setGroups(res.data.data);
    } catch (err) {
      toastError('Failed to fetch groups');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroups();
  }, []);

  const handleJoinByCode = async (e) => {
    e.preventDefault();
    if (!joinCodeInput.trim()) return;

    setJoining(true);
    try {
      const res = await api.post(`/groups/join/${joinCodeInput.trim().toUpperCase()}`);
      success(`Successfully joined "${res.data.data.name}"`);
      setJoinCodeInput('');
      fetchGroups();
      navigate(`/groups/${res.data.data._id}`);
    } catch (err) {
      toastError(err.response?.data?.message || 'Failed to join group with that invite code');
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header and Quick Join */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Groups Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Organize shared household expenses, trips, dinner parties, and projects.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Quick Join via Code Form */}
          <form onSubmit={handleJoinByCode} className="flex items-center gap-1.5">
            <input
              type="text"
              placeholder="Enter Invite Code"
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
              className="px-3 py-2 text-xs uppercase font-mono tracking-wider bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
              maxLength={12}
            />
            <button
              type="submit"
              disabled={joining || !joinCodeInput.trim()}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white rounded-xl text-xs font-semibold disabled:opacity-50 transition"
            >
              {joining ? '...' : 'Join'}
            </button>
          </form>

          <button
            onClick={() => setCreateModalOpen(true)}
            className="fintech-btn-primary"
          >
            <Plus className="w-4 h-4" />
            <span>Create Group</span>
          </button>
        </div>
      </div>

      {/* Groups Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-56 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <div className="fintech-card p-12 text-center">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-4">
            <Users className="w-8 h-8" />
          </div>
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
            No active groups yet
          </h2>
          <p className="text-sm text-slate-500 max-w-sm mx-auto mt-1 mb-6">
            Create your first group to start splitting bills and tracking debts with friends and roommates.
          </p>
          <button onClick={() => setCreateModalOpen(true)} className="fintech-btn-primary">
            <Plus className="w-4 h-4" />
            <span>Create Your First Group</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {groups.map((grp) => (
            <Link
              key={grp._id}
              to={`/groups/${grp._id}`}
              className="fintech-card p-6 flex flex-col justify-between group hover:border-blue-400 dark:hover:border-blue-600"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-lg shadow-sm">
                    {grp.name.charAt(0)}
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                    {grp.category}
                  </span>
                </div>

                <h2 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-blue-600 transition">
                  {grp.name}
                </h2>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2 min-h-[2rem]">
                  {grp.description || 'No description provided.'}
                </p>

                {/* Member avatars */}
                <div className="flex items-center gap-1.5 mt-4">
                  <div className="flex -space-x-2 overflow-hidden">
                    {grp.members?.slice(0, 4).map((m) => (
                      <div
                        key={m.user._id}
                        title={m.user.name}
                        className="inline-block h-7 w-7 rounded-full ring-2 ring-white dark:ring-slate-900 bg-blue-200 dark:bg-blue-900 text-blue-700 dark:text-blue-300 font-bold text-[10px] flex items-center justify-center"
                      >
                        {m.user.name?.charAt(0)}
                      </div>
                    ))}
                  </div>
                  {grp.members?.length > 4 && (
                    <span className="text-[11px] text-slate-400 font-medium pl-1">
                      +{grp.members.length - 4} more
                    </span>
                  )}
                </div>
              </div>

              {/* Card Footer: Net Balance in Group */}
              <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Your Balance
                  </span>
                  <span className={`text-sm font-bold ${
                    grp.myBalance > 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : grp.myBalance < 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-slate-500'
                  }`}>
                    {grp.myBalance > 0
                      ? `+${formatINRCompact(grp.myBalance)}`
                      : grp.myBalance < 0
                      ? `-${formatINRCompact(Math.abs(grp.myBalance))}`
                      : 'Settled Up'}
                  </span>
                </div>

                <div className="flex items-center gap-1 text-xs font-semibold text-blue-600 group-hover:translate-x-0.5 transition-transform">
                  <span>Open Group</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Modal create group */}
      {createModalOpen && (
        <CreateGroupModal
          isOpen={createModalOpen}
          onClose={() => setCreateModalOpen(false)}
          onSuccess={(newGroup) => {
            setCreateModalOpen(false);
            fetchGroups();
            navigate(`/groups/${newGroup._id}`);
          }}
        />
      )}
    </div>
  );
};

export default Groups;
