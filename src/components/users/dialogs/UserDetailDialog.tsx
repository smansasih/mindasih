"use client";

import type { User } from "@/types/user";

type Props = {
  open: boolean;
  user: User | null;
  onClose: () => void;
  onEdit: (user: User) => void;
  onResetPassword?: (user: User) => void;
  onManageBarcode?: (user: User) => void;
};

function getPrimaryRoleName(user: User) {
  const role = user.profile_roles?.[0]?.roles;

  if (Array.isArray(role)) {
    return role[0]?.name ?? "-";
  }

  return role?.name ?? "-";
}

function getIdentifier(user: User) {
  return user.student_number ?? user.employee_number ?? "-";
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p className="mt-2 break-words text-sm text-white">{value || "-"}</p>
    </div>
  );
}

export default function UserDetailDialog({
  open,
  user,
  onClose,
  onEdit,
  onResetPassword,
  onManageBarcode,
}: Props) {
  if (!open || !user) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-slate-900 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 px-6 py-5">
          <div>
            <p className="text-sm font-medium text-blue-400">
              Detail Pengguna
            </p>
            <h2 className="mt-1 text-xl font-bold text-white">
              {user.full_name}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {user.username ?? "-"} / {getPrimaryRoleName(user)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800"
          >
            Tutup
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          <div className="grid gap-4 md:grid-cols-2">
            <DetailItem label="Nama Lengkap" value={user.full_name} />
            <DetailItem label="Username" value={user.username} />
            <DetailItem label="Email Auth" value={user.email} />
            <DetailItem label="NIP / NIS" value={getIdentifier(user)} />
            <DetailItem label="Role" value={getPrimaryRoleName(user)} />
            <DetailItem label="Jabatan" value={user.positions?.name} />
            <DetailItem label="Kelas" value={user.class_name} />
            <DetailItem label="Sekolah" value={user.schools?.name} />
            <DetailItem
              label="Status"
              value={user.is_active ? "Aktif" : "Nonaktif"}
            />
          </div>

          {/* Bagian Tanda Tangan Digital / Barcode Pengesahan */}
          <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950 p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-400">
                  Tanda Tangan Digital / Barcode Pengesahan
                </p>
                <p className="text-xs text-slate-400">
                  Dipakai untuk pengesahan dokumen supervisi, observasi, dan instrumen
                </p>
              </div>

              {onManageBarcode && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onManageBarcode(user);
                  }}
                  className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 text-xs font-bold text-blue-400 hover:bg-blue-500/20 transition"
                >
                  {user.signature_url ? "Kelola Barcode" : "+ Upload Barcode"}
                </button>
              )}
            </div>

            {user.signature_url ? (
              <div className="flex items-center gap-4 bg-white p-3 rounded-lg border border-slate-700">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={user.signature_url}
                  alt={`Barcode Tanda Tangan ${user.full_name}`}
                  loading="lazy"
                  decoding="async"
                  className="max-h-20 max-w-[200px] object-contain"
                />
                <div className="text-xs text-slate-700">
                  <p className="font-bold text-slate-900">Barcode Tanda Tangan Terdaftar</p>
                  <p className="text-slate-500">Otomatis dicetak pada dokumen pengesahan guru/tendik.</p>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between rounded-lg border border-dashed border-slate-800 p-3 text-xs text-slate-400">
                <span>Pengguna ini belum memiliki barcode tanda tangan digital.</span>
                {onManageBarcode && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onManageBarcode(user);
                    }}
                    className="text-blue-400 hover:underline font-medium"
                  >
                    Unggah Sekarang
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-800 px-6 py-5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-700 px-5 py-2 text-sm text-slate-300 hover:bg-slate-800"
          >
            Tutup
          </button>

          {onResetPassword && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onResetPassword(user);
              }}
              className="rounded-xl border border-amber-600/60 bg-amber-500/10 px-5 py-2 text-sm font-semibold text-amber-300 hover:bg-amber-500/20"
            >
              Ganti Password
            </button>
          )}

          <button
            type="button"
            onClick={() => onEdit(user)}
            className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500"
          >
            Edit
          </button>
        </div>
      </div>
    </div>
  );
}
