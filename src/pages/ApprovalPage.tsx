import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  Search,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Building2,
} from 'lucide-react';
import { resourceService } from '../services/resourceService';
import { departmentService } from '../services/departmentService';
import { realtimeService } from '../services/realtimeService';
import { Resource, Department } from '../types';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { getResourceStatusInfo, formatVietnamDateTime, getUserDepartmentIds, isResourceInDepartments } from '../utils/formatters';
import { ApprovalActionDialog, WorkflowActionType } from '../components/resources/ApprovalActionDialog';

const PAGE_SIZE = 20;
const APPROVAL_STATUSES = [
  'submitted',
  'pending_school_approval',
  'revision_required',
  'approved',
] as const;

export function ApprovalPage() {
  const { profile } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<'pending_leader' | 'pending_school' | 'revision' | 'approved'>('pending_leader');
  const [resources, setResources] = useState<Resource[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);

  // Action dialog modal
  const [activeResource, setActiveResource] = useState<Resource | null>(null);
  const [actionType, setActionType] = useState<WorkflowActionType | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const fetchResources = useCallback(async () => {
    setLoading(true);
    try {
      const [res, deptList] = await Promise.all([
        resourceService.getResources(profile, {
          statuses: [...APPROVAL_STATUSES],
          pageSize: 9999,
        }),
        departmentService.getDepartments(profile).catch(() => []),
      ]);
      setResources(res.data);
      setDepartments(deptList);
    } catch (err: any) {
      toast.error('Không thể tải danh sách tài nguyên phê duyệt: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    fetchResources();

    const unsubscribe = realtimeService.subscribeToResources((payload) => {
      if (payload.eventType === 'UPDATE' && payload.newRecord?.id) {
        const updated = payload.newRecord as Partial<Resource>;
        setResources((prev) => {
          const exists = prev.some((r) => r.id === updated.id);
          if (!exists) return prev;
          return prev.map((r) => (r.id === updated.id ? { ...r, ...updated } : r));
        });
      } else if (payload.eventType === 'DELETE' && payload.oldRecord?.id) {
        const deletedId = payload.oldRecord.id;
        setResources((prev) => prev.filter((r) => r.id !== deletedId));
      }
    });

    return unsubscribe;
  }, [fetchResources]);

  const userDepts = useMemo(() => getUserDepartmentIds(profile), [profile]);
  const isGlobalApprover = profile?.role === 'ADMIN' || profile?.role === 'SCHOOL_ADMIN';
  const isVP = profile?.role === 'VICE_PRINCIPAL';

  // Phó hiệu trưởng: danh sách các tổ được phân công phụ trách
  const vpDepartments = useMemo(
    () => departments.filter((d) => userDepts.includes(d.id)),
    [departments, userDepts]
  );

  // Scope resources by selected department / VP assigned departments once
  const deptScopedResources = useMemo(() => {
    if (selectedDepartment !== 'all') {
      return resources.filter((item) =>
        isResourceInDepartments(item, [selectedDepartment], undefined, departments)
      );
    }
    if (isVP && userDepts.length > 0) {
      return resources.filter((item) =>
        isResourceInDepartments(item, userDepts, undefined, departments)
      );
    }
    return resources;
  }, [resources, selectedDepartment, isVP, userDepts, departments]);

  // Single-pass tab counts
  const tabCounts = useMemo(() => {
    let pending_leader = 0;
    let pending_school = 0;
    let revision = 0;
    let approved = 0;

    for (const r of deptScopedResources) {
      if (r.status === 'submitted') pending_leader++;
      else if (r.status === 'pending_school_approval') pending_school++;
      else if (r.status === 'revision_required') revision++;
      else if (r.status === 'approved') approved++;
    }

    return { pending_leader, pending_school, revision, approved };
  }, [deptScopedResources]);

  // Filter based on activeTab and searchQuery
  const filteredList = useMemo(() => {
    const targetStatus =
      activeTab === 'pending_leader'
        ? 'submitted'
        : activeTab === 'pending_school'
        ? 'pending_school_approval'
        : activeTab === 'revision'
        ? 'revision_required'
        : 'approved';

    const q = searchQuery.trim().toLowerCase();

    return deptScopedResources.filter((item) => {
      if (item.status !== targetStatus) return false;

      if (q) {
        const matchTitle = item.title?.toLowerCase().includes(q);
        const matchOwner = item.owner?.full_name?.toLowerCase().includes(q);
        const matchSubject = item.subject?.name?.toLowerCase().includes(q);
        if (!matchTitle && !matchOwner && !matchSubject) return false;
      }

      return true;
    });
  }, [deptScopedResources, activeTab, searchQuery]);

  // Reset pagination on filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchQuery, selectedDepartment]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedList = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredList.slice(start, start + PAGE_SIZE);
  }, [filteredList, safePage]);

  const handleOpenAction = (resource: Resource, type: WorkflowActionType) => {
    setActiveResource(resource);
    setActionType(type);
    setDialogOpen(true);
  };

  const handleConfirmAction = async (action: WorkflowActionType, comment: string) => {
    if (!activeResource || !profile) return;
    try {
      let updated: Resource | null = null;
      if (action === 'subject_leader_approve') {
        updated = await resourceService.subjectLeaderApprove(activeResource.id, comment, profile, activeResource);
        toast.success('Tổ trưởng đã duyệt và chuyển tài nguyên lên Ban Giám hiệu.');
      } else if (action === 'subject_leader_revision') {
        updated = await resourceService.subjectLeaderRevision(activeResource.id, comment, profile, activeResource);
        toast.success('Đã gửi yêu cầu chỉnh sửa đến giáo viên.');
      } else if (action === 'subject_leader_reject') {
        updated = await resourceService.subjectLeaderReject(activeResource.id, comment, profile, activeResource);
        toast.error('Đã từ chối phê duyệt tài nguyên.');
      } else if (action === 'school_approve') {
        updated = await resourceService.schoolApprove(activeResource.id, comment, profile, activeResource);
        toast.success('Ban Giám hiệu đã phê duyệt chính thức tài nguyên!');
      } else if (action === 'school_revision') {
        updated = await resourceService.schoolRevision(activeResource.id, comment, profile, activeResource);
        toast.success('Đã gửi yêu cầu hiệu chỉnh tới giáo viên.');
      } else if (action === 'school_reject') {
        updated = await resourceService.schoolReject(activeResource.id, comment, profile, activeResource);
        toast.error('Ban Giám hiệu đã từ chối phê duyệt.');
      }

      if (updated) {
        const nextResource = updated;
        setResources((prev) =>
          prev.map((r) => (r.id === nextResource.id ? { ...r, ...nextResource } : r))
        );
      }
    } catch (e: any) {
      toast.error('Lỗi thực hiện phê duyệt: ' + e.message);
      throw e;
    }
  };

  const canLeaderReview = (res: Resource) => {
    if (isGlobalApprover) return true;
    if (isVP) {
      return isResourceInDepartments(res, userDepts, undefined, departments);
    }
    if (profile?.role === 'SUBJECT_LEADER' || profile?.role === 'VICE_SUBJECT_LEADER') {
      return isResourceInDepartments(res, userDepts, undefined, departments);
    }
    return false;
  };

  const canSchoolReview = (res: Resource) => {
    if (isGlobalApprover) return true; // Hiệu trưởng có thể duyệt tài nguyên của bất kỳ tổ nào
    if (isVP) {
      // Phó hiệu trưởng có thể ở trong nhiều tổ để duyệt sản phẩm
      return isResourceInDepartments(res, userDepts, undefined, departments);
    }
    return false;
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 font-sans pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <CheckCircle2 className="w-7 h-7 text-emerald-600" />
            QUY TRÌNH THẨM ĐỊNH & PHÊ DUYỆT TÀI NGUYÊN
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Quy trình 2 cấp: Tổ trưởng chuyên môn thẩm định → Ban Giám hiệu phê duyệt lưu hành
          </p>
        </div>

        <button
          onClick={fetchResources}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 shadow-xs cursor-pointer self-start sm:self-auto"
        >
          Làm mới danh sách
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 bg-white rounded-t-2xl px-4 pt-3 gap-2 overflow-x-auto shadow-2xs">
        <button
          onClick={() => setActiveTab('pending_leader')}
          className={`pb-3 px-3.5 text-xs font-bold border-b-2 transition whitespace-nowrap cursor-pointer flex items-center gap-2 ${
            activeTab === 'pending_leader'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Clock className="w-4 h-4 text-amber-500" />
          Chờ Tổ trưởng thẩm định
          <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-100 text-amber-800 font-bold">
            {tabCounts.pending_leader}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('pending_school')}
          className={`pb-3 px-3.5 text-xs font-bold border-b-2 transition whitespace-nowrap cursor-pointer flex items-center gap-2 ${
            activeTab === 'pending_school'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-blue-500" />
          Chờ BGH phê duyệt
          <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-100 text-blue-800 font-bold">
            {tabCounts.pending_school}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('revision')}
          className={`pb-3 px-3.5 text-xs font-bold border-b-2 transition whitespace-nowrap cursor-pointer flex items-center gap-2 ${
            activeTab === 'revision'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <AlertCircle className="w-4 h-4 text-orange-500" />
          Cần chỉnh sửa
          <span className="px-2 py-0.5 rounded-full text-[10px] bg-orange-100 text-orange-800 font-bold">
            {tabCounts.revision}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('approved')}
          className={`pb-3 px-3.5 text-xs font-bold border-b-2 transition whitespace-nowrap cursor-pointer flex items-center gap-2 ${
            activeTab === 'approved'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          Đã phê duyệt chính thức
          <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-100 text-emerald-800 font-bold">
            {tabCounts.approved}
          </span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-b-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 -mt-6">
        <div className="relative flex-1 w-full sm:w-auto">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên học liệu, giáo viên nộp bài..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Bộ lọc Tổ chuyên môn (Hiệu trưởng xem mọi tổ, Phó hiệu trưởng chọn các tổ phụ trách) */}
        <div className="w-full sm:w-auto flex items-center gap-2">
          <Building2 className="w-4 h-4 text-slate-400 shrink-0 hidden sm:block" />
          <select
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            className="w-full sm:w-auto px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-700 cursor-pointer"
          >
            {isGlobalApprover ? (
              <>
                <option value="all">Tất cả tổ chuyên môn (Toàn trường)</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </>
            ) : isVP ? (
              <>
                <option value="all">Tất cả tổ phụ trách ({vpDepartments.length} tổ)</option>
                {vpDepartments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </>
            ) : (
              <option value="all">
                {profile?.department?.name || 'Tổ chuyên môn của bạn'}
              </option>
            )}
          </select>
        </div>
      </div>

      {/* Resource List Cards */}
      {loading ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
          <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-xs text-slate-500">Đang tải danh sách tài nguyên...</p>
        </div>
      ) : filteredList.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <FileText className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800">Không có tài nguyên nào trong mục này</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Hiện tại không có học liệu nào cần xử lý với bộ lọc bạn đã chọn.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {paginatedList.map((res) => {
            const statusInfo = getResourceStatusInfo(res.status);

            return (
              <div
                key={res.id}
                className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-blue-300 transition shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusInfo.badgeClass}`}>
                      {statusInfo.label}
                    </span>
                    <span className="text-xs text-slate-400">•</span>
                    <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                      {res.resource_type || 'Học liệu'}
                    </span>
                    {res.grade?.name && (
                      <span className="text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                        Khối {res.grade.name}
                      </span>
                    )}
                    {res.subject?.name && (
                      <span className="text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                        Môn {res.subject.name}
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-slate-900 leading-snug">
                    <a href={`#/resources/${res.id}`} className="hover:text-blue-600 transition">
                      {res.title}
                    </a>
                  </h3>

                  <div className="flex items-center gap-4 text-xs text-slate-500 flex-wrap">
                    <span>
                      Tác giả: <strong className="text-slate-800">{res.owner?.full_name || 'Giáo viên'}</strong>
                    </span>
                    <span>•</span>
                    <span>Tổ: <strong className="text-slate-700">{res.department?.name || 'Tổ chuyên môn'}</strong></span>
                    <span>•</span>
                    <span>Thời gian nộp: {formatVietnamDateTime(res.created_at)}</span>
                  </div>

                  {res.description && (
                    <p className="text-xs text-slate-600 line-clamp-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                      {res.description}
                    </p>
                  )}
                </div>

                {/* Action buttons */}
                <div className="flex items-center gap-2 shrink-0 border-t lg:border-t-0 pt-3 lg:pt-0 border-slate-100 flex-wrap">
                  <a
                    href={`#/resources/${res.id}`}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
                  >
                    Xem chi tiết
                  </a>

                  {/* Tổ trưởng actions */}
                  {res.status === 'submitted' && canLeaderReview(res) && (
                    <>
                      <button
                        onClick={() => handleOpenAction(res, 'subject_leader_approve')}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition shadow-2xs cursor-pointer"
                      >
                        Tổ trưởng Duyệt
                      </button>
                      <button
                        onClick={() => handleOpenAction(res, 'subject_leader_revision')}
                        className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold transition shadow-2xs cursor-pointer"
                      >
                        Yêu cầu sửa
                      </button>
                    </>
                  )}

                  {/* BGH actions (Hiệu trưởng duyệt bất kỳ tổ nào, Phó hiệu trưởng duyệt các tổ phụ trách) */}
                  {res.status === 'pending_school_approval' && canSchoolReview(res) && (
                    <>
                      <button
                        onClick={() => handleOpenAction(res, 'school_approve')}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition shadow-2xs cursor-pointer"
                      >
                        BGH Phê duyệt
                      </button>
                      <button
                        onClick={() => handleOpenAction(res, 'school_revision')}
                        className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold transition shadow-2xs cursor-pointer"
                      >
                        Yêu cầu hiệu chỉnh
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 px-2">
              <p className="text-xs text-slate-500">
                Hiển thị <strong className="text-slate-700">{(safePage - 1) * PAGE_SIZE + 1}</strong>–
                <strong className="text-slate-700">{Math.min(safePage * PAGE_SIZE, filteredList.length)}</strong> /{' '}
                <strong className="text-slate-700">{filteredList.length}</strong> tài nguyên
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Trang trước
                </button>
                <span className="text-xs font-semibold text-slate-600 px-2">
                  Trang {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  Trang sau
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Action Dialog */}
      {dialogOpen && activeResource && (
        <ApprovalActionDialog
          isOpen={dialogOpen}
          actionType={actionType}
          resource={activeResource}
          onClose={() => setDialogOpen(false)}
          onConfirm={handleConfirmAction}
        />
      )}
    </div>
  );
}
