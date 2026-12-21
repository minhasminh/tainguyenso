import React, { useMemo, useState } from 'react';
import {
  Users,
  Search,
  ArrowUpDown,
  Info,
  ChevronRight,
  ChevronLeft,
  Download,
  Building2,
  Filter,
} from 'lucide-react';
import { TeacherStats, Profile } from '../../types';
import { getRoleInfo } from '../../utils/formatters';

interface TeacherStatisticsTableProps {
  data: TeacherStats[];
  profile: Profile | null;
  onSelectTeacher?: (teacherId: string) => void;
  onExport?: () => void;
  onExportSchoolWide?: () => void;
  isExporting?: boolean;
}

const PAGE_SIZE = 15;

export function TeacherStatisticsTable({
  data,
  profile,
  onSelectTeacher,
  onExport,
  onExportSchoolWide,
  isExporting = false,
}: TeacherStatisticsTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [contributionFilter, setContributionFilter] = useState<'all' | 'contributed' | 'none'>('all');
  const [sortBy, setSortBy] = useState<'total' | 'approved' | 'name' | 'department'>('total');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [showAllRows, setShowAllRows] = useState<boolean>(false);

  const isSubjectLeader =
    profile?.role === 'SUBJECT_LEADER' || profile?.role === 'VICE_SUBJECT_LEADER';
  const isPrincipalOrAdmin =
    profile?.role === 'ADMIN' || profile?.role === 'SCHOOL_ADMIN';

  const departmentOptions = useMemo(() => {
    if (!data) return [];
    const set = new Set<string>();
    data.forEach((t) => {
      if (t.departmentName && t.departmentName !== '—') {
        set.add(t.departmentName);
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [data]);

  const filtered = useMemo(() => {
    if (!data) return [];
    const term = searchTerm.trim().toLowerCase();
    return data
      .filter((t) => {
        if (isPrincipalOrAdmin && departmentFilter !== 'all' && t.departmentName !== departmentFilter) {
          return false;
        }
        if (isPrincipalOrAdmin && contributionFilter === 'contributed' && t.total <= 0) {
          return false;
        }
        if (isPrincipalOrAdmin && contributionFilter === 'none' && t.total > 0) {
          return false;
        }
        if (!term) return true;
        return (
          t.name.toLowerCase().includes(term) ||
          (t.email && t.email.toLowerCase().includes(term)) ||
          (t.departmentName && t.departmentName.toLowerCase().includes(term)) ||
          (t.subjectName && t.subjectName.toLowerCase().includes(term))
        );
      })
      .sort((a, b) => {
        if (sortBy === 'name') {
          return sortOrder === 'asc'
            ? a.name.localeCompare(b.name, 'vi')
            : b.name.localeCompare(a.name, 'vi');
        }
        if (sortBy === 'department') {
          const cmp = (a.departmentName || '').localeCompare(b.departmentName || '', 'vi');
          if (cmp !== 0) return sortOrder === 'asc' ? cmp : -cmp;
          return b.total - a.total;
        }
        if (a[sortBy] !== b[sortBy]) {
          return sortOrder === 'asc' ? a[sortBy] - b[sortBy] : b[sortBy] - a[sortBy];
        }
        return a.name.localeCompare(b.name, 'vi');
      });
  }, [data, searchTerm, departmentFilter, contributionFilter, sortBy, sortOrder, isPrincipalOrAdmin]);

  const summary = useMemo(() => {
    const totalTeachers = filtered.length;
    const contributedTeachers = filtered.filter((t) => t.total > 0).length;
    const participationRate =
      totalTeachers > 0 ? Math.round((contributedTeachers / totalTeachers) * 100) : 0;
    const totalResources = filtered.reduce((acc, t) => acc + t.total, 0);
    const totalApproved = filtered.reduce((acc, t) => acc + t.approved, 0);
    const totalPendingSchool = filtered.reduce((acc, t) => acc + (t.pendingSchool ?? 0), 0);
    const totalPendingLeader = filtered.reduce(
      (acc, t) => acc + (t.pendingSubjectLeader ?? Math.max(0, t.pending - (t.pendingSchool ?? 0))),
      0
    );
    const totalPending = filtered.reduce((acc, t) => acc + t.pending, 0);
    const totalRevisionOrRejected = filtered.reduce(
      (acc, t) => acc + (t.revisionRequired ?? 0) + (t.rejected ?? 0),
      0
    );
    const approvalRate = totalResources > 0 ? Math.round((totalApproved / totalResources) * 100) : 0;
    const deptSet = new Set(
      filtered.map((t) => t.departmentName).filter((d) => d && d !== '—')
    );

    return {
      totalTeachers,
      contributedTeachers,
      participationRate,
      totalResources,
      totalApproved,
      totalPendingSchool,
      totalPendingLeader,
      totalPending,
      totalRevisionOrRejected,
      approvalRate,
      departmentCount: deptSet.size,
    };
  }, [filtered]);

  // Teachers do not see other teachers' statistics
  if (profile?.role === 'TEACHER' || !data || data.length === 0) {
    return null;
  }

  const handleSort = (field: 'total' | 'approved' | 'name' | 'department') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder(field === 'name' || field === 'department' ? 'asc' : 'desc');
    }
    setCurrentPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const displayedRows =
    !isPrincipalOrAdmin || showAllRows
      ? filtered
      : filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const rowOffset = !isPrincipalOrAdmin || showAllRows ? 0 : (safePage - 1) * PAGE_SIZE;

  const exportHandler = isPrincipalOrAdmin && onExportSchoolWide ? onExportSchoolWide : onExport;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs mb-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600 shrink-0">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              {isPrincipalOrAdmin
                ? `Thống kê Tài nguyên số Giáo viên Toàn trường (${data.length} giáo viên)`
                : isSubjectLeader
                  ? `Thống kê Tài nguyên số các Thành viên trong Tổ (${data.length})`
                  : `Thống kê Đóng góp Tài nguyên của Giáo viên (${data.length})`}
            </h3>
            <p className="text-xs text-slate-500">
              {isPrincipalOrAdmin
                ? 'Tổng hợp chi tiết đóng góp tài nguyên số của toàn bộ đội ngũ giáo viên thuộc tất cả tổ chuyên môn trong nhà trường'
                : 'Số liệu khách quan hỗ trợ điều phối chuyên môn và xây dựng kho học liệu chung'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder={
                isPrincipalOrAdmin
                  ? 'Tìm tên GV, email, tổ, bộ môn...'
                  : 'Tìm theo tên giáo viên...'
              }
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="text-xs pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 w-full sm:w-56 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {isPrincipalOrAdmin && departmentOptions.length > 0 && (
            <div className="relative">
              <Building2 className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <select
                value={departmentFilter}
                onChange={(e) => {
                  setDepartmentFilter(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Lọc theo tổ chuyên môn"
                className="text-xs pl-8 pr-7 py-1.5 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-700 font-medium cursor-pointer"
              >
                <option value="all">Tất cả tổ chuyên môn ({departmentOptions.length})</option>
                {departmentOptions.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
          )}

          {isPrincipalOrAdmin && (
            <div className="relative">
              <Filter className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <select
                value={contributionFilter}
                onChange={(e) => {
                  setContributionFilter(e.target.value as 'all' | 'contributed' | 'none');
                  setCurrentPage(1);
                }}
                aria-label="Lọc theo tình trạng đóng góp"
                className="text-xs pl-8 pr-7 py-1.5 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-700 font-medium cursor-pointer"
              >
                <option value="all">Tất cả giáo viên</option>
                <option value="contributed">Đã đóng góp tài nguyên</option>
                <option value="none">Chưa có tài nguyên (0)</option>
              </select>
            </div>
          )}

          {exportHandler && (
            <button
              type="button"
              onClick={exportHandler}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-60 shrink-0"
              title={
                isPrincipalOrAdmin
                  ? 'Xuất file CSV thống kê tài nguyên số của giáo viên toàn trường'
                  : isSubjectLeader
                    ? 'Xuất file CSV thống kê tài nguyên số các thành viên trong tổ'
                    : 'Xuất file CSV thống kê tài nguyên số giáo viên'
              }
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {isExporting
                  ? 'Đang xuất...'
                  : isPrincipalOrAdmin
                    ? 'Xuất CSV GV toàn trường'
                    : 'Xuất CSV'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* School-wide summary strip for Principal & Admin */}
      {isPrincipalOrAdmin && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 mb-4">
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2.5">
            <div className="text-[11px] font-medium text-slate-500">Tổng số giáo viên</div>
            <div className="text-lg font-bold text-slate-900 mt-0.5">{summary.totalTeachers}</div>
            <div className="text-[11px] text-slate-500">{summary.departmentCount} tổ chuyên môn</div>
          </div>

          <div className="rounded-lg border border-indigo-100 bg-indigo-50/50 px-3 py-2.5">
            <div className="text-[11px] font-medium text-indigo-700">GV đã đóng góp</div>
            <div className="text-lg font-bold text-indigo-900 mt-0.5">
              {summary.contributedTeachers}/{summary.totalTeachers}
            </div>
            <div className="text-[11px] text-indigo-600 font-medium">
              Tỷ lệ tham gia: {summary.participationRate}%
            </div>
          </div>

          <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2.5">
            <div className="text-[11px] font-medium text-slate-500">Tổng tài nguyên số</div>
            <div className="text-lg font-bold text-slate-900 mt-0.5">{summary.totalResources}</div>
            <div className="text-[11px] text-slate-500">
              Cần sửa / Từ chối: {summary.totalRevisionOrRejected}
            </div>
          </div>

          <div className="rounded-lg border border-emerald-100 bg-emerald-50/50 px-3 py-2.5">
            <div className="text-[11px] font-medium text-emerald-700">Đã phê duyệt</div>
            <div className="text-lg font-bold text-emerald-800 mt-0.5">{summary.totalApproved}</div>
            <div className="text-[11px] text-emerald-600 font-medium">
              Tỷ lệ duyệt: {summary.approvalRate}%
            </div>
          </div>

          <div className="rounded-lg border border-amber-100 bg-amber-50/50 px-3 py-2.5 col-span-2 sm:col-span-1">
            <div className="text-[11px] font-medium text-amber-700">Đang chờ thẩm định</div>
            <div className="text-lg font-bold text-amber-800 mt-0.5">
              {summary.totalPendingLeader + summary.totalPendingSchool}
            </div>
            <div className="text-[11px] text-amber-700/90">
              Tổ: {summary.totalPendingLeader} • BGH: {summary.totalPendingSchool}
            </div>
          </div>
        </div>
      )}

      {/* Ethical principle notice */}
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200/80 mb-3 text-xs text-slate-600">
        <Info className="w-4 h-4 text-indigo-500 shrink-0" />
        <span>
          <strong>Lưu ý chuyên môn:</strong> Bảng thống kê phản ánh số lượng học liệu số nộp trên hệ thống, không dùng để tự động xếp loại hay đánh giá năng lực giáo viên.
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-600 bg-slate-50/70">
              {isPrincipalOrAdmin && (
                <th className="py-2.5 px-2.5 font-semibold text-center w-10">STT</th>
              )}
              <th
                onClick={() => handleSort('name')}
                className="py-2.5 px-3 font-semibold cursor-pointer hover:text-slate-900"
              >
                <div className="flex items-center gap-1">
                  <span>Họ và tên giáo viên</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>
              <th
                onClick={isPrincipalOrAdmin ? () => handleSort('department') : undefined}
                className={`py-2.5 px-3 font-semibold ${isPrincipalOrAdmin ? 'cursor-pointer hover:text-slate-900' : ''}`}
              >
                <div className="flex items-center gap-1">
                  <span>{isPrincipalOrAdmin ? 'Tổ chuyên môn / Bộ môn' : 'Tổ chuyên môn'}</span>
                  {isPrincipalOrAdmin && <ArrowUpDown className="w-3 h-3 text-slate-400" />}
                </div>
              </th>
              <th
                onClick={() => handleSort('total')}
                className="py-2.5 px-3 font-semibold text-center cursor-pointer hover:text-slate-900"
              >
                <div className="flex items-center justify-center gap-1">
                  <span>{isPrincipalOrAdmin ? 'Tổng TN' : 'Tổng tài nguyên'}</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>
              <th
                onClick={() => handleSort('approved')}
                className="py-2.5 px-3 font-semibold text-center cursor-pointer hover:text-slate-900"
              >
                <div className="flex items-center justify-center gap-1">
                  <span>Đã duyệt</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>
              {isPrincipalOrAdmin ? (
                <>
                  <th className="py-2.5 px-2.5 font-semibold text-center">Chờ Tổ duyệt</th>
                  <th className="py-2.5 px-2.5 font-semibold text-center">Chờ BGH duyệt</th>
                  <th className="py-2.5 px-2.5 font-semibold text-center">Cần sửa / Từ chối</th>
                </>
              ) : (
                <th className="py-2.5 px-3 font-semibold text-center">Đang chờ xử lý</th>
              )}
              <th className="py-2.5 px-3 font-semibold">Tỷ lệ duyệt</th>
              <th className="py-2.5 px-2 text-right"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {displayedRows.length === 0 ? (
              <tr>
                <td colSpan={isPrincipalOrAdmin ? 10 : 7} className="py-6 text-center text-slate-400">
                  Không tìm thấy giáo viên nào phù hợp với bộ lọc
                </td>
              </tr>
            ) : (
              displayedRows.map((teacher, index) => {
                const rate =
                  teacher.total > 0
                    ? Math.round((teacher.approved / teacher.total) * 100)
                    : 0;
                const pendingSchool = teacher.pendingSchool ?? 0;
                const pendingLeader =
                  teacher.pendingSubjectLeader ?? Math.max(0, teacher.pending - pendingSchool);
                const revisionAndRejected =
                  (teacher.revisionRequired ?? 0) + (teacher.rejected ?? 0);
                const isDeptLeadership =
                  teacher.role === 'SUBJECT_LEADER' || teacher.role === 'VICE_SUBJECT_LEADER';

                return (
                  <tr
                    key={teacher.id}
                    onClick={() => onSelectTeacher && onSelectTeacher(teacher.id)}
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                  >
                    {isPrincipalOrAdmin && (
                      <td className="py-2.5 px-2.5 text-center text-slate-400 font-medium">
                        {rowOffset + index + 1}
                      </td>
                    )}
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-slate-800">{teacher.name}</span>
                        {isPrincipalOrAdmin && isDeptLeadership && (
                          <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-semibold">
                            {getRoleInfo(teacher.role).label}
                          </span>
                        )}
                      </div>
                      {teacher.email && (
                        <div className="text-[11px] text-slate-400">{teacher.email}</div>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="text-slate-700 font-medium">{teacher.departmentName}</div>
                      {isPrincipalOrAdmin && teacher.subjectName && teacher.subjectName !== '—' && (
                        <div className="text-[11px] text-slate-400">{teacher.subjectName}</div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center font-bold text-slate-800">
                      {teacher.total}
                    </td>
                    <td className="py-2.5 px-3 text-center text-emerald-700 font-semibold">
                      {teacher.approved}
                    </td>
                    {isPrincipalOrAdmin ? (
                      <>
                        <td className="py-2.5 px-2.5 text-center text-amber-700 font-medium">
                          {pendingLeader}
                        </td>
                        <td className="py-2.5 px-2.5 text-center text-indigo-700 font-medium">
                          {pendingSchool}
                        </td>
                        <td className="py-2.5 px-2.5 text-center text-rose-600 font-medium">
                          {revisionAndRejected}
                        </td>
                      </>
                    ) : (
                      <td className="py-2.5 px-3 text-center text-amber-700 font-medium">
                        {teacher.pending}
                      </td>
                    )}
                    <td className="py-2.5 px-3 w-32">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-emerald-500 h-full rounded-full transition-all"
                            style={{ width: `${rate}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-semibold text-slate-600 w-8 text-right">
                          {rate}%
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-right text-slate-300 group-hover:text-indigo-600 transition-colors">
                      <ChevronRight className="w-4 h-4 ml-auto" />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          {filtered.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50 font-semibold text-slate-800">
                {isPrincipalOrAdmin && <td className="py-2.5 px-2.5 text-center"></td>}
                <td className="py-2.5 px-3">
                  TỔNG CỘNG ({summary.totalTeachers} giáo viên)
                </td>
                <td className="py-2.5 px-3 text-slate-500 font-medium">
                  {summary.departmentCount} tổ chuyên môn
                </td>
                <td className="py-2.5 px-3 text-center font-bold">{summary.totalResources}</td>
                <td className="py-2.5 px-3 text-center text-emerald-700 font-bold">
                  {summary.totalApproved}
                </td>
                {isPrincipalOrAdmin ? (
                  <>
                    <td className="py-2.5 px-2.5 text-center text-amber-700 font-bold">
                      {summary.totalPendingLeader}
                    </td>
                    <td className="py-2.5 px-2.5 text-center text-indigo-700 font-bold">
                      {summary.totalPendingSchool}
                    </td>
                    <td className="py-2.5 px-2.5 text-center text-rose-600 font-bold">
                      {summary.totalRevisionOrRejected}
                    </td>
                  </>
                ) : (
                  <td className="py-2.5 px-3 text-center text-amber-700 font-bold">
                    {summary.totalPending}
                  </td>
                )}
                <td className="py-2.5 px-3">
                  <span className="text-[11px] font-bold text-slate-700">
                    {summary.approvalRate}%
                  </span>
                </td>
                <td className="py-2.5 px-2"></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* Pagination / Show All controls for Principal & Admin */}
      {isPrincipalOrAdmin && filtered.length > PAGE_SIZE && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 mt-3 border-t border-slate-100 text-xs text-slate-600">
          <div>
            Hiển thị{' '}
            <strong className="text-slate-900">
              {showAllRows
                ? `1–${filtered.length}`
                : `${rowOffset + 1}–${Math.min(rowOffset + PAGE_SIZE, filtered.length)}`}
            </strong>{' '}
            trong tổng số <strong className="text-slate-900">{filtered.length}</strong> giáo viên
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowAllRows((prev) => !prev);
                setCurrentPage(1);
              }}
              className="px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium transition-colors cursor-pointer"
            >
              {showAllRows ? 'Thu gọn (15/trang)' : `Xem tất cả (${filtered.length})`}
            </button>

            {!showAllRows && totalPages > 1 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  className="p-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  aria-label="Trang trước"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-2 font-medium text-slate-700">
                  Trang {safePage}/{totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  className="p-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  aria-label="Trang sau"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
