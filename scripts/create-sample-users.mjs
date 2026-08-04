import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

function loadEnvFile(fileName) {
  const content = readFileSync(fileName, "utf8");

  for (const line of content.split(/\r?\n/)) {
    const match = line.match(/^\s*([^#][^=]+)=(.*)$/);

    if (!match) continue;

    const name = match[1].trim();
    const value = match[2].trim().replace(/^['"]|['"]$/g, "");
    process.env[name] = value;
  }
}

loadEnvFile(".env.local");

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  }
);

const samples = [
  {
    label: "Guru",
    full_name: "Sample Guru MINDASIH",
    username: "guru",
    email: "guru.sample@smansasih.sch.id",
    password: "198001012006041001",
    employee_number: "198001012006041001",
    student_number: null,
    class_name: null,
    employee_type: "GURU",
    role: {
      code: "TEACHER",
      name: "Guru",
      description:
        "Mengisi instrumen, melihat hasil pribadi, refleksi, dan action plan.",
    },
    positionName: "Guru",
  },
  {
    label: "Tenaga Kependidikan",
    full_name: "Sample Tenaga Kependidikan MINDASIH",
    username: "tendik",
    email: "tendik.sample@smansasih.sch.id",
    password: "198502022010012002",
    employee_number: "198502022010012002",
    student_number: null,
    class_name: null,
    employee_type: "TENAGA_PENDIDIKAN",
    role: {
      code: "STAFF",
      name: "Tenaga Kependidikan",
      description: "Mengisi instrumen dan melihat hasil pengembangan pribadi.",
    },
    positionName: null,
  },
  {
    label: "Siswa",
    full_name: "Sample Siswa MINDASIH",
    username: "siswa",
    email: "siswa.sample@smansasih.sch.id",
    password: "20260001",
    employee_number: null,
    student_number: "20260001",
    class_name: "X-A",
    employee_type: "SISWA",
    role: {
      code: "STUDENT",
      name: "Siswa",
      description: "Mengisi instrumen dan melihat hasil pribadi.",
    },
    positionName: null,
  },
];

function fail(step, error) {
  throw new Error(`${step}: ${error.message ?? error}`);
}

async function ensureRole(role) {
  const found = await supabase
    .from("roles")
    .select("id, code, name")
    .eq("code", role.code)
    .maybeSingle();

  if (found.error) fail(`cari role ${role.code}`, found.error);
  if (found.data) return found.data;

  const created = await supabase
    .from("roles")
    .insert(role)
    .select("id, code, name")
    .single();

  if (created.error) {
    console.warn(
      `Lewati role ${role.code}: ${created.error.message}. Jalankan supabase/fix-service-role-grants.sql lalu ulangi script ini untuk memasang role.`
    );
    return null;
  }

  return created.data;
}

async function findSchoolId() {
  const result = await supabase
    .from("schools")
    .select("id")
    .eq("is_active", true)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (result.error) fail("cari sekolah aktif", result.error);
  if (!result.data) throw new Error("Tidak ada sekolah aktif.");

  return result.data.id;
}

async function findPositionId(name) {
  if (!name) return null;

  const result = await supabase
    .from("positions")
    .select("id")
    .eq("name", name)
    .limit(1)
    .maybeSingle();

  if (result.error) fail(`cari jabatan ${name}`, result.error);
  return result.data?.id ?? null;
}

async function findAuthUserByEmail(email) {
  let page = 1;

  while (page < 20) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 100,
    });

    if (error) fail(`cari auth user ${email}`, error);

    const found = data.users.find(
      (user) => user.email?.toLowerCase() === email.toLowerCase()
    );

    if (found) return found;
    if (data.users.length < 100) return null;

    page += 1;
  }

  return null;
}

async function ensureAuthUser(sample) {
  const existing = await findAuthUserByEmail(sample.email);
  const payload = {
    email: sample.email,
    password: sample.password,
    email_confirm: true,
    user_metadata: {
      full_name: sample.full_name,
      username: sample.username,
      role: sample.role.code,
    },
  };

  if (existing) {
    const { data, error } = await supabase.auth.admin.updateUserById(
      existing.id,
      payload
    );

    if (error) fail(`update auth user ${sample.username}`, error);
    return data.user;
  }

  const { data, error } = await supabase.auth.admin.createUser(payload);

  if (error) fail(`buat auth user ${sample.username}`, error);
  return data.user;
}

async function findProfile(sample, userId) {
  const byUser = await supabase
    .from("profiles")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();

  if (byUser.error) fail(`cari profile ${sample.username}`, byUser.error);
  if (byUser.data) return byUser.data;

  const byUsername = await supabase
    .from("profiles")
    .select("id")
    .eq("username", sample.username)
    .maybeSingle();

  if (byUsername.error) {
    fail(`cari profile ${sample.username}`, byUsername.error);
  }

  if (byUsername.data) return byUsername.data;

  const byEmail = await supabase
    .from("profiles")
    .select("id")
    .eq("email", sample.email)
    .maybeSingle();

  if (byEmail.error) fail(`cari profile ${sample.username}`, byEmail.error);
  return byEmail.data;
}

async function ensureProfile(sample, authUser, schoolId, positionId) {
  const payload = {
    user_id: authUser.id,
    school_id: schoolId,
    full_name: sample.full_name,
    username: sample.username,
    email: sample.email,
    employee_number: sample.employee_number,
    student_number: sample.student_number,
    class_name: sample.class_name,
    position_id: positionId,
    is_active: true,
    must_change_password: true,
    first_login: true,
    employee_type: sample.employee_type,
  };

  const existing = await findProfile(sample, authUser.id);

  if (existing) {
    const result = await supabase
      .from("profiles")
      .update(payload)
      .eq("id", existing.id)
      .select("id")
      .single();

    if (result.error) fail(`update profile ${sample.username}`, result.error);
    return result.data;
  }

  const result = await supabase
    .from("profiles")
    .insert(payload)
    .select("id")
    .single();

  if (result.error) fail(`buat profile ${sample.username}`, result.error);
  return result.data;
}

async function ensureProfileRole(profileId, roleId, username) {
  const deleted = await supabase
    .from("profile_roles")
    .delete()
    .eq("profile_id", profileId);

  if (deleted.error) fail(`hapus role lama ${username}`, deleted.error);

  const inserted = await supabase
    .from("profile_roles")
    .insert({ profile_id: profileId, role_id: roleId });

  if (inserted.error) fail(`pasang role ${username}`, inserted.error);
}

async function main() {
  const schoolId = await findSchoolId();
  const results = [];

  for (const sample of samples) {
    const role = await ensureRole(sample.role);
    const positionId = await findPositionId(sample.positionName);
    const authUser = await ensureAuthUser(sample);
    const profile = await ensureProfile(sample, authUser, schoolId, positionId);

    if (role) {
      await ensureProfileRole(profile.id, role.id, sample.username);
    }

    results.push({
      jenis: sample.label,
      nama: sample.full_name,
      username: sample.username,
      password: sample.password,
      role: role?.code ?? "BELUM TERPASANG",
    });
  }

  console.table(results);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
