"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { User } from "@/types/user";
import { USER_CLASS_OPTIONS } from "@/constants/users";
import {
  createUserWithInitialPassword,
  getUserFormOptions,
  updateUser,
  type CreateUserRequest,
  type CreateUserResult,
  type UpdateUserRequest,
  type UserFormOptions,
} from "@/services/users/users";
import { useProfile } from "@/providers/ProfileProvider";
import { generateUserBarcode } from "@/lib/userBarcode";

type Props = {
  open: boolean;
  title: string;
  user?: User | null;
  onClose: () => void;
  onCreated?: (message?: string) => void;
};

type FormState = {
  full_name: string;
  username: string;
  password?: string;
  email: string;
  employee_number: string;
  student_number: string;
  class_name: string;
  school_id: string;
  position_id: string;
  additional_position_id: string;
  role_code: string;
  signature_url?: string | null;
};

const initialForm: FormState = {
  full_name: "",
  username: "",
  password: "",
  email: "",
  employee_number: "",
  student_number: "",
  class_name: "",
  school_id: "",
  position_id: "",
  additional_position_id: "",
  role_code: "TEACHER",
  signature_url: null,
};

function getEmployeeType(roleCode: string) {
  if (roleCode === "STUDENT") return "SISWA";
  if (roleCode === "STAFF") return "TENAGA_PENDIDIKAN";
  if (roleCode === "HEADMASTER") return "KEPALA_SEKOLAH";
  if (roleCode === "SUPER_ADMIN") return "ADMIN";
  if (roleCode === "COMMITTEE") return "KOMITE";
  return "GURU";
}

function getPrimaryRoleCode(user: User) {
  const role = user.profile_roles?.[0]?.roles;

  if (Array.isArray(role)) {
    return role[0]?.code ?? "TEACHER";
  }

  return role?.code ?? "TEACHER";
}

function getFormFromUser(user: User): FormState {
  return {
    full_name: user.full_name ?? "",
    username: user.username ?? "",
    email: user.email ?? "",
    employee_number: user.employee_number ?? "",
    student_number: user.student_number ?? "",
    class_name: user.class_name ?? "",
    school_id: user.school_id ?? "",
    position_id: user.position_id ?? "",
    additional_position_id: user.additional_position_id ?? "",
    role_code: getPrimaryRoleCode(user),
    signature_url: user.signature_url ?? null,
  };
}

export default function UserFormDialog({
  open,
  title,
  user,
  onClose,
  onCreated,
}: Props) {
  const { isSuperAdmin: isCurrentUserSuperAdmin, profile } = useProfile();
  const [form, setForm] = useState<FormState>(() =>
    user ? getFormFromUser(user) : initialForm
  );
  const [options, setOptions] = useState<UserFormOptions | null>(null);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [createdUser, setCreatedUser] = useState<CreateUserResult | null>(null);

  const isEditing = Boolean(user);
  const isAdmin = form.role_code === "SUPER_ADMIN" || form.role_code === "ADMIN";
  const isSuperAdmin = form.role_code === "SUPER_ADMIN";
  const isStudent = form.role_code === "STUDENT";
  const isCommittee = form.role_code === "COMMITTEE";
  const isEmployee = !isStudent && !isAdmin && !isCommittee;
  const initialPassword = isStudent
    ? form.student_number.trim()
    : (isAdmin || isCommittee)
    ? form.password?.trim() || form.employee_number.trim() || form.username.trim() || "Komite123#"
    : form.employee_number.trim();

  const visiblePositions = useMemo(() => {
    if (!options) return [];

    if (form.role_code === "SUPER_ADMIN") {
      return options.positions.filter((position) => position.name === "Admin");
    }

    if (form.role_code === "COMMITTEE") {
      return options.positions.filter(
        (position) =>
          position.category === "COMMUNITY" ||
          position.name.toLowerCase().includes("komite") ||
          position.name.toLowerCase().includes("masyarakat") ||
          position.name.toLowerCase().includes("wali")
      );
    }

    if (form.role_code === "STAFF") {
      return options.positions.filter(
        (position) =>
          position.category === "EDUCATION_STAFF" ||
          position.name === "Tenaga Kependidikan"
      );
    }

    if (form.role_code === "HEADMASTER") {
      return options.positions.filter(
        (position) => position.category === "LEADERSHIP"
      );
    }

    if (form.role_code === "TEACHER") {
      const additionalNames = [
        "Wakil Kepala Sekolah",
        "Kepala Perpustakaan",
        "Kepala Laboratorium",
        "Wali Kelas",
        "Guru BK",
        "Guru Wali",
        "Pembina Ekstrakurikuler"
      ];
      return options.positions.filter(
        (position) =>
          (position.category === "EDUCATOR" || position.name.startsWith("Guru ")) &&
          !additionalNames.some(name => name.toLowerCase() === position.name.trim().toLowerCase())
      );
    }

    return [];
  }, [form.role_code, options]);

  const additionalPositions = useMemo(() => {
    if (!options || form.role_code !== "TEACHER") return [];
    const additionalNames = [
      "Wakil Kepala Sekolah",
      "Kepala Perpustakaan",
      "Kepala Laboratorium",
      "Wali Kelas",
      "Guru BK",
      "Guru Wali",
      "Pembina Ekstrakurikuler"
    ];
    return options.positions.filter((position) =>
      additionalNames.some(name => name.toLowerCase() === position.name.trim().toLowerCase())
    );
  }, [form.role_code, options]);

  const selectedAdditionalPosition = additionalPositions.find(p => p.id === form.additional_position_id);
  const isWaliKelas = selectedAdditionalPosition?.name?.trim().toLowerCase() === "wali kelas";
  const showClassSelect = isStudent || (form.role_code === "TEACHER" && isWaliKelas);

  useEffect(() => {
    if (!open) return;

    let mounted = true;

    async function loadOptions() {
      setLoadingOptions(true);

      try {
        const result = await getUserFormOptions();

        if (!mounted) return;

        setOptions(result);
        setForm((current) => ({
          ...current,
          school_id: current.school_id || result.schools[0]?.id || "",
        }));
      } catch (error) {
        if (!mounted) return;
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Gagal memuat pilihan form."
        );
      } finally {
        if (mounted) {
          setLoadingOptions(false);
        }
      }
    }

    loadOptions();

    return () => {
      mounted = false;
    };
  }, [open]);

  function setField<K extends keyof FormState>(name: K, value: FormState[K]) {
    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function handleEmployeeNumberChange(value: string) {
    setForm((current) => {
      const shouldSyncUsername =
        !current.username || current.username === current.employee_number;
      return {
        ...current,
        employee_number: value,
        username: shouldSyncUsername ? value : current.username,
      };
    });
  }

  function handleStudentNumberChange(value: string) {
    setForm((current) => {
      const shouldSyncUsername =
        !current.username || current.username === current.student_number;
      return {
        ...current,
        student_number: value,
        username: shouldSyncUsername ? value : current.username,
      };
    });
  }

  function handleRoleChange(value: string) {
    setForm((current) => {
      const isSwitchingToStudent = value === "STUDENT";
      let nextUsername = current.username;

      if (isSwitchingToStudent) {
        if (!current.username || current.username === current.employee_number) {
          nextUsername = current.student_number;
        }
      } else {
        if (!current.username || current.username === current.student_number) {
          nextUsername = current.employee_number;
        }
      }

      return {
        ...current,
        role_code: value,
        username: nextUsername,
        position_id: "",
        additional_position_id: "",
        employee_number:
          value === "STUDENT" ? "" : current.employee_number,
        student_number:
          value === "STUDENT" ? current.student_number : "",
        class_name:
          value === "STUDENT" ? current.class_name || USER_CLASS_OPTIONS[0] : "",
      };
    });
  }

  async function handleAutoGenerateBarcode() {
    try {
      const positionObj = options?.positions.find((p) => p.id === form.position_id);
      const schoolObj = options?.schools.find((s) => s.id === form.school_id);
      const barcodeUrl = await generateUserBarcode(
        {
          id: user?.id,
          full_name: form.full_name || "Guru / Tendik",
          nip: form.employee_number || null,
          employee_number: form.employee_number || null,
          role_code: form.role_code,
          position_name: positionObj?.name || null,
        },
        {
          schoolName: schoolObj?.name || "SMAN 1 SUMBERASIH",
        }
      );
      setField("signature_url", barcodeUrl);
    } catch (err) {
      console.error("Gagal membuat barcode otomatis:", err);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage("");
    setCreatedUser(null);

    const payload: CreateUserRequest | UpdateUserRequest = {
      full_name: form.full_name,
      username: form.username,
      password: form.password?.trim() || null,
      email: form.email || null,
      employee_number: isEmployee || isCommittee ? form.employee_number || null : null,
      student_number: isStudent ? form.student_number || null : null,
      employee_type: getEmployeeType(form.role_code),
      class_name: showClassSelect ? form.class_name || null : null,
      school_id: form.school_id || null,
      position_id: isEmployee || isCommittee ? form.position_id || null : null,
      additional_position_id: form.role_code === "TEACHER" ? form.additional_position_id || null : null,
      role_code: form.role_code,
      signature_url: form.signature_url || null,
    };

    if (isEditing && form.password?.trim()) {
      (payload as UpdateUserRequest).password = form.password.trim();
    }

    try {
      if (user) {
        await updateUser(user.id, payload);
        onCreated?.(`Profil pengguna ${form.full_name} berhasil diperbarui.`);
        handleClose();
        return;
      }

      const result = await createUserWithInitialPassword(payload as CreateUserRequest);
      setCreatedUser(result);
      setForm(initialForm);
      onCreated?.();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Gagal menyimpan pengguna."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleClose() {
    setForm(initialForm);
    setErrorMessage("");
    setCreatedUser(null);
    onClose();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-slate-900 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-5">
          <div>
            <h2 className="text-xl font-bold text-white">{title}</h2>

            <p className="mt-1 text-sm text-slate-400">
              {isEditing
                ? "Perbarui data pengguna MINDASIH."
                : "Lengkapi data pengguna MINDASIH."}
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800"
          >
            Tutup
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          {errorMessage && (
            <div className="mb-5 rounded-xl border border-red-900 bg-red-950/40 p-4 text-sm text-red-200">
              {errorMessage}
            </div>
          )}

          {!isEditing && createdUser && (
            <div className="mb-5 rounded-xl border border-emerald-900 bg-emerald-950/40 p-4 text-sm text-emerald-100">
              <p className="font-semibold">Pengguna berhasil ditambahkan.</p>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <Credential label="Username" value={createdUser.user.username ?? "-"} />
                <Credential label="Password Awal" value={createdUser.initial_password} />
              </div>
            </div>
          )}

          <div className="grid gap-5 md:grid-cols-2">
            <Input
              label="Nama Lengkap"
              value={form.full_name}
              onChange={(value) => setField("full_name", value)}
              placeholder="Nama lengkap"
              required
            />

            <div>
              <Input
                label="Username"
                value={form.username}
                onChange={(value) => setField("username", value)}
                placeholder={isAdmin ? "Username admin login" : "username login"}
                required
              />
              <p className="mt-1 text-xs text-slate-500">
                {isAdmin
                  ? "Digunakan untuk login ke panel admin"
                  : isStudent
                  ? "Default menggunakan NIS siswa"
                  : isCommittee
                  ? "Username login akun Komite / Masyarakat"
                  : "Default menggunakan NIP pegawai"}
              </p>
            </div>

            <Select
              label="Role"
              value={form.role_code}
              onChange={handleRoleChange}
              required
              disabled={loadingOptions}
            >
              {(options?.roles ?? []).map((role) => (
                <option key={role.id} value={role.code}>
                  {role.name}
                </option>
              ))}
            </Select>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Sekolah
              </label>
              <div className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-semibold border border-slate-200 dark:border-slate-700">
                {options?.schools?.[0]?.name || (profile?.schools as any)?.name || "SMA Negeri 1 Sumberasih"}
              </div>
            </div>

            <Input
              label="Email"
              value={form.email}
              onChange={(value) => setField("email", value)}
              placeholder="Opsional"
              type="email"
            />

            {isStudent && (
              <Input
                label="NIS"
                value={form.student_number}
                onChange={handleStudentNumberChange}
                placeholder="Nomor Induk Siswa"
                required
              />
            )}

            {isEmployee && (
              <Input
                label="NIP"
                value={form.employee_number}
                onChange={handleEmployeeNumberChange}
                placeholder="Nomor Induk Pegawai"
                required
              />
            )}

            {isCommittee && (
              <>
                <Input
                  label="NIK / No. Kontak (Opsional)"
                  value={form.employee_number}
                  onChange={(value) => setField("employee_number", value)}
                  placeholder="NIK atau no. kontak pengurus/anggota"
                />
                <Select
                  label="Posisi / Kategori Komite"
                  value={form.position_id}
                  onChange={(value) => setField("position_id", value)}
                  disabled={loadingOptions}
                >
                  <option value="">Pilih Posisi / Kategori</option>
                  {visiblePositions.map((position) => (
                    <option key={position.id} value={position.id}>
                      {position.name}
                    </option>
                  ))}
                </Select>
                {!isEditing && (
                  <Input
                    label="Password Awal"
                    value={form.password || ""}
                    onChange={(value) => setField("password", value)}
                    placeholder="Minimal 6 karakter (Default: Komite123#)"
                    type="password"
                  />
                )}
              </>
            )}

            {isEmployee && (
              <>
                <Select
                  label="Jabatan Utama"
                  value={form.position_id}
                  onChange={(value) => setField("position_id", value)}
                  disabled={loadingOptions}
                >
                  <option value="">Pilih Jabatan Utama</option>
                  {visiblePositions.map((position) => (
                    <option key={position.id} value={position.id}>
                      {position.name}
                    </option>
                  ))}
                </Select>

                {form.role_code === "TEACHER" && (
                  <Select
                    label="Tugas Tambahan (Jabatan Lainnya)"
                    value={form.additional_position_id}
                    onChange={(value) => setField("additional_position_id", value)}
                    disabled={loadingOptions}
                  >
                    <option value="">Tidak ada tugas tambahan</option>
                    {additionalPositions.map((position) => (
                      <option key={`add_${position.id}`} value={position.id}>
                        {position.name}
                      </option>
                    ))}
                  </Select>
                )}
              </>
            )}

            {showClassSelect && (
              <Select
                label="Kelas"
                value={form.class_name}
                onChange={(value) => setField("class_name", value)}
              >
                <option value="">Pilih kelas</option>
                {USER_CLASS_OPTIONS.map((className) => (
                  <option key={className} value={className}>
                    {className}
                  </option>
                ))}
              </Select>
            )}

            {isAdmin ? (
              <div>
                <Input
                  label={isEditing ? "Ganti Password (Opsional)" : "Password Akun Admin *"}
                  value={form.password || ""}
                  onChange={(value) => setField("password", value)}
                  placeholder={isEditing ? "Kosongkan jika tidak diubah" : "Minimal 6 karakter (misal: Admin123#)"}
                  type="text"
                  required={!isEditing}
                />
                <p className="mt-1 text-xs text-slate-500">
                  Minimal 6 karakter untuk password login admin.
                </p>
              </div>
            ) : !isEditing ? (
              <Input
                label="Password Awal"
                value={initialPassword}
                onChange={() => undefined}
                placeholder="Otomatis dari NIP / NIS"
                readOnly
              />
            ) : (
              <div>
                <Input
                  label="Ganti Password (Opsional)"
                  value={form.password || ""}
                  onChange={(value) => setField("password", value)}
                  placeholder="Kosongkan jika tidak diubah"
                  type="text"
                />
                <p className="mt-1 text-xs text-slate-500">
                  Minimal 6 karakter jika ingin mengganti password akun.
                </p>
              </div>
            )}

            {isEmployee && (
              <div className="md:col-span-2 rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-blue-400">
                      Tanda Tangan Digital / Barcode Pengesahan (Guru & Tendik)
                    </label>
                    <p className="text-xs text-slate-400">
                      Format barcode atau tanda tangan digital untuk pengesahan otomatis lembar dokumen
                    </p>
                  </div>
                  {form.signature_url && (
                    <button
                      type="button"
                      onClick={() => setField("signature_url", null)}
                      className="text-xs font-semibold text-rose-400 hover:text-rose-300 hover:underline"
                    >
                      Hapus Barcode
                    </button>
                  )}
                </div>

                {form.signature_url ? (
                  <div className="flex items-center gap-4 bg-white p-3 rounded-xl border border-slate-700">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={form.signature_url}
                      alt="Barcode Pengesahan"
                      loading="lazy"
                      decoding="async"
                      className="h-20 w-20 object-contain"
                    />
                    <div className="text-xs text-slate-700 space-y-1">
                      <p className="font-bold text-slate-900">Barcode QR Code Terpasang</p>
                      <p className="text-slate-500">Standar kepala sekolah (tanpa logo tengah), otomatis dicetak pada lembar pengesahan.</p>
                      <div className="flex items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={handleAutoGenerateBarcode}
                          className="font-bold text-blue-600 hover:text-blue-700 hover:underline"
                        >
                          ⚡ Buat Ulang Otomatis
                        </button>
                        <span className="text-slate-300">•</span>
                        <label className="cursor-pointer font-bold text-slate-600 hover:text-slate-800 hover:underline">
                          Ganti File
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) {
                                const r = new FileReader();
                                r.onloadend = () => setField("signature_url", r.result as string);
                                r.readAsDataURL(f);
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 rounded-xl border border-dashed border-slate-800 text-xs text-slate-400 bg-slate-900/40">
                    <div>
                      <span className="font-medium text-slate-300">Belum ada barcode tanda tangan.</span>
                      <p className="text-[11px] text-slate-500">Buat QR otomatis standar kepala sekolah atau unggah berkas gambar.</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleAutoGenerateBarcode}
                        className="rounded-lg bg-blue-600 px-3 py-1.5 font-bold text-white hover:bg-blue-500 transition shadow-xs"
                      >
                        ⚡ Buat Otomatis
                      </button>
                      <label className="cursor-pointer rounded-lg bg-slate-800 border border-slate-700 px-3 py-1.5 font-bold text-slate-300 hover:bg-slate-700 transition">
                        Pilih File
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              const r = new FileReader();
                              r.onloadend = () => setField("signature_url", r.result as string);
                              r.readAsDataURL(f);
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-800 px-6 py-5">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-xl border border-slate-700 px-5 py-2 text-sm text-slate-300 hover:bg-slate-800"
          >
            Batal
          </button>

          <button
            type="submit"
            disabled={submitting || loadingOptions}
            className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting
              ? "Menyimpan..."
              : isEditing
                ? "Simpan Perubahan"
                : "Simpan Pengguna"}
          </button>
        </div>
      </form>
    </div>
  );
}

type InputProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  readOnly?: boolean;
  type?: string;
};

function Input({
  label,
  value,
  onChange,
  placeholder,
  required,
  readOnly,
  type = "text",
}: InputProps) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-slate-300">
        {label}
      </label>

      <input
        type={type}
        required={required}
        readOnly={readOnly}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-600 read-only:text-slate-400 focus:border-blue-500"
        placeholder={placeholder}
      />
    </div>
  );
}

type SelectProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  disabled?: boolean;
  required?: boolean;
};

function Select({
  label,
  value,
  onChange,
  children,
  disabled,
  required,
}: SelectProps) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-slate-300">
        {label}
      </label>

      <select
        value={value}
        required={required}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition disabled:opacity-60 focus:border-blue-500"
      >
        {children}
      </select>
    </div>
  );
}

function Credential({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg bg-emerald-950/70 px-3 py-2">
      <p className="text-xs text-emerald-300">{label}</p>
      <p className="mt-1 font-mono text-sm text-white">{value}</p>
    </div>
  );
}
