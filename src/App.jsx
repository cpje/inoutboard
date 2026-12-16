import React, { useState, useEffect, useMemo } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  deleteDoc,
  deleteField,
  writeBatch,
  query,
  orderBy,
} from 'firebase/firestore';
import {
  ShieldCheck,
  Users,
  LogOut as LogOutIcon,
  AlertTriangle,
  UserPlus,
  Edit3,
  Sun,
  Moon,
} from 'lucide-react';
import { auth, db, isFirebaseConfigured, signOut } from './lib/firebase';
import { getOverdueInfo } from './lib/timeUtils';
import AuthScreen from './components/AuthScreen';
import StaffRow from './components/StaffRow';
import BulkUpdateModal from './components/BulkUpdateModal';
import ManageStaffModal from './components/ManageStaffModal';

const DEMO_STORAGE_KEY = 'inoutboard_demo_staff_v1';
const DEFAULT_LOCATIONS_LOWER = new Set([
  'in office',
  'mosgiel office',
  'cromwell office',
  'working from home',
  'out',
  'home',
  'toil',
  'lunch',
]);

const INITIAL_DEMO_STAFF = [
  {
    id: 'demo-1',
    name: 'Alex Morgan',
    role: 'Field Officer',
    email: 'alex@example.org.nz',
    office: 'Mosgiel',
    defaultInLocation: 'Mosgiel Office',
    status: 'in',
    location: 'Taieri River — Survey',
    checkInTime: new Date(Date.now() - 85 * 60000).toISOString(),
    responsiblePersonId: 'demo-2',
    updatedBy: 'Alex Morgan',
    updatedAt: new Date(Date.now() - 180 * 60000).toISOString(),
  },
  {
    id: 'demo-2',
    name: 'Sarah Chen',
    role: 'Operations Manager',
    email: 'sarah@example.org.nz',
    office: 'Mosgiel',
    defaultInLocation: 'Mosgiel Office',
    status: 'in',
    location: 'Mosgiel Office',
    checkInTime: null,
    responsiblePersonId: null,
    updatedBy: 'Sarah Chen',
    updatedAt: new Date(Date.now() - 45 * 60000).toISOString(),
  },
  {
    id: 'demo-3',
    name: 'Liam Tāne',
    role: 'Fisheries Biologist',
    email: 'liam@example.org.nz',
    office: 'Cromwell',
    defaultInLocation: 'Cromwell Office',
    status: 'in',
    location: 'Clutha River',
    checkInTime: new Date(Date.now() + 90 * 60000).toISOString(),
    responsiblePersonId: 'demo-2',
    updatedBy: 'Sarah Chen',
    updatedAt: new Date(Date.now() - 30 * 60000).toISOString(),
  },
  {
    id: 'demo-4',
    name: 'Emma Wilson',
    role: 'Communications',
    email: 'emma@example.org.nz',
    office: 'Cromwell',
    defaultInLocation: 'Working from home',
    status: 'out',
    location: 'Home',
    checkInTime: null,
    responsiblePersonId: null,
    updatedBy: 'Emma Wilson',
    updatedAt: new Date(Date.now() - 15 * 60000).toISOString(),
  },
];

export default function App() {
  const [user, setUser] = useState(
    isFirebaseConfigured
      ? null
      : { displayName: 'Demo User', email: 'demo@local' }
  );
  const [authLoading, setAuthLoading] = useState(isFirebaseConfigured);
  const [authError, setAuthError] = useState('');

  const [staff, setStaff] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [filter, setFilter] = useState('all'); // 'all' | 'in' | 'out' | 'overdue'
  const [nowMs, setNowMs] = useState(Date.now());

  const [bulkModalMembers, setBulkModalMembers] = useState(null);
  const [manageModalOpen, setManageModalOpen] = useState(false);
  const [recentLocations, setRecentLocations] = useState([]);
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('inoutboard_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('inoutboard_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  // Load this user's 5 most recent custom locations
  useEffect(() => {
    if (!user?.email) return;
    try {
      const saved = localStorage.getItem(`inoutboard_recent_${user.email.toLowerCase()}`);
      if (saved) setRecentLocations(JSON.parse(saved));
    } catch {
      // ignore storage errors
    }
  }, [user]);

  // Tick every 30s so overdue badges and relative times stay fresh
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  // Firebase Auth listener (enforces verified @fishandgame.org.nz accounts)
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return;
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (
        firebaseUser &&
        !firebaseUser.email?.toLowerCase().endsWith('@fishandgame.org.nz')
      ) {
        await signOut(auth);
        setUser(null);
        setAuthError('Access restricted to @fishandgame.org.nz accounts.');
      } else if (firebaseUser && !firebaseUser.emailVerified) {
        setUser(null);
      } else {
        setUser(firebaseUser);
        if (firebaseUser) setAuthError('');
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  // Load staff from Firestore or localStorage (Demo Mode)
  useEffect(() => {
    if (!user) return;

    if (!isFirebaseConfigured || !db) {
      const saved = localStorage.getItem(DEMO_STORAGE_KEY);
      if (saved) {
        try {
          setStaff(JSON.parse(saved));
          return;
        } catch {
          // fall through to defaults
        }
      }
      setStaff(INITIAL_DEMO_STAFF);
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(INITIAL_DEMO_STAFF));
      return;
    }

    const q = query(collection(db, 'staff'), orderBy('name', 'asc'));
    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setStaff(list);
    });
    return () => unsub();
  }, [user]);

  const currentActorName = useMemo(() => {
    const userEmail = user?.email?.toLowerCase() || '';
    const myProfile = userEmail
      ? staff.find((m) => m.email?.toLowerCase() === userEmail)
      : null;
    return (
      myProfile?.name ||
      user?.displayName ||
      user?.email?.split('@')[0] ||
      'Unknown'
    );
  }, [staff, user]);

  const staffById = useMemo(() => {
    const map = {};
    for (const m of staff) map[m.id] = m;
    return map;
  }, [staff]);

  const stats = useMemo(() => {
    let inCount = 0;
    let outCount = 0;
    let overdueCount = 0;
    for (const m of staff) {
      if (m.status === 'in') inCount++;
      else outCount++;
      if (getOverdueInfo(m, nowMs).isOverdue) overdueCount++;
    }
    return { inCount, outCount, overdueCount };
  }, [staff, nowMs]);

  const filteredStaff = useMemo(() => {
    const userEmail = user?.email?.toLowerCase() || '';
    const userName = currentActorName.toLowerCase();
    const isCurrentUser = (m) =>
      (userEmail && m.email?.toLowerCase() === userEmail) ||
      (userName && m.name?.toLowerCase() === userName);

    const currentUserRecord = staff.find(isCurrentUser);
    const myOffice = currentUserRecord?.office || '';

    return staff
      .filter((m) => {
        const { isOverdue } = getOverdueInfo(m, nowMs);
        if (filter === 'in' && m.status !== 'in') return false;
        if (filter === 'out' && m.status !== 'out') return false;
        if (filter === 'overdue' && !isOverdue) return false;
        return true;
      })
      .sort((a, b) => {
        // 1. Logged-in user always at the top
        const aMe = isCurrentUser(a) ? 1 : 0;
        const bMe = isCurrentUser(b) ? 1 : 0;
        if (aMe !== bMe) return bMe - aMe;

        // 2. Same office as the logged-in user next
        if (myOffice) {
          const aSame = a.office === myOffice ? 1 : 0;
          const bSame = b.office === myOffice ? 1 : 0;
          if (aSame !== bSame) return bSame - aSame;
        }

        // 3. Alphabetical within each group
        return (a.name || '').localeCompare(b.name || '');
      });
  }, [staff, filter, nowMs, user, currentActorName]);

  const groupedStaff = useMemo(() => {
    const groups = [];
    const byKey = new Map();
    for (const member of filteredStaff) {
      const label = member.office ? `${member.office} Office` : 'Other';
      if (!byKey.has(label)) {
        const group = { label, members: [] };
        byKey.set(label, group);
        groups.push(group);
      }
      byKey.get(label).members.push(member);
    }
    return groups;
  }, [filteredStaff]);

  const saveDemoStaff = (next) => {
    setStaff(next);
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(next));
  };

  const applyUpdates = async (targetMembers, payload) => {
    const nowIso = new Date().toISOString();
    const updateFields = {
      status: payload.status,
      location: payload.location,
      checkInTime: payload.checkInTime,
      responsiblePersonId: payload.responsiblePersonId,
      updatedBy: currentActorName,
      updatedAt: nowIso,
      // Reset alert flags whenever status or check-in time changes
      overdueAlertSentAt: null,
      responsibleAlertSentAt: null,
    };

    if (!isFirebaseConfigured || !db) {
      const targetIds = new Set(targetMembers.map((m) => m.id));
      const next = staff.map((m) =>
        targetIds.has(m.id) ? { ...m, ...updateFields } : m
      );
      saveDemoStaff(next);
    } else {
      const batch = writeBatch(db);
      for (const m of targetMembers) {
        batch.set(doc(db, 'staff', m.id), updateFields, { merge: true });
      }
      await batch.commit();
    }

    // Save custom location to this user's 5 most recent locations
    const loc = payload.location?.trim();
    if (loc && !DEFAULT_LOCATIONS_LOWER.has(loc.toLowerCase()) && user?.email) {
      setRecentLocations((prev) => {
        const nextRecent = [
          loc,
          ...prev.filter((r) => r.toLowerCase() !== loc.toLowerCase()),
        ].slice(0, 5);
        try {
          localStorage.setItem(
            `inoutboard_recent_${user.email.toLowerCase()}`,
            JSON.stringify(nextRecent)
          );
        } catch {
          // ignore storage errors
        }
        return nextRecent;
      });
    }

    setBulkModalMembers(null);
    setSelectedIds([]);
  };

  const handleQuickToggle = async (member) => {
    const nextStatus = member.status === 'in' ? 'out' : 'in';
    const defaultIn =
      member.defaultInLocation ||
      (member.office ? `${member.office} Office` : 'In Office');
    await applyUpdates([member], {
      status: nextStatus,
      location: nextStatus === 'in' ? defaultIn : 'Out',
      checkInTime: null,
      responsiblePersonId: null,
    });
  };

  const handleAddStaff = async ({
    name,
    email,
    office = '',
    defaultInLocation = '',
  }) => {
    const id = `staff_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const resolvedDefault =
      defaultInLocation || (office ? `${office} Office` : 'In Office');
    const newMember = {
      id,
      name,
      email,
      office,
      defaultInLocation: resolvedDefault,
      status: 'in',
      location: resolvedDefault,
      checkInTime: null,
      responsiblePersonId: null,
      updatedBy: currentActorName,
      updatedAt: new Date().toISOString(),
      overdueAlertSentAt: null,
      responsibleAlertSentAt: null,
    };

    if (!isFirebaseConfigured || !db) {
      saveDemoStaff([...staff, newMember]);
    } else {
      const { id: docId, ...data } = newMember;
      await setDoc(doc(db, 'staff', docId), data);
    }
  };

  const handleEditStaff = async (
    id,
    { name, email, office = '', defaultInLocation = '' }
  ) => {
    const resolvedDefault =
      defaultInLocation || (office ? `${office} Office` : 'In Office');
    const fields = {
      name,
      email,
      office,
      defaultInLocation: resolvedDefault,
    };
    if (!isFirebaseConfigured || !db) {
      saveDemoStaff(staff.map((m) => (m.id === id ? { ...m, ...fields } : m)));
    } else {
      await setDoc(
        doc(db, 'staff', id),
        {
          ...fields,
          role: deleteField(),
          phone: deleteField(),
          emergencyContactName: deleteField(),
          emergencyContactPhone: deleteField(),
        },
        { merge: true }
      );
    }
  };

  const handleDeleteStaff = async (id) => {
    if (!isFirebaseConfigured || !db) {
      saveDemoStaff(staff.filter((m) => m.id !== id));
    } else {
      await deleteDoc(doc(db, 'staff', id));
    }
    setSelectedIds((prev) => prev.filter((x) => x !== id));
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Loading...
      </div>
    );
  }

  if (!user) {
    return <AuthScreen externalError={authError} />;
  }

  const selectedMembers = staff.filter((m) => selectedIds.includes(m.id));

  return (
    <div className="min-h-screen bg-sky-50/40 dark:bg-slate-950 pb-24 transition-colors">
      {/* Demo Mode Banner */}
      {!isFirebaseConfigured && (
        <div className="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-900 px-4 py-2 text-center text-xs text-amber-800 dark:text-amber-300">
          <strong>Local Demo Mode:</strong> Changes are saved in your browser. Add your free Firebase keys to{' '}
          <code className="bg-amber-100 dark:bg-amber-900 px-1 rounded">.env</code> to enable live multi-user sync.
        </div>
      )}

      {/* Header */}
      <header className="bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-sky-200/70 dark:border-slate-800 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-sky-700 text-white flex items-center justify-center shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100 leading-tight">
                Team In/Out Board
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Signed in as <span className="font-medium text-sky-800 dark:text-sky-300">{currentActorName}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-lg border border-sky-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-sky-50 dark:hover:bg-slate-700 transition"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setManageModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-sky-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-sky-50 dark:hover:bg-slate-700 transition"
            >
              <UserPlus className="h-4 w-4" />
              <span className="hidden sm:inline">Manage Team</span>
            </button>
            {isFirebaseConfigured && (
              <button
                type="button"
                onClick={() => signOut(auth)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-sky-50 dark:hover:bg-slate-800 transition"
              >
                <LogOutIcon className="h-4 w-4" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-5 space-y-5">
        {/* Filterable Stats Bar */}
        <div className="grid grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setFilter(filter === 'in' ? 'all' : 'in')}
            className={`text-left p-3.5 rounded-xl border transition ${
              filter === 'in'
                ? 'bg-sky-100/70 dark:bg-sky-950/60 border-sky-500 ring-2 ring-sky-500/20'
                : 'bg-white dark:bg-slate-900 border-sky-200/70 dark:border-slate-800 hover:border-sky-300 dark:hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                In (Working)
              </span>
              {filter === 'in' && (
                <span className="text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                  Filtered
                </span>
              )}
            </div>
            <div className="text-2xl font-bold text-sky-700 dark:text-sky-400 mt-0.5">
              {stats.inCount}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setFilter(filter === 'out' ? 'all' : 'out')}
            className={`text-left p-3.5 rounded-xl border transition ${
              filter === 'out'
                ? 'bg-slate-100 dark:bg-slate-800 border-slate-500 ring-2 ring-slate-500/20'
                : 'bg-white dark:bg-slate-900 border-sky-200/70 dark:border-slate-800 hover:border-sky-300 dark:hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                Out (Off Clock)
              </span>
              {filter === 'out' && (
                <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-300">
                  Filtered
                </span>
              )}
            </div>
            <div className="text-2xl font-bold text-slate-600 dark:text-slate-300 mt-0.5">
              {stats.outCount}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setFilter(filter === 'overdue' ? 'all' : 'overdue')}
            className={`text-left p-3.5 rounded-xl border transition ${
              stats.overdueCount > 0
                ? 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800'
                : 'bg-white dark:bg-slate-900 border-sky-200/70 dark:border-slate-800 hover:border-sky-300 dark:hover:border-slate-700'
            } ${filter === 'overdue' ? 'ring-2 ring-red-500/30 border-red-500' : ''}`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                {stats.overdueCount > 0 && (
                  <AlertTriangle className="h-3.5 w-3.5 text-red-600 dark:text-red-400" />
                )}
                Overdue
              </span>
              {filter === 'overdue' && (
                <span className="text-[10px] font-semibold text-red-700 dark:text-red-300">
                  Filtered
                </span>
              )}
            </div>
            <div
              className={`text-2xl font-bold mt-0.5 ${
                stats.overdueCount > 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-400 dark:text-slate-600'
              }`}
            >
              {stats.overdueCount}
            </div>
          </button>
        </div>

        {/* Staff List grouped by Office */}
        <div className="space-y-5">
          {groupedStaff.map((group) => (
            <section key={group.label} className="space-y-2">
              {groupedStaff.length > 1 || group.label !== 'Other' ? (
                <div className="flex items-center gap-3 pt-1">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-sky-800/80 dark:text-sky-300/80 shrink-0">
                    {group.label}
                  </h2>
                  <div className="h-px flex-1 bg-sky-200/80 dark:bg-slate-800" />
                </div>
              ) : null}

              <div className="space-y-2">
                {group.members.map((member) => (
                  <StaffRow
                    key={member.id}
                    member={member}
                    responsibleName={
                      member.responsiblePersonId
                        ? staffById[member.responsiblePersonId]?.name
                        : null
                    }
                    selected={selectedIds.includes(member.id)}
                    onToggleSelect={toggleSelect}
                    onQuickToggle={handleQuickToggle}
                    onEditStatus={(m) => setBulkModalMembers([m])}
                    nowMs={nowMs}
                  />
                ))}
              </div>
            </section>
          ))}

          {filteredStaff.length === 0 && (
            <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-xl border border-sky-200/70 dark:border-slate-800 text-slate-500 dark:text-slate-400">
              <Users className="h-8 w-8 mx-auto mb-2 text-slate-300 dark:text-slate-700" />
              <p className="text-sm font-medium">No matching team members found.</p>
            </div>
          )}
        </div>
      </main>

      {/* Floating Multi-Select Bulk Action Bar */}
      {selectedMembers.length > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-xl bg-slate-900 text-white rounded-2xl shadow-2xl px-5 py-3.5 flex items-center justify-between gap-4">
          <div className="text-sm">
            <span className="font-bold text-sky-400">
              {selectedMembers.length}
            </span>{' '}
            {selectedMembers.length === 1 ? 'person' : 'people'} selected
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setBulkModalMembers(selectedMembers)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-bold transition"
            >
              <Edit3 className="h-4 w-4" />
              Update Selected
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      <BulkUpdateModal
        isOpen={Boolean(bulkModalMembers)}
        onClose={() => setBulkModalMembers(null)}
        selectedMembers={bulkModalMembers || []}
        allStaff={staff}
        recentLocations={recentLocations}
        onSubmit={(payload) => applyUpdates(bulkModalMembers, payload)}
      />

      <ManageStaffModal
        isOpen={manageModalOpen}
        onClose={() => setManageModalOpen(false)}
        staff={staff}
        onAddStaff={handleAddStaff}
        onEditStaff={handleEditStaff}
        onDeleteStaff={handleDeleteStaff}
      />
    </div>
  );
}

