"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { clearAllCache, clearMasterLocalCache } from "@/lib/cache";

export type Role = {
  code: string;
  name: string;
};

export type ProfileRole = {
  role_id: string;
  roles: Role | Role[] | null;
};

export type Profile = {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  employee_number?: string | null;
  student_number?: string | null;
  school_id?: string | null;
  position_id: string | null;
  class_name?: string | null;
  schools?: { id: string; name: string; code?: string } | null;
  positions?: { id: string; name: string } | { id: string; name: string }[] | null;
  profile_roles: ProfileRole[];
};

type MeResponse = {
  success: boolean;
  message?: string;
  data?: {
    profile: Profile;
  };
};

type ProfileContextType = {
  profile: Profile | null;
  loading: boolean;
  errorMessage: string;
  roles: string[];
  isSuperAdmin: boolean;
  isAdmin: boolean;
  isSchoolAdmin: boolean;
  isHeadmaster: boolean;
  isTeacher: boolean;
  isStaff: boolean;
  isStudent: boolean;
  isCommittee: boolean;
  logout: () => Promise<void>;
};

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = sessionStorage.getItem("mindasih_profile_cache");
        if (cached) {
          return JSON.parse(cached) as Profile;
        }
      } catch {}
    }
    return null;
  });
  const [loading, setLoading] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = sessionStorage.getItem("mindasih_profile_cache");
        if (cached) return false;
      } catch {}
    }
    return true;
  });
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    async function loadProfile() {
      // If we don't already have a cached profile, keep loading true
      if (!profile) {
        setLoading(true);
      }
      setErrorMessage("");

      const { data: { session }, error: sessionError } = await supabase.auth.getSession();

      if (sessionError) {
        setErrorMessage("Sesi login tidak dapat dibaca.");
        setLoading(false);
        return;
      }

      if (!session?.access_token) {
        if (typeof window !== "undefined") {
          sessionStorage.removeItem("mindasih_profile_cache");
          sessionStorage.removeItem("mindasih_profile_cache_ts");
        }
        router.replace("/login");
        return;
      }

      if (typeof window !== "undefined" && profile) {
        const cachedTs = Number(sessionStorage.getItem("mindasih_profile_cache_ts") || "0");
        if (Date.now() - cachedTs < 120_000) {
          setLoading(false);
          return;
        }
      }

      try {
        const response = await fetch("/api/me", {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        });

        if (response.status === 401) {
          if (typeof window !== "undefined") {
            sessionStorage.removeItem("mindasih_profile_cache");
          }
          router.replace("/login");
          return;
        }

        const result = (await response.json()) as MeResponse;

        if (!response.ok || !result.success || !result.data) {
          setErrorMessage(result.message ?? "Profile tidak dapat dibaca.");
          setLoading(false);
          return;
        }

        setProfile(result.data.profile);
        if (typeof window !== "undefined") {
          sessionStorage.setItem("mindasih_profile_cache", JSON.stringify(result.data.profile));
          sessionStorage.setItem("mindasih_profile_cache_ts", String(Date.now()));
        }
      } catch {
        if (!profile) {
          setErrorMessage("Gagal memuat profil pengguna.");
        }
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [router]);

  async function logout() {
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("mindasih_profile_cache");
      sessionStorage.removeItem("mindasih_profile_cache_ts");
    }
    clearAllCache();
    clearMasterLocalCache();
    await supabase.auth.signOut();
    router.replace("/");
    router.refresh();
  }

  // Normalisasi Role
  const roles = profile?.profile_roles
    .map((item) => {
      if (!item.roles) return null;
      if (Array.isArray(item.roles)) {
        return item.roles[0]?.code ?? null;
      }
      return item.roles.code;
    })
    .filter(Boolean) as string[] ?? [];

  const isSuperAdmin = roles.includes("SUPER_ADMIN");
  const isSchoolAdmin = roles.includes("ADMIN");
  const isAdmin = roles.includes("ADMIN");
  const isHeadmaster = roles.includes("HEADMASTER");

  const value = {
    profile,
    loading,
    errorMessage,
    roles,
    isSuperAdmin,
    isAdmin,
    isSchoolAdmin,
    isHeadmaster,
    isTeacher: roles.includes("TEACHER"),
    isStaff: roles.includes("STAFF"),
    isStudent: roles.includes("STUDENT"),
    isCommittee: roles.includes("COMMITTEE"),
    logout,
  };

  return (
    <ProfileContext.Provider value={value}>
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile() {
  const context = useContext(ProfileContext);
  if (context === undefined) {
    throw new Error("useProfile must be used within a ProfileProvider");
  }
  return context;
}
