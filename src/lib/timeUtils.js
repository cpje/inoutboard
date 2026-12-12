/**
 * Format an ISO string or Date into a concise local time string, e.g. "Today 4:30 PM" or "Mon 8:00 AM"
 */
export function formatDateTime(value) {
  if (!value) return '';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const timeStr = date.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });

  if (isToday) {
    return `Today ${timeStr}`;
  }

  const dayStr = date.toLocaleDateString([], {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  return `${dayStr}, ${timeStr}`;
}

/**
 * Format a relative time string like "2m ago", "1h ago", "just now"
 */
export function formatRelativeTime(value) {
  if (!value) return 'Never';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return 'Never';

  const diffMs = Date.now() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

/**
 * Returns overdue info for a staff member.
 * Only people who are "in" (working) with a checkInTime in the past are overdue.
 */
export function getOverdueInfo(member, nowMs = Date.now()) {
  if (member.status !== 'in' || !member.checkInTime) {
    return { isOverdue: false, overdueMinutes: 0 };
  }
  const dueMs = new Date(member.checkInTime).getTime();
  if (Number.isNaN(dueMs)) {
    return { isOverdue: false, overdueMinutes: 0 };
  }
  const diffMs = nowMs - dueMs;
  if (diffMs <= 0) {
    return { isOverdue: false, overdueMinutes: 0 };
  }
  return {
    isOverdue: true,
    overdueMinutes: Math.max(1, Math.floor(diffMs / 60000)),
  };
}

/**
 * Format an overdue duration in minutes into a readable string like "45m", "2h 15m", or "3d 13h"
 */
export function formatDuration(totalMinutes) {
  const mins = Math.max(1, Math.floor(totalMinutes));
  if (mins < 60) return `${mins}m`;
  const totalHours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (totalHours < 24) {
    return remMins > 0 ? `${totalHours}h ${remMins}m` : `${totalHours}h`;
  }
  const days = Math.floor(totalHours / 24);
  const remHours = totalHours % 24;
  return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}

/**
 * Convert a Date or ISO string to the value format required by <input type="datetime-local">
 */
export function toDatetimeLocalValue(value) {
  if (!value) return '';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Quick preset helper: returns a datetime-local string offset by `minutesFromNow`
 */
export function getPresetDatetimeLocal(minutesFromNow) {
  const target = new Date(Date.now() + minutesFromNow * 60000);
  // Round to nearest 5 minutes for cleanliness
  target.setMinutes(Math.ceil(target.getMinutes() / 5) * 5, 0, 0);
  return toDatetimeLocalValue(target);
}

