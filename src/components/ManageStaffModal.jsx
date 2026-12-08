import React, { useState } from 'react';
import { X, UserPlus, Trash2, Edit3 } from 'lucide-react';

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
  const [phone, setPhone] = useState('');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');

  if (!isOpen) return null;

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setRole('');
    setEmail('');
    setPhone('');
    setEmergencyContactName('');
    setEmergencyContactPhone('');
  };

  const handleStartEdit = (member) => {
    setEditingId(member.id);
    setName(member.name || '');
    setRole(member.role || '');
    setEmail(member.email || '');
    setPhone(member.phone || '');
    setEmergencyContactName(member.emergencyContactName || '');
    setEmergencyContactPhone(member.emergencyContactPhone || '');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const payload = {
      name: name.trim(),
      role: role.trim(),
      email: email.trim(),
      phone: phone.trim(),
      emergencyContactName: emergencyContactName.trim(),
      emergencyContactPhone: emergencyContactPhone.trim(),
    };
    if (editingId) {
      onEditStaff(editingId, payload);
    } else {
      onAddStaff(payload);
    }
    resetForm();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-xl rounded-2xl bg-white shadow-xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-bold text-slate-900">Manage Team Members</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              resetForm();
              onClose();
            }}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          <form onSubmit={handleSubmit} className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <h3 className="text-sm font-semibold text-slate-800">
              {editingId ? 'Edit Person' : 'Add Person'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full Name *"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-emerald-500 focus:outline-none"
              />
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Role / Team (optional)"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-emerald-500 focus:outline-none"
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email (for overdue alerts)"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-emerald-500 focus:outline-none"
              />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Mobile e.g. +6421... (for SMS)"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-emerald-500 focus:outline-none"
              />
              <input
                type="text"
                value={emergencyContactName}
                onChange={(e) => setEmergencyContactName(e.target.value)}
                placeholder="Emergency Contact Name"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-emerald-500 focus:outline-none"
              />
              <input
                type="tel"
                value={emergencyContactPhone}
                onChange={(e) => setEmergencyContactPhone(e.target.value)}
                placeholder="Emergency Contact Phone"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700 transition"
              >
                {editingId ? 'Save Changes' : 'Add to Board'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-200 transition"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div>
            <h3 className="text-sm font-semibold text-slate-800 mb-2">
              Current Team ({staff.length})
            </h3>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {staff.map((m) => (
                <div
                  key={m.id}
                  className={`flex items-center justify-between px-4 py-2.5 text-sm ${
                    editingId === m.id ? 'bg-emerald-50/70' : 'bg-white'
                  }`}
                >
                  <div>
                    <div className="font-medium text-slate-900">{m.name}</div>
                    <div className="text-xs text-slate-500">
                      {[m.role, m.email, m.phone].filter(Boolean).join(' • ') ||
                        'No contact info'}
                    </div>
                    {(m.emergencyContactName || m.emergencyContactPhone) && (
                      <div className="text-xs text-red-600/90 mt-0.5">
                        ICE:{' '}
                        {[m.emergencyContactName, m.emergencyContactPhone]
                          .filter(Boolean)
                          .join(' — ')}
                      </div>
                    )}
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
