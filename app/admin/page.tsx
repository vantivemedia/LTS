// ============================================================
// 管理者ダッシュボード (app/admin/page.tsx)
// 予約一覧の確認・管理（パスワード保護）
// ============================================================

"use client";

import { useState, useEffect, useMemo } from "react";
import { supabase, type Booking, type BookingStatus, type ClassSchedule } from "@/lib/supabase";
import { formatTime } from "@/lib/time";
import {
  Search,
  Filter,
  RefreshCw,
  Calendar,
  Mail,
  Phone,
  MessageSquare,
  Lock,
  ArrowRight,
  CheckCircle,
  XCircle,
  Clock,
  Users,
  TrendingUp,
  Plus,
  Trash2,
  Eye,
  MousePointerClick,
  Send,
  GraduationCap,
  Gift,
  DollarSign,
} from "lucide-react";

// ── 管理者パスワード (MVP用) ──────────────────────────────────
// 本番では Supabase Auth を使ってください
const ADMIN_PASSWORD = "lts2026";

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState(false);

  if (!authenticated) {
    return <LoginScreen onSuccess={() => setAuthenticated(true)} />;
  }

  return <Dashboard />;
}

// ── ログイン画面 ──────────────────────────────────────────────

function LoginScreen({ onSuccess }: { onSuccess: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      onSuccess();
    } else {
      setError(true);
      setTimeout(() => setError(false), 2000);
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center px-5">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div
            className="w-16 h-16 rounded-2xl bg-[#F97316]/10
                        flex items-center justify-center mx-auto mb-4"
          >
            <Lock className="w-7 h-7 text-[#F97316]" />
          </div>
          <h1 className="text-2xl font-extrabold mb-2">Admin Dashboard</h1>
          <p className="text-white/40 text-sm">
            Enter the admin password to continue
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full bg-[#111] border border-white/8 text-white
                       placeholder-white/20 rounded-xl px-4 py-3.5 text-base
                       focus:outline-none focus:border-[#F97316]/40
                       focus:shadow-[0_0_0_3px_rgba(249,115,22,0.1)] transition-all"
          />
          {error && (
            <p className="text-red-400 text-sm text-center">
              Wrong password. Try again.
            </p>
          )}
          <button
            type="submit"
            className="w-full btn-accent font-bold py-3.5 rounded-xl
                       flex items-center justify-center gap-2"
          >
            Sign In
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

// ── ダッシュボード ────────────────────────────────────────────

function Dashboard() {
  const [activeTab, setActiveTab] = useState<"bookings" | "passes" | "camp" | "college" | "schedule" | "analytics" | "revenue">("bookings");

  return (
    <div className="min-h-screen bg-[#0a0a0a] pt-24 pb-16">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">

        {/* Header & Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold mb-1">
              Admin Dashboard
            </h1>
            <p className="text-white/40 text-sm">
              Manage your bookings, passes, college inquiries and schedule
            </p>
          </div>

          <div className="flex bg-[#111] p-1 rounded-xl border border-white/10 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveTab("bookings")}
              className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${activeTab === "bookings" ? "bg-[#F97316] text-white shadow-lg" : "text-white/50 hover:text-white"
                }`}
            >
              Bookings
            </button>
            <button
              onClick={() => setActiveTab("passes")}
              className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${activeTab === "passes" ? "bg-[#F97316] text-white shadow-lg" : "text-white/50 hover:text-white"
                }`}
            >
              Pass Holders
            </button>
            <button
              onClick={() => setActiveTab("camp")}
              className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${activeTab === "camp" ? "bg-[#F97316] text-white shadow-lg" : "text-white/50 hover:text-white"
                }`}
            >
              Camp
            </button>
            <button
              onClick={() => setActiveTab("college")}
              className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${activeTab === "college" ? "bg-[#F97316] text-white shadow-lg" : "text-white/50 hover:text-white"
                }`}
            >
              College
            </button>
            <button
              onClick={() => setActiveTab("schedule")}
              className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${activeTab === "schedule" ? "bg-[#F97316] text-white shadow-lg" : "text-white/50 hover:text-white"
                }`}
            >
              Schedule
            </button>
            <button
              onClick={() => setActiveTab("analytics")}
              className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${activeTab === "analytics" ? "bg-[#F97316] text-white shadow-lg" : "text-white/50 hover:text-white"
                }`}
            >
              Analytics
            </button>
            <button
              onClick={() => setActiveTab("revenue")}
              className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${activeTab === "revenue" ? "bg-[#F97316] text-white shadow-lg" : "text-white/50 hover:text-white"
                }`}
            >
              Revenue
            </button>
          </div>
        </div>

        {activeTab === "bookings" && <BookingsTab type="sessions" />}
        {activeTab === "passes" && <PassHoldersTab />}
        {activeTab === "camp" && <CampTab />}
        {activeTab === "college" && <BookingsTab type="college" />}
        {activeTab === "schedule" && <ScheduleTab />}
        {activeTab === "analytics" && <AnalyticsTab />}
        {activeTab === "revenue" && <RevenueTab />}
      </div>
    </div>
  );
}

// ── Revenue Tab ──────────────────────────────────────────────────

const DEV_EMAIL = "tomokanakura@gmail.com";

// Per-session drop-in price, by booking.program.
const BOOKING_PRICES: Record<string, number> = { "micro-academy": 70, "pro": 85, "fall-academy": 55, "phase-2": 55, "winter-sessions": 65 };

// Per-pass price, keyed "program|pass_type".
const PASS_PRICES: Record<string, number> = {
  "academy|pass-5": 299.99,
  "academy|pass-10": 449,
  "pro|pass-5": 399.99,
  "fall-academy|pass-5": 249,
  "fall-academy|pass-10": 449,
  "fall-academy|pass-13": 499,
  "phase-2|pass-5": 249.99,
  "phase-2|pass-10": 449.99,
  "phase-2|pass-15": 549.99,
};

const PASS_TYPE_LABELS: Record<string, string> = {
  "pass-5": "5-Session Package",
  "pass-10": "10-Session Package",
  "pass-13": "Full Phase 1 Package",
  "pass-15": "Full Access Package",
};

type RevenueLine = { label: string; count: number; amount: number };
type RevenueCategory = { label: string; total: number; lines: RevenueLine[] };
type MonthRevenue = { key: string; label: string; total: number; categories: RevenueCategory[] };

function addLine(lines: RevenueLine[], label: string, amount: number) {
  const existing = lines.find(l => l.label === label);
  if (existing) { existing.count++; existing.amount += amount; }
  else lines.push({ label, count: 1, amount });
}

function RevenueTab() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [passes, setPasses] = useState<any[]>([]);
  const [camps, setCamps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);

  async function fetchAll() {
    setLoading(true);
    setFetchError(null);
    try {
      const [b, p, c] = await Promise.all([
        supabase.from("bookings").select("*"),
        supabase.from("pass_holders").select("*"),
        supabase.from("camp_registrations").select("*"),
      ]);
      if (b.error) throw b.error;
      if (p.error) throw p.error;
      if (c.error) throw c.error;
      setBookings(b.data || []);
      setPasses(p.data || []);
      setCamps(c.data || []);
    } catch (err: any) {
      setFetchError(err.message || "Failed to fetch revenue data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchAll(); }, []);

  const months = useMemo<MonthRevenue[]>(() => {
    const byMonth = new Map<string, MonthRevenue>();

    function getMonth(key: string): MonthRevenue {
      let m = byMonth.get(key);
      if (!m) {
        const label = new Date(key + "-01T00:00:00").toLocaleDateString("en-US", { month: "long", year: "numeric" });
        m = {
          key, label, total: 0,
          categories: [
            { label: "Fall Academy", total: 0, lines: [] },
            { label: "Phase 2", total: 0, lines: [] },
            { label: "PRO", total: 0, lines: [] },
            { label: "Micro Academy", total: 0, lines: [] },
            { label: "Camp", total: 0, lines: [] },
            { label: "Winter Sessions", total: 0, lines: [] },
          ],
        };
        byMonth.set(key, m);
      }
      return m;
    }

    const catIndex: Record<string, number> = { "fall-academy": 0, "phase-2": 1, "pro": 2, "academy": 3, "winter-sessions": 5 };

    for (const b of bookings) {
      if ((b.message || "").startsWith("PASS USAGE") || b.status === "cancelled") continue;
      if ((b.email || "").toLowerCase().includes(DEV_EMAIL)) continue;
      const price = b.program === "pro" ? proBookingPrice(b.message) : BOOKING_PRICES[b.program];
      if (price == null || !b.created_at) continue;
      const key = b.created_at.slice(0, 7);
      const m = getMonth(key);
      const idx = catIndex[b.program];
      if (idx == null) continue;
      m.categories[idx].total += price;
      m.total += price;
      addLine(m.categories[idx].lines, "Drop-In", price);
    }

    for (const p of passes) {
      if (p.status === "cancelled") continue;
      if ((p.email || "").toLowerCase().includes(DEV_EMAIL)) continue;
      const price = PASS_PRICES[`${p.program}|${p.pass_type}`];
      if (price == null || !p.created_at) continue;
      const key = p.created_at.slice(0, 7);
      const m = getMonth(key);
      const idx = catIndex[p.program];
      if (idx == null) continue;
      m.categories[idx].total += price;
      m.total += price;
      addLine(m.categories[idx].lines, PASS_TYPE_LABELS[p.pass_type] || p.pass_type, price);
    }

    for (const c of camps) {
      if (c.status === "cancelled") continue;
      if ((c.parent_email || "").toLowerCase().includes(DEV_EMAIL)) continue;
      const amount = parseFloat(String(c.amount).replace(/[^0-9.]/g, ""));
      if (!amount || !c.created_at) continue;
      const key = c.created_at.slice(0, 7);
      const m = getMonth(key);
      m.categories[4].total += amount;
      m.total += amount;
      addLine(m.categories[4].lines, CAMP_LABELS[c.camp_id] || c.camp_name || c.camp_id || "Other", amount);
    }

    return Array.from(byMonth.values()).sort((a, b) => b.key.localeCompare(a.key));
  }, [bookings, passes, camps]);

  const current = selectedMonth
    ? months.find(m => m.key === selectedMonth) || null
    : months[0] || null;

  if (loading) {
    return <div className="text-center py-20 text-white/30">Loading…</div>;
  }

  return (
    <div>
      {fetchError && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-4 rounded-xl mb-4 flex justify-between items-center">
          <span>{fetchError}</span>
          <button onClick={fetchAll} className="text-xs underline opacity-70 hover:opacity-100">Retry</button>
        </div>
      )}

      {months.length === 0 ? (
        <div className="text-center py-20 text-white/20 border border-dashed border-white/10 rounded-2xl">
          <p className="font-bold uppercase tracking-widest text-sm">No revenue yet</p>
        </div>
      ) : (
        <>
          {/* Month selector */}
          <div className="flex flex-wrap gap-2 mb-6">
            {months.map(m => (
              <button
                key={m.key}
                onClick={() => setSelectedMonth(m.key)}
                className={`text-xs font-bold px-3.5 py-2 rounded-xl border transition-all ${
                  (current?.key === m.key)
                    ? "bg-white text-black border-white"
                    : "bg-[#111] text-white/50 border-white/10 hover:border-white/25"
                }`}
              >
                {m.label} <span className="opacity-50">(${m.total.toFixed(0)})</span>
              </button>
            ))}
          </div>

          {current && (
            <>
              {/* Grand total */}
              <div className="bg-[#111] border border-white/5 rounded-2xl p-6 mb-6 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#F97316]/15 flex items-center justify-center shrink-0">
                  <DollarSign className="w-6 h-6 text-[#F97316]" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest">{current.label} Total</p>
                  <p className="text-3xl font-black">${current.total.toFixed(2)}</p>
                </div>
              </div>

              {/* Category breakdown */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {current.categories.map(cat => (
                  <div key={cat.label} className="bg-[#111] border border-white/5 rounded-2xl p-5">
                    <div className="flex items-center justify-between mb-3">
                      <p className="font-black uppercase text-sm">{cat.label}</p>
                      <p className="font-black text-lg">${cat.total.toFixed(2)}</p>
                    </div>
                    {cat.lines.length === 0 ? (
                      <p className="text-xs text-white/20 uppercase tracking-widest font-bold">No activity</p>
                    ) : (
                      <div className="space-y-1.5">
                        {cat.lines
                          .sort((a, b) => b.amount - a.amount)
                          .map(line => (
                            <div key={line.label} className="flex items-center justify-between text-xs">
                              <span className="text-white/50">{line.label} <span className="text-white/25">× {line.count}</span></span>
                              <span className="text-white/70 font-bold">${line.amount.toFixed(2)}</span>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

// ── Bookings Tab ──────────────────────────────────────────────

function BookingsTab({ type }: { type: "sessions" | "passes" | "college" }) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<BookingStatus | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  // データ取得
  async function fetchBookings() {
    setRefreshing(true);
    setFetchError(null);
    const { data, error } = await supabase
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false });

    if (data) {
      // タブの種類に応じてフィルタリング
      const filteredData = data.filter(b => {
        if (type === "college") return b.program === "college";
        // sessions タブの場合は、カレッジ以外の全ての予約（パス購入・パス利用を含む）を表示
        return b.program !== "college";
      });
      setBookings(filteredData as Booking[]);
    }
    if (error) setFetchError(error.message || "Failed to load bookings.");
    setLoading(false);
    setRefreshing(false);
  }

  useEffect(() => {
    fetchBookings();
  }, [type]); // タブ切り替え時に再取得

  // プログラム更新（移動）
  async function updateProgram(id: string, newProgram: any) {
    const { error } = await supabase
      .from("bookings")
      .update({ program: newProgram })
      .eq("id", id);
    
    if (!error) {
      // 別のプログラムに移動したため、現在のリストからは消す（または再取得）
      fetchBookings();
    }
  }

  // フィルター
  const filtered = useMemo(() => {
    return bookings.filter((b) => {
      const matchStatus =
        statusFilter === "all" || b.status === statusFilter;
      const matchSearch =
        !searchQuery ||
        b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.program.toLowerCase().includes(searchQuery.toLowerCase());
      return matchStatus && matchSearch;
    });
  }, [bookings, statusFilter, searchQuery]);

  // ステータスごとのカウント
  const counts = useMemo(() => {
    const c = { total: bookings.length, pending: 0, confirmed: 0, cancelled: 0 };
    bookings.forEach((b) => {
      if (b.status === "pending") c.pending++;
      if (b.status === "confirmed") c.confirmed++;
      if (b.status === "cancelled") c.cancelled++;
    });
    return c;
  }, [bookings]);

  // ステータス更新
  async function updateStatus(id: string, newStatus: BookingStatus) {
    const { error } = await supabase
      .from("bookings")
      .update({ status: newStatus })
      .eq("id", id);

    if (error) {
      console.error("Update error:", error);
      return;
    }

    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status: newStatus } : b))
    );
  }

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <span className="w-8 h-8 border-2 border-[#F97316]/30 border-t-[#F97316] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <StatCard
          icon={Users}
          label="Total"
          value={counts.total}
          color="text-white"
          bg="bg-white/5"
        />
        <StatCard
          icon={Clock}
          label="Pending"
          value={counts.pending}
          color="text-yellow-400"
          bg="bg-yellow-400/5"
        />
        <StatCard
          icon={CheckCircle}
          label="Confirmed"
          value={counts.confirmed}
          color="text-green-400"
          bg="bg-green-400/5"
        />
        <StatCard
          icon={XCircle}
          label="Cancelled"
          value={counts.cancelled}
          color="text-red-400"
          bg="bg-red-400/5"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
          <input
            type="text"
            placeholder="Search by name, email, or program..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#111] border border-white/8 text-white
                         placeholder-white/20 rounded-xl pl-10 pr-4 py-2.5 text-sm
                         focus:outline-none focus:border-[#F97316]/40 transition-all"
          />
        </div>

        {/* Status filter buttons */}
        <div className="flex gap-2">
          {(["all", "pending", "confirmed", "cancelled"] as const).map(
            (status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`text-xs font-semibold px-3 py-2 rounded-lg capitalize
                             transition-all ${statusFilter === status
                    ? "bg-[#F97316]/10 text-[#F97316] border border-[#F97316]/20"
                    : "text-white/30 hover:text-white/50 border border-white/5"
                  }`}
              >
                {status}
              </button>
            )
          )}
        </div>
      </div>

      {/* Fetch Error */}
      {fetchError && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-bold px-5 py-4 rounded-2xl flex items-center justify-between">
          <span>{fetchError}</span>
          <button onClick={fetchBookings} className="text-xs underline opacity-70 hover:opacity-100">Retry</button>
        </div>
      )}

      {/* Booking List */}
      {!fetchError && filtered.length === 0 ? (
        <div className="text-center py-20">
          <Filter className="w-8 h-8 text-white/10 mx-auto mb-3" />
          <p className="text-white/30">No bookings found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              onUpdateStatus={updateStatus}
              onUpdateProgram={updateProgram}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Schedule Tab ──────────────────────────────────────────────

function ScheduleTab() {
  const [classes, setClasses] = useState<ClassSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  // Form states
  const [title, setTitle] = useState("LTS Futures (Youth)");
  const [program, setProgram] = useState("futures");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("18:00");
  const [endTime, setEndTime] = useState("19:30");
  const [coach, setCoach] = useState("Paolo");
  const [capacity, setCapacity] = useState("15");

  async function fetchClasses() {
    setLoading(true);
    const { data, error } = await supabase
      .from("classes")
      .select("*")
      .order("class_date", { ascending: true })
      .order("start_time", { ascending: true });

    if (data) setClasses(data as ClassSchedule[]);
    if (error) console.error("Fetch classes error:", error);
    setLoading(false);
  }

  useEffect(() => {
    fetchClasses();
  }, []);

  async function handleAddClass(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/classes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        password: ADMIN_PASSWORD,
        title,
        program,
        class_date: date,
        start_time: startTime,
        end_time: endTime,
        coach,
        capacity,
      }),
    });

    if (res.ok) {
      setShowForm(false);
      fetchClasses();
    } else {
      alert("Failed to add class");
    }
  }

  async function handleDeleteClass(id: string) {
    if (!confirm("Are you sure you want to delete this class?")) return;

    const res = await fetch(`/api/admin/classes?id=${id}&password=${ADMIN_PASSWORD}`, {
      method: "DELETE",
    });

    if (res.ok) {
      fetchClasses();
    } else {
      alert("Failed to delete class");
    }
  }

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <span className="w-8 h-8 border-2 border-[#F97316]/30 border-t-[#F97316] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">Upcoming Classes</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-[#F97316] text-white px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-2 hover:bg-[#EA580C] transition-all"
        >
          {showForm ? <XCircle className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? "Cancel" : "Add Class"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleAddClass} className="bg-[#111] border border-white/10 rounded-2xl p-6 mb-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-[10px] font-bold text-white/30 uppercase tracking-widest mb-2 block">Class Title</label>
            <input required value={title} onChange={e => setTitle(e.target.value)} className="w-full bg-black border border-white/5 rounded-xl px-4 py-3 text-white outline-none focus:border-[#F97316]/50 transition-all" />
          </div>
          <div>
            <label className="text-[10px] font-bold text-white/30 uppercase tracking-widest mb-2 block">Program</label>
            <select
              value={program}
              onChange={e => {
                setProgram(e.target.value);
                if (e.target.value === "pro") setCapacity("2");
              }}
              className="w-full bg-black border border-white/5 rounded-xl px-4 py-3 text-white outline-none focus:border-[#F97316]/50 transition-all"
            >
              <option value="micro-academy">Micro Academy</option>
              <option value="college">LTS College</option>
              <option value="pro">LTS PRO</option>
              <option value="fall-academy">Fall Academy</option>
              <option value="phase-2">Phase 2</option>
              <option value="winter-sessions">Winter Sessions (Gr 11 &amp; 12)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-white/50 uppercase tracking-widest mb-2">Date (YYYY-MM-DD)</label>
            <input required type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full bg-[#1a1a1a] border border-white/10 rounded-xl px-4 py-3 text-white focus:border-[#F97316]/50 focus:outline-none" />
          </div>
          <div>
            <label className="block text-xs font-bold text-white/50 uppercase tracking-widest mb-2">Start Time</label>
            <input required type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-full bg-[#1a1a1a] border border-white/10 rounded-xl px-4 py-3 text-white focus:border-[#F97316]/50 focus:outline-none" />
          </div>
          <div>
            <label className="block text-xs font-bold text-white/50 uppercase tracking-widest mb-2">End Time</label>
            <input required type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="w-full bg-[#1a1a1a] border border-white/10 rounded-xl px-4 py-3 text-white focus:border-[#F97316]/50 focus:outline-none" />
          </div>
          <div>
            <label className="block text-xs font-bold text-white/50 uppercase tracking-widest mb-2">Coach</label>
            <input required type="text" value={coach} onChange={(e) => setCoach(e.target.value)} className="w-full bg-[#1a1a1a] border border-white/10 rounded-xl px-4 py-3 text-white focus:border-[#F97316]/50 focus:outline-none" />
          </div>
          <div>
            <label className="block text-xs font-bold text-white/50 uppercase tracking-widest mb-2">Capacity</label>
            <input
              required
              type="number"
              value={program === "pro" ? "2" : capacity}
              onChange={(e) => setCapacity(e.target.value)}
              disabled={program === "pro"}
              className="w-full bg-[#1a1a1a] border border-white/10 rounded-xl px-4 py-3 text-white focus:border-[#F97316]/50 focus:outline-none disabled:opacity-50"
            />
            {program === "pro" && (
              <p className="text-[10px] text-white/30 mt-1.5">LTS PRO: enter your full availability window (e.g. 4:00 to 6:00 PM). Families book a private (60 min, up to 2 athletes) or semi-private (90 min, up to 6) session inside it.</p>
            )}
          </div>
          <div className="sm:col-span-2 pt-2">
            <button type="submit" className="w-full bg-white text-black font-bold py-3.5 rounded-xl hover:bg-[#F97316] hover:text-white transition-all">
              Save Class Schedule
            </button>
          </div>
        </form>
      )}

      {classes.length === 0 ? (
        <div className="text-center py-20 bg-[#111] rounded-2xl border border-white/5">
          <Calendar className="w-8 h-8 text-white/10 mx-auto mb-3" />
          <p className="text-white/30">No upcoming classes scheduled.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {classes.map((c) => (
            <div key={c.id} className="bg-[#111] border border-white/10 rounded-2xl p-5 relative group">
              <button
                onClick={() => handleDeleteClass(c.id)}
                className="absolute top-4 right-4 text-white/20 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              <div className="text-xs font-bold text-[#F97316] tracking-widest uppercase mb-1">
                {c.class_date}
              </div>
              <h3 className="font-bold text-lg mb-2 truncate pr-6">{c.title}</h3>

              <div className="flex flex-col gap-1.5 mt-4">
                <DetailRow icon={Clock} label="Time" value={`${formatTime(c.start_time)} - ${formatTime(c.end_time)}`} />
                <DetailRow icon={Users} label="Coach" value={c.coach || "TBA"} />
                <DetailRow icon={TrendingUp} label="Spots" value={`${c.capacity - c.booked_count} available`} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Stats Card ───────────────────────────────────────────────

function StatCard({
  icon: Icon,
  label,
  value,
  color,
  bg,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
  color: string;
  bg: string;
}) {
  return (
    <div className="bg-[#111] border border-white/7 rounded-2xl p-5">
      <div className="flex items-center gap-3 mb-3">
        <div
          className={`w-8 h-8 rounded-lg ${bg} flex items-center justify-center`}
        >
          <Icon className={`w-4 h-4 ${color}`} />
        </div>
        <span className="text-xs font-semibold uppercase tracking-widest text-white/30">
          {label}
        </span>
      </div>
      <p className={`text-3xl font-extrabold ${color}`}>{value}</p>
    </div>
  );
}

// ── Booking Card ─────────────────────────────────────────────

function BookingCard({
  booking,
  onUpdateStatus,
  onUpdateProgram,
}: {
  booking: Booking;
  onUpdateStatus: (id: string, status: BookingStatus) => void;
  onUpdateProgram: (id: string, program: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  const date = new Date(booking.created_at);
  const dateStr = date.toLocaleDateString("en-CA", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const timeStr = date.toLocaleTimeString("en-CA", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div
      className="bg-[#111] border border-white/7 rounded-2xl overflow-hidden
                 hover:border-white/12 transition-all"
    >
      {/* Main Row */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex flex-col sm:flex-row sm:items-center
                   gap-3 sm:gap-6 p-5 text-left"
      >
        {/* Status Badge */}
        <StatusBadge status={booking.status} />

        {/* Name & Program */}
        <div className="flex-1 min-w-0">
          <p className="font-bold text-base truncate">{booking.name}</p>
          <p className="text-xs text-white/30 capitalize mt-0.5">
            {booking.program === "trial" ? "Free Trial" :
             booking.program === "pass-5" ? "5-Session Pass" :
             booking.program === "pass-10" ? "10-Session Pass" :
             booking.program === "pass-13" ? "Full Phase 1 Pass" :
             booking.program === "pass-15" ? "Full Access Pass" :
             booking.program === "fall-academy" ? "Fall Academy" :
             booking.program === "phase-2" ? "Phase 2" :
             booking.program === "winter-sessions" ? "Winter Sessions (Gr 11 & 12)" :
             `LTS ${booking.program}`}
          </p>
        </div>

        {/* Date */}
        <div className="text-right">
          <p className="text-xs text-white/40">{dateStr}</p>
          <p className="text-xs text-white/20">{timeStr}</p>
        </div>

        {/* Expand arrow */}
        <ArrowRight
          className={`w-4 h-4 text-white/20 transition-transform shrink-0
                      ${expanded ? "rotate-90" : ""}`}
        />
      </button>

      {/* Expanded Details */}
      {expanded && (
        <div className="border-t border-white/5 px-5 py-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <DetailRow icon={Mail} label="Email" value={booking.email} />
            <DetailRow
              icon={Phone}
              label="Parent Phone"
              value={booking.phone || "—"}
            />
            <DetailRow icon={Users} label="Parent" value={booking.parent_name || "—"} />
            <DetailRow icon={GraduationCap} label="School" value={booking.school || "—"} />
            <DetailRow icon={GraduationCap} label="Grade" value={booking.grade || "—"} />
            <DetailRow
              icon={Calendar}
              label="Date / Session"
              value={(booking.program === "pass-5" || booking.program === "pass-10") ? "🎫 PASS PURCHASE" : (booking.preferred_date || "—")}
            />
            <DetailRow
              icon={Clock}
              label="Time / Slot"
              value={(booking.program === "pass-5" || booking.program === "pass-10") ? "N/A (Bulk Pass)" : (booking.preferred_time || "—")}
            />
          </div>

          {booking.message && (
            <div className="bg-white/3 border border-white/5 rounded-xl p-3 mb-4">
              <div className="flex items-center gap-2 text-xs text-white/30 mb-1">
                <MessageSquare className="w-3 h-3" />
                Message
              </div>
              <p className="text-sm text-white/50">{booking.message}</p>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex flex-wrap gap-2">
            {booking.status !== "confirmed" && (
              <button
                onClick={() => onUpdateStatus(booking.id, "confirmed")}
                className="text-xs font-semibold px-4 py-2 rounded-lg
                           bg-green-500/10 text-green-400 border border-green-500/20
                           hover:bg-green-500/20 transition-all"
              >
                ✓ Confirm
              </button>
            )}
            {booking.status !== "pending" && booking.status !== "cancelled" && (
              <button
                onClick={() => onUpdateStatus(booking.id, "pending")}
                className="text-xs font-semibold px-4 py-2 rounded-lg
                           bg-yellow-500/10 text-yellow-400 border border-yellow-500/20
                           hover:bg-yellow-500/20 transition-all"
              >
                ⏳ Set Pending
              </button>
            )}
            {booking.status !== "cancelled" && (
              <button
                onClick={() => onUpdateStatus(booking.id, "cancelled")}
                className="text-xs font-semibold px-4 py-2 rounded-lg
                           bg-red-500/10 text-red-400 border border-red-500/20
                           hover:bg-red-500/20 transition-all"
              >
                ✕ Cancel
              </button>
            )}
            <a
              href={`mailto:${booking.email}`}
              className="text-xs font-semibold px-4 py-2 rounded-lg
                         bg-white/5 text-white/40 border border-white/10
                         hover:bg-white/10 hover:text-white transition-all"
            >
              ✉ Email
            </a>
            <div className="flex-1" />
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-white/20 uppercase tracking-widest mr-2">Move to:</span>
              {(["futures", "high", "college"] as const).map(prog => (
                booking.program !== prog && (
                  <button
                    key={prog}
                    onClick={() => onUpdateProgram(booking.id, prog)}
                    className="text-[10px] font-bold px-3 py-1.5 rounded-lg
                               bg-white/5 text-white/40 border border-white/5
                               hover:bg-white/10 hover:text-white transition-all capitalize"
                  >
                    {prog}
                  </button>
                )
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Helper Components ────────────────────────────────────────

function StatusBadge({ status }: { status: BookingStatus }) {
  const config = {
    pending: { class: "badge-pending", text: "Pending" },
    confirmed: { class: "badge-confirmed", text: "Confirmed" },
    cancelled: { class: "badge-cancelled", text: "Cancelled" },
  };
  const c = config[status];
  return (
    <span
      className={`${c.class} text-xs font-bold px-3 py-1 rounded-full
                  inline-flex items-center`}
    >
      {c.text}
    </span>
  );
}

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="w-3.5 h-3.5 text-white/20 shrink-0" />
      <span className="text-xs text-white/25">{label}:</span>
      <span className="text-sm text-white/60 truncate">{value}</span>
    </div>
  );
}

// ── Camp Tab ──────────────────────────────────────────────────────

const PACKAGE_LABELS: Record<string, string> = {
  "weekend-1": "Weekend 1 (Jul 11+12)",
  "weekend-2": "Weekend 2 (Jul 18+19)",
  "both": "Both Weekends",
  "dropin": "Drop-in",
  "pop-up-camp": "Free Pop-Up Camp",
  "pop-up-camp-sept30": "Pop-Up Camp (Sept 30)",
  "mental-reset": "Mental Reset",
  "mental-reset-academy": "Mental Reset + Academy",
  "surrey-all-3": "Surrey: All 3 Sessions",
  "surrey-dropin": "Surrey: Drop-In",
  "competitive-edge": "Competitive Edge Workshop",
  "winter-single-day": "Winter Camp: Single Day",
  "winter-three-day": "Winter Camp: Three-Day",
  "winter-all-access": "Winter Camp: All-Access",
  "winter-open-training": "11/12 Open Training",
};

// Friendly label per camp_id, used to split the flat registrations list into
// per-event groups — camp_name has been inconsistent across events, so camp_id
// (set server-side at registration time) is the reliable grouping key.
// LTS PRO: private 60 min $85, semi-private 60 min $65, semi-private 90 min $85. The booking message
// records which one was booked ("LTS PRO · semi-private · 60 min · $65"); request-form rows quote the price
// in their "Session length" line; anything older falls back to the original $85.
function proBookingPrice(message?: string | null): number {
  const m = message || "";
  const quoted = /Session length:[^\n]*\(\$(\d+)\)/.exec(m);
  if (quoted) return Number(quoted[1]);
  // The price actually charged, written by /api/pro-book (this is $0 for a 100%-off code)
  const charged = /LTS PRO · (?:private|semi-private) · \d+ min · \$(\d+(?:\.\d+)?)/.exec(m);
  if (charged) return Number(charged[1]);
  const t = /LTS PRO · (private|semi-private) · (\d+) min/.exec(m);
  if (t) return t[1] === "private" ? 85 : t[2] === "90" ? 85 : 65;
  return BOOKING_PRICES["pro"] ?? 85;
}

const CAMP_LABELS: Record<string, string> = {
  "blueprint-2026-july": "Blueprint Series (Jul)",
  "blueprint-workshop-aug12": "Blueprint Workshop (Aug 12)",
  "blueprint-workshop-aug27": "Blueprint Workshop (Aug 27)",
  "pop-up-camp-sept7": "Free Pop-Up Camp (Sept 7)",
  "pop-up-camp-sept30": "Pop-Up Camp (Sept 30)",
  "next-rep-mental-reset-oct23": "Mental Reset Workshop (Oct 23)",
  "transition-hs-surrey-nov": "Transition to HS: Surrey (Nov)",
  "next-rep-competitive-edge-nov11": "Competitive Edge Workshop (Nov 11)",
  "winter-performance-camp-2026": "Winter Performance Camps (Dec 21–30)",
};

const SESSION_LABELS: Record<string, string> = {
  jul11: "Jul 11 BUILD",
  jul12: "Jul 12 PERFORM",
  jul18: "Jul 18 BUILD",
  jul19: "Jul 19 PERFORM",
  "session-1": "Sept 7 · 12:30–1:45 PM",
  "session-2": "Sept 7 · 2:00–3:15 PM",
};

function CampRegistrationRow({ r }: { r: any }) {
  const pkgLabel = PACKAGE_LABELS[r.package_type] || r.package_type || "—";
  const sessionLabel = r.dropin_session ? SESSION_LABELS[r.dropin_session] || r.dropin_session : null;
  const date = r.created_at ? new Date(r.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";
  return (
    <div className="bg-[#111] border border-white/5 rounded-2xl p-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-1 flex-wrap">
            <span className="font-black text-white">{r.athlete_name}</span>
            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-white/10 text-white/60">
              {pkgLabel}
              {sessionLabel ? ` · ${sessionLabel}` : ""}
            </span>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/40">
            <span className="flex items-center gap-1"><Users className="w-3 h-3" /> Parent: {r.parent_name || "—"}</span>
            <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> {r.parent_email || "—"}</span>
            {r.parent_phone && (
              <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {r.parent_phone}</span>
            )}
            <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {date}</span>
          </div>
          {(r.school || r.age || r.grade) && (
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/40 mt-1">
              <span className="flex items-center gap-1"><GraduationCap className="w-3 h-3" /> {[r.school, r.age && `Age ${r.age}`, r.grade].filter(Boolean).join(" · ")}</span>
            </div>
          )}
          {r.referred_by && (
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/40 mt-1">
              <span className="flex items-center gap-1"><Gift className="w-3 h-3" /> {/* Winter camp saves its discount code here as "Code XXXX" */}
                {r.referred_by.startsWith("Code ") ? `Discount code: ${r.referred_by.slice(5)}` : `Referred by: ${r.referred_by}`}</span>
            </div>
          )}
        </div>
        <div className="text-right shrink-0">
          <p className="text-xl font-black text-white">{r.amount || "—"}</p>
          <p className={`text-[10px] uppercase font-bold mt-0.5 ${
            r.status === "paid" || r.status === "confirmed" ? "text-green-400" :
            r.status === "cancelled" ? "text-red-400" :
            "text-yellow-400"
          }`}>
            {r.status || "pending"}
          </p>
        </div>
      </div>
    </div>
  );
}

function CampTab() {
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [campFilter, setCampFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"date" | "camp">("date");

  async function fetchRegistrations() {
    setLoading(true);
    setFetchError(null);
    try {
      const { data, error } = await supabase
        .from("camp_registrations")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      setRegistrations(data || []);
    } catch (err: any) {
      setFetchError(err.message || "Failed to fetch camp registrations");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchRegistrations(); }, []);

  // One group per distinct camp_id, newest activity first — this is how
  // different camp events (workshops, pop-up camps, etc.) get separated.
  // Every camp in CAMP_LABELS shows up here even with zero registrations yet
  // (e.g. a page that just went live), so it's visible on the dashboard right away.
  const campGroups = useMemo(() => {
    const map = new Map<string, { id: string; label: string; count: number; latest: string }>();
    for (const r of registrations) {
      const id = r.camp_id || "unknown";
      const label = CAMP_LABELS[id] || r.camp_name || id;
      const existing = map.get(id);
      if (existing) {
        existing.count++;
        if (r.created_at > existing.latest) existing.latest = r.created_at;
      } else {
        map.set(id, { id, label, count: 1, latest: r.created_at || "" });
      }
    }
    // Known camps with zero registrations yet still show up (as an empty
    // pill) so a newly-launched page is visible on the dashboard right away.
    const now = new Date().toISOString();
    for (const [id, label] of Object.entries(CAMP_LABELS)) {
      if (!map.has(id)) map.set(id, { id, label, count: 0, latest: now });
    }
    return Array.from(map.values()).sort((a, b) => b.latest.localeCompare(a.latest));
  }, [registrations]);

  const inSelectedCamp = campFilter === "all"
    ? registrations
    : registrations.filter(r => (r.camp_id || "unknown") === campFilter);

  const filtered = inSelectedCamp.filter(r =>
    !search ||
    r.athlete_name?.toLowerCase().includes(search.toLowerCase()) ||
    r.parent_name?.toLowerCase().includes(search.toLowerCase()) ||
    r.parent_email?.toLowerCase().includes(search.toLowerCase())
  );

  const stats = {
    total: inSelectedCamp.length,
    paid: inSelectedCamp.filter(r => r.status === "paid" || r.status === "confirmed").length,
    pending: inSelectedCamp.filter(r => r.status === "pending_payment" || !r.status).length,
    cancelled: inSelectedCamp.filter(r => r.status === "cancelled").length,
  };

  // When sorting "By Camp", bucket the currently-filtered rows under each camp
  // (in the same newest-activity-first order as the filter pills) instead of
  // one flat chronological list.
  const groupedByCamp = useMemo(() => {
    if (sortBy !== "camp") return null;
    const buckets = new Map<string, any[]>();
    for (const r of filtered) {
      const id = r.camp_id || "unknown";
      if (!buckets.has(id)) buckets.set(id, []);
      buckets.get(id)!.push(r);
    }
    return campGroups
      .filter(g => buckets.has(g.id))
      .map(g => ({ ...g, rows: buckets.get(g.id)! }));
  }, [sortBy, filtered, campGroups]);

  return (
    <div>
      {/* Camp type filter */}
      <div className="flex flex-wrap gap-2 mb-4">
        <button
          onClick={() => setCampFilter("all")}
          className={`text-xs font-bold px-3.5 py-2 rounded-xl border transition-all ${
            campFilter === "all"
              ? "bg-white text-black border-white"
              : "bg-[#111] text-white/50 border-white/10 hover:border-white/25"
          }`}
        >
          All <span className="opacity-50">({registrations.length})</span>
        </button>
        {campGroups.map(g => (
          <button
            key={g.id}
            onClick={() => setCampFilter(g.id)}
            className={`text-xs font-bold px-3.5 py-2 rounded-xl border transition-all ${
              campFilter === g.id
                ? "bg-white text-black border-white"
                : "bg-[#111] text-white/50 border-white/10 hover:border-white/25"
            }`}
          >
            {g.label} <span className="opacity-50">({g.count})</span>
          </button>
        ))}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: "Total", value: stats.total },
          { label: "Paid / Confirmed", value: stats.paid },
          { label: "Pending Payment", value: stats.pending },
          { label: "Cancelled", value: stats.cancelled },
        ].map(s => (
          <div key={s.label} className="bg-[#111] border border-white/5 rounded-xl p-4 text-center">
            <p className="text-2xl font-black">{s.value}</p>
            <p className="text-[10px] text-white/40 uppercase tracking-widest mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
          <input
            type="text"
            placeholder="Search athlete, parent, or email..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-[#111] border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white outline-none focus:border-white/30"
          />
        </div>
        <div className="flex items-center bg-[#111] border border-white/10 rounded-xl p-1 shrink-0">
          <button
            onClick={() => setSortBy("date")}
            className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${
              sortBy === "date" ? "bg-white text-black" : "text-white/40 hover:text-white"
            }`}
          >
            Newest
          </button>
          <button
            onClick={() => setSortBy("camp")}
            className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${
              sortBy === "camp" ? "bg-white text-black" : "text-white/40 hover:text-white"
            }`}
          >
            By Camp
          </button>
        </div>
        <button
          onClick={fetchRegistrations}
          className="p-2.5 bg-[#111] border border-white/10 rounded-xl hover:border-white/30 transition-colors"
        >
          <RefreshCw className="w-4 h-4 text-white/50" />
        </button>
      </div>

      {fetchError && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-4 rounded-xl mb-4 flex justify-between items-center">
          <span>{fetchError}</span>
          <button onClick={fetchRegistrations} className="text-xs underline opacity-70 hover:opacity-100">Retry</button>
        </div>
      )}

      {loading ? (
        <div className="text-center py-20 text-white/30">Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-white/20 border border-dashed border-white/10 rounded-2xl">
          <p className="font-bold uppercase tracking-widest text-sm">No registrations found</p>
        </div>
      ) : groupedByCamp ? (
        <div className="space-y-8">
          {groupedByCamp.map(g => (
            <div key={g.id}>
              <div className="flex items-center gap-2 mb-3">
                <p className="text-xs font-black uppercase tracking-widest text-white/50">{g.label}</p>
                <span className="text-[10px] font-bold text-white/25">({g.rows.length})</span>
              </div>
              <div className="space-y-3">
                {g.rows.map(r => <CampRegistrationRow key={r.id} r={r} />)}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(r => <CampRegistrationRow key={r.id} r={r} />)}
        </div>
      )}
    </div>
  );
}

// ── Pass Holders Tab ──────────────────────────────────────────────

function PassHoldersTab() {
  const [passHolders, setPassHolders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  async function fetchPassHolders() {
    setRefreshing(true);
    setFetchError(null);
    const { data, error } = await supabase
      .from("pass_holders")
      .select("*")
      .eq("status", "active")
      .order("created_at", { ascending: false });

    if (error) setFetchError(error.message || "Failed to load pass holders.");
    if (data) setPassHolders(data);
    setLoading(false);
    setRefreshing(false);
  }

  useEffect(() => {
    fetchPassHolders();
  }, []);

  async function addSessions(holder: any, count: number) {
    if (!confirm(`Add ${count} sessions to ${holder.name}?`)) return;
    setRefreshing(true);
    const { error } = await supabase
      .from("pass_holders")
      .update({ sessions_total: holder.sessions_total + count })
      .eq("id", holder.id);
    if (!error) fetchPassHolders();
    else setRefreshing(false);
  }

  async function deductSession(holder: any) {
    if (!confirm(`Manually deduct 1 session from ${holder.name}?`)) return;
    setRefreshing(true);
    const newUsed = holder.sessions_used + 1;
    const updates: any = { sessions_used: newUsed };
    if (newUsed >= holder.sessions_total) updates.status = "expired";
    const { error } = await supabase
      .from("pass_holders")
      .update(updates)
      .eq("id", holder.id);
    if (!error) fetchPassHolders();
    else setRefreshing(false);
  }

  async function cancelPass(holder: any) {
    if (!confirm(`Cancel ALL passes for ${holder.name}? This cannot be undone.`)) return;
    setRefreshing(true);
    const { error } = await supabase
      .from("pass_holders")
      .update({ status: "cancelled" })
      .eq("id", holder.id);
    if (!error) fetchPassHolders();
    else setRefreshing(false);
  }

  if (loading && !refreshing) {
    return <div className="text-white/50 text-center py-20 font-bold tracking-widest text-sm uppercase animate-pulse">Loading Pass Holders...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-black uppercase mb-1">Active Pass Holders</h2>
          <p className="text-white/40 text-sm">Live from the <code className="text-white/30">pass_holders</code> table. Sessions auto-deducted on booking.</p>
        </div>
        <button onClick={fetchPassHolders} className="flex items-center gap-2 text-xs font-bold text-white/50 hover:text-white transition-all uppercase px-4 py-2 border border-white/10 rounded-xl hover:border-white/30">
          <RefreshCw className={`w-3 h-3 ${refreshing ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      {fetchError && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-bold px-5 py-4 rounded-2xl flex items-center justify-between">
          <span>{fetchError}</span>
          <button onClick={fetchPassHolders} className="text-xs underline opacity-70 hover:opacity-100">Retry</button>
        </div>
      )}

      {!fetchError && passHolders.length === 0 ? (
        <div className="text-center py-32 bg-[#111] border border-white/5 rounded-3xl">
          <CheckCircle className="w-12 h-12 text-white/10 mx-auto mb-4" />
          <h3 className="text-xl font-bold mb-2">No Active Passes</h3>
          <p className="text-white/40 text-sm max-w-sm mx-auto">There are currently no users with active session passes.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {passHolders.map(holder => {
            const remaining = holder.sessions_total - holder.sessions_used;
            const passLabel = holder.pass_type === "pass-5" ? "5-Session Pass" : holder.pass_type === "pass-10" ? "10-Session Pass" : holder.pass_type === "pass-15" ? "Full Access Pass" : "Full Phase 1 Pass";
            return (
              <div key={holder.id} className="bg-[#111] p-6 rounded-2xl border border-white/10 flex flex-col justify-between">
                <div className="mb-4">
                  <div className="flex items-start justify-between mb-1">
                    <h3 className="font-black text-xl uppercase truncate flex-1">{holder.name}</h3>
                    <span className="text-[10px] font-black uppercase tracking-widest text-white/30 bg-white/5 px-2 py-1 rounded-lg ml-2 shrink-0">{passLabel}</span>
                  </div>
                  <p className="text-white/50 text-xs truncate flex items-center gap-2">
                    <Mail className="w-3 h-3 shrink-0" /> {holder.email}
                  </p>
                  {holder.phone && (
                    <p className="text-white/30 text-xs mt-1 flex items-center gap-2">
                      <Phone className="w-3 h-3 shrink-0" /> {holder.phone} {holder.parent_name ? `(${holder.parent_name})` : ""}
                    </p>
                  )}
                  {(holder.school || holder.grade) && (
                    <p className="text-white/30 text-xs mt-1 flex items-center gap-2">
                      <GraduationCap className="w-3 h-3 shrink-0" /> {[holder.school, holder.grade].filter(Boolean).join(" · ")}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between py-4 border-y border-white/5 mb-4">
                  <div className="text-center">
                    <p className="text-[10px] font-black uppercase tracking-widest text-white/30 mb-1">Total</p>
                    <p className="font-bold text-lg">{holder.sessions_total}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] font-black uppercase tracking-widest text-white/30 mb-1">Used</p>
                    <p className="font-bold text-lg">{holder.sessions_used}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] font-black uppercase tracking-widest text-[#F97316] mb-1">Left</p>
                    <p className="font-black text-2xl text-white">{remaining}</p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button onClick={() => addSessions(holder, 5)} title="Add 5 sessions" className="flex-1 bg-white/5 hover:bg-white/10 text-white font-bold py-2 rounded-lg text-[10px] uppercase transition-all">+5</button>
                  <button onClick={() => deductSession(holder)} title="Deduct 1 session" className="flex-1 bg-white/5 hover:bg-white/10 text-white font-bold py-2 rounded-lg text-[10px] uppercase transition-all">-1</button>
                  <button onClick={() => cancelPass(holder)} title="Cancel pass" className="bg-red-500/10 hover:bg-red-500/20 text-red-500 font-bold px-3 py-2 rounded-lg transition-all">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Analytics Tab ────────────────────────────────────────────────

type AnalyticsEvent = {
  id: string;
  created_at: string;
  event_type: "page_view" | "button_click" | "form_submit";
  page: string;
  label: string | null;
  session_id: string;
  metadata: { program?: string; device?: string; browser?: string; [key: string]: unknown } | null;
};

function isAcademyProgram(program: string | undefined) {
  return program === "academy" || program === "micro-academy";
}

function AnalyticsTab() {
  const [events, setEvents] = useState<AnalyticsEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<"all" | "7d" | "24h">("all");

  async function fetchEvents() {
    setLoading(true);
    setFetchError(null);
    try {
      const res = await fetch(`/api/analytics?password=${ADMIN_PASSWORD}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load analytics");
      setEvents(json.data || []);
    } catch (err: any) {
      setFetchError(err.message || "Failed to load analytics");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchEvents(); }, []);

  const groupCount = (list: AnalyticsEvent[], key: "page" | "label") => {
    const counts = new Map<string, number>();
    list.forEach((e) => {
      const k = (key === "page" ? e.page : e.label) || "—";
      counts.set(k, (counts.get(k) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([k, count]) => ({ key: k, count }))
      .sort((a, b) => b.count - a.count);
  };

  const groupByMeta = (list: AnalyticsEvent[], field: "device" | "browser") => {
    const counts = new Map<string, number>();
    list.forEach((e) => {
      const k = e.metadata?.[field];
      if (!k || typeof k !== "string") return;
      counts.set(k, (counts.get(k) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([k, count]) => ({ key: k, count }))
      .sort((a, b) => b.count - a.count);
  };

  const stats = useMemo(() => {
    const pageViews = events.filter((e) => e.event_type === "page_view");
    const clicks = events.filter((e) => e.event_type === "button_click");
    const submits = events.filter((e) => e.event_type === "form_submit");

    const proViews = pageViews.filter((e) => e.page === "/pro").length;
    const proContinue = clicks.filter((e) => e.label === "pro_continue").length;
    const proSubmits = submits.filter((e) => e.label === "pro_inquiry").length;

    const academyBookings = submits.filter((e) => e.label === "book_session" && isAcademyProgram(e.metadata?.program)).length;
    const academyPasses = submits.filter((e) => e.label === "buy_pass" && isAcademyProgram(e.metadata?.program)).length;
    const proBookings = submits.filter((e) => e.label === "book_session" && e.metadata?.program === "pro").length;
    const proPasses = submits.filter((e) => e.label === "buy_pass" && e.metadata?.program === "pro").length;

    return {
      viewsByDevice: groupByMeta(pageViews, "device"),
      viewsByBrowser: groupByMeta(pageViews, "browser"),
      proFunnel: { proViews, proContinue, proSubmits },
      byProgram: {
        academy: {
          pageViews: pageViews.filter((e) => e.page === "/micro-academy").length,
          bookings: academyBookings,
          passPurchases: academyPasses,
        },
        pro: {
          pageViews: proViews,
          bookings: proBookings,
          passPurchases: proPasses,
          inquiries: proSubmits,
        },
      },
    };
  }, [events]);

  const filteredBreakdown = useMemo(() => {
    let list = events;
    if (timeRange !== "all") {
      const cutoff = Date.now() - (timeRange === "24h" ? 24 : 7 * 24) * 60 * 60 * 1000;
      list = events.filter((e) => new Date(e.created_at).getTime() >= cutoff);
    }
    const pageViews = list.filter((e) => e.event_type === "page_view");
    const clicks = list.filter((e) => e.event_type === "button_click");
    const submits = list.filter((e) => e.event_type === "form_submit");

    return {
      pagesByViews: groupCount(pageViews, "page"),
      totalPageViews: pageViews.length,
      clicksByLabel: groupCount(clicks, "label"),
      totalClicks: clicks.length,
      submitsByPage: groupCount(submits, "page"),
      totalSubmits: submits.length,
    };
  }, [events, timeRange]);

  // The Next Rep guide campaign (/nextrep): visitors -> unlocks -> downloads / emails, by traffic source.
  // Sessions are joined on the browser session id; the old "server" session (pre-tracking tests) is ignored.
  const campaign = useMemo(() => {
    let list = events.filter((e) => e.session_id !== "server");
    if (timeRange !== "all") {
      const cutoff = Date.now() - (timeRange === "24h" ? 24 : 7 * 24) * 60 * 60 * 1000;
      list = list.filter((e) => new Date(e.created_at).getTime() >= cutoff);
    }
    const sourceOf = (m: any) => {
      if (m?.utm_source) return m.utm_campaign ? `${m.utm_source} / ${m.utm_campaign}` : m.utm_source;
      return m?.referrer || "Direct";
    };
    const visitors = new Map<string, string>(); // session -> source (from its first /nextrep page view)
    list
      .filter((e) => e.event_type === "page_view" && e.page === "/nextrep")
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .forEach((e) => { if (!visitors.has(e.session_id)) visitors.set(e.session_id, sourceOf(e.metadata)); });

    const sessionsFor = (type: string, label: string) =>
      new Set(list.filter((e) => e.event_type === type && e.label === label).map((e) => e.session_id));
    const unlocks = sessionsFor("form_submit", "guidebook_unlock");
    const downloads = sessionsFor("button_click", "guidebook_download");
    const emails = sessionsFor("button_click", "guidebook_emailed");
    const toPhase2 = sessionsFor("button_click", "guidebook_to_phase2");

    const bySource = new Map<string, { visitors: number; leads: number }>();
    visitors.forEach((src, sid) => {
      const row = bySource.get(src) || { visitors: 0, leads: 0 };
      row.visitors += 1;
      if (unlocks.has(sid)) row.leads += 1;
      bySource.set(src, row);
    });
    return {
      visitors: visitors.size,
      unlocks: unlocks.size,
      downloads: downloads.size,
      emails: emails.size,
      toPhase2: toPhase2.size,
      sources: Array.from(bySource.entries())
        .map(([source, v]) => ({ source, ...v }))
        .sort((a, b) => b.visitors - a.visitors),
    };
  }, [events, timeRange]);

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <span className="w-8 h-8 border-2 border-[#F97316]/30 border-t-[#F97316] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-black uppercase mb-1">Site Analytics</h2>
          <p className="text-white/40 text-sm">Page views, button clicks, and form submissions across the site.</p>
        </div>
        <button onClick={fetchEvents} className="flex items-center gap-2 text-xs font-bold text-white/50 hover:text-white transition-all uppercase px-4 py-2 border border-white/10 rounded-xl hover:border-white/30">
          <RefreshCw className="w-3 h-3" /> Refresh
        </button>
      </div>

      {fetchError && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-bold px-5 py-4 rounded-2xl flex items-center justify-between mb-6">
          <span>{fetchError}</span>
          <button onClick={fetchEvents} className="text-xs underline opacity-70 hover:opacity-100">Retry</button>
        </div>
      )}

      {/* Activity Breakdown (combined, filterable by time range) */}
      <div className="bg-[#111] border border-white/7 rounded-2xl p-6 mb-8">
        <div className="flex items-center justify-between gap-4 flex-wrap mb-6">
          <h3 className="text-sm font-black uppercase tracking-widest text-white/50">Activity Breakdown</h3>
          <div className="flex gap-2">
            {(
              [
                { key: "all", label: "All Time" },
                { key: "7d", label: "Last 7 Days" },
                { key: "24h", label: "Last 24 Hours" },
              ] as const
            ).map((r) => (
              <button
                key={r.key}
                onClick={() => setTimeRange(r.key)}
                className={`px-4 py-2 rounded-lg text-xs font-bold uppercase transition-all ${
                  timeRange === r.key
                    ? "bg-[#F97316] text-white"
                    : "text-white/50 hover:text-white border border-white/10"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <BreakdownColumn title="Views by Page" rows={filteredBreakdown.pagesByViews} total={filteredBreakdown.totalPageViews} />
          <BreakdownColumn title="Clicks by Button" rows={filteredBreakdown.clicksByLabel} total={filteredBreakdown.totalClicks} />
          <BreakdownColumn title="Submissions by Form" rows={filteredBreakdown.submitsByPage} total={filteredBreakdown.totalSubmits} />
        </div>
      </div>

      {/* Next Rep guide campaign */}
      <div className="bg-[#111] border border-white/7 rounded-2xl p-6 mb-8">
        <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
          <div>
            <h3 className="text-sm font-black uppercase tracking-widest text-white/50">The Next Rep Guide Campaign</h3>
            <p className="text-white/30 text-xs mt-1">
              Unique visitors to /nextrep and what they did, for the time range selected above. Tag links with
              {" "}<span className="text-white/50">?utm_source=instagram&amp;utm_campaign=nextrep</span> to see where leads come from.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mb-6">
          {[
            { label: "Visitors", value: campaign.visitors, pct: null as number | null },
            { label: "Unlocked (Leads)", value: campaign.unlocks, pct: campaign.visitors ? (campaign.unlocks / campaign.visitors) * 100 : null },
            { label: "Downloaded", value: campaign.downloads, pct: campaign.unlocks ? (campaign.downloads / campaign.unlocks) * 100 : null },
            { label: "Emailed", value: campaign.emails, pct: campaign.unlocks ? (campaign.emails / campaign.unlocks) * 100 : null },
            { label: "Clicked Phase 2", value: campaign.toPhase2, pct: campaign.unlocks ? (campaign.toPhase2 / campaign.unlocks) * 100 : null },
          ].map((step) => (
            <div key={step.label} className="text-center">
              <p className="text-3xl font-black">{step.value}</p>
              <p className="text-[10px] text-white/40 uppercase tracking-widest mt-1">{step.label}</p>
              {step.pct !== null && (
                <p className="text-[10px] text-[#F97316] mt-1">
                  {Math.round(step.pct)}% of {step.label === "Unlocked (Leads)" ? "visitors" : "leads"}
                </p>
              )}
            </div>
          ))}
        </div>
        <h4 className="text-xs font-black uppercase tracking-widest text-white/40 mb-3">Leads by Traffic Source</h4>
        {campaign.sources.length === 0 ? (
          <p className="text-white/20 text-sm">No visits tracked yet</p>
        ) : (
          <div className="space-y-2">
            <div className="grid grid-cols-[1fr_auto_auto_auto] gap-x-6 text-[10px] font-black uppercase tracking-widest text-white/30">
              <span>Source</span><span className="text-right">Visitors</span><span className="text-right">Leads</span><span className="text-right">Conv.</span>
            </div>
            {campaign.sources.slice(0, 12).map((r) => (
              <div key={r.source} className="grid grid-cols-[1fr_auto_auto_auto] gap-x-6 text-sm items-center">
                <span className="text-white/60 truncate">{r.source}</span>
                <span className="text-white font-bold text-right">{r.visitors}</span>
                <span className="text-white font-bold text-right">{r.leads}</span>
                <span className="text-[#F97316] font-bold text-right w-12">{r.visitors ? Math.round((r.leads / r.visitors) * 100) : 0}%</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Academy vs. PRO Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
        <div className="bg-[#111] border border-white/7 rounded-2xl p-6">
          <h3 className="text-sm font-black uppercase tracking-widest text-white/50 mb-4">Academy</h3>
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: "Page Views", value: stats.byProgram.academy.pageViews },
              { label: "Bookings", value: stats.byProgram.academy.bookings },
              { label: "Pass Purchases", value: stats.byProgram.academy.passPurchases },
            ].map((row) => (
              <div key={row.label} className="text-center">
                <p className="text-3xl font-black">{row.value}</p>
                <p className="text-[10px] text-white/40 uppercase tracking-widest mt-1">{row.label}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-[#111] border border-white/7 rounded-2xl p-6">
          <h3 className="text-sm font-black uppercase tracking-widest text-white/50 mb-4">PRO</h3>
          <div className="grid grid-cols-2 gap-4">
            {[
              { label: "Page Views", value: stats.byProgram.pro.pageViews },
              { label: "Bookings", value: stats.byProgram.pro.bookings },
              { label: "Pass Purchases", value: stats.byProgram.pro.passPurchases },
              { label: "Inquiries Sent", value: stats.byProgram.pro.inquiries },
            ].map((row) => (
              <div key={row.label} className="text-center">
                <p className="text-3xl font-black">{row.value}</p>
                <p className="text-[10px] text-white/40 uppercase tracking-widest mt-1">{row.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* PRO Page Funnel */}
      <div className="bg-[#111] border border-white/7 rounded-2xl p-6 mb-8">
        <h3 className="text-sm font-black uppercase tracking-widest text-white/50 mb-4">PRO Page Funnel</h3>
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Page Views", value: stats.proFunnel.proViews },
            { label: "Clicked Book/Reserve", value: stats.proFunnel.proContinue },
            { label: "Sent Inquiry", value: stats.proFunnel.proSubmits },
          ].map((step, i) => (
            <div key={step.label} className="text-center">
              <p className="text-3xl font-black">{step.value}</p>
              <p className="text-[10px] text-white/40 uppercase tracking-widest mt-1">{step.label}</p>
              {i > 0 && stats.proFunnel.proViews > 0 && (
                <p className="text-[10px] text-[#F97316] mt-1">
                  {Math.round((step.value / stats.proFunnel.proViews) * 100)}% of views
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BreakdownCard title="Views by Device" rows={stats.viewsByDevice} />
        <BreakdownCard title="Views by Browser" rows={stats.viewsByBrowser} />
      </div>
    </div>
  );
}

function BreakdownColumn({ title, rows, total }: { title: string; rows: { key: string; count: number }[]; total: number }) {
  return (
    <div>
      <h4 className="text-xs font-black uppercase tracking-widest text-white/40 mb-4">{title}</h4>
      {rows.length === 0 ? (
        <p className="text-white/20 text-sm">No data yet</p>
      ) : (
        <div className="space-y-2">
          {rows.slice(0, 10).map((r) => (
            <div key={r.key} className="flex items-center justify-between text-sm">
              <span className="text-white/60 truncate pr-3">{r.key}</span>
              <span className="text-white font-bold shrink-0">{r.count}</span>
            </div>
          ))}
        </div>
      )}
      <div className="flex items-center justify-between text-sm mt-4 pt-4 border-t border-white/10">
        <span className="text-white/40 font-bold uppercase text-xs tracking-widest">Total</span>
        <span className="text-white font-black">{total}</span>
      </div>
    </div>
  );
}

function BreakdownCard({ title, rows }: { title: string; rows: { key: string; count: number }[] }) {
  return (
    <div className="bg-[#111] border border-white/7 rounded-2xl p-5">
      <h3 className="text-xs font-black uppercase tracking-widest text-white/40 mb-4">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-white/20 text-sm">No data yet</p>
      ) : (
        <div className="space-y-2">
          {rows.slice(0, 10).map((r) => (
            <div key={r.key} className="flex items-center justify-between text-sm">
              <span className="text-white/60 truncate pr-3">{r.key}</span>
              <span className="text-white font-bold shrink-0">{r.count}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
