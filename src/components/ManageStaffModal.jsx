import React, { useState } from 'react';
import { X, UserPlus, Trash2, Edit3 } from 'lucide-react';

const OFFICES = ['Mosgiel', 'Cromwell'];
const DEFAULT_IN_PRESETS = ['Mosgiel Office', 'Cromwell Office', 'Working from home'];

export default function ManageStaffModal({
  isOpen,
  onClose,
  staff,
  onAddStaff,
  onEditStaff,
  onDeleteStaff,
}) {
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [email, setEmail] = useState('');
  const [office, setOffice] = useState('');
  const [defaultInLocation, setDefaultInLocation] = useState('');

  if (!isOpen) return null;

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setRole('');
    setEmail('');
    setOffice('');
    setDefaultInLocation('');
  };

  const handleStartEdit = (member) => {
    setEditingId(member.id);
    setName(member.name || '');
    setRole(member.role || '');
    setEmail(member.email || '');
    setOffice(member.office || '');
    setDefaultInLocation(member.defaultInLocation || '');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const resolvedDefault =
      defaultInLocation.trim() || (office ? `${office} Office` : 'In Office');
    const payload = {
      name: name.trim(),
      role: role.trim(),
      email: email.trim(),
      office,
      defaultInLocation: resolvedDefault,
    };
    if (editingId) {
      onEditStaff(editingId, payload);
    } else {
      onAddStaff(payload);
    }
    resetForm();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 shadow-xl border border-sky-200/70 dark:border-slate-800 overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-sky-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-sky-700 dark:text-sky-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Manage Team</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              resetForm();
              onClose();
            }}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          <form onSubmit={handleSubmit} className="space-y-3 bg-sky-50/60 dark:bg-slate-800/70 p-4 rounded-xl border border-sky-200/70 dark:border-slate-700">
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {editingId ? 'Edit Person' : 'Add Person'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full Name *"
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
              />
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Role (optional)"
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Work Email (for Teams alerts)"
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
              />
              <select
                value={office}
                onChange={(e) => {
                  const nextOffice = e.target.value;
                  setOffice(nextOffice);
                  if (!defaultInLocation && nextOffice) {
                    setDefaultInLocation(`${nextOffice} Office`);
                  }
                }}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
              >
                <option value="">— Office —</option>
                {OFFICES.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Default Sign-In Location (used for 1-click Sign In)
              </label>
              <input
                type="text"
                value={defaultInLocation}
                onChange={(e) => setDefaultInLocation(e.target.value)}
                placeholder="e.g., Mosgiel Office, Cromwell Office, Working from home"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
              />
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {DEFAULT_IN_PRESETS.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => setDefaultInLocation(loc)}
                    className={`px-2 py-0.5 rounded text-xs transition ${
                      defaultInLocation === loc
                        ? 'bg-sky-700 text-white'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-sky-700 text-sm font-semibold text-white hover:bg-sky-800 transition"
              >
                {editingId ? 'Save Changes' : 'Add to Board'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-3 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div>
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-2">
              Current Team ({staff.length})
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-sky-200/70 dark:border-slate-800 rounded-xl overflow-hidden">
              {staff.map((m) => (
                <div
                  key={m.id}
                  className={`flex items-center justify-between px-4 py-2.5 text-sm ${
                    editingId === m.id
                      ? 'bg-sky-50 dark:bg-sky-950/50'
                      : 'bg-white dark:bg-slate-900'
                  }`}
                >
                  <div>
                    <div className="font-medium text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <span>{m.name}</span>
                      {m.office && (
                        <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-sky-50 dark:bg-slate-800 text-sky-700 dark:text-sky-300">
                          {m.office}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {[
                        m.role,
                        m.defaultInLocation ? `Default: ${m.defaultInLocation}` : null,
                        m.email,
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'No extra details'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleStartEdit(m)}
                      title={`Edit ${m.name}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (editingId === m.id) resetForm();
                        onDeleteStaff(m.id);
                      }}
                      title={`Remove ${m.name}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
              {staff.length === 0 && (
                <div className="p-4 text-center text-sm text-slate-400">
                  No team members yet. Add someone above.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
