"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  getSchools,
  createSchool,
  updateSchool,
  toggleSchoolActive,
  deleteSchool,
  type SchoolItem,
  type CreateSchoolRequest,
} from "@/services/schools/schools";
import { createUserWithInitialPassword } from "@/services/users/users";
import { useProfile } from "@/providers/ProfileProvider";

export default function SchoolsManagementPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isSuperAdmin, loading: profileLoading } = useProfile();

  useEffect(() => {
    if (!profileLoading && !isSuperAdmin) {
      router.replace("/dashboard");
    }
  }, [profileLoading, isSuperAdmin, router]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [regencyFilter, setRegencyFilter] = useState("");

  // Dialog States
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSchool, setEditingSchool] = useState<SchoolItem | null>(null);
  const [isAdminDialogOpen, setIsAdminDialogOpen] = useState(false);
  const [targetSchoolForAdmin, setTargetSchoolForAdmin] = useState<SchoolItem | null>(null);

  // Form State
  const [formName, setFormName] = useState("");
  const [formCode, setFormCode] = useState("");
  const [formNpsn, setFormNpsn] = useState("");
  const [formAddress, setFormAddress] = useState("");
  const [formDistrict, setFormDistrict] = useState("");
  const [formRegency, setFormRegency] = useState("Probolinggo");
  const [formProvince, setFormProvince] = useState("Jawa Timur");
  const [formLogoUrl, setFormLogoUrl] = useState("");
  const [formActive, setFormActive] = useState(true);

  // School Admin Creation State
  const [adminFullName, setAdminFullName] = useState("");
  const [adminUsername, setAdminUsername] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminRoleCode, setAdminRoleCode] = useState("HEADMASTER");
  const [createdAdminResult, setCreatedAdminResult] = useState<{
    fullName: string;
    username: string;
    initialPassword: string;
  } | null>(null);

  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Fetch schools
  const {
    data: schools = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["admin", "schools"],
    queryFn: () => getSchools(true),
  });

  const uniqueRegencies = useMemo(() => {
    const set = new Set<string>();
    schools.forEach((s) => {
      if (s.regency) set.add(s.regency);
    });
    return Array.from(set);
  }, [schools]);

  const filteredSchools = useMemo(() => {
    const q = search.trim().toLowerCase();
    return schools.filter((s) => {
      const matchSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.code && s.code.toLowerCase().includes(q)) ||
        (s.npsn && s.npsn.toLowerCase().includes(q)) ||
        (s.district && s.district.toLowerCase().includes(q)) ||
        (s.regency && s.regency.toLowerCase().includes(q));

      const matchStatus =
        !statusFilter ||
        (statusFilter === "ACTIVE" ? s.is_active : !s.is_active);

      const matchRegency = !regencyFilter || s.regency === regencyFilter;

      return matchSearch && matchStatus && matchRegency;
    });
  }, [schools, search, statusFilter, regencyFilter]);

  // Aggregated Macro Stats
  const macroStats = useMemo(() => {
    let activeSchools = 0;
    let totalHeadmasters = 0;
    let totalTeachers = 0;
    let totalStaff = 0;
    let totalStudents = 0;
    let totalUsers = 0;

    schools.forEach((s) => {
      if (s.is_active) activeSchools++;
      if (s.stats) {
        totalHeadmasters += s.stats.headmasters;
        totalTeachers += s.stats.teachers;
        totalStaff += s.stats.staff;
        totalStudents += s.stats.students;
        totalUsers += s.stats.totalUsers;
      }
    });

    return {
      totalSchools: schools.length,
      activeSchools,
      totalHeadmasters,
      totalTeachers,
      totalStaff,
      totalStudents,
      totalUsers,
    };
  }, [schools]);

  // Mutations
  const createMutation = useMutation({
    mutationFn: createSchool,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "schools"] });
      setSuccessMessage("Sekolah baru berhasil ditambahkan.");
      closeForm();
    },
    onError: (err: Error) => {
      setErrorMessage(err.message || "Gagal membuat sekolah.");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<CreateSchoolRequest> }) =>
      updateSchool(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "schools"] });
      setSuccessMessage("Data sekolah berhasil diperbarui.");
      closeForm();
    },
    onError: (err: Error) => {
      setErrorMessage(err.message || "Gagal memperbarui sekolah.");
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      toggleSchoolActive(id, isActive),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "schools"] });
      setSuccessMessage("Status sekolah berhasil diubah.");
    },
    onError: (err: Error) => {
      setErrorMessage(err.message || "Gagal mengubah status sekolah.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteSchool,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "schools"] });
      setSuccessMessage("Sekolah berhasil diproses.");
    },
    onError: (err: Error) => {
      setErrorMessage(err.message || "Gagal memproses sekolah.");
    },
  });

  function openCreateForm() {
    setEditingSchool(null);
    setFormName("");
    setFormCode("");
    setFormNpsn("");
    setFormAddress("");
    setFormDistrict("");
    setFormRegency("Probolinggo");
    setFormProvince("Jawa Timur");
    setFormLogoUrl("");
    setFormActive(true);
    setErrorMessage("");
    setIsFormOpen(true);
  }

  function openEditForm(school: SchoolItem) {
    setEditingSchool(school);
    setFormName(school.name);
    setFormCode(school.code || "");
    setFormNpsn(school.npsn || "");
    setFormAddress(school.address || "");
    setFormDistrict(school.district || "");
    setFormRegency(school.regency || "Probolinggo");
    setFormProvince(school.province || "Jawa Timur");
    setFormLogoUrl(school.logo_url || "");
    setFormActive(school.is_active);
    setErrorMessage("");
    setIsFormOpen(true);
  }

  function closeForm() {
    setIsFormOpen(false);
    setEditingSchool(null);
  }

  function handleSaveSchool(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage("");

    const payload: CreateSchoolRequest = {
      name: formName.trim(),
      code: formCode.trim() || null,
      npsn: formNpsn.trim() || null,
      address: formAddress.trim() || null,
      district: formDistrict.trim() || null,
      regency: formRegency.trim() || null,
      province: formProvince.trim() || null,
      logo_url: formLogoUrl.trim() || null,
      is_active: formActive,
    };

    if (editingSchool) {
      updateMutation.mutate({ id: editingSchool.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  }

  function openAdminDialog(school: SchoolItem) {
    setTargetSchoolForAdmin(school);
    setAdminFullName("");
    setAdminUsername("");
    setAdminEmail("");
    setAdminRoleCode("HEADMASTER");
    setCreatedAdminResult(null);
    setErrorMessage("");
    setIsAdminDialogOpen(true);
  }

  async function handleCreateSchoolAdmin(e: React.FormEvent) {
    e.preventDefault();
    if (!targetSchoolForAdmin) return;
    setErrorMessage("");

    try {
      const result = await createUserWithInitialPassword({
        full_name: adminFullName.trim(),
        username: adminUsername.trim(),
        email: adminEmail.trim() || null,
        school_id: targetSchoolForAdmin.id,
        role_code: adminRoleCode,
        employee_type: adminRoleCode === "HEADMASTER" ? "KEPALA_SEKOLAH" : "GURU",
      });

      setCreatedAdminResult({
        fullName: result.user.full_name,
        username: result.user.username || result.user.email || "-",
        initialPassword: result.initial_password,
      });

      queryClient.invalidateQueries({ queryKey: ["admin", "schools"] });
      setSuccessMessage(`Akun ${adminRoleCode === "HEADMASTER" ? "Kepala Sekolah" : "Pengelola"} untuk ${targetSchoolForAdmin.name} berhasil dibuat.`);
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal membuat akun pengelola.");
    }
  }

  if (profileLoading || !isSuperAdmin) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Sticky Page Header */}
      <div className="sticky top-0 z-20 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between bg-slate-50/95 dark:bg-slate-950/95 backdrop-blur-md pb-3 pt-1 border-b border-slate-200/60 dark:border-slate-800/60 mb-2">
        <div>
          <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 dark:text-white">
            Master Data Sekolah (Multi-Tenant)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Kelola instansi sekolah yang terdaftar pada platform MINDASIH secara terpusat.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-500 active:scale-95 self-start sm:self-center"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          <span>Tambah Sekolah Baru</span>
        </button>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 p-4 text-sm text-emerald-800 dark:text-emerald-300 flex items-center justify-between animate-in fade-in">
          <span>{successMessage}</span>
          <button onClick={() => setSuccessMessage("")} className="font-bold hover:opacity-75">✕</button>
        </div>
      )}

      {/* Macro Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <div className="glass-card p-4 border-l-4 border-indigo-500 bg-indigo-50/50 dark:bg-indigo-900/10">
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Sekolah</p>
          <p className="text-2xl sm:text-3xl font-black text-indigo-600 dark:text-indigo-400 mt-1">{macroStats.totalSchools}</p>
        </div>

        <div className="glass-card p-4 border-l-4 border-emerald-500 bg-emerald-50/50 dark:bg-emerald-900/10">
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Sekolah Aktif</p>
          <p className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{macroStats.activeSchools}</p>
        </div>

        <div className="glass-card p-4 border-l-4 border-blue-500 bg-blue-50/50 dark:bg-blue-900/10">
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Kepala Sekolah</p>
          <p className="text-2xl sm:text-3xl font-black text-blue-600 dark:text-blue-400 mt-1">{macroStats.totalHeadmasters}</p>
        </div>

        <div className="glass-card p-4 border-l-4 border-amber-500 bg-amber-50/50 dark:bg-amber-900/10">
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Guru</p>
          <p className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400 mt-1">{macroStats.totalTeachers}</p>
        </div>

        <div className="glass-card p-4 border-l-4 border-purple-500 bg-purple-50/50 dark:bg-purple-900/10">
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Tenaga Kependidikan</p>
          <p className="text-2xl sm:text-3xl font-black text-purple-600 dark:text-purple-400 mt-1">{macroStats.totalStaff}</p>
        </div>

        <div className="glass-card p-4 border-l-4 border-rose-500 bg-rose-50/50 dark:bg-rose-900/10">
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Siswa</p>
          <p className="text-2xl sm:text-3xl font-black text-rose-600 dark:text-rose-400 mt-1">{macroStats.totalStudents}</p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex-1 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Cari nama sekolah, NPSN, kode, wilayah..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <svg className="w-5 h-5 absolute left-3 top-3 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>

          <select
            value={regencyFilter}
            onChange={(e) => setRegencyFilter(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white outline-none"
          >
            <option value="">Semua Wilayah</option>
            {uniqueRegencies.map((reg) => (
              <option key={reg} value={reg}>{reg}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white outline-none"
          >
            <option value="">Semua Status</option>
            <option value="ACTIVE">Aktif</option>
            <option value="INACTIVE">Nonaktif</option>
          </select>
        </div>
      </div>

      {/* Schools Table */}
      <div className="glass-card rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-xl">
        <div className="responsive-table-container max-h-[calc(100vh-300px)] overflow-y-auto overflow-x-auto custom-scrollbar">
          <table className="w-full min-w-[950px] text-left border-collapse text-xs">
            <thead className="sticky top-0 z-20 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 shadow-xs">
              <tr>
                <th className="px-4 py-2.5 bg-slate-100 dark:bg-slate-900">Sekolah</th>
                <th className="px-3.5 py-2.5 bg-slate-100 dark:bg-slate-900">NPSN / Kode</th>
                <th className="px-3.5 py-2.5 bg-slate-100 dark:bg-slate-900">Wilayah</th>
                <th className="px-3.5 py-2.5 bg-slate-100 dark:bg-slate-900">Statistik Pengguna</th>
                <th className="px-3.5 py-2.5 bg-slate-100 dark:bg-slate-900">Status</th>
                <th className="px-4 py-2.5 bg-slate-100 dark:bg-slate-900 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600" />
                    Memuat data sekolah...
                  </td>
                </tr>
              ) : filteredSchools.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    Tidak ada data sekolah yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                filteredSchools.map((school) => {
                  const stats = school.stats || {
                    totalUsers: 0,
                    headmasters: 0,
                    teachers: 0,
                    staff: 0,
                    students: 0,
                  };

                  return (
                    <tr
                      key={school.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      {/* School Name & Logo */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          {school.logo_url ? (
                            <img
                              src={school.logo_url}
                              alt={school.name}
                              className="h-10 w-10 rounded-xl object-contain bg-white p-1 border border-slate-200 dark:border-slate-700 shadow-sm"
                            />
                          ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 font-bold text-sm">
                              {school.name.substring(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white">
                              {school.name}
                            </p>
                            <p className="text-xs text-slate-400">
                              {school.address || "Alamat belum diatur"}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* NPSN / Code */}
                      <td className="px-4 py-4">
                        <div className="font-mono text-xs">
                          <p className="font-bold text-slate-700 dark:text-slate-300">
                            {school.npsn || "-"}
                          </p>
                          <p className="text-slate-400">
                            {school.code || "-"}
                          </p>
                        </div>
                      </td>

                      {/* Location */}
                      <td className="px-4 py-4">
                        <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                          {school.district ? `${school.district}, ` : ""}{school.regency || "-"}
                        </p>
                        <p className="text-[11px] text-slate-400">{school.province || "Jawa Timur"}</p>
                      </td>

                      {/* User Stats Badges */}
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-1.5 text-xs">
                          <span className="rounded-lg bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 font-semibold text-blue-700 dark:text-blue-300" title="Kepala Sekolah">
                            KS: {stats.headmasters}
                          </span>
                          <span className="rounded-lg bg-amber-50 dark:bg-amber-900/30 px-2 py-0.5 font-semibold text-amber-700 dark:text-amber-300" title="Guru">
                            Guru: {stats.teachers}
                          </span>
                          <span className="rounded-lg bg-purple-50 dark:bg-purple-900/30 px-2 py-0.5 font-semibold text-purple-700 dark:text-purple-300" title="Tenaga Kependidikan">
                            Tendik: {stats.staff}
                          </span>
                          <span className="rounded-lg bg-rose-50 dark:bg-rose-900/30 px-2 py-0.5 font-semibold text-rose-700 dark:text-rose-300" title="Siswa">
                            Siswa: {stats.students}
                          </span>
                        </div>
                      </td>

                      {/* Active Status */}
                      <td className="px-4 py-4">
                        <button
                          onClick={() =>
                            toggleMutation.mutate({
                              id: school.id,
                              isActive: !school.is_active,
                            })
                          }
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
                            school.is_active
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 hover:bg-emerald-200"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200"
                          }`}
                        >
                          <span className={`h-2 w-2 rounded-full ${school.is_active ? "bg-emerald-500" : "bg-slate-400"}`} />
                          {school.is_active ? "Aktif" : "Nonaktif"}
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openAdminDialog(school)}
                            className="rounded-lg bg-indigo-50 dark:bg-indigo-900/30 border border-indigo-200 dark:border-indigo-800 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 transition"
                            title="Buat Akun Kepala Sekolah / Pengelola"
                          >
                            + Akun KS/Admin
                          </button>

                          <button
                            onClick={() => openEditForm(school)}
                            className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                          >
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Form Tambah / Edit Sekolah */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-5">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {editingSchool ? "Edit Data Sekolah" : "Tambah Sekolah Baru"}
              </h2>
              <button
                onClick={closeForm}
                className="rounded-lg p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveSchool} className="overflow-y-auto p-6 space-y-4">
              {errorMessage && (
                <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-4 text-sm text-red-700 dark:text-red-300">
                  {errorMessage}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                  Nama Sekolah *
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Contoh: SMA Negeri 2 Probolinggo"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                    Kode Singkatan
                  </label>
                  <input
                    type="text"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    placeholder="Contoh: SMAN2PROB"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                    NPSN
                  </label>
                  <input
                    type="text"
                    value={formNpsn}
                    onChange={(e) => setFormNpsn(e.target.value)}
                    placeholder="Nomor Pokok Sekolah Nasional"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                  Alamat Lengkap
                </label>
                <input
                  type="text"
                  value={formAddress}
                  onChange={(e) => setFormAddress(e.target.value)}
                  placeholder="Jl. Raya ..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                    Kecamatan
                  </label>
                  <input
                    type="text"
                    value={formDistrict}
                    onChange={(e) => setFormDistrict(e.target.value)}
                    placeholder="Kecamatan"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                    Kota / Kabupaten
                  </label>
                  <input
                    type="text"
                    value={formRegency}
                    onChange={(e) => setFormRegency(e.target.value)}
                    placeholder="Kabupaten Probolinggo"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                    Provinsi
                  </label>
                  <input
                    type="text"
                    value={formProvince}
                    onChange={(e) => setFormProvince(e.target.value)}
                    placeholder="Jawa Timur"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                  URL Logo Sekolah (Opsional)
                </label>
                <input
                  type="url"
                  value={formLogoUrl}
                  onChange={(e) => setFormLogoUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <input
                  id="school-active"
                  type="checkbox"
                  checked={formActive}
                  onChange={(e) => setFormActive(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <label htmlFor="school-active" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Status Sekolah Aktif
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-indigo-500 transition disabled:opacity-50"
                >
                  {createMutation.isPending || updateMutation.isPending ? "Menyimpan..." : "Simpan Sekolah"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Buat Akun KS / Pengelola Sekolah */}
      {isAdminDialogOpen && targetSchoolForAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Buat Akun Pengelola Sekolah
                </h2>
                <p className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold mt-0.5">
                  {targetSchoolForAdmin.name}
                </p>
              </div>
              <button
                onClick={() => setIsAdminDialogOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="overflow-y-auto p-6 space-y-4">
              {createdAdminResult ? (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 p-5">
                    <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                      Akun Berhasil Dibuat!
                    </p>
                    <div className="mt-3 space-y-2 text-sm bg-white dark:bg-slate-950 p-4 rounded-xl border border-emerald-200 dark:border-emerald-900">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Nama:</span>
                        <span className="font-bold text-slate-900 dark:text-white">{createdAdminResult.fullName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Username:</span>
                        <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{createdAdminResult.username}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Password:</span>
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{createdAdminResult.initialPassword}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      const text = `Halo Bapak/Ibu ${createdAdminResult.fullName},\nBerikut akun login MINDASIH untuk ${targetSchoolForAdmin.name}:\nUsername: ${createdAdminResult.username}\nPassword: ${createdAdminResult.initialPassword}\n\nSilakan login dan ubah password Anda.`;
                      navigator.clipboard.writeText(text);
                      alert("Info login tersalin ke clipboard!");
                    }}
                    className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-500 transition"
                  >
                    Salin Informasi Akun
                  </button>
                </div>
              ) : (
                <form onSubmit={handleCreateSchoolAdmin} className="space-y-4">
                  {errorMessage && (
                    <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-4 text-sm text-red-700 dark:text-red-300">
                      {errorMessage}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                      Peran Akun
                    </label>
                    <select
                      value={adminRoleCode}
                      onChange={(e) => setAdminRoleCode(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none"
                    >
                      <option value="HEADMASTER">Kepala Sekolah (Akses Supervisi & Analitik)</option>
                      <option value="TEACHER">Guru Koordinator / Admin Sekolah</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                      Nama Lengkap *
                    </label>
                    <input
                      type="text"
                      required
                      value={adminFullName}
                      onChange={(e) => setAdminFullName(e.target.value)}
                      placeholder="Contoh: Drs. H. Ahmad, M.Pd"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                      Username / NIP *
                    </label>
                    <input
                      type="text"
                      required
                      value={adminUsername}
                      onChange={(e) => setAdminUsername(e.target.value)}
                      placeholder="NIP atau username login"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                      Email (Opsional)
                    </label>
                    <input
                      type="email"
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      placeholder="email@sekolah.sch.id"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setIsAdminDialogOpen(false)}
                      className="rounded-xl border border-slate-300 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-indigo-500 transition"
                    >
                      Buat Akun
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
