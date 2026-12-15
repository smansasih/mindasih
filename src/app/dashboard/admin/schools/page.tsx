"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function SchoolsManagementPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/dashboard/admin/config");
  }, [router]);

  return null;
}
