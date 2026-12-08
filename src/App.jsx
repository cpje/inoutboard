import React, { useState, useEffect, useMemo } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  deleteDoc,
  writeBatch,
  query,
  orderBy,
} from 'firebase/firestore';
import {
  ShieldCheck,
  Search,
  Users,
  CheckSquare,
  LogOut as LogOutIcon,
  AlertTriangle,
  UserPlus,
  Edit3,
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
  'working from home',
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
    phone: '+6421000001',
    status: 'out',
    location: 'Rangitikei River — Drift Dive Survey',
    checkInTime: new Date(Date.now() - 20 * 60000).toISOString(), // 20m overdue
    responsiblePersonId: 'demo-2',
    updatedBy: 'Alex Morgan',
    updatedAt: new Date(Date.now() - 180 * 60000).toISOString(),
  },
  {
    id: 'demo-2',
    name: 'Sarah Chen',
    role: 'Operations Manager',
    email: 'sarah@example.org.nz',
    phone: '+6421000002',
    status: 'in',
    location: 'Main Office',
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
    phone: '+6421000003',
    status: 'out',
    location: 'Lake Taupō Hatchery',
    checkInTime: new Date(Date.now() + 90 * 60000).toISOString(), // Due in 1.5h
    responsiblePersonId: 'demo-2',
    updatedBy: 'Sarah Chen',
    updatedAt: new Date(Date.now() - 30 * 60000).toISOString(),
  },
  {
    id: 'demo-4',
    name: 'Emma Wilson',
    role: 'Communications',
    email: 'emma@example.org.nz',
    phone: '+6421000004',
    status: 'in',
    location: 'Working from home',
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
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'in' | 'out' | 'overdue'
  const [nowMs, setNowMs] = useState(Date.now());

  const [bulkModalMembers, setBulkModalMembers] = useState(null);
  const [manageModalOpen, setManageModalOpen] = useState(false);
  const [recentLocations, setRecentLocations] = useState([]);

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

  const currentActorName =
    user?.displayName || user?.email?.split('@')[0] || 'Unknown';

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
    const q = search.trim().toLowerCase();
    const userEmail = user?.email?.toLowerCase() || '';
    const userName = currentActorName.toLowerCase();
    const isCurrentUser = (m) =>
      (userEmail && m.email?.toLowerCase() === userEmail) ||
      (userName && m.name?.toLowerCase() === userName);

    return staff
      .filter((m) => {
        const { isOverdue } = getOverdueInfo(m, nowMs);
        if (filter === 'in' && m.status !== 'in') return false;
        if (filter === 'out' && m.status !== 'out') return false;
        if (filter === 'overdue' && !isOverdue) return false;
        if (!q) return true;
        return (
          m.name?.toLowerCase().includes(q) ||
          m.location?.toLowerCase().includes(q) ||
          m.role?.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        // Always keep the logged-in user at the top, then alphabetical
        const aMe = isCurrentUser(a) ? 1 : 0;
        const bMe = isCurrentUser(b) ? 1 : 0;
        if (aMe !== bMe) return bMe - aMe;
        return (a.name || '').localeCompare(b.name || '');
      });
  }, [staff, search, filter, nowMs, user, currentActorName]);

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
    await applyUpdates([member], {
      status: nextStatus,
      location: nextStatus === 'in' ? 'In Office' : 'Home',
      checkInTime: null,
      responsiblePersonId: null,
    });
  };

  const handleAddStaff = async ({
    name,
    role,
    email,
    phone,
    emergencyContactName = '',
    emergencyContactPhone = '',
  }) => {
    const id = `staff_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const newMember = {
      id,
      name,
      role,
      email,
      phone,
      emergencyContactName,
      emergencyContactPhone,
      status: 'in',
      location: 'In Office',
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
    {
      name,
      role,
      email,
      phone,
      emergencyContactName = '',
      emergencyContactPhone = '',
    }
  ) => {
    const fields = {
      name,
      role,
      email,
      phone,
      emergencyContactName,
      emergencyContactPhone,
    };
    if (!isFirebaseConfigured || !db) {
      saveDemoStaff(staff.map((m) => (m.id === id ? { ...m, ...fields } : m)));
    } else {
      await setDoc(doc(db, 'staff', id), fields, { merge: true });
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

  const toggleSelectAllVisible = () => {
    const visibleIds = filteredStaff.map((m) => m.id);
    const allSelected =
      visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds(Array.from(new Set([...selectedIds, ...visibleIds])));
    }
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
    <div className="min-h-screen bg-slate-50 pb-24">
      {/* Demo Mode Banner */}
      {!isFirebaseConfigured && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-center text-xs text-amber-800">
          <strong>Local Demo Mode:</strong> Changes are saved in your browser. Add your free Firebase keys to{' '}
          <code className="bg-amber-100 px-1 rounded">.env</code> to enable live multi-user sync.
        </div>
      )}

      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 leading-tight">
                Team In/Out Board
              </h1>
              <p className="text-xs text-slate-500">
                Signed in as <span className="font-medium text-slate-700">{currentActorName}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setManageModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
            >
              <UserPlus className="h-4 w-4" />
              <span className="hidden sm:inline">Manage Team</span>
            </button>
            {isFirebaseConfigured && (
              <button
                type="button"
                onClick={() => signOut(auth)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 transition"
              >
                <LogOutIcon className="h-4 w-4" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-5">
        {/* Stats Bar */}
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => setFilter(filter === 'in' ? 'all' : 'in')}
            className={`text-left p-4 rounded-xl border bg-white transition ${
              filter === 'in' ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="text-xs font-medium text-slate-500 uppercase">In (Working)</div>
            <div className="text-2xl font-bold text-emerald-600 mt-1">{stats.inCount}</div>
          </button>

          <button
            type="button"
            onClick={() => setFilter(filter === 'out' ? 'all' : 'out')}
            className={`text-left p-4 rounded-xl border bg-white transition ${
              filter === 'out' ? 'border-slate-500 ring-2 ring-slate-500/20' : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="text-xs font-medium text-slate-500 uppercase">Out (Off Clock)</div>
            <div className="text-2xl font-bold text-slate-600 mt-1">{stats.outCount}</div>
          </button>

          <button
            type="button"
            onClick={() => setFilter(filter === 'overdue' ? 'all' : 'overdue')}
            className={`text-left p-4 rounded-xl border transition ${
              stats.overdueCount > 0 ? 'bg-red-50 border-red-300' : 'bg-white border-slate-200'
            } ${filter === 'overdue' ? 'ring-2 ring-red-500/30 border-red-500' : ''}`}
          >
            <div className="flex items-center gap-1 text-xs font-medium text-slate-500 uppercase">
              {stats.overdueCount > 0 && <AlertTriangle className="h-3.5 w-3.5 text-red-600" />}
              Overdue
            </div>
            <div
              className={`text-2xl font-bold mt-1 ${
                stats.overdueCount > 0 ? 'text-red-600' : 'text-slate-400'
              }`}
            >
              {stats.overdueCount}
            </div>
          </button>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, location, or role..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {['all', 'in', 'out', 'overdue'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${
                  filter === f
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {f}
              </button>
            ))}

            <button
              type="button"
              disabled={selectedMembers.length === 0}
              onClick={() => setBulkModalMembers(selectedMembers)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                selectedMembers.length > 0
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-white border border-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Edit3 className="h-3.5 w-3.5" />
              Update Multiple{selectedMembers.length > 0 ? ` (${selectedMembers.length})` : ''}
            </button>
          </div>
        </div>

        {/* Staff List */}
        <div className="space-y-2.5">
          {filteredStaff.map((member) => (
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

          {filteredStaff.length === 0 && (
            <div className="text-center py-12 bg-white rounded-xl border border-slate-200 text-slate-500">
              <Users className="h-8 w-8 mx-auto mb-2 text-slate-300" />
              <p className="text-sm font-medium">No matching team members found.</p>
            </div>
          )}
        </div>
      </main>

      {/* Floating Multi-Select Bulk Action Bar */}
      {selectedMembers.length > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-xl bg-slate-900 text-white rounded-2xl shadow-2xl px-5 py-3.5 flex items-center justify-between gap-4">
          <div className="text-sm">
            <span className="font-bold text-emerald-400">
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
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold transition"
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

