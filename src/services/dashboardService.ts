import { getSupabaseClient } from '../lib/supabase/client';
import { MockDatabaseStore } from '../lib/supabase/mockStore';
import { isFirebaseAuthenticated } from '../lib/firebase/client';
import { firestoreService } from '../lib/firebase/firestoreService';
import { userService } from './userService';
import { auditLogService } from './auditLogService';
import {
  getRoleInfo,
  getResourceStatusInfo,
  getUserDepartmentIds,
  isResourceInDepartments,
  removeVietnameseTones,
  formatVietnamDateTime,
} from '../utils/formatters';
import {
  Profile,
  DashboardFilterParams,
  DashboardData,
  DashboardTeacherStat,
  DashboardActivityItem,
  ApprovalProcessingTimes,
  AcademicYear,
  ApprovalHistory,
  Resource,
} from '../types';

function normalizeAcademicYearText(val?: string | null): string {
  if (!val) return '';
  return val.trim().replace(/[–—−]/g, '-').replace(/\s*-\s*/g, '-');
}

function getTimeRangeBounds(
  filters: Partial<DashboardFilterParams>,
  academicYears: AcademicYear[] = []
): { fromDate: Date | null; toDate: Date | null } {
  const now = new Date();
  let fromDate: Date | null = null;
  let toDate: Date | null = null;
  const timeRange = filters.timeRange || 'academic_year';

  if (timeRange === 'today') {
    fromDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (timeRange === '7days') {
    fromDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else if (timeRange === '30days') {
    fromDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  } else if (timeRange === 'this_month') {
    fromDate = new Date(now.getFullYear(), now.getMonth(), 1);
  } else if (timeRange === 'last_month') {
    fromDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    toDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
  } else if (timeRange === 'this_quarter') {
    const qMonth = Math.floor(now.getMonth() / 3) * 3;
    fromDate = new Date(now.getFullYear(), qMonth, 1);
  } else if (timeRange === '6months') {
    fromDate = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
  } else if (timeRange === 'this_year') {
    fromDate = new Date(now.getFullYear(), 0, 1);
  } else if (timeRange === 'academic_year') {
    // Khi chọn "Tất cả năm học" + "Cả năm học", không giới hạn ngày để hiển thị đầy đủ dữ liệu
    if (filters.academicYear === 'all') {
      return { fromDate: null, toDate: null };
    }
    const matchedYear =
      (filters.academicYear
        ? academicYears.find(
            (ay) => normalizeAcademicYearText(ay.name) === normalizeAcademicYearText(filters.academicYear)
          )
        : null) ||
      academicYears.find((ay) => ay.is_active) ||
      academicYears[0];
    if (matchedYear) {
      fromDate = new Date(matchedYear.start_date);
      toDate = new Date(matchedYear.end_date);
      toDate.setHours(23, 59, 59, 999);
    }
  } else if (timeRange === 'custom') {
    if (filters.startDate) fromDate = new Date(filters.startDate);
    if (filters.endDate) {
      toDate = new Date(filters.endDate);
      toDate.setHours(23, 59, 59, 999);
    }
  }

  return { fromDate, toDate };
}

function getTimeRangeLabel(filters: Partial<DashboardFilterParams>): string {
  switch (filters.timeRange) {
    case 'today':
      return 'Hôm nay';
    case '7days':
      return '7 ngày qua';
    case '30days':
      return '30 ngày qua';
    case 'this_month':
      return 'Tháng này';
    case 'last_month':
      return 'Tháng trước';
    case 'this_quarter':
      return 'Quý này';
    case '6months':
      return '6 tháng qua';
    case 'this_year':
      return `Năm ${new Date().getFullYear()}`;
    case 'academic_year':
      return filters.academicYear && filters.academicYear !== 'all'
        ? `Cả năm học (${filters.academicYear})`
        : 'Tất cả thời gian';
    case 'custom': {
      const start = filters.startDate || '...';
      const end = filters.endDate || '...';
      return `Từ ${start} đến ${end}`;
    }
    default:
      return 'Cả năm học';
  }
}

function applyDashboardFilters(
  resources: Resource[],
  filters: Partial<DashboardFilterParams>,
  allProfiles: Profile[],
  departments: Array<{ id: string; name: string }>,
  academicYears: AcademicYear[] = []
): Resource[] {
  let result = resources.filter((r) => r.status !== 'archived');

  if (filters.academicYear && filters.academicYear !== 'all') {
    const targetNorm = normalizeAcademicYearText(filters.academicYear);
    const matchedAY = academicYears.find(
      (ay) =>
        ay.id === filters.academicYear ||
        normalizeAcademicYearText(ay.name) === targetNorm
    );
    result = result.filter((r) => {
      if (r.school_year === filters.academicYear) return true;
      if (r.academic_year_id === filters.academicYear) return true;
      if (matchedAY && r.academic_year_id === matchedAY.id) return true;
      if (r.school_year && normalizeAcademicYearText(r.school_year) === targetNorm) return true;
      // Fallback: if neither school_year nor academic_year_id was populated on legacy rows, match by created_at within academic year bounds
      if (!r.school_year && !r.academic_year_id && matchedAY && r.created_at) {
        const created = new Date(r.created_at);
        const start = new Date(matchedAY.start_date);
        const end = new Date(matchedAY.end_date);
        end.setHours(23, 59, 59, 999);
        if (!isNaN(created.getTime()) && created >= start && created <= end) {
          return true;
        }
      }
      return false;
    });
  }

  if (filters.departmentId && filters.departmentId !== 'all') {
    result = result.filter((r) =>
      isResourceInDepartments(r, [filters.departmentId!], allProfiles, departments)
    );
  }

  if (filters.teacherId && filters.teacherId !== 'all') {
    result = result.filter(
      (r) => r.owner_id === filters.teacherId || r.teacher_id === filters.teacherId || r.owner?.id === filters.teacherId
    );
  }

  if (filters.subjectId && filters.subjectId !== 'all') {
    result = result.filter((r) => r.subject_id === filters.subjectId);
  }

  if (filters.gradeId && filters.gradeId !== 'all') {
    result = result.filter((r) => r.grade_id === filters.gradeId);
  }

  if (filters.resourceType && filters.resourceType !== 'all') {
    result = result.filter((r) => r.resource_type === filters.resourceType);
  }

  if (filters.status && filters.status !== 'all') {
    result = result.filter((r) => r.status === filters.status);
  }

  const { fromDate, toDate } = getTimeRangeBounds(filters, academicYears);
  if (fromDate || toDate) {
    result = result.filter((r) => {
      if (!r.created_at) return true;
      const created = new Date(r.created_at);
      if (isNaN(created.getTime())) return true;
      if (fromDate && created < fromDate) return false;
      if (toDate && created > toDate) return false;
      return true;
    });
  }

  return result;
}

function computeProcessingTimes(
  resources: Resource[],
  completedCount: number,
  processingCount: number
): ApprovalProcessingTimes {
  let totalLeaderHours = 0;
  let countLeader = 0;
  let totalSchoolHours = 0;
  let countSchool = 0;
  let totalFullHours = 0;
  let countFull = 0;

  resources.forEach((r) => {
    const startIso = r.submitted_at || r.created_at;
    if (!startIso) return;
    const subTime = new Date(startIso).getTime();
    if (isNaN(subTime)) return;

    if (r.subject_leader_reviewed_at) {
      const leadTime = new Date(r.subject_leader_reviewed_at).getTime();
      if (!isNaN(leadTime) && leadTime >= subTime) {
        totalLeaderHours += (leadTime - subTime) / (1000 * 60 * 60);
        countLeader += 1;
      }
    }

    const finalReviewIso = r.school_reviewed_at || r.approved_at;
    if (finalReviewIso) {
      const finalTime = new Date(finalReviewIso).getTime();
      if (!isNaN(finalTime) && finalTime >= subTime) {
        totalFullHours += (finalTime - subTime) / (1000 * 60 * 60);
        countFull += 1;

        if (r.subject_leader_reviewed_at) {
          const leadTime = new Date(r.subject_leader_reviewed_at).getTime();
          if (!isNaN(leadTime) && finalTime >= leadTime) {
            totalSchoolHours += (finalTime - leadTime) / (1000 * 60 * 60);
            countSchool += 1;
          }
        }
      }
    }
  });

  const round1 = (val: number) => Math.round(val * 10) / 10;

  return {
    avgSubjectLeaderHours: countLeader > 0 ? round1(totalLeaderHours / countLeader) : null,
    avgSchoolHours: countSchool > 0 ? round1(totalSchoolHours / countSchool) : null,
    avgTotalHours: countFull > 0 ? round1(totalFullHours / countFull) : null,
    completedCount,
    processingCount,
    hasEnoughData: countLeader > 0 || countFull > 0,
  };
}

function buildRecentActivities(resources: Resource[]): DashboardActivityItem[] {
  const sorted = [...resources]
    .sort((a, b) => {
      const ta = new Date(a.updated_at || a.approved_at || a.created_at || 0).getTime();
      const tb = new Date(b.updated_at || b.approved_at || b.created_at || 0).getTime();
      return tb - ta;
    })
    .slice(0, 8);

  return sorted.map((r) => {
    const statusInfo = getResourceStatusInfo(r.status);
    let actionText = 'đã cập nhật tài nguyên';
    if (r.status === 'approved') actionText = 'đã được phê duyệt tài nguyên';
    else if (r.status === 'pending_school_approval' || r.status === 'subject_leader_approved') {
      actionText = 'đã được tổ thẩm định tài nguyên';
    } else if (r.status === 'submitted') actionText = 'đã gửi duyệt tài nguyên';
    else if (r.status === 'revision_required') actionText = 'cần chỉnh sửa tài nguyên';
    else if (
      r.status === 'rejected' ||
      r.status === 'rejected_by_subject_leader' ||
      r.status === 'rejected_by_school'
    ) {
      actionText = 'bị từ chối tài nguyên';
    } else if (r.status === 'draft') actionText = 'đã tạo bản nháp tài nguyên';

    const ts = r.updated_at || r.approved_at || r.created_at || new Date().toISOString();
    return {
      id: `act-${r.id}`,
      userName: r.owner?.full_name || 'Giáo viên',
      userRole: r.owner?.role || 'TEACHER',
      actionText,
      resourceTitle: r.title,
      resourceId: r.id,
      statusBadge: { label: statusInfo.label, badgeClass: statusInfo.badgeClass },
      time: ts,
      timestamp: ts,
    };
  });
}

function buildTeacherStats(
  callerProfile: Profile,
  scopedResources: Resource[],
  allProfiles: Profile[],
  departments: Array<{ id: string; name: string }>,
  subjects: Array<{ id: string; name: string; department_id?: string | null }>,
  filters: Partial<DashboardFilterParams> = {},
  includeAllMembers: boolean = false
): DashboardTeacherStat[] {
  if (callerProfile.role === 'TEACHER') return [];

  const isSubjectLeader =
    callerProfile.role === 'SUBJECT_LEADER' || callerProfile.role === 'VICE_SUBJECT_LEADER';

  const deptNameById = new Map<string, string>();
  departments.forEach((d) => deptNameById.set(d.id.toLowerCase(), d.name));

  const subjectNameById = new Map<string, string>();
  subjects.forEach((s) => subjectNameById.set(s.id.toLowerCase(), s.name));

  // Determine target department IDs for member roster
  let targetDeptIds: string[] = [];
  if (isSubjectLeader) {
    targetDeptIds = getUserDepartmentIds(callerProfile);
  } else if (filters.departmentId && filters.departmentId !== 'all') {
    targetDeptIds = [filters.departmentId];
  } else if (callerProfile.role === 'VICE_PRINCIPAL') {
    targetDeptIds = getUserDepartmentIds(callerProfile);
  }
  const targetDeptSet = new Set(targetDeptIds.map((id) => id.toLowerCase()));

  // Build deduplicated roster of eligible profiles (merged by email when possible)
  const eligibleProfiles = allProfiles.filter((p) => {
    if (!['TEACHER', 'SUBJECT_LEADER', 'VICE_SUBJECT_LEADER'].includes(p.role)) {
      return false;
    }
    if (filters.teacherId && filters.teacherId !== 'all' && p.id !== filters.teacherId) {
      return false;
    }
    if (targetDeptSet.size > 0) {
      const pDeptIds = getUserDepartmentIds(p);
      return pDeptIds.some((dId) => targetDeptSet.has(dId.toLowerCase()));
    }
    return true;
  });

  // Deduplicate profiles by lowercase email (keeping all associated IDs for resource matching)
  const memberBuckets = new Map<
    string,
    {
      profile: Profile;
      ids: Set<string>;
      emailLower: string | null;
    }
  >();

  eligibleProfiles.forEach((p) => {
    const emailLower = p.email ? p.email.trim().toLowerCase() : null;
    const key = emailLower || p.id;
    const existing = memberBuckets.get(key);
    if (existing) {
      existing.ids.add(p.id);
      // Prefer profile with department/subject metadata if current one lacks it
      if (!existing.profile.department_id && p.department_id) {
        existing.profile = { ...existing.profile, department_id: p.department_id, department: p.department };
      }
      if (!existing.profile.subject_id && p.subject_id) {
        existing.profile = { ...existing.profile, subject_id: p.subject_id, subject: p.subject };
      }
    } else {
      memberBuckets.set(key, {
        profile: p,
        ids: new Set([p.id]),
        emailLower,
      });
    }
  });

  // Ensure any resource author in scopedResources (within target department scope) is also represented
  scopedResources.forEach((r) => {
    if (!r.owner && !r.owner_id) return;
    if (targetDeptSet.size > 0 && !isResourceInDepartments(r, targetDeptIds, allProfiles, departments)) {
      return;
    }
    const ownerEmailLower = r.owner?.email ? r.owner.email.trim().toLowerCase() : null;
    const ownerId = r.owner?.id || r.owner_id;
    const alreadyExists = Array.from(memberBuckets.values()).some(
      (b) => (ownerId && b.ids.has(ownerId)) || (ownerEmailLower && b.emailLower === ownerEmailLower)
    );
    if (!alreadyExists && ownerId) {
      const key = ownerEmailLower || ownerId;
      memberBuckets.set(key, {
        profile: {
          id: ownerId,
          full_name: r.owner?.full_name || 'Giáo viên',
          email: r.owner?.email || null,
          avatar_url: null,
          department_id: r.department_id,
          subject_id: r.subject_id,
          role: r.owner?.role || 'TEACHER',
          status: 'active',
          created_at: r.created_at,
          updated_at: r.updated_at,
          department: r.department || null,
          subject: r.subject || null,
        },
        ids: new Set([ownerId]),
        emailLower: ownerEmailLower,
      });
    }
  });

  const stats: DashboardTeacherStat[] = Array.from(memberBuckets.values()).map(({ profile: p, ids, emailLower }) => {
    const memberResources = scopedResources.filter((r) => {
      if (targetDeptSet.size > 0 && !isResourceInDepartments(r, targetDeptIds, allProfiles, departments)) {
        return false;
      }
      if (ids.has(r.owner_id)) return true;
      if (r.teacher_id && ids.has(r.teacher_id)) return true;
      if (r.owner?.id && ids.has(r.owner.id)) return true;
      if (emailLower && r.owner?.email && r.owner.email.trim().toLowerCase() === emailLower) return true;
      return false;
    });

    const approved = memberResources.filter((r) => r.status === 'approved').length;
    const pendingSchool = memberResources.filter(
      (r) => r.status === 'pending_school_approval' || r.status === 'subject_leader_approved'
    ).length;
    const pendingSubjectLeader = memberResources.filter((r) => r.status === 'submitted').length;
    const revisionRequired = memberResources.filter((r) => r.status === 'revision_required').length;
    const rejected = memberResources.filter(
      (r) =>
        r.status === 'rejected' ||
        r.status === 'rejected_by_subject_leader' ||
        r.status === 'rejected_by_school'
    ).length;
    const draft = memberResources.filter((r) => r.status === 'draft').length;

    const pDeptIds = getUserDepartmentIds(p);
    const resolvedDeptName =
      p.department?.name ||
      (p.department_id ? deptNameById.get(p.department_id.toLowerCase()) : undefined) ||
      (pDeptIds.length > 0 ? deptNameById.get(pDeptIds[0].toLowerCase()) : undefined) ||
      '—';

    const resolvedSubjectName =
      p.subject?.name ||
      (p.subject_id ? subjectNameById.get(p.subject_id.toLowerCase()) : undefined) ||
      '—';

    return {
      id: p.id,
      name: p.full_name,
      email: p.email,
      departmentName: resolvedDeptName,
      role: p.role,
      subjectName: resolvedSubjectName,
      total: memberResources.length,
      approved,
      pending: pendingSchool + pendingSubjectLeader,
      pendingSchool,
      pendingSubjectLeader,
      revisionRequired,
      rejected,
      draft,
    };
  });

  stats.sort((a, b) => {
    if (b.total !== a.total) return b.total - a.total;
    if (b.approved !== a.approved) return b.approved - a.approved;
    return a.name.localeCompare(b.name, 'vi');
  });

  // For Subject Leaders or explicit full export, return every member in the department (never truncate at 10)
  if (includeAllMembers || isSubjectLeader) {
    return stats;
  }

  return stats;
}

function escapeCsvCell(val: string | number | null | undefined): string {
  const raw = val === null || val === undefined ? '' : String(val);
  // Protect against spreadsheet formula injection on untrusted text values
  const safe = /^[=+\-@]/.test(raw) && isNaN(Number(raw)) ? `'${raw}` : raw;
  const clean = safe.replace(/"/g, '""');
  return `"${clean}"`;
}

function sanitizeFileSegment(text: string): string {
  return removeVietnameseTones(text)
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 50);
}

function triggerCsvDownload(rows: Array<Array<string | number>>, filename: string) {
  const csvContent =
    '\uFEFF' + rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const dashboardService = {
  /**
   * Section 13-18 & 25: Fetch comprehensive dashboard data
   */
  async getDashboardData(
    callerProfile: Profile | null,
    filters: Partial<DashboardFilterParams> = {}
  ): Promise<DashboardData> {
    if (!callerProfile) {
      throw new Error('Bạn cần đăng nhập để xem số liệu thống kê.');
    }

    if (isFirebaseAuthenticated()) {
      const [fbResourcesRes, fbDepts, fbSubs, fbGrades, fbTypes, fbYears, allProfiles] = await Promise.all([
        firestoreService.getResources(callerProfile, {
          page: 1,
          pageSize: 1500,
        }),
        firestoreService.getDepartments(),
        firestoreService.getSubjects(),
        firestoreService.getGrades(),
        firestoreService.getResourceTypes(true),
        firestoreService.getAcademicYears().catch(() => []),
        userService.getProfiles(callerProfile).catch(() => []),
      ]);

      if (fbResourcesRes && fbResourcesRes.data.length > 0) {
        const resources = fbResourcesRes.data;
        const departments = (fbDepts || []).map((d) => ({ id: d.id, name: d.name }));
        const subjects = (fbSubs || []).map((s) => ({ id: s.id, name: s.name, department_id: s.department_id || '' }));
        const grades = (fbGrades || []).map((g) => ({ id: g.id, name: g.name }));
        const types = (fbTypes || []).map((t) => ({ id: t.id, name: t.name, is_active: t.is_active }));
        const callerDeptIds = getUserDepartmentIds(callerProfile);

        let roleScopedResources = resources;
        if (callerProfile.role === 'TEACHER') {
          roleScopedResources = resources.filter((r) => r.status === 'approved' || r.owner_id === callerProfile.id);
        } else if (
          (callerProfile.role === 'SUBJECT_LEADER' || callerProfile.role === 'VICE_SUBJECT_LEADER') &&
          callerDeptIds.length > 0
        ) {
          roleScopedResources = resources.filter(
            (r) =>
              r.owner_id === callerProfile.id ||
              isResourceInDepartments(r, callerDeptIds, allProfiles, departments)
          );
        }

        const scopedResources = applyDashboardFilters(
          roleScopedResources,
          filters,
          allProfiles,
          departments,
          fbYears || []
        );

        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth();

        const myResources = resources.filter((r) => {
          if (r.owner_id === callerProfile.id || r.teacher_id === callerProfile.id) return true;
          if (callerProfile.email && r.owner?.email) {
            return r.owner.email.toLowerCase().trim() === callerProfile.email.toLowerCase().trim();
          }
          return false;
        });

        const kpis = {
          total: scopedResources.length,
          approved: scopedResources.filter((r) => r.status === 'approved').length,
          pendingSchool: scopedResources.filter(
            (r) => r.status === 'pending_school_approval' || r.status === 'subject_leader_approved'
          ).length,
          pendingSubjectLeader: scopedResources.filter((r) => r.status === 'submitted').length,
          revisionRequired: scopedResources.filter((r) => r.status === 'revision_required').length,
          rejected: scopedResources.filter(
            (r) =>
              r.status === 'rejected' ||
              r.status === 'rejected_by_subject_leader' ||
              r.status === 'rejected_by_school'
          ).length,
          draft: scopedResources.filter((r) => r.status === 'draft').length,
          createdThisMonth: scopedResources.filter((r) => {
            if (!r.created_at) return false;
            const d = new Date(r.created_at);
            return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
          }).length,
          approvedThisMonth: scopedResources.filter((r) => {
            if (!r.approved_at) return false;
            const d = new Date(r.approved_at);
            return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
          }).length,
          myTotal: myResources.length,
          myPending: myResources.filter(
            (r) =>
              r.status === 'submitted' ||
              r.status === 'pending_school_approval' ||
              r.status === 'subject_leader_approved'
          ).length,
          myApproved: myResources.filter((r) => r.status === 'approved').length,
        };

        const isSubjectLeader =
          callerProfile.role === 'SUBJECT_LEADER' || callerProfile.role === 'VICE_SUBJECT_LEADER';

        const visibleDepts =
          isSubjectLeader && callerDeptIds.length > 0
            ? departments.filter((d) => callerDeptIds.some((id) => id.toLowerCase() === d.id.toLowerCase()))
            : departments;

        const departmentStats = visibleDepts.map((dept) => {
          const deptRes = scopedResources.filter((r) =>
            isResourceInDepartments(r, [dept.id], allProfiles, departments)
          );
          return {
            id: dept.id,
            name: dept.name,
            total: deptRes.length,
            approved: deptRes.filter((r) => r.status === 'approved').length,
            pendingSchool: deptRes.filter(
              (r) => r.status === 'pending_school_approval' || r.status === 'subject_leader_approved'
            ).length,
            pendingSubjectLeader: deptRes.filter((r) => r.status === 'submitted').length,
            revision: deptRes.filter((r) => r.status === 'revision_required').length,
          };
        });

        const visibleSubjects =
          isSubjectLeader && callerDeptIds.length > 0
            ? subjects.filter((s) => callerDeptIds.some((id) => id.toLowerCase() === s.department_id.toLowerCase()))
            : subjects;

        const subjectStats = visibleSubjects
          .map((sub) => {
            const subRes = scopedResources.filter((r) => r.subject_id === sub.id);
            return {
              id: sub.id,
              name: sub.name,
              department_id: sub.department_id,
              total: subRes.length,
              approved: subRes.filter((r) => r.status === 'approved').length,
              pending: subRes.filter(
                (r) =>
                  r.status === 'submitted' ||
                  r.status === 'pending_school_approval' ||
                  r.status === 'subject_leader_approved'
              ).length,
            };
          })
          .filter((s) => s.total > 0 || callerProfile.role === 'ADMIN' || isSubjectLeader)
          .sort((a, b) => b.total - a.total);

        const gradeStats = grades.map((g) => {
          const gRes = scopedResources.filter((r) => r.grade_id === g.id);
          return {
            id: g.id,
            name: g.name,
            total: gRes.length,
            approved: gRes.filter((r) => r.status === 'approved').length,
          };
        });

        const typeNameSet = new Set<string>(types.map((t) => t.name));
        scopedResources.forEach((r) => {
          if (r.resource_type) typeNameSet.add(r.resource_type);
        });
        const resourceTypeStats = Array.from(typeNameSet)
          .map((typeName) => {
            const tRes = scopedResources.filter((r) => r.resource_type === typeName);
            return {
              name: typeName,
              total: tRes.length,
              approved: tRes.filter((r) => r.status === 'approved').length,
            };
          })
          .filter((t) => t.total > 0)
          .sort((a, b) => b.total - a.total);

        const statusDistribution = [
          { status: 'approved' as const, name: 'Đã duyệt', count: kpis.approved, percentage: kpis.total ? Math.round((kpis.approved / kpis.total) * 100) : 0, color: '#10b981' },
          { status: 'pending_school_approval' as const, name: 'Chờ BGH duyệt', count: kpis.pendingSchool, percentage: kpis.total ? Math.round((kpis.pendingSchool / kpis.total) * 100) : 0, color: '#6366f1' },
          { status: 'submitted' as const, name: 'Chờ Tổ duyệt', count: kpis.pendingSubjectLeader, percentage: kpis.total ? Math.round((kpis.pendingSubjectLeader / kpis.total) * 100) : 0, color: '#f59e0b' },
          { status: 'revision_required' as const, name: 'Cần sửa đổi', count: kpis.revisionRequired, percentage: kpis.total ? Math.round((kpis.revisionRequired / kpis.total) * 100) : 0, color: '#ec4899' },
          ...(kpis.rejected > 0
            ? [{ status: 'rejected' as const, name: 'Từ chối', count: kpis.rejected, percentage: kpis.total ? Math.round((kpis.rejected / kpis.total) * 100) : 0, color: '#ef4444' }]
            : []),
          { status: 'draft' as const, name: 'Bản nháp', count: kpis.draft, percentage: kpis.total ? Math.round((kpis.draft / kpis.total) * 100) : 0, color: '#94a3b8' },
        ];

        const timeline = [];
        for (let i = 5; i >= 0; i--) {
          const d = new Date(currentYear, currentMonth - i, 1);
          const mYear = d.getFullYear();
          const mMonth = d.getMonth();
          const label = `Thg ${mMonth + 1}/${mYear.toString().slice(2)}`;
          const created = scopedResources.filter((r) => {
            if (!r.created_at) return false;
            const rd = new Date(r.created_at);
            return rd.getFullYear() === mYear && rd.getMonth() === mMonth;
          }).length;
          const approved = scopedResources.filter((r) => {
            if (!r.approved_at) return false;
            const rd = new Date(r.approved_at);
            return rd.getFullYear() === mYear && rd.getMonth() === mMonth;
          }).length;
          timeline.push({ date: d.toISOString().slice(0, 10), label, created, approved });
        }

        const teacherStats = buildTeacherStats(
          callerProfile,
          scopedResources,
          allProfiles,
          departments,
          subjects,
          filters,
          true
        );

        const processingTimes = computeProcessingTimes(
          scopedResources,
          kpis.approved,
          kpis.pendingSchool + kpis.pendingSubjectLeader
        );

        return {
          kpis,
          statusDistribution,
          timeline,
          departmentStats,
          subjectStats,
          gradeStats,
          resourceTypeStats,
          teacherStats,
          processingTimes,
          pendingActions: scopedResources
            .filter(
              (r) =>
                r.status === 'submitted' ||
                r.status === 'pending_school_approval' ||
                r.status === 'subject_leader_approved'
            )
            .sort((a, b) => new Date(b.updated_at || b.created_at || 0).getTime() - new Date(a.updated_at || a.created_at || 0).getTime())
            .slice(0, 5),
          recentActivities: buildRecentActivities(scopedResources),
        };
      }
    }

    const client = getSupabaseClient();
    if (client) {
      try {
        // Fetch ALL non-archived resources from Supabase with pagination (handles > 1000 resources cleanly)
        // Includes school_year, academic_year_id, teacher_id, and review timestamps so filters & stats are 100% exact
        const selectColumns = `
          id,
          title,
          status,
          owner_id,
          teacher_id,
          department_id,
          subject_id,
          grade_id,
          school_year,
          academic_year_id,
          resource_type,
          created_at,
          updated_at,
          submitted_at,
          subject_leader_reviewed_at,
          school_reviewed_at,
          approved_at,
          owner:profiles!resources_owner_id_fkey(id, full_name, email, role),
          department:departments(id, name),
          subject:subjects(id, name),
          grade:grades(id, name)
        `;

        const fetchAllSupabaseResources = async (): Promise<{ data: Resource[] | null; error: any }> => {
          const pageSize = 1000;
          const allRows: Resource[] = [];
          let from = 0;

          while (from < 10000) {
            const { data: chunk, error } = await client
              .from('resources')
              .select(selectColumns)
              .neq('status', 'archived')
              .order('created_at', { ascending: false })
              .range(from, from + pageSize - 1);

            if (error) {
              return { data: null, error };
            }
            if (!chunk || chunk.length === 0) {
              break;
            }
            allRows.push(...(chunk as unknown as Resource[]));
            if (chunk.length < pageSize) {
              break;
            }
            from += pageSize;
          }

          return { data: allRows, error: null };
        };

        const [
          resResult,
          deptResult,
          subResult,
          gradeResult,
          typeResult,
          yearResult,
          allProfiles,
        ] = await Promise.all([
          fetchAllSupabaseResources(),
          client.from('departments').select('id, name').order('name'),
          client.from('subjects').select('id, name, department_id').order('name'),
          client.from('grades').select('id, name').order('name'),
          client.from('resource_types').select('id, name, is_active').order('name'),
          client.from('academic_years').select('*').order('name', { ascending: false }),
          userService.getProfiles(callerProfile).catch(() => []),
        ]);

        if (!resResult.error && resResult.data) {
          const resources = resResult.data;
          const departments = (deptResult.data || []) as { id: string; name: string }[];
          const subjects = (subResult.data || []) as { id: string; name: string; department_id: string }[];
          const grades = (gradeResult.data || []) as { id: string; name: string }[];
          const types = (typeResult.data || []) as { id: string; name: string; is_active: boolean }[];
          const years = (yearResult.data || []) as AcademicYear[];
          const callerDeptIds = getUserDepartmentIds(callerProfile);
          const isSubjectLeader =
            callerProfile.role === 'SUBJECT_LEADER' || callerProfile.role === 'VICE_SUBJECT_LEADER';

          // Filter by caller role scope if Teacher or Subject Leader
          let roleScopedResources = resources;
          if (callerProfile.role === 'TEACHER') {
            roleScopedResources = resources.filter(
              (r) => r.status === 'approved' || r.owner_id === callerProfile.id || r.teacher_id === callerProfile.id
            );
          } else if (isSubjectLeader && callerDeptIds.length > 0) {
            roleScopedResources = resources.filter(
              (r) =>
                r.owner_id === callerProfile.id ||
                isResourceInDepartments(r, callerDeptIds, allProfiles, departments)
            );
          }

          const scopedResources = applyDashboardFilters(
            roleScopedResources,
            filters,
            allProfiles,
            departments,
            years
          );

          const now = new Date();
          const currentYear = now.getFullYear();
          const currentMonth = now.getMonth();

          // Personal metrics (Tài nguyên của tôi)
          const myResources = resources.filter((r) => {
            if (r.owner_id === callerProfile.id || r.teacher_id === callerProfile.id) return true;
            if (callerProfile.email) {
              const cEmail = callerProfile.email.toLowerCase().trim();
              if (r.owner && r.owner.email && r.owner.email.toLowerCase().trim() === cEmail) return true;
            }
            return false;
          });
          const myTotal = myResources.length;
          const myApproved = myResources.filter((r) => r.status === 'approved').length;
          const myPending = myResources.filter(
            (r) => r.status === 'submitted' || r.status === 'pending_school_approval' || r.status === 'subject_leader_approved'
          ).length;

          // Calculate KPIs
          const kpis = {
            total: scopedResources.length,
            approved: scopedResources.filter((r) => r.status === 'approved').length,
            pendingSchool: scopedResources.filter(
              (r) => r.status === 'pending_school_approval' || r.status === 'subject_leader_approved'
            ).length,
            pendingSubjectLeader: scopedResources.filter((r) => r.status === 'submitted').length,
            revisionRequired: scopedResources.filter((r) => r.status === 'revision_required').length,
            rejected: scopedResources.filter(
              (r) => r.status === 'rejected' || r.status === 'rejected_by_subject_leader' || r.status === 'rejected_by_school'
            ).length,
            draft: scopedResources.filter((r) => r.status === 'draft').length,
            createdThisMonth: scopedResources.filter((r) => {
              if (!r.created_at) return false;
              const d = new Date(r.created_at);
              return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
            }).length,
            approvedThisMonth: scopedResources.filter((r) => {
              if (!r.approved_at) return false;
              const d = new Date(r.approved_at);
              return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
            }).length,
            myTotal,
            myPending,
            myApproved,
          };

          // Department Stats
          const visibleDepts =
            isSubjectLeader && callerDeptIds.length > 0
              ? departments.filter((d) => callerDeptIds.some((id) => id.toLowerCase() === d.id.toLowerCase()))
              : departments;

          const departmentStats = visibleDepts.map((dept) => {
            const deptRes = scopedResources.filter((r) =>
              isResourceInDepartments(r, [dept.id], allProfiles, departments)
            );
            return {
              id: dept.id,
              name: dept.name,
              total: deptRes.length,
              approved: deptRes.filter((r) => r.status === 'approved').length,
              pendingSchool: deptRes.filter((r) => r.status === 'pending_school_approval' || r.status === 'subject_leader_approved').length,
              pendingSubjectLeader: deptRes.filter((r) => r.status === 'submitted').length,
              revision: deptRes.filter((r) => r.status === 'revision_required').length,
            };
          });

          // Subject Stats
          const visibleSubjects =
            isSubjectLeader && callerDeptIds.length > 0
              ? subjects.filter((s) => callerDeptIds.some((id) => id.toLowerCase() === s.department_id.toLowerCase()))
              : subjects;

          const subjectStats = visibleSubjects
            .map((sub) => {
              const subRes = scopedResources.filter((r) => r.subject_id === sub.id);
              return {
                id: sub.id,
                name: sub.name,
                department_id: sub.department_id,
                total: subRes.length,
                approved: subRes.filter((r) => r.status === 'approved').length,
                pending: subRes.filter(
                  (r) =>
                    r.status === 'submitted' ||
                    r.status === 'pending_school_approval' ||
                    r.status === 'subject_leader_approved'
                ).length,
              };
            })
            .filter((s) => s.total > 0 || callerProfile.role === 'ADMIN' || isSubjectLeader)
            .sort((a, b) => b.total - a.total);

          // Grade Stats
          const gradeStats = grades.map((g) => {
            const gRes = scopedResources.filter((r) => r.grade_id === g.id);
            return {
              id: g.id,
              name: g.name,
              total: gRes.length,
              approved: gRes.filter((r) => r.status === 'approved').length,
            };
          });

          // Type Stats (includes any resource_type present in data even if inactive)
          const typeNameSet = new Set<string>(types.map((t) => t.name));
          scopedResources.forEach((r) => {
            if (r.resource_type) typeNameSet.add(r.resource_type);
          });
          const resourceTypeStats = Array.from(typeNameSet)
            .map((typeName) => {
              const tRes = scopedResources.filter((r) => r.resource_type === typeName);
              return {
                name: typeName,
                total: tRes.length,
                approved: tRes.filter((r) => r.status === 'approved').length,
              };
            })
            .filter((t) => t.total > 0)
            .sort((a, b) => b.total - a.total);

          // Status Distribution
          const statusDistribution = [
            { status: 'approved' as const, name: 'Đã duyệt', count: kpis.approved, percentage: kpis.total ? Math.round((kpis.approved / kpis.total) * 100) : 0, color: '#10b981' },
            { status: 'pending_school_approval' as const, name: 'Chờ BGH duyệt', count: kpis.pendingSchool, percentage: kpis.total ? Math.round((kpis.pendingSchool / kpis.total) * 100) : 0, color: '#6366f1' },
            { status: 'submitted' as const, name: 'Chờ Tổ duyệt', count: kpis.pendingSubjectLeader, percentage: kpis.total ? Math.round((kpis.pendingSubjectLeader / kpis.total) * 100) : 0, color: '#f59e0b' },
            { status: 'revision_required' as const, name: 'Cần sửa đổi', count: kpis.revisionRequired, percentage: kpis.total ? Math.round((kpis.revisionRequired / kpis.total) * 100) : 0, color: '#ec4899' },
            ...(kpis.rejected > 0
              ? [{ status: 'rejected' as const, name: 'Từ chối', count: kpis.rejected, percentage: kpis.total ? Math.round((kpis.rejected / kpis.total) * 100) : 0, color: '#ef4444' }]
              : []),
            { status: 'draft' as const, name: 'Bản nháp', count: kpis.draft, percentage: kpis.total ? Math.round((kpis.draft / kpis.total) * 100) : 0, color: '#94a3b8' },
          ];

          // Timeline (last 6 months)
          const timeline = [];
          for (let i = 5; i >= 0; i--) {
            const d = new Date(currentYear, currentMonth - i, 1);
            const mYear = d.getFullYear();
            const mMonth = d.getMonth();
            const label = `Thg ${mMonth + 1}/${mYear.toString().slice(2)}`;

            const created = scopedResources.filter((r) => {
              if (!r.created_at) return false;
              const rd = new Date(r.created_at);
              return rd.getFullYear() === mYear && rd.getMonth() === mMonth;
            }).length;

            const approved = scopedResources.filter((r) => {
              if (!r.approved_at) return false;
              const rd = new Date(r.approved_at);
              return rd.getFullYear() === mYear && rd.getMonth() === mMonth;
            }).length;

            timeline.push({ date: d.toISOString().slice(0, 10), label, created, approved });
          }

          const teacherStats = buildTeacherStats(
            callerProfile,
            scopedResources,
            allProfiles,
            departments,
            subjects,
            filters,
            true
          );

          const processingTimes = computeProcessingTimes(
            scopedResources,
            kpis.approved,
            kpis.pendingSchool + kpis.pendingSubjectLeader
          );

          return {
            kpis,
            statusDistribution,
            timeline,
            departmentStats,
            subjectStats,
            gradeStats,
            resourceTypeStats,
            teacherStats,
            processingTimes,
            pendingActions: scopedResources
              .filter(
                (r) =>
                  r.status === 'submitted' ||
                  r.status === 'pending_school_approval' ||
                  r.status === 'subject_leader_approved'
              )
              .sort((a, b) => new Date(b.updated_at || b.created_at || 0).getTime() - new Date(a.updated_at || a.created_at || 0).getTime())
              .slice(0, 5),
            recentActivities: buildRecentActivities(scopedResources),
          };
        }
      } catch (err) {
        console.warn('Supabase dashboard calculation fallback:', err);
      }
    }

    return MockDatabaseStore.getInstance().getDashboardStatistics(callerProfile, filters);
  },

  /**
   * Section 17: Fetch academic years from Supabase
   */
  async getAcademicYears(): Promise<AcademicYear[]> {
    if (isFirebaseAuthenticated()) {
      const fbYears = await firestoreService.getAcademicYears();
      if (fbYears && fbYears.length > 0) {
        return fbYears;
      }
    }

    const client = getSupabaseClient();
    if (client) {
      try {
        const { data, error } = await client
          .from('academic_years')
          .select('*')
          .order('name', { ascending: false });

        if (!error && data && data.length > 0) {
          return data as AcademicYear[];
        }
      } catch (err) {
        console.warn('Supabase getAcademicYears fallback:', err);
      }
    }

    return MockDatabaseStore.getInstance().getAcademicYears();
  },

  /**
   * Fetch approval history for resource or user from Supabase
   */
  async getApprovalHistory(
    resourceId?: string,
    callerProfile?: Profile | null
  ): Promise<ApprovalHistory[]> {
    if (isFirebaseAuthenticated()) {
      const fbHist = await firestoreService.getApprovalHistory(resourceId, callerProfile);
      if (fbHist && fbHist.length > 0) {
        return fbHist;
      }
    }

    const client = getSupabaseClient();
    if (client && callerProfile) {
      try {
        let query = client
          .from('approval_history')
          .select(`
            *,
            actor:profiles!approval_history_actor_id_fkey(id, full_name, role)
          `)
          .order('created_at', { ascending: false });

        if (resourceId) {
          query = query.eq('resource_id', resourceId);
        }

        const { data, error } = await query;
        if (!error && data) {
          return data as ApprovalHistory[];
        }
      } catch (err) {
        console.warn('Supabase getApprovalHistory fallback:', err);
      }
    }

    return MockDatabaseStore.getInstance().getApprovalHistory(resourceId, callerProfile);
  },

  /**
   * Xuất CSV thống kê tài nguyên số của các thành viên trong tổ chuyên môn
   * Hỗ trợ Tổ trưởng, Tổ phó chuyên môn (giới hạn trong tổ phụ trách) và BGH / Quản trị viên.
   * Includes UTF-8 BOM so Microsoft Excel opens Vietnamese characters cleanly.
   */
  async exportDepartmentMembersToCSV(
    callerProfile: Profile | null,
    filters: Partial<DashboardFilterParams> = {},
    fallbackData?: DashboardData | null
  ): Promise<{ memberCount: number; departmentName: string }> {
    if (
      !callerProfile ||
      !['ADMIN', 'SCHOOL_ADMIN', 'VICE_PRINCIPAL', 'SUBJECT_LEADER', 'VICE_SUBJECT_LEADER'].includes(
        callerProfile.role
      )
    ) {
      throw new Error(
        'Chỉ Tổ trưởng, Tổ phó chuyên môn, Ban Giám hiệu hoặc Quản trị viên mới có quyền xuất báo cáo thống kê thành viên.'
      );
    }

    const isSubjectLeader =
      callerProfile.role === 'SUBJECT_LEADER' || callerProfile.role === 'VICE_SUBJECT_LEADER';

    // Load fresh complete dashboard dataset (ensures full member roster including 0-resource members & detailed status breakdown)
    let reportData = fallbackData || null;
    try {
      reportData = await this.getDashboardData(callerProfile, filters);
    } catch (err) {
      console.warn('Failed to refresh dashboard data before CSV export, using current snapshot:', err);
    }

    if (!reportData) {
      throw new Error('Chưa có dữ liệu thống kê để xuất báo cáo.');
    }

    // Ensure full member breakdown even when fallback came from MockDatabaseStore (which may omit detailed breakdown fields)
    const allProfiles = await userService.getProfiles(callerProfile).catch(() => []);
    const allDepartments = isFirebaseAuthenticated()
      ? (await firestoreService.getDepartments().catch(() => [])) || []
      : [];
    const deptLookup = new Map<string, string>();
    allDepartments.forEach((d) => deptLookup.set(d.id.toLowerCase(), d.name));
    reportData.departmentStats.forEach((d) => deptLookup.set(d.id.toLowerCase(), d.name));

    const callerDeptIds = getUserDepartmentIds(callerProfile);
    let departmentLabel = 'Tất cả các tổ chuyên môn';
    if (isSubjectLeader) {
      const resolvedNames = callerDeptIds
        .map((id) => deptLookup.get(id.toLowerCase()))
        .filter(Boolean) as string[];
      departmentLabel =
        resolvedNames.length > 0
          ? resolvedNames.join(', ')
          : callerProfile.department?.name ||
            reportData.departmentStats[0]?.name ||
            'Tổ chuyên môn';
    } else if (filters.departmentId && filters.departmentId !== 'all') {
      departmentLabel = deptLookup.get(filters.departmentId.toLowerCase()) || 'Tổ chuyên môn đã chọn';
    }

    // Build member rows; if detailed fields are missing (e.g., MockDatabaseStore path), enrich from MockDatabaseStore resources
    let memberStats: DashboardTeacherStat[] = reportData.teacherStats || [];
    const needsEnrichment =
      memberStats.length === 0 ||
      memberStats.some((m) => m.pendingSchool === undefined || m.role === undefined);

    if (needsEnrichment) {
      const store = MockDatabaseStore.getInstance();
      const mockDepts = store.getDepartments(callerProfile).map((d) => ({ id: d.id, name: d.name }));
      const mockSubs = store.getSubjects(callerProfile).map((s) => ({
        id: s.id,
        name: s.name,
        department_id: s.department_id || '',
      }));
      const mockYears = store.getAcademicYears();
      const rawMockRes = store.getResources(callerProfile, { page: 1, pageSize: 5000 }).data;
      const mergedDepts = allDepartments.length > 0 ? allDepartments : mockDepts;
      const filteredMockRes = applyDashboardFilters(
        rawMockRes,
        filters,
        allProfiles,
        mergedDepts,
        mockYears
      );
      const computed = buildTeacherStats(
        callerProfile,
        filteredMockRes,
        allProfiles,
        mergedDepts,
        mockSubs,
        filters,
        true
      );
      if (computed.length >= memberStats.length) {
        memberStats = computed;
      }
    }

    const totalMembers = memberStats.length;
    const activeContributors = memberStats.filter((m) => m.total > 0).length;
    const participationRate =
      totalMembers > 0 ? Math.round((activeContributors / totalMembers) * 100) : 0;

    const sumTotal = memberStats.reduce((acc, m) => acc + m.total, 0);
    const sumApproved = memberStats.reduce((acc, m) => acc + m.approved, 0);
    const sumPendingSchool = memberStats.reduce((acc, m) => acc + (m.pendingSchool ?? 0), 0);
    const sumPendingLeader = memberStats.reduce(
      (acc, m) => acc + (m.pendingSubjectLeader ?? Math.max(0, m.pending - (m.pendingSchool ?? 0))),
      0
    );
    const sumRevision = memberStats.reduce((acc, m) => acc + (m.revisionRequired ?? 0), 0);
    const sumRejected = memberStats.reduce((acc, m) => acc + (m.rejected ?? 0), 0);
    const sumDraft = memberStats.reduce((acc, m) => acc + (m.draft ?? 0), 0);
    const overallApprovalRate = sumTotal > 0 ? Math.round((sumApproved / sumTotal) * 100) : 0;

    const roleInfo = getRoleInfo(callerProfile.role);
    const academicYearLabel =
      filters.academicYear && filters.academicYear !== 'all'
        ? filters.academicYear
        : 'Tất cả năm học';

    const rows: Array<Array<string | number>> = [];

    // Header metadata
    rows.push(['BÁO CÁO THỐNG KÊ TÀI NGUYÊN SỐ CÁC THÀNH VIÊN TRONG TỔ CHUYÊN MÔN']);
    rows.push(['Trường TH&THCS Nguyễn Đình Anh – Hệ thống Quản lý Tài nguyên số']);
    rows.push(['Tổ chuyên môn:', departmentLabel]);
    rows.push(['Năm học:', academicYearLabel]);
    rows.push(['Khoảng thời gian:', getTimeRangeLabel(filters)]);
    rows.push(['Thời điểm xuất báo cáo:', formatVietnamDateTime(new Date().toISOString())]);
    rows.push(['Người xuất:', `${callerProfile.full_name} (${roleInfo.label})`]);
    rows.push([]);

    // Section I: Department Overview
    rows.push(['I. TỔNG QUAN TÀI NGUYÊN SỐ CỦA TỔ']);
    rows.push(['Chỉ số', 'Giá trị']);
    rows.push(['Tổng số thành viên trong tổ', totalMembers]);
    rows.push(['Số thành viên đã đóng góp tài nguyên', `${activeContributors}/${totalMembers} (${participationRate}%)`]);
    rows.push(['Tổng số tài nguyên số', sumTotal]);
    rows.push(['Đã phê duyệt', sumApproved]);
    rows.push(['Chờ Ban Giám hiệu duyệt', sumPendingSchool]);
    rows.push(['Chờ Tổ trưởng duyệt', sumPendingLeader]);
    rows.push(['Yêu cầu chỉnh sửa', sumRevision]);
    rows.push(['Từ chối phê duyệt', sumRejected]);
    rows.push(['Bản nháp', sumDraft]);
    rows.push(['Tỷ lệ phê duyệt chung (%)', `${overallApprovalRate}%`]);
    rows.push([]);

    // Section II: Detailed per-member breakdown
    rows.push(['II. THỐNG KÊ CHI TIẾT TÀI NGUYÊN SỐ THEO TỪNG THÀNH VIÊN']);
    rows.push([
      'STT',
      'Họ và tên',
      'Email',
      'Vai trò',
      'Tổ chuyên môn',
      'Bộ môn',
      'Tổng tài nguyên',
      'Đã phê duyệt',
      'Chờ BGH duyệt',
      'Chờ Tổ trưởng duyệt',
      'Yêu cầu chỉnh sửa',
      'Từ chối',
      'Bản nháp',
      'Tỷ lệ duyệt (%)',
    ]);

    memberStats.forEach((m, idx) => {
      const mPendingSchool = m.pendingSchool ?? 0;
      const mPendingLeader = m.pendingSubjectLeader ?? Math.max(0, m.pending - mPendingSchool);
      const mRevision = m.revisionRequired ?? 0;
      const mRejected = m.rejected ?? 0;
      const mDraft = m.draft ?? 0;
      const approvalRate = m.total > 0 ? Math.round((m.approved / m.total) * 100) : 0;

      rows.push([
        idx + 1,
        m.name,
        m.email || '',
        getRoleInfo(m.role).label,
        m.departmentName || departmentLabel,
        m.subjectName || '—',
        m.total,
        m.approved,
        mPendingSchool,
        mPendingLeader,
        mRevision,
        mRejected,
        mDraft,
        `${approvalRate}%`,
      ]);
    });

    // Summary footer row
    rows.push([
      '',
      'TỔNG CỘNG',
      '',
      `${totalMembers} thành viên`,
      departmentLabel,
      '',
      sumTotal,
      sumApproved,
      sumPendingSchool,
      sumPendingLeader,
      sumRevision,
      sumRejected,
      sumDraft,
      `${overallApprovalRate}%`,
    ]);

    // Section III: Subject breakdown within the department
    if (reportData.subjectStats && reportData.subjectStats.length > 0) {
      rows.push([]);
      rows.push(['III. THỐNG KÊ THEO BỘ MÔN TRONG TỔ']);
      rows.push(['Bộ môn', 'Tổng tài nguyên', 'Đã phê duyệt', 'Đang chờ thẩm định']);
      reportData.subjectStats.forEach((s) => {
        rows.push([s.name, s.total, s.approved, s.pending]);
      });
    }

    // Section IV: Resource type breakdown
    if (reportData.resourceTypeStats && reportData.resourceTypeStats.length > 0) {
      rows.push([]);
      rows.push(['IV. THỐNG KÊ THEO LOẠI HỌC LIỆU']);
      rows.push(['Loại học liệu', 'Tổng tài nguyên', 'Đã phê duyệt']);
      reportData.resourceTypeStats.forEach((t) => {
        rows.push([t.name, t.total, t.approved]);
      });
    }

    const deptSlug = sanitizeFileSegment(departmentLabel) || 'To_Chuyen_Mon';
    const dateStamp = new Date().toISOString().slice(0, 10);
    const filename = `Thong_Ke_Tai_Nguyen_Thanh_Vien_${deptSlug}_${dateStamp}.csv`;

    triggerCsvDownload(rows, filename);

    // Non-blocking audit log
    auditLogService
      .logAction(
        callerProfile.id,
        'EXPORT',
        'DASHBOARD',
        callerProfile.department_id || null,
        {
          reportType: 'DEPARTMENT_MEMBERS_CSV',
          departmentName: departmentLabel,
          memberCount: totalMembers,
          academicYear: academicYearLabel,
        },
        `Xuất CSV thống kê tài nguyên số thành viên ${departmentLabel} (${totalMembers} thành viên)`
      )
      .catch(() => {});

    return { memberCount: totalMembers, departmentName: departmentLabel };
  },

  /**
   * Xuất CSV thống kê tài nguyên số của giáo viên toàn trường
   * Dành riêng cho Hiệu trưởng (SCHOOL_ADMIN) và Quản trị viên (ADMIN).
   * Luôn tổng hợp toàn bộ giáo viên thuộc tất cả các tổ chuyên môn trong nhà trường
   * (kể cả giáo viên chưa đóng góp tài nguyên), có UTF-8 BOM tương thích Microsoft Excel.
   */
  async exportSchoolWideTeachersToCSV(
    callerProfile: Profile | null,
    filters: Partial<DashboardFilterParams> = {},
    fallbackData?: DashboardData | null
  ): Promise<{ teacherCount: number; departmentCount: number; totalResources: number }> {
    if (!callerProfile || !['ADMIN', 'SCHOOL_ADMIN'].includes(callerProfile.role)) {
      throw new Error(
        'Chỉ Hiệu trưởng hoặc Quản trị viên mới có quyền xuất báo cáo thống kê tài nguyên số giáo viên toàn trường.'
      );
    }

    // Luôn xuất phạm vi toàn trường (tất cả tổ chuyên môn và tất cả giáo viên), giữ nguyên bộ lọc thời gian/năm học/môn/khối/loại học liệu
    const schoolWideFilters: Partial<DashboardFilterParams> = {
      ...filters,
      departmentId: 'all',
      teacherId: 'all',
    };

    let reportData: DashboardData | null = null;
    try {
      reportData = await this.getDashboardData(callerProfile, schoolWideFilters);
    } catch (err) {
      console.warn('Failed to refresh school-wide dashboard data before CSV export, using fallback:', err);
      reportData = fallbackData || null;
    }

    if (!reportData) {
      throw new Error('Chưa có dữ liệu thống kê toàn trường để xuất báo cáo.');
    }

    let teacherStats: DashboardTeacherStat[] = reportData.teacherStats || [];
    const needsEnrichment =
      teacherStats.length === 0 ||
      teacherStats.some((m) => m.pendingSchool === undefined || m.role === undefined);

    if (needsEnrichment) {
      const allProfiles = await userService.getProfiles(callerProfile).catch(() => []);
      const fbDepts = isFirebaseAuthenticated()
        ? (await firestoreService.getDepartments().catch(() => [])) || []
        : [];
      const store = MockDatabaseStore.getInstance();
      const mockDepts = store.getDepartments(callerProfile).map((d) => ({ id: d.id, name: d.name }));
      const mockSubs = store.getSubjects(callerProfile).map((s) => ({
        id: s.id,
        name: s.name,
        department_id: s.department_id || '',
      }));
      const mockYears = store.getAcademicYears();
      const rawMockRes = store.getResources(callerProfile, { page: 1, pageSize: 5000 }).data;
      const mergedDepts = fbDepts.length > 0 ? fbDepts : mockDepts;
      const filteredMockRes = applyDashboardFilters(
        rawMockRes,
        schoolWideFilters,
        allProfiles,
        mergedDepts,
        mockYears
      );
      const computed = buildTeacherStats(
        callerProfile,
        filteredMockRes,
        allProfiles,
        mergedDepts,
        mockSubs,
        schoolWideFilters,
        true
      );
      if (computed.length >= teacherStats.length) {
        teacherStats = computed;
      }
    }

    // Sắp xếp theo Tổ chuyên môn -> Tổng tài nguyên giảm dần -> Đã duyệt giảm dần -> Họ tên
    const sortedTeachers = [...teacherStats].sort((a, b) => {
      const deptA = a.departmentName || '—';
      const deptB = b.departmentName || '—';
      const deptCmp = deptA.localeCompare(deptB, 'vi');
      if (deptCmp !== 0) return deptCmp;
      if (b.total !== a.total) return b.total - a.total;
      if (b.approved !== a.approved) return b.approved - a.approved;
      return a.name.localeCompare(b.name, 'vi');
    });

    const totalTeachers = sortedTeachers.length;
    const activeContributors = sortedTeachers.filter((t) => t.total > 0).length;
    const participationRate =
      totalTeachers > 0 ? Math.round((activeContributors / totalTeachers) * 100) : 0;

    const sumTotal = sortedTeachers.reduce((acc, t) => acc + t.total, 0);
    const sumApproved = sortedTeachers.reduce((acc, t) => acc + t.approved, 0);
    const sumPendingSchool = sortedTeachers.reduce((acc, t) => acc + (t.pendingSchool ?? 0), 0);
    const sumPendingLeader = sortedTeachers.reduce(
      (acc, t) => acc + (t.pendingSubjectLeader ?? Math.max(0, t.pending - (t.pendingSchool ?? 0))),
      0
    );
    const sumRevision = sortedTeachers.reduce((acc, t) => acc + (t.revisionRequired ?? 0), 0);
    const sumRejected = sortedTeachers.reduce((acc, t) => acc + (t.rejected ?? 0), 0);
    const sumDraft = sortedTeachers.reduce((acc, t) => acc + (t.draft ?? 0), 0);
    const overallApprovalRate = sumTotal > 0 ? Math.round((sumApproved / sumTotal) * 100) : 0;

    // Tổng hợp theo từng tổ chuyên môn từ danh sách giáo viên toàn trường
    const deptGroupsMap = new Map<
      string,
      {
        departmentName: string;
        teacherCount: number;
        activeContributors: number;
        total: number;
        approved: number;
        pendingSchool: number;
        pendingSubjectLeader: number;
        revisionRequired: number;
        rejected: number;
        draft: number;
      }
    >();

    // Khởi tạo trước tất cả tổ chuyên môn từ reportData.departmentStats để không bỏ sót tổ nào
    (reportData.departmentStats || []).forEach((d) => {
      if (d.name && !deptGroupsMap.has(d.name)) {
        deptGroupsMap.set(d.name, {
          departmentName: d.name,
          teacherCount: 0,
          activeContributors: 0,
          total: 0,
          approved: 0,
          pendingSchool: 0,
          pendingSubjectLeader: 0,
          revisionRequired: 0,
          rejected: 0,
          draft: 0,
        });
      }
    });

    sortedTeachers.forEach((t) => {
      const deptName = t.departmentName || 'Chưa phân tổ';
      let entry = deptGroupsMap.get(deptName);
      if (!entry) {
        entry = {
          departmentName: deptName,
          teacherCount: 0,
          activeContributors: 0,
          total: 0,
          approved: 0,
          pendingSchool: 0,
          pendingSubjectLeader: 0,
          revisionRequired: 0,
          rejected: 0,
          draft: 0,
        };
        deptGroupsMap.set(deptName, entry);
      }
      const mPendingSchool = t.pendingSchool ?? 0;
      const mPendingLeader = t.pendingSubjectLeader ?? Math.max(0, t.pending - mPendingSchool);
      entry.teacherCount += 1;
      if (t.total > 0) entry.activeContributors += 1;
      entry.total += t.total;
      entry.approved += t.approved;
      entry.pendingSchool += mPendingSchool;
      entry.pendingSubjectLeader += mPendingLeader;
      entry.revisionRequired += t.revisionRequired ?? 0;
      entry.rejected += t.rejected ?? 0;
      entry.draft += t.draft ?? 0;
    });

    const deptSummaries = Array.from(deptGroupsMap.values()).sort((a, b) =>
      a.departmentName.localeCompare(b.departmentName, 'vi')
    );
    const departmentCount = deptSummaries.length;

    const roleInfo = getRoleInfo(callerProfile.role);
    const academicYearLabel =
      schoolWideFilters.academicYear && schoolWideFilters.academicYear !== 'all'
        ? schoolWideFilters.academicYear
        : 'Tất cả năm học';

    const rows: Array<Array<string | number>> = [];

    // Header metadata
    rows.push(['BÁO CÁO THỐNG KÊ TÀI NGUYÊN SỐ CỦA GIÁO VIÊN TOÀN TRƯỜNG']);
    rows.push(['Trường TH&THCS Nguyễn Đình Anh – Hệ thống Quản lý Tài nguyên số']);
    rows.push(['Phạm vi:', 'Toàn trường (Tất cả tổ chuyên môn)']);
    rows.push(['Năm học:', academicYearLabel]);
    rows.push(['Khoảng thời gian:', getTimeRangeLabel(schoolWideFilters)]);
    rows.push(['Thời điểm xuất báo cáo:', formatVietnamDateTime(new Date().toISOString())]);
    rows.push(['Người xuất:', `${callerProfile.full_name} (${roleInfo.label})`]);
    rows.push([]);

    // Section I: School-wide overview
    rows.push(['I. TỔNG QUAN GIÁO VIÊN & TÀI NGUYÊN SỐ TOÀN TRƯỜNG']);
    rows.push(['Chỉ số', 'Giá trị']);
    rows.push(['Tổng số tổ chuyên môn', departmentCount]);
    rows.push(['Tổng số giáo viên toàn trường', totalTeachers]);
    rows.push([
      'Số giáo viên đã đóng góp tài nguyên',
      `${activeContributors}/${totalTeachers} (${participationRate}%)`,
    ]);
    rows.push(['Tổng số tài nguyên số', sumTotal]);
    rows.push(['Đã phê duyệt', sumApproved]);
    rows.push(['Chờ Ban Giám hiệu duyệt', sumPendingSchool]);
    rows.push(['Chờ Tổ trưởng duyệt', sumPendingLeader]);
    rows.push(['Yêu cầu chỉnh sửa', sumRevision]);
    rows.push(['Từ chối phê duyệt', sumRejected]);
    rows.push(['Bản nháp', sumDraft]);
    rows.push(['Tỷ lệ phê duyệt chung (%)', `${overallApprovalRate}%`]);
    rows.push([]);

    // Section II: Per-department summary
    rows.push(['II. TỔNG HỢP THEO TỪNG TỔ CHUYÊN MÔN']);
    rows.push([
      'STT',
      'Tổ chuyên môn',
      'Tổng số GV',
      'GV đã đóng góp',
      'Tỷ lệ tham gia (%)',
      'Tổng tài nguyên',
      'Đã phê duyệt',
      'Chờ BGH duyệt',
      'Chờ Tổ trưởng duyệt',
      'Yêu cầu chỉnh sửa',
      'Từ chối',
      'Bản nháp',
      'Tỷ lệ duyệt (%)',
    ]);

    deptSummaries.forEach((d, idx) => {
      const deptPartRate =
        d.teacherCount > 0 ? Math.round((d.activeContributors / d.teacherCount) * 100) : 0;
      const deptApprovalRate = d.total > 0 ? Math.round((d.approved / d.total) * 100) : 0;
      rows.push([
        idx + 1,
        d.departmentName,
        d.teacherCount,
        d.activeContributors,
        `${deptPartRate}%`,
        d.total,
        d.approved,
        d.pendingSchool,
        d.pendingSubjectLeader,
        d.revisionRequired,
        d.rejected,
        d.draft,
        `${deptApprovalRate}%`,
      ]);
    });

    rows.push([
      '',
      'TỔNG CỘNG TOÀN TRƯỜNG',
      totalTeachers,
      activeContributors,
      `${participationRate}%`,
      sumTotal,
      sumApproved,
      sumPendingSchool,
      sumPendingLeader,
      sumRevision,
      sumRejected,
      sumDraft,
      `${overallApprovalRate}%`,
    ]);
    rows.push([]);

    // Section III: Detailed per-teacher breakdown across the entire school
    rows.push(['III. THỐNG KÊ CHI TIẾT TÀI NGUYÊN SỐ TỪNG GIÁO VIÊN TOÀN TRƯỜNG']);
    rows.push([
      'STT',
      'Họ và tên',
      'Email',
      'Vai trò',
      'Tổ chuyên môn',
      'Bộ môn',
      'Tổng tài nguyên',
      'Đã phê duyệt',
      'Chờ BGH duyệt',
      'Chờ Tổ trưởng duyệt',
      'Yêu cầu chỉnh sửa',
      'Từ chối',
      'Bản nháp',
      'Tỷ lệ duyệt (%)',
    ]);

    sortedTeachers.forEach((t, idx) => {
      const tPendingSchool = t.pendingSchool ?? 0;
      const tPendingLeader = t.pendingSubjectLeader ?? Math.max(0, t.pending - tPendingSchool);
      const tRevision = t.revisionRequired ?? 0;
      const tRejected = t.rejected ?? 0;
      const tDraft = t.draft ?? 0;
      const approvalRate = t.total > 0 ? Math.round((t.approved / t.total) * 100) : 0;

      rows.push([
        idx + 1,
        t.name,
        t.email || '',
        getRoleInfo(t.role).label,
        t.departmentName || '—',
        t.subjectName || '—',
        t.total,
        t.approved,
        tPendingSchool,
        tPendingLeader,
        tRevision,
        tRejected,
        tDraft,
        `${approvalRate}%`,
      ]);
    });

    rows.push([
      '',
      'TỔNG CỘNG TOÀN TRƯỜNG',
      '',
      `${totalTeachers} giáo viên`,
      `${departmentCount} tổ chuyên môn`,
      '',
      sumTotal,
      sumApproved,
      sumPendingSchool,
      sumPendingLeader,
      sumRevision,
      sumRejected,
      sumDraft,
      `${overallApprovalRate}%`,
    ]);

    const dateStamp = new Date().toISOString().slice(0, 10);
    const filename = `Thong_Ke_Tai_Nguyen_Giao_Vien_Toan_Truong_${dateStamp}.csv`;

    triggerCsvDownload(rows, filename);

    // Non-blocking audit log
    auditLogService
      .logAction(
        callerProfile.id,
        'EXPORT',
        'DASHBOARD',
        null,
        {
          reportType: 'SCHOOL_WIDE_TEACHERS_CSV',
          teacherCount: totalTeachers,
          departmentCount,
          totalResources: sumTotal,
          academicYear: academicYearLabel,
        },
        `Xuất CSV thống kê tài nguyên số giáo viên toàn trường (${totalTeachers} giáo viên, ${departmentCount} tổ chuyên môn)`
      )
      .catch(() => {});

    return {
      teacherCount: totalTeachers,
      departmentCount,
      totalResources: sumTotal,
    };
  },

  /**
   * Section 24: Xuất báo cáo thống kê CSV cho BGH & ADMIN
   * Includes UTF-8 BOM so Excel opens Vietnamese characters cleanly
   */
  exportReportToCSV(data: DashboardData, callerProfile: Profile | null) {
    if (!callerProfile || !['ADMIN', 'SCHOOL_ADMIN', 'VICE_PRINCIPAL'].includes(callerProfile.role)) {
      throw new Error('Chỉ Hiệu trưởng, Phó hiệu trưởng hoặc Quản trị viên mới có quyền xuất báo cáo tổng hợp toàn trường.');
    }

    const rows: Array<Array<string | number>> = [];

    // Header
    rows.push(['BÁO CÁO THỐNG KÊ TÀI NGUYÊN SỐ GIÁO VIÊN']);
    rows.push(['Trường TH&THCS Nguyễn Đình Anh – Hệ thống Quản lý Tài nguyên số']);
    rows.push(['Thời điểm xuất báo cáo:', formatVietnamDateTime(new Date().toISOString())]);
    rows.push(['Người xuất:', `${callerProfile.full_name} (${getRoleInfo(callerProfile.role).label})`]);
    rows.push([]);

    // 1. TỔNG QUAN KPI
    rows.push(['I. TỔNG QUAN CHỈ SỐ KPI']);
    rows.push(['Chỉ số', 'Số lượng']);
    rows.push(['Tổng tài nguyên', data.kpis.total]);
    rows.push(['Đã phê duyệt', data.kpis.approved]);
    rows.push(['Chờ Ban Giám hiệu duyệt', data.kpis.pendingSchool]);
    rows.push(['Chờ Tổ trưởng chuyên môn duyệt', data.kpis.pendingSubjectLeader]);
    rows.push(['Yêu cầu chỉnh sửa', data.kpis.revisionRequired]);
    rows.push(['Từ chối phê duyệt', data.kpis.rejected]);
    rows.push(['Bản nháp', data.kpis.draft]);
    rows.push(['Tạo mới trong tháng này', data.kpis.createdThisMonth]);
    rows.push(['Duyệt trong tháng này', data.kpis.approvedThisMonth]);
    rows.push([]);

    // 2. THỐNG KÊ THEO TỔ CHUYÊN MÔN
    rows.push(['II. THỐNG KÊ THEO TỔ CHUYÊN MÔN']);
    rows.push(['Tổ chuyên môn', 'Tổng tài nguyên', 'Đã duyệt', 'Chờ BGH', 'Chờ Tổ trưởng', 'Cần chỉnh sửa']);
    data.departmentStats.forEach((d) => {
      rows.push([
        d.name,
        d.total,
        d.approved,
        d.pendingSchool,
        d.pendingSubjectLeader,
        d.revision,
      ]);
    });
    rows.push([]);

    // 3. THỐNG KÊ THEO BỘ MÔN
    rows.push(['III. THỐNG KÊ THEO BỘ MÔN']);
    rows.push(['Bộ môn', 'Tổng tài nguyên', 'Đã duyệt', 'Đang chờ thẩm định']);
    data.subjectStats.forEach((s) => {
      rows.push([s.name, s.total, s.approved, s.pending]);
    });
    rows.push([]);

    // 4. THỐNG KÊ THEO KHỐI LỚP
    rows.push(['IV. THỐNG KÊ THEO KHỐI LỚP']);
    rows.push(['Khối lớp', 'Tổng tài nguyên', 'Đã duyệt']);
    data.gradeStats.forEach((g) => {
      rows.push([g.name, g.total, g.approved]);
    });
    rows.push([]);

    // 5. THỐNG KÊ THEO LOẠI HỌC LIỆU
    rows.push(['V. THỐNG KÊ THEO LOẠI HỌC LIỆU']);
    rows.push(['Loại học liệu', 'Tổng tài nguyên', 'Đã duyệt']);
    data.resourceTypeStats.forEach((t) => {
      rows.push([t.name, t.total, t.approved]);
    });

    // 6. THỐNG KÊ THEO GIÁO VIÊN
    if (data.teacherStats && data.teacherStats.length > 0) {
      rows.push([]);
      rows.push(['VI. THỐNG KÊ ĐÓNG GÓP THEO GIÁO VIÊN']);
      rows.push(['STT', 'Họ và tên', 'Email', 'Tổ chuyên môn', 'Tổng tài nguyên', 'Đã duyệt', 'Đang chờ duyệt', 'Tỷ lệ duyệt (%)']);
      data.teacherStats.forEach((t, idx) => {
        const rate = t.total > 0 ? Math.round((t.approved / t.total) * 100) : 0;
        rows.push([
          idx + 1,
          t.name,
          t.email || '',
          t.departmentName,
          t.total,
          t.approved,
          t.pending,
          `${rate}%`,
        ]);
      });
    }

    triggerCsvDownload(
      rows,
      `Bao_Cao_Thong_Ke_Tai_Nguyen_${new Date().toISOString().slice(0, 10)}.csv`
    );
  },
};
