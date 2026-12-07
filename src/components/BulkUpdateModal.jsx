import React, { useState, useEffect } from 'react';
import { X, Users, MapPin, Clock, UserCheck } from 'lucide-react';
import {
  toDatetimeLocalValue,
  getPresetDatetimeLocal,
} from '../lib/timeUtils';

const IN_LOCATIONS = ['In Office', 'Working from home'];
const OUT_LOCATIONS = ['Home', 'TOIL', 'Lunch'];

export default function BulkUpdateModal({
  isOpen,
  onClose,
  selectedMembers,
  allStaff,
  recentLocations = [],
  onSubmit,
}) {
  const isSingle = selectedMembers.length === 1;
  const first = selectedMembers[0];

  const [status, setStatus] = useState('in');
  const [location, setLocation] = useState('');
  const [checkInTime, setCheckInTime] = useState('');
  const [responsiblePersonId, setResponsiblePersonId] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (isSingle && first) {
      setStatus(first.status || 'in');
      setLocation(first.location || '');
      setCheckInTime(toDatetimeLocalValue(first.checkInTime));
      setResponsiblePersonId(first.responsiblePersonId || '');
    } else {
      setStatus('in');
      setLocation('');
      setCheckInTime('');
      setResponsiblePersonId('');
    }
  }, [isOpen, isSingle, first]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      status,
      location: location.trim(),
      checkInTime:
        status === 'in' && checkInTime
          ? new Date(checkInTime).toISOString()
          : null,
      responsiblePersonId: status === 'in' ? responsiblePersonId || null : null,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-bold text-slate-900">
              {isSingle
                ? `Update ${first.name}`
                : `Bulk Update (${selectedMembers.length} people)`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {!isSingle && (
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
              <span className="font-semibold text-slate-800">Updating: </span>
              {selectedMembers.map((m) => m.name).join(', ')}
            </div>
          )}

          {/* Status Toggle */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Status
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setStatus('in')}
                className={`py-2.5 px-2 rounded-xl text-sm font-semibold border transition ${
                  status === 'in'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                IN (Working — Office / WFH / Field)
              </button>
              <button
                type="button"
                onClick={() => setStatus('out')}
                className={`py-2.5 px-2 rounded-xl text-sm font-semibold border transition ${
                  status === 'out'
                    ? 'bg-slate-700 text-white border-slate-700 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                OUT (Off Clock — Home / TOIL / Lunch)
              </button>
            </div>
          </div>

          {/* Location / Notes */}
          <div>
            <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-1">
              <MapPin className="h-4 w-4 text-slate-400" />
              Where are they? (Location / Notes)
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={
                status === 'in'
                  ? 'e.g., In Office, Working from home, Lake Taupō field work'
                  : 'e.g., Home, TOIL, Lunch, Leave'
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
            {/* Default Location Pills */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {(status === 'in' ? IN_LOCATIONS : OUT_LOCATIONS).map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => setLocation(loc)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                    location === loc
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  {loc}
                </button>
              ))}
            </div>
            {/* User's 5 Most Recent Locations */}
            {recentLocations.length > 0 && (
              <div className="mt-2">
                <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">
                  Your recent locations
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {recentLocations.map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => setLocation(loc)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                        location === loc
                          ? 'bg-emerald-600 text-white'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      {loc}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Check-in Time & Responsible Person (shown when IN / working) */}
          {status === 'in' && (
            <>
              <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-1">
                  <Clock className="h-4 w-4 text-slate-400" />
                  Expected Check-In Time
                </label>
                <input
                  type="datetime-local"
                  value={checkInTime}
                  onChange={(e) => setCheckInTime(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
                <div className="flex flex-wrap gap-2 mt-2">
                  {[
                    { label: '+1 hr', mins: 60 },
                    { label: '+2 hrs', mins: 120 },
                    { label: '+4 hrs', mins: 240 },
                    { label: '+8 hrs', mins: 480 },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() =>
                        setCheckInTime(getPresetDatetimeLocal(p.mins))
                      }
                      className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 transition"
                    >
                      {p.label}
                    </button>
                  ))}
                  {checkInTime && (
                    <button
                      type="button"
                      onClick={() => setCheckInTime('')}
                      className="px-2.5 py-1 rounded-md text-xs text-slate-500 hover:text-red-600"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-1">
                  <UserCheck className="h-4 w-4 text-slate-400" />
                  Responsible Person (Notified if overdue)
                </label>
                <select
                  value={responsiblePersonId}
                  onChange={(e) => setResponsiblePersonId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                >
                  <option value="">— Select responsible person —</option>
                  {allStaff.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name}
                      {person.role ? ` (${person.role})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700 transition"
            >
              Save Update
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

