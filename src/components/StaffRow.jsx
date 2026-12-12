import React from 'react';
import {
  MapPin,
  Clock,
  UserCheck,
  AlertTriangle,
  Edit3,
} from 'lucide-react';
import {
  formatDateTime,
  formatRelativeTime,
  formatDuration,
  getOverdueInfo,
} from '../lib/timeUtils';

export default function StaffRow({
  member,
  responsibleName,
  selected,
  onToggleSelect,
  onQuickToggle,
  onEditStatus,
  nowMs,
}) {
  const { isOverdue, overdueMinutes } = getOverdueInfo(member, nowMs);
  const isIn = member.status === 'in';
  const subtitle = [member.role, member.office].filter(Boolean).join(' · ');

  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 px-4 py-3 rounded-xl border transition ${
        isOverdue
          ? 'bg-red-50/70 border-red-300'
          : selected
            ? 'bg-emerald-50/60 border-emerald-400'
            : 'bg-white border-slate-200 hover:border-slate-300'
      }`}
    >
      {/* Left: Checkbox + Status + Name */}
      <div className="flex items-center gap-3 sm:w-56 shrink-0">
        <input
          type="checkbox"
          checked={selected}
          onChange={() => onToggleSelect(member.id)}
          aria-label={`Select ${member.name}`}
          className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer shrink-0"
        />

        <span
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold shrink-0 ${
            isOverdue
              ? 'bg-red-600 text-white'
              : isIn
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-slate-100 text-slate-600'
          }`}
        >
          {isOverdue ? (
            <>
              <AlertTriangle className="h-3 w-3" />
              Overdue {formatDuration(overdueMinutes)}
            </>
          ) : isIn ? (
            'IN'
          ) : (
            'OUT'
          )}
        </span>

        <div className="min-w-0">
          <div className="font-semibold text-slate-900 truncate leading-snug">
            {member.name}
          </div>
          {subtitle && (
            <div className="text-xs text-slate-500 truncate">{subtitle}</div>
          )}
        </div>
      </div>

      {/* Middle: Only show fields that are actually set */}
      <div className="flex-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-700 pl-7 sm:pl-0">
        {member.location && (
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span>{member.location}</span>
          </span>
        )}

        {member.checkInTime && (
          <span
            className={`inline-flex items-center gap-1.5 ${
              isOverdue ? 'font-semibold text-red-700' : 'text-slate-600'
            }`}
          >
            <Clock
              className={`h-3.5 w-3.5 shrink-0 ${
                isOverdue ? 'text-red-600' : 'text-slate-400'
              }`}
            />
            Due {formatDateTime(member.checkInTime)}
          </span>
        )}

        {responsibleName && (
          <span className="inline-flex items-center gap-1.5 text-slate-600">
            <UserCheck className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span>{responsibleName}</span>
          </span>
        )}
      </div>

      {/* Right: Timestamp + Actions */}
      <div className="flex items-center justify-between sm:justify-end gap-3 pl-7 sm:pl-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 shrink-0">
        <span
          className="text-xs text-slate-400"
          title={`Updated by ${member.updatedBy || 'Unknown'} · ${formatDateTime(member.updatedAt)}`}
        >
          {formatRelativeTime(member.updatedAt)}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onQuickToggle(member)}
            title={
              isIn
                ? 'Sign out (Home)'
                : `Sign in (${member.defaultInLocation || (member.office ? `${member.office} Office` : 'In Office')})`
            }
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              isIn
                ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
            }`}
          >
            {isIn ? 'Sign Out' : 'Sign In'}
          </button>
          <button
            type="button"
            onClick={() => onEditStatus(member)}
            title="Edit status & location"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition"
          >
            <Edit3 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
