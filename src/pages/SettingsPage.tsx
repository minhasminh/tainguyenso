import React, { useState, useEffect, useCallback } from 'react';
import {
  Settings,
  Server,
  Database,
  Building2,
  BookOpen,
  GraduationCap,
  Layers,
  ShieldCheck,
  ChevronRight,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  CloudUpload,
  Flame,
  Loader2,
  LogIn,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import {
  checkSupabaseConnection,
  getSupabaseCredentials,
} from '../lib/supabase';
import {
  firebaseConfigInfo,
  getFirebaseUserEmail,
  testConnection as testFirebaseConnection,
} from '../lib/firebase/client';
import {
  firestoreService,
  FirestoreCollectionCounts,
  MigrationProgress,
  MigrationSummary,
} from '../lib/firebase/firestoreService';

export function SettingsPage() {
  const { profile, role, isFirebaseConnected, firebaseUser, signInWithGoogle } = useAuth();
  const toast = useToast();
  const effectiveRole = role || profile?.role;
  const isAdmin = effectiveRole === 'ADMIN';
  const canManageFirebase = isAdmin || effectiveRole === 'SCHOOL_ADMIN';

  const [testingDb, setTestingDb] = useState(false);
  const [dbResult, setDbResult] = useState<{ success: boolean; message: string; details?: string } | null>(null);

  // Firebase state
  const [testingFirebase, setTestingFirebase] = useState(false);
  const [firebaseTestResult, setFirebaseTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [connectingGoogle, setConnectingGoogle] = useState(false);
  const [loadingCounts, setLoadingCounts] = useState(false);
  const [counts, setCounts] = useState<FirestoreCollectionCounts | null>(null);
  const [migrating, setMigrating] = useState(false);
  const [migrationProgress, setMigrationProgress] = useState<MigrationProgress | null>(null);
  const [migrationSummary, setMigrationSummary] = useState<MigrationSummary | null>(null);

  const creds = getSupabaseCredentials();

  const loadFirebaseCounts = useCallback(async () => {
    if (!isFirebaseConnected) {
      setCounts(null);
      return;
    }
    setLoadingCounts(true);
    try {
      const res = await firestoreService.getFirestoreCollectionCounts();
      setCounts(res);
    } catch (e) {
      console.warn('Could not fetch Firestore counts:', e);
    } finally {
      setLoadingCounts(false);
    }
  }, [isFirebaseConnected]);

  useEffect(() => {
    void loadFirebaseCounts();
  }, [loadFirebaseCounts]);

  const handleConnectGoogleFirebase = async () => {
    setConnectingGoogle(true);
    try {
      await signInWithGoogle();
      toast.success('Đã kết nối tài khoản Google với Firebase Firestore!');
    } catch (e: any) {
      toast.error(e.message || 'Không thể kết nối Google Firebase.');
    } finally {
      setConnectingGoogle(false);
    }
  };

  const handleTestFirebase = async () => {
    setTestingFirebase(true);
    try {
      const res = await testFirebaseConnection();
      setFirebaseTestResult(res);
      if (res.ok) {
        toast.success(res.message);
        await loadFirebaseCounts();
      } else {
        toast.error(res.message);
      }
    } catch (e: any) {
      toast.error('Lỗi kiểm tra Firebase: ' + e.message);
    } finally {
      setTestingFirebase(false);
    }
  };

  const handleMigrateToFirebase = async () => {
    if (!isFirebaseConnected) {
      toast.error('Vui lòng bấm "Kết nối Google (Firebase)" trước khi đồng bộ dữ liệu.');
      return;
    }
    setMigrating(true);
    setMigrationSummary(null);
    setMigrationProgress({ stage: 'Đang chuẩn bị đồng bộ dữ liệu lên Firebase...', completed: 0, total: 100 });
    try {
      const summary = await firestoreService.migrateAllDataToFirebase(profile, (p) => {
        setMigrationProgress(p);
      });
      setMigrationSummary(summary);
      toast.success(
        `Đã lưu trữ thành công ${summary.resources} tài nguyên, ${summary.profiles} hồ sơ và toàn bộ danh mục lên Firebase Firestore!`
      );
      await loadFirebaseCounts();
    } catch (e: any) {
      let msg = e?.message || 'Lỗi khi đồng bộ dữ liệu lên Firebase.';
      if (msg.startsWith('{')) {
        try {
          const parsed = JSON.parse(msg);
          msg = parsed.error || msg;
        } catch {}
      }
      toast.error(msg);
    } finally {
      setMigrating(false);
    }
  };

  const handleTestDatabase = async () => {
    setTestingDb(true);
    try {
      const res = await checkSupabaseConnection();
      setDbResult(res);
      if (res.success) {
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
    } catch (e: any) {
      toast.error('Lỗi kiểm tra kết nối: ' + e.message);
    } finally {
      setTestingDb(false);
    }
  };

  const migrationPercent =
    migrationProgress && migrationProgress.total > 0
      ? Math.min(100, Math.round((migrationProgress.completed / migrationProgress.total) * 100))
      : 0;

  return (
    <div className="max-w-5xl mx-auto space-y-8 font-sans pb-16">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
          <Settings className="w-7 h-7 text-blue-600" />
          CÀI ĐẶT HỆ THỐNG
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          {isAdmin
            ? 'Cấu hình lưu trữ Firebase Firestore, cơ sở dữ liệu đám mây và danh mục dùng chung'
            : 'Quản lý lưu trữ dữ liệu Firebase và danh mục chuẩn hóa dùng chung toàn trường'}
        </p>
      </div>

      {/* Firebase Firestore Storage & Migration Card */}
      <div className="bg-white rounded-2xl border border-amber-200/80 p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-500" />
              Lưu trữ Dữ liệu Firebase Firestore
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Lưu trữ và đồng bộ toàn bộ tài nguyên số, danh mục, hồ sơ cán bộ giáo viên và lịch sử phê duyệt lên Firebase Cloud
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isFirebaseConnected ? (
              <button
                type="button"
                onClick={handleConnectGoogleFirebase}
                disabled={connectingGoogle}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50 transition"
              >
                {connectingGoogle ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <LogIn className="w-3.5 h-3.5" />
                )}
                {connectingGoogle ? 'Đang kết nối...' : 'Kết nối Google (Firebase)'}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleTestFirebase}
                disabled={testingFirebase || migrating}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50 transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${testingFirebase ? 'animate-spin' : ''}`} />
                {testingFirebase ? 'Đang kiểm tra...' : 'Kiểm tra kết nối'}
              </button>
            )}

            {canManageFirebase && isFirebaseConnected && (
              <button
                type="button"
                onClick={handleMigrateToFirebase}
                disabled={migrating}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50 transition"
              >
                {migrating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CloudUpload className="w-3.5 h-3.5" />
                )}
                {migrating ? 'Đang lưu lên Firebase...' : 'Đồng bộ toàn bộ dữ liệu lên Firebase'}
              </button>
            )}
          </div>
        </div>

        {/* Project & Auth Info */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-slate-400 text-[11px]">Firebase Project ID:</span>
            <div className="font-mono text-slate-800 truncate font-semibold">
              {firebaseConfigInfo.projectId}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-slate-400 text-[11px]">Firestore Database ID:</span>
            <div className="font-mono text-slate-800 truncate font-semibold">
              {firebaseConfigInfo.firestoreDatabaseId}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-slate-400 text-[11px]">Tài khoản Firebase Auth:</span>
            <div className="font-semibold truncate flex items-center gap-1.5">
              {isFirebaseConnected ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="text-emerald-800 truncate">
                    {getFirebaseUserEmail(firebaseUser) || firebaseUser?.displayName || 'Đã kết nối Google'}
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span className="text-amber-700">Chưa đăng nhập Google Firebase</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Live Firestore Document Counts */}
        {isFirebaseConnected && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">
                Thống kê bản ghi đang lưu trên Firebase Firestore
              </span>
              {counts?.lastMigratedAt && (
                <span className="text-[11px] text-slate-400">
                  Đồng bộ gần nhất: {new Date(counts.lastMigratedAt).toLocaleString('vi-VN')}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5 text-xs">
              {[
                { label: 'Tài nguyên số', value: counts?.resources ?? 0 },
                { label: 'Hồ sơ GV/CB', value: counts?.profiles ?? 0 },
                { label: 'Tổ chuyên môn', value: counts?.departments ?? 0 },
                { label: 'Môn học', value: counts?.subjects ?? 0 },
                { label: 'Khối lớp', value: counts?.grades ?? 0 },
                { label: 'Lịch sử duyệt', value: counts?.approvalHistory ?? 0 },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="p-3 rounded-xl bg-amber-50/60 border border-amber-100 text-center"
                >
                  <div className="text-lg font-bold text-slate-900">
                    {loadingCounts ? '…' : stat.value.toLocaleString('vi-VN')}
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Migration Progress */}
        {migrating && migrationProgress && (
          <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 space-y-2 text-xs">
            <div className="flex items-center justify-between font-semibold text-indigo-900">
              <span>{migrationProgress.stage}</span>
              <span>{migrationPercent}%</span>
            </div>
            <div className="w-full h-2 bg-indigo-200/70 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 transition-all duration-200"
                style={{ width: `${migrationPercent}%` }}
              />
            </div>
          </div>
        )}

        {/* Migration Summary */}
        {migrationSummary && !migrating && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs space-y-1">
            <div className="font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Đã lưu toàn bộ dữ liệu hệ thống lên Firebase Firestore thành công!
            </div>
            <div className="text-[11px] opacity-90">
              {migrationSummary.resources} tài nguyên · {migrationSummary.profiles} hồ sơ ·{' '}
              {migrationSummary.departments} tổ chuyên môn · {migrationSummary.subjects} môn học ·{' '}
              {migrationSummary.grades} khối lớp · {migrationSummary.resourceTypes} loại học liệu ·{' '}
              {migrationSummary.academicYears} năm học.
            </div>
          </div>
        )}

        {/* Firebase Test Result */}
        {firebaseTestResult && (
          <div
            className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
              firebaseTestResult.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            {firebaseTestResult.ok ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span className="font-medium">{firebaseTestResult.message}</span>
          </div>
        )}
      </div>

      {/* Deployment & Production Server Card (Section XII & VI) - Chỉ hiển thị cho tài khoản Quản trị */}
      {isAdmin && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                <Server className="w-4 h-4 text-blue-600" />
                Triển khai Hosting & Kiểm tra Sức khỏe Hệ thống (Deployment)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Hướng dẫn cấu hình cPanel/Apache, Document Root, chống lỗi F5 404 và kiểm tra toàn diện
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <a
              href="#/deployment-check"
              className="p-4 rounded-xl border border-blue-200 bg-blue-50/50 hover:bg-blue-50 transition flex items-center justify-between group"
            >
              <div className="space-y-1">
                <div className="font-bold text-xs text-blue-900 flex items-center gap-2">
                  DEPLOYMENT HEALTH CHECK
                  <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-200 text-blue-800 font-bold">10 Tiêu chí</span>
                </div>
                <p className="text-[11px] text-blue-700">
                  Kiểm tra trực tiếp HTTPS, URL, Supabase, Authentication, Webhook và SPA Routing.
                </p>
              </div>
              <ChevronRight className="w-5 h-5 text-blue-500 group-hover:translate-x-1 transition shrink-0" />
            </a>

            <a
              href="#/settings/deployment"
              className="p-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100/70 transition flex items-center justify-between group"
            >
              <div className="space-y-1">
                <div className="font-bold text-xs text-slate-900 flex items-center gap-2">
                  HƯỚNG DẪN DEPLOY 5 BƯỚC
                </div>
                <p className="text-[11px] text-slate-600">
                  Quy trình build npm, kiểm tra file dist/.htaccess và cấu hình Document Root cPanel.
                </p>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-400 group-hover:translate-x-1 transition shrink-0" />
            </a>
          </div>
        </div>
      )}

      {/* Supabase Database Connection Card - Chỉ hiển thị cho Quản trị viên (ADMIN) */}
      {isAdmin && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-600" />
                Cơ sở Dữ liệu Supabase Cloud (Dự phòng)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Quản lý kết nối PostgreSQL đám mây, RLS và chính sách phân quyền RBAC
              </p>
            </div>

            <button
              onClick={handleTestDatabase}
              disabled={testingDb}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${testingDb ? 'animate-spin' : ''}`} />
              {testingDb ? 'Đang kiểm tra...' : 'Kiểm tra kết nối'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-slate-400 text-[11px]">VITE_SUPABASE_URL:</span>
              <div className="font-mono text-slate-800 truncate font-semibold">
                {creds.url || 'Chưa cấu hình trong .env'}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-slate-400 text-[11px]">VITE_SUPABASE_ANON_KEY (Được bảo vệ):</span>
              <div className="font-mono text-slate-800 truncate font-semibold">
                {creds.maskedKey}
              </div>
            </div>
          </div>

          {dbResult && (
            <div
              className={`p-4 rounded-xl border text-xs space-y-1 ${
                dbResult.success
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              <div className="font-bold flex items-center gap-2">
                {dbResult.success ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                )}
                {dbResult.message}
              </div>
              {dbResult.details && <div className="text-[11px] opacity-90">{dbResult.details}</div>}
            </div>
          )}
        </div>
      )}

      {/* Master Data Management Quick Links */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-indigo-600" />
          Danh mục Master Data Giáo dục (Chuẩn hóa)
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <a
            href="#/admin/departments"
            className="p-3.5 rounded-xl border border-slate-200 hover:border-blue-400 bg-slate-50/70 hover:bg-white transition flex items-center gap-2.5"
          >
            <Building2 className="w-4 h-4 text-blue-600" />
            <span className="font-semibold text-slate-800">Tổ chuyên môn</span>
          </a>

          <a
            href="#/admin/subjects"
            className="p-3.5 rounded-xl border border-slate-200 hover:border-blue-400 bg-slate-50/70 hover:bg-white transition flex items-center gap-2.5"
          >
            <BookOpen className="w-4 h-4 text-emerald-600" />
            <span className="font-semibold text-slate-800">Môn học</span>
          </a>

          <a
            href="#/admin/grades"
            className="p-3.5 rounded-xl border border-slate-200 hover:border-blue-400 bg-slate-50/70 hover:bg-white transition flex items-center gap-2.5"
          >
            <GraduationCap className="w-4 h-4 text-amber-600" />
            <span className="font-semibold text-slate-800">Khối lớp</span>
          </a>

          <a
            href="#/admin/resource-types"
            className="p-3.5 rounded-xl border border-slate-200 hover:border-blue-400 bg-slate-50/70 hover:bg-white transition flex items-center gap-2.5"
          >
            <Layers className="w-4 h-4 text-purple-600" />
            <span className="font-semibold text-slate-800">Loại học liệu</span>
          </a>
        </div>
      </div>
    </div>
  );
}
