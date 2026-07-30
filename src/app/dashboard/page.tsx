"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Role = {
  code: string;
  name: string;
};

type ProfileRole = {
  role_id: string;
  roles: Role | Role[] | null;
};

type Profile = {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  position_id: string | null;
  profile_roles: ProfileRole[];
};

export default function DashboardPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    async function loadProfile() {
      setLoading(true);
      setErrorMessage("");

      // =====================================================
      // 1. CEK USER LOGIN
      // =====================================================

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) {
        console.error("Auth error:", authError);
        setErrorMessage("Sesi login tidak dapat dibaca.");
        setLoading(false);
        return;
      }

      if (!user) {
        router.replace("/login");
        return;
      }

      console.log("User login:", user.id);
      console.log("Email:", user.email);

      // =====================================================
      // 2. AMBIL PROFILE
      // =====================================================

      const {
        data: profileData,
        error: profileError,
      } = await supabase
        .from("profiles")
        .select(`
          id,
          user_id,
          full_name,
          email,
          position_id
        `)
        .eq("user_id", user.id)
        .maybeSingle();

      if (profileError) {
        console.error("Error mengambil profile:", profileError);

        setErrorMessage(
          `Gagal mengambil profile: ${profileError.message}`
        );

        setLoading(false);
        return;
      }

      if (!profileData) {
        console.error(
          "Profile tidak ditemukan untuk user:",
          user.id
        );

        setErrorMessage(
          "Profile MINDASIH tidak ditemukan untuk akun ini."
        );

        setLoading(false);
        return;
      }

      console.log("Profile ditemukan:", profileData);

      // =====================================================
      // 3. AMBIL ROLE
      // =====================================================

      const {
        data: roleData,
        error: roleError,
      } = await supabase
        .from("profile_roles")
        .select(`
          role_id,
          roles (
            code,
            name
          )
        `)
        .eq("profile_id", profileData.id);

      if (roleError) {
        console.error("Error mengambil role:", roleError);

        setErrorMessage(
          `Profile ditemukan, tetapi role gagal dibaca: ${roleError.message}`
        );

        setLoading(false);
        return;
      }

      console.log("Role ditemukan:", roleData);

      // =====================================================
      // 4. SIMPAN PROFILE + ROLE
      // =====================================================

      setProfile({
        ...profileData,
        profile_roles: roleData ?? [],
      });

      setLoading(false);
    }

    loadProfile();
  }, [router]);

  // =====================================================
  // LOGOUT
  // =====================================================

  async function handleLogout() {
    await supabase.auth.signOut();

    router.replace("/login");
    router.refresh();
  }

  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-slate-700 border-t-blue-500" />

          <p className="text-sm text-slate-400">
            Memuat MINDASIH...
          </p>
        </div>
      </main>
    );
  }

  // =====================================================
  // ERROR
  // =====================================================

  if (errorMessage || !profile) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 px-6 text-white">
        <div className="w-full max-w-md rounded-2xl border border-red-900 bg-red-950/40 p-6 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10 text-xl">
            !
          </div>

          <h1 className="text-xl font-semibold">
            MINDASIH
          </h1>

          <p className="mt-3 text-sm text-red-300">
            {errorMessage || "Profile tidak ditemukan."}
          </p>

          <button
            onClick={handleLogout}
            className="mt-6 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-slate-200"
          >
            Kembali ke Login
          </button>
        </div>
      </main>
    );
  }

  // =====================================================
  // NORMALISASI ROLE
  // =====================================================

  const roles = profile.profile_roles
    .map((item) => {
      if (!item.roles) return null;

      if (Array.isArray(item.roles)) {
        return item.roles[0]?.code ?? null;
      }

      return item.roles.code;
    })
    .filter(Boolean);

  const isHeadmaster = roles.includes("HEADMASTER");
  const isSuperAdmin = roles.includes("SUPER_ADMIN");

  // =====================================================
  // DASHBOARD
  // =====================================================

  return (
    <main className="min-h-screen bg-slate-950 text-white">

      {/* HEADER */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">

          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              MINDASIH
            </h1>

            <p className="text-sm text-slate-400">
              Mindset Development SMANSASIH
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
          >
            Keluar
          </button>

        </div>
      </header>

      {/* CONTENT */}
      <div className="mx-auto max-w-7xl px-6 py-10">

        {/* WELCOME */}
        <section className="mb-10">

          <p className="text-sm font-medium text-blue-400">
            Dashboard
          </p>

          <h2 className="mt-2 text-3xl font-bold">
            Selamat datang, {profile.full_name}
          </h2>

          <p className="mt-2 text-slate-400">
            Kelola pemetaan, pengembangan, supervisi, coaching,
            dan tindak lanjut warga SMANSASIH melalui MINDASIH.
          </p>

          {/* ROLE BADGE */}
          <div className="mt-4 flex flex-wrap gap-2">

            {profile.profile_roles.map((item) => {
              const role = Array.isArray(item.roles)
                ? item.roles[0]
                : item.roles;

              if (!role) return null;

              return (
                <span
                  key={item.role_id}
                  className="rounded-full bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-300"
                >
                  {role.name}
                </span>
              );
            })}

          </div>

        </section>

        {/* SUPER ADMIN */}
        {isSuperAdmin && (
          <section className="mb-10">

            <h3 className="mb-4 text-lg font-semibold">
              Administrasi Sistem
            </h3>

            <div className="grid gap-4 md:grid-cols-3">

              <DashboardCard
                title="Manajemen Pengguna"
                description="Kelola akun dan akses pengguna MINDASIH."
              />

              <DashboardCard
                title="Instrumen"
                description="Kelola instrumen, dimensi, pertanyaan, dan skala."
              />

              <DashboardCard
                title="Konfigurasi"
                description="Kelola data sekolah dan konfigurasi sistem."
              />

            </div>

          </section>
        )}

        {/* HEADMASTER */}
        {isHeadmaster && (
          <>

            <section className="mb-10">

              <div className="mb-4">
                <h3 className="text-lg font-semibold">
                  Pusat Kendali Kepala Sekolah
                </h3>

                <p className="mt-1 text-sm text-slate-400">
                  Supervisi dan pengembangan guru serta tenaga kependidikan.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

                <DashboardCard
                  title="Pemetaan Mindset"
                  description="Lihat hasil pemetaan guru dan tenaga kependidikan."
                />

                <DashboardCard
                  title="Analisis"
                  description="Analisis data individu dan agregat sekolah."
                />

                <DashboardCard
                  title="Supervisi"
                  description="Pantau kondisi dan perkembangan guru/tendik."
                />

                <DashboardCard
                  title="Coaching"
                  description="Lakukan coaching berbasis hasil pemetaan."
                />

                <DashboardCard
                  title="Tindak Lanjut"
                  description="Kelola action plan dan target pengembangan."
                />

                <DashboardCard
                  title="Monitoring"
                  description="Pantau progress dan evidence tindak lanjut."
                />

                <DashboardCard
                  title="Laporan"
                  description="Lihat dan siapkan laporan perkembangan."
                />

                <DashboardCard
                  title="Perkembangan SDM"
                  description="Pantau perubahan dari waktu ke waktu."
                />

              </div>

            </section>

            {/* STATISTIK */}
            <section>

              <h3 className="mb-4 text-lg font-semibold">
                Ringkasan Sekolah
              </h3>

              <div className="grid gap-4 md:grid-cols-4">

                <StatCard
                  label="Guru / Tendik"
                  value="0"
                />

                <StatCard
                  label="Sudah Mengisi"
                  value="0"
                />

                <StatCard
                  label="Perlu Coaching"
                  value="0"
                />

                <StatCard
                  label="Action Plan Aktif"
                  value="0"
                />

              </div>

            </section>

          </>
        )}

      </div>
    </main>
  );
}

// =====================================================
// DASHBOARD CARD
// =====================================================

function DashboardCard({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 transition hover:-translate-y-0.5 hover:border-slate-700 hover:bg-slate-900/80">

      <h4 className="font-semibold text-white">
        {title}
      </h4>

      <p className="mt-2 text-sm leading-6 text-slate-400">
        {description}
      </p>

    </div>
  );
}

// =====================================================
// STAT CARD
// =====================================================

function StatCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

      <p className="text-sm text-slate-400">
        {label}
      </p>

      <p className="mt-2 text-3xl font-bold">
        {value}
      </p>

    </div>
  );
}