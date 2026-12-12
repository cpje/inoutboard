import React, { useState, useEffect } from 'react';
import { X, Clock, ChevronDown, ChevronUp } from 'lucide-react';
import {
  toDatetimeLocalValue,
  getPresetDatetimeLocal,
} from '../lib/timeUtils';

const IN_LOCATIONS = ['Mosgiel Office', 'Cromwell Office', 'Working from home'];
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
  const [showFieldCheckIn, setShowFieldCheckIn] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (isSingle && first) {
      setStatus(first.status || 'in');
      setLocation(first.location || '');
      const existingCheckIn = toDatetimeLocalValue(first.checkInTime);
      const existingResp = first.responsiblePersonId || '';
      setCheckInTime(existingCheckIn);
      setResponsiblePersonId(existingResp);
      setShowFieldCheckIn(Boolean(existingCheckIn || existingResp));
    } else {
      setStatus('in');
      setLocation('');
      setCheckInTime('');
      setResponsiblePersonId('');
      setShowFieldCheckIn(false);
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

  const quickLocations = status === 'in' ? IN_LOCATIONS : OUT_LOCATIONS;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 shadow-xl border border-sky-200/70 dark:border-slate-800 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-sky-100 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {isSingle
              ? `Update ${first.name}`
              : `Update ${selectedMembers.length} people`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {!isSingle && (
            <div className="rounded-lg bg-sky-50/70 dark:bg-slate-800 border border-sky-200/70 dark:border-slate-700 px-3 py-2 text-xs text-slate-600 dark:text-slate-300">
              {selectedMembers.map((m) => m.name).join(', ')}
            </div>
          )}

          {/* Status Toggle */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setStatus('in')}
              className={`py-2.5 rounded-xl text-sm font-semibold border transition ${
                status === 'in'
                  ? 'bg-sky-700 text-white border-sky-700'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              IN · Working
            </button>
            <button
              type="button"
              onClick={() => setStatus('out')}
              className={`py-2.5 rounded-xl text-sm font-semibold border transition ${
                status === 'out'
                  ? 'bg-slate-700 dark:bg-slate-600 text-white border-slate-700 dark:border-slate-600'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              OUT · Off Clock
            </button>
          </div>

          {/* Location */}
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Location / Notes
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={
                status === 'in'
                  ? 'e.g., Mosgiel Office, WFH, Clutha survey'
                  : 'e.g., Home, TOIL, Lunch'
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />

            <div className="flex flex-wrap gap-1.5 mt-2">
              {quickLocations.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => setLocation(loc)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                    location === loc
                      ? 'bg-sky-700 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {loc}
                </button>
              ))}
            </div>

            {recentLocations.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                <span className="text-[11px] text-slate-400">Recent:</span>
                {recentLocations.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => setLocation(loc)}
                    className={`px-2 py-0.5 rounded-md text-xs transition ${
                      location === loc
                        ? 'bg-sky-700 text-white'
                        : 'bg-sky-50 dark:bg-sky-900/40 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800'
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Optional Field Check-In Section (when IN) */}
          {status === 'in' && (
            <div className="border-t border-sky-100 dark:border-slate-800 pt-3">
              <button
                type="button"
                onClick={() => setShowFieldCheckIn((v) => !v)}
                className="flex items-center justify-between w-full text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  Field check-in time &amp; responsible person (optional)
                </span>
                {showFieldCheckIn ? (
                  <ChevronUp className="h-4 w-4 text-slate-400" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                )}
              </button>

              {showFieldCheckIn && (
                <div className="mt-3 space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Expected Check-In Time
                    </label>
                    <input
                      type="datetime-local"
                      value={checkInTime}
                      onChange={(e) => setCheckInTime(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                    />
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {[
                        { label: '+1h', mins: 60 },
                        { label: '+2h', mins: 120 },
                        { label: '+4h', mins: 240 },
                        { label: '+8h', mins: 480 },
                      ].map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() =>
                            setCheckInTime(getPresetDatetimeLocal(p.mins))
                          }
                          className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 transition"
                        >
                          {p.label}
                        </button>
                      ))}
                      {checkInTime && (
                        <button
                          type="button"
                          onClick={() => setCheckInTime('')}
                          className="px-2 py-1 text-xs text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Responsible Person (notified if overdue)
                    </label>
                    <select
                      value={responsiblePersonId}
                      onChange={(e) => setResponsiblePersonId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                    >
                      <option value="">— None —</option>
                      {allStaff.map((person) => (
                        <option key={person.id} value={person.id}>
                          {person.name}
                          {person.office ? ` (${person.office})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-sky-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-sky-700 text-sm font-semibold text-white hover:bg-sky-800 transition"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
