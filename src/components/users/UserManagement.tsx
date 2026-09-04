"use client";

import { useMemo, useState } from "react";
import type { User, UserRole } from "@/types/user";
import { useUsers } from "@/hooks/users/useUsers";
import {
  deleteUser,
  resetUserPassword,
  setUserActive,
} from "@/services/users/users";
import ImportUsersModal from "./ImportUsersModal";
import UserDetailDialog from "./dialogs/UserDetailDialog";
import UserFormDialog from "./dialogs/UserFormDialog";
import UserResetPasswordDialog from "./dialogs/UserResetPasswordDialog";
import UserBarcodeModal from "./dialogs/UserBarcodeModal";
import UserStats from "./UserStats";
import UserTable from "./UserTable";
import UserToolbar from "./UserToolbar";
import { exportUsersToExcel } from "@/lib/excel-export";

function getPrimaryRole(user: User): UserRole | null {
  const role = user.profile_roles?.[0]?.roles;

  if (Array.isArray(role)) {
    return role[0] ?? null;
  }

  return role ?? null;
}

function includesSearch(value: string | null | undefined, search: string) {
  return value?.toLowerCase().includes(search) ?? false;
}

function getIdentifier(user: User) {
  return user.student_number ?? user.employee_number ?? "";
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export default function UserManagement() {
  const [openForm, setOpenForm] = useState(false);
  const [openImport, setOpenImport] = useState(false);
  const [detailUser, setDetailUser] = useState<User | null>(null);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [passwordUser, setPasswordUser] = useState<User | null>(null);
  const [barcodeUser, setBarcodeUser] = useState<User | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [schoolFilter, setSchoolFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const {
    data: users = [],
    isLoading,
    error,
    refetch,
  } = useUsers();

  const schoolOptions = useMemo(() => {
    const map = new Map<string, string>();
    users.forEach((u) => {
      if (u.school_id && u.schools?.name) {
        map.set(u.school_id, u.schools.name);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [users]);

  const filteredUsers = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return users.filter((user) => {
      const role = getPrimaryRole(user);

      const matchesSearch =
        !normalizedSearch ||
        includesSearch(user.full_name, normalizedSearch) ||
        includesSearch(user.username, normalizedSearch) ||
        includesSearch(user.email, normalizedSearch) ||
        includesSearch(user.employee_number, normalizedSearch) ||
        includesSearch(user.student_number, normalizedSearch);

      const matchesRole = !roleFilter || role?.code === roleFilter;

      const matchesSchool = !schoolFilter || user.school_id === schoolFilter;

      const matchesStatus =
        !statusFilter ||
        (statusFilter === "ACTIVE" ? user.is_active : !user.is_active);

      return matchesSearch && matchesRole && matchesSchool && matchesStatus;
    });
  }, [roleFilter, schoolFilter, search, statusFilter, users]);

  const totals = useMemo(() => {
    return users.reduce(
      (current, user) => {
        const roleCode = getPrimaryRole(user)?.code;

        if (roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") {
          current.admin += 1;
        }

        if (roleCode === "HEADMASTER") {
          current.headmaster += 1;
        }

        if (roleCode === "TEACHER") {
          current.teacher += 1;
        }

        if (roleCode === "STAFF") {
          current.staff += 1;
        }

        if (roleCode === "STUDENT") {
          current.student += 1;
        }

        return current;
      },
      {
        admin: 0,
        headmaster: 0,
        teacher: 0,
        staff: 0,
        student: 0,
      }
    );
  }, [users]);

  function clearActionMessage() {
    setActionMessage("");
    setActionError("");
  }

  function openCreateForm() {
    clearActionMessage();
    setEditingUser(null);
    setOpenForm(true);
  }

  function openEditForm(user: User) {
    clearActionMessage();
    setDetailUser(null);
    setEditingUser(user);
    setOpenForm(true);
  }

  function openImportModal() {
    clearActionMessage();
    setOpenImport(true);
  }

  async function handleExportExcel() {
    await exportUsersToExcel(filteredUsers, "Data_Pengguna");
  }

  function handleResetPassword(user: User) {
    clearActionMessage();
    setPasswordUser(user);
  }

  async function handleToggleActive(user: User) {
    const nextStatus = !user.is_active;
    const action = nextStatus ? "Aktifkan" : "Nonaktifkan";

    clearActionMessage();

    const confirmed = window.confirm(`${action} akun ${user.full_name}?`);

    if (!confirmed) return;

    setBusyUserId(user.id);

    try {
      await setUserActive(user.id, nextStatus);
      setActionMessage(
        `Akun ${user.full_name} berhasil ${
          nextStatus ? "diaktifkan" : "dinonaktifkan"
        }.`
      );
      await refetch();
    } catch (error) {
      setActionError(
        getErrorMessage(error, "Gagal mengubah status pengguna.")
      );
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleDeleteUser(user: User) {
    clearActionMessage();

    const confirmed = window.confirm(
      `Hapus akun ${user.full_name}? Data profil dan akun login akan dihapus.`
    );

    if (!confirmed) return;

    setBusyUserId(user.id);

    try {
      await deleteUser(user.id);
      setActionMessage(`Akun ${user.full_name} berhasil dihapus.`);
      await refetch();
    } catch (error) {
      setActionError(
        getErrorMessage(error, "Gagal menghapus pengguna.")
      );
    } finally {
      setBusyUserId(null);
    }
  }

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center text-slate-400">
        Memuat data pengguna...
      </div>
    );
  }

  if (error instanceof Error) {
    return (
      <div className="rounded-2xl border border-red-900 bg-red-950/30 p-8 text-red-300">
        {error.message}
      </div>
    );
  }

  return (
    <>
      <UserStats
        totalUsers={users.length}
        totalAdmin={totals.admin}
        totalHeadmaster={totals.headmaster}
        totalTeacher={totals.teacher}
        totalStaff={totals.staff}
        totalStudent={totals.student}
      />

      <UserToolbar
        search={search}
        onSearchChange={setSearch}
        roleFilter={roleFilter}
        onRoleFilterChange={setRoleFilter}
        schoolFilter={schoolFilter}
        onSchoolFilterChange={setSchoolFilter}
        schoolOptions={schoolOptions}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        onAddUser={openCreateForm}
        onImport={openImportModal}
        onExport={handleExportExcel}
      />

      {actionMessage && (
        <div className="mb-5 rounded-xl border border-emerald-900 bg-emerald-950/40 p-4 text-sm text-emerald-100">
          {actionMessage}
        </div>
      )}

      {actionError && (
        <div className="mb-5 rounded-xl border border-red-900 bg-red-950/40 p-4 text-sm text-red-200">
          {actionError}
        </div>
      )}

      <UserTable
        users={filteredUsers}
        busyUserId={busyUserId}
        onDetail={(user) => setDetailUser(user)}
        onEdit={openEditForm}
        onResetPassword={handleResetPassword}
        onToggleActive={handleToggleActive}
        onDelete={handleDeleteUser}
        onManageBarcode={(user) => setBarcodeUser(user)}
      />

      <UserDetailDialog
        open={Boolean(detailUser)}
        user={detailUser}
        onEdit={openEditForm}
        onResetPassword={(user) => {
          setPasswordUser(user);
        }}
        onManageBarcode={(user) => setBarcodeUser(user)}
        onClose={() => setDetailUser(null)}
      />

      <UserBarcodeModal
        open={Boolean(barcodeUser)}
        user={barcodeUser}
        onClose={() => setBarcodeUser(null)}
        onSaved={(sigUrl) => {
          setActionMessage("Barcode tanda tangan digital berhasil diperbarui.");
          refetch();
        }}
      />

      <UserResetPasswordDialog
        open={Boolean(passwordUser)}
        user={passwordUser}
        onClose={() => {
          setPasswordUser(null);
          refetch();
        }}
        onSuccess={(msg) => {
          setActionMessage(msg);
          refetch();
        }}
      />

      <UserFormDialog
        key={editingUser?.id ?? "create-user"}
        open={openForm}
        title={editingUser ? "Edit Pengguna" : "Tambah Pengguna"}
        user={editingUser}
        onCreated={(msg?: string) => {
          if (msg) setActionMessage(msg);
          refetch();
        }}
        onClose={() => {
          setOpenForm(false);
          setEditingUser(null);
          refetch();
        }}
      />

      <ImportUsersModal
        open={openImport}
        onImported={() => {
          refetch();
        }}
        onClose={() => {
          setOpenImport(false);
          refetch();
        }}
      />
    </>
  );
}
