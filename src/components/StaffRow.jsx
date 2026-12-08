import React from 'react';
import {
  MapPin,
  Clock,
  UserCheck,
  AlertTriangle,
  CheckCircle2,
  LogOut,
  Edit3,
  Phone,
} from 'lucide-react';
import {
  formatDateTime,
  formatRelativeTime,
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

  return (
    <div
      className={`group flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-xl border transition ${
        isOverdue
          ? 'bg-red-50/70 border-red-300 shadow-sm'
          : selected
            ? 'bg-emerald-50/60 border-emerald-400 shadow-sm'
            : 'bg-white border-slate-200 hover:border-slate-300'
      }`}
    >
      {/* Left: Checkbox + Status Badge + Name */}
      <div className="flex items-center gap-3 min-w-[200px]">
        <input
          type="checkbox"
          checked={selected}
          onChange={() => onToggleSelect(member.id)}
          aria-label={`Select ${member.name}`}
          className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
        />

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${
            isOverdue
              ? 'bg-red-600 text-white animate-pulse'
              : isIn
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-slate-100 text-slate-700'
          }`}
        >
          {isOverdue ? (
            <>
              <AlertTriangle className="h-3.5 w-3.5" />
              OVERDUE ({overdueMinutes}m)
            </>
          ) : isIn ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" />
              IN
            </>
          ) : (
            <>
              <LogOut className="h-3.5 w-3.5" />
              OUT
            </>
          )}
        </span>

        <div className="min-w-0">
          <div className="font-semibold text-slate-900 truncate">{member.name}</div>
          {member.role && (
            <div className="text-xs text-slate-500 truncate">{member.role}</div>
          )}
          {isOverdue && (member.emergencyContactName || member.emergencyContactPhone) && (
            <div className="text-xs font-medium text-red-700 mt-0.5">
              ICE: {member.emergencyContactName || 'Emergency'}{' '}
              {member.emergencyContactPhone && (
                <a
                  href={`tel:${member.emergencyContactPhone}`}
                  className="underline hover:text-red-900"
                >
                  {member.emergencyContactPhone}
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Middle: Location, Check-in Time, Responsible Person */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
        <div className="flex items-start gap-1.5 text-slate-700">
          <MapPin className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
          <span className="break-words">
            {member.location ? (
              member.location
            ) : (
              <span className="text-slate-400 italic">No location set</span>
            )}
          </span>
        </div>

        <div className="flex items-start gap-1.5 text-slate-700">
          <Clock
            className={`h-4 w-4 shrink-0 mt-0.5 ${
              isOverdue ? 'text-red-600' : 'text-slate-400'
            }`}
          />
          <span className={isOverdue ? 'font-semibold text-red-700' : ''}>
            {member.checkInTime ? (
              <>Due: {formatDateTime(member.checkInTime)}</>
            ) : (
              <span className="text-slate-400 italic">No check-in time</span>
            )}
          </span>
        </div>

        <div className="flex items-start gap-1.5 text-slate-700">
          <UserCheck className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
          <span>
            {responsibleName ? (
              <>
                <span className="text-slate-400 text-xs">Resp: </span>
                <span className="font-medium">{responsibleName}</span>
              </>
            ) : (
              <span className="text-slate-400 italic">No responsible person</span>
            )}
          </span>
        </div>
      </div>

      {/* Right: Attribution + Actions */}
      <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
        <div className="text-xs text-slate-400 sm:text-right leading-tight">
          <div>
            Updated by{' '}
            <span className="text-slate-600 font-medium">
              {member.updatedBy || '—'}
            </span>
          </div>
          <div title={formatDateTime(member.updatedAt)}>
            {formatRelativeTime(member.updatedAt)}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {member.phone && (
            <a
              href={`tel:${member.phone}`}
              title={`Call ${member.name} (${member.phone})`}
              className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition"
            >
              <Phone className="h-4 w-4" />
            </a>
          )}
          <button
            type="button"
            onClick={() => onQuickToggle(member)}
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
            title="Edit details"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition"
          >
            <Edit3 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

