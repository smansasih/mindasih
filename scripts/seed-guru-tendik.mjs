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

const roleDefinitions = [
  {
    code: "SUPER_ADMIN",
    name: "Admin",
    description: "Mengelola konfigurasi dan seluruh data sistem MINDASIH.",
  },
  {
    code: "HEADMASTER",
    name: "Kepala Sekolah",
    description: "Mengelola pemetaan, analisis, coaching, dan tindak lanjut.",
  },
  {
    code: "TEACHER",
    name: "Guru",
    description:
      "Mengisi instrumen, melihat hasil pribadi, refleksi, dan action plan.",
  },
  {
    code: "STAFF",
    name: "Tenaga Kependidikan",
    description: "Mengisi instrumen dan melihat hasil pengembangan pribadi.",
  },
  {
    code: "STUDENT",
    name: "Siswa",
    description: "Mengisi instrumen dan melihat hasil pribadi.",
  },
];

const users = [
  ["Muhlas Fauzi, S.Pd., M.Pd", "197702142010011013", "Kepala Sekolah", "Kepala Sekolah", "muhlasfauzi"],
  ["Sri Yunati, S.Pd", "197601012007012043", "Guru Bahasa Inggris", "Guru", "sriyunati"],
  ["Sucik Ambarwati, S.Pd., M.Pd", "197304152011012001", "Guru Sejarah", "Guru", "sucikambarwati"],
  ["Novi Mudhofiroh, S.Pd", "198111262009032002", "Guru Fisika", "Guru", "novimudhofiroh"],
  ["Fathur Rakhman, S.Pd", "198402102011011007", "Guru Geografi", "Guru", "fathurrakhman"],
  ["Lina Rachmawati, S.Si", "198505072011012010", "Guru Biologi", "Guru", "linarachmawati"],
  ["Ujik Rachmatul Hijriyah, S.Pd", "199101012019032018", "Guru Bahasa Indonesia", "Guru", "ujikrachmawati"],
  ["Dewi Suprobo Rini, S.Pd", "198610162022212021", "Guru Ekonomi", "Guru", "dewisuprobo"],
  ["Herni Lindawati, S.Pd", "198402062022212030", "Guru Matematika", "Guru", "hernilindawati"],
  ["Moch. Fariet Catur Anggun Basony, S.Pd", "198405232022211011", "Guru Penjaskes", "Guru", "farietcatur"],
  ["Hesti Lestia Wulandari, S.Pd", "198806052022212020", "Guru Pendidikan Pancasila", "Guru", "hestilestia"],
  ["Muhammad Usamah Rasyidi, S.Sos", "198604302022211016", "Guru Sosiologi", "Guru", "usamahrasyidi"],
  ["Made Malvinas Primadona, S.Pd", "198206032022211014", "Guru Seni Budaya", "Guru", "mademalvinas"],
  ["Nurwati, S.E", "198401282024212014", "Guru Parakarya Kewirausahaan", "Guru", "nurwati"],
  ["Ayu Ilmiah, S.Pd", "199501092025212024", "Guru Pendidika Agama", "Guru", "ayuilmiah"],
  ["Devi Damaianti, S.Pd", "199704282025212123", "Guru Seni Budaya", "Guru", "devidamaianti"],
  ["Fatimah, S.Pd.I", "198812292025212038", "Guru Pendidikan Agama", "Guru", "fatimah"],
  ["Ilmi Firmansyah, A.Md", "199406302025041001", "Pranata Laboratorium Pendidikan", "Tenaga Kependidikan", "ilmifirmansyah"],
  ["Monalik", "197103032007011019", "Pramu Bakti", "Tenaga Kependidikan", "monalik"],
  ["Totok Puji Darmanto, S.Sos", "198001042025211062", "Penata Layanan Operasional", "Tenaga Kependidikan", "totokpuji"],
  ["Septian Eko Cahyono", "199312272025211098", "Operator Layanan Operasional", "Tenaga Kependidikan", "septianeko"],
  ["Mujib", "198703052025211129", "Operator Layanan Operasional", "Tenaga Kependidikan", "mujib"],
  ["Zainul Arifin", "197807152025211088", "Operator Layanan Operasional", "Tenaga Kependidikan", "zainularifin"],
].map(([full_name, nip, position, role, username]) => ({
  full_name,
  nip,
  position,
  role,
  username,
}));

function fail(step, error) {
  throw new Error(`${step}: ${error.message ?? error}`);
}

function roleCodeFor(user) {
  if (user.role === "Tenaga Kependidikan") return "STAFF";
  if (user.role === "Kepala Sekolah") return "HEADMASTER";
  return "TEACHER";
}

function categoryForPosition(position) {
  if (position === "Admin") return "LEADERSHIP";
  if (position === "Kepala Sekolah") return "LEADERSHIP";
  if (position.startsWith("Guru ")) return "EDUCATOR";
  return "EDUCATION_STAFF";
}

function emailFor(username) {
  return `${username}@users.mindasih.sch.id`;
}

async function ensureRole(definition) {
  const found = await supabase
    .from("roles")
    .select("id")
    .eq("code", definition.code)
    .maybeSingle();

  if (found.error) fail(`cari role ${definition.code}`, found.error);

  if (found.data) {
    const updated = await supabase
      .from("roles")
      .update({
        name: definition.name,
        description: definition.description,
      })
      .eq("id", found.data.id)
      .select("id, code, name")
      .single();

    if (updated.error) fail(`update role ${definition.code}`, updated.error);
    return updated.data;
  }

  const created = await supabase
    .from("roles")
    .insert(definition)
    .select("id, code, name")
    .single();

  if (created.error) fail(`buat role ${definition.code}`, created.error);
  return created.data;
}

async function ensurePosition(name) {
  const found = await supabase
    .from("positions")
    .select("id")
    .eq("name", name)
    .maybeSingle();

  const category = categoryForPosition(name);

  if (found.error) fail(`cari jabatan ${name}`, found.error);

  if (found.data) {
    const updated = await supabase
      .from("positions")
      .update({ category, is_active: true })
      .eq("id", found.data.id)
      .select("id, name, category")
      .single();

    if (updated.error) fail(`update jabatan ${name}`, updated.error);
    return updated.data;
  }

  const created = await supabase
    .from("positions")
    .insert({ name, category, is_active: true })
    .select("id, name, category")
    .single();

  if (created.error) fail(`buat jabatan ${name}`, created.error);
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

async function findProfile(user) {
  const byNip = await supabase
    .from("profiles")
    .select("id, user_id")
    .eq("employee_number", user.nip)
    .maybeSingle();

  if (byNip.error) fail(`cari profile NIP ${user.nip}`, byNip.error);
  if (byNip.data) return byNip.data;

  const byUsername = await supabase
    .from("profiles")
    .select("id, user_id")
    .eq("username", user.username)
    .maybeSingle();

  if (byUsername.error) {
    fail(`cari profile username ${user.username}`, byUsername.error);
  }

  if (byUsername.data) return byUsername.data;

  const byName = await supabase
    .from("profiles")
    .select("id, user_id")
    .eq("full_name", user.full_name)
    .maybeSingle();

  if (byName.error) fail(`cari profile nama ${user.full_name}`, byName.error);
  return byName.data;
}

async function ensureAuthUser(user, existingProfile) {
  const roleCode = roleCodeFor(user);
  const email = emailFor(user.username);
  const payload = {
    email,
    password: user.nip,
    email_confirm: true,
    user_metadata: {
      full_name: user.full_name,
      username: user.username,
      role: roleCode,
    },
  };

  if (existingProfile?.user_id) {
    const updated = await supabase.auth.admin.updateUserById(
      existingProfile.user_id,
      payload
    );

    if (updated.error) fail(`update auth ${user.username}`, updated.error);
    return updated.data.user;
  }

  const existingAuth = await findAuthUserByEmail(email);

  if (existingAuth) {
    const updated = await supabase.auth.admin.updateUserById(
      existingAuth.id,
      payload
    );

    if (updated.error) fail(`update auth ${user.username}`, updated.error);
    return updated.data.user;
  }

  const created = await supabase.auth.admin.createUser(payload);

  if (created.error) fail(`buat auth ${user.username}`, created.error);
  return created.data.user;
}

async function ensureProfile(user, authUser, schoolId, positionId) {
  const existingProfile = await findProfile(user);
  const roleCode = roleCodeFor(user);
  const payload = {
    user_id: authUser.id,
    school_id: schoolId,
    full_name: user.full_name,
    username: user.username,
    email: emailFor(user.username),
    employee_number: user.nip,
    student_number: null,
    class_name: null,
    position_id: positionId,
    is_active: true,
    must_change_password: true,
    first_login: true,
    employee_type:
      roleCode === "STAFF"
        ? "TENAGA_PENDIDIKAN"
        : roleCode === "HEADMASTER"
          ? "KEPALA_SEKOLAH"
          : "GURU",
  };

  if (existingProfile) {
    const updated = await supabase
      .from("profiles")
      .update(payload)
      .eq("id", existingProfile.id)
      .select("id")
      .single();

    if (updated.error) fail(`update profile ${user.username}`, updated.error);
    return updated.data;
  }

  const created = await supabase
    .from("profiles")
    .insert(payload)
    .select("id")
    .single();

  if (created.error) fail(`buat profile ${user.username}`, created.error);
  return created.data;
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

async function setAdminPosition(adminPositionId) {
  const superAdminRole = await supabase
    .from("roles")
    .select("id")
    .eq("code", "SUPER_ADMIN")
    .single();

  if (superAdminRole.error) {
    fail("cari role admin", superAdminRole.error);
  }

  const profileRoles = await supabase
    .from("profile_roles")
    .select("profile_id")
    .eq("role_id", superAdminRole.data.id);

  if (profileRoles.error) fail("cari profile admin", profileRoles.error);

  const profileIds = profileRoles.data.map((item) => item.profile_id);

  if (profileIds.length === 0) return;

  const updated = await supabase
    .from("profiles")
    .update({
      position_id: adminPositionId,
      employee_type: "ADMIN",
    })
    .in("id", profileIds);

  if (updated.error) fail("update jabatan admin", updated.error);
}

async function main() {
  const roles = new Map();

  for (const definition of roleDefinitions) {
    const role = await ensureRole(definition);
    roles.set(role.code, role);
  }

  const positions = new Map();
  const positionNames = ["Admin", ...new Set(users.map((user) => user.position))];

  for (const positionName of positionNames) {
    const position = await ensurePosition(positionName);
    positions.set(position.name, position);
  }

  await setAdminPosition(positions.get("Admin").id);

  const schoolId = await findSchoolId();
  const results = [];

  for (const user of users) {
    const existingProfile = await findProfile(user);
    const authUser = await ensureAuthUser(user, existingProfile);
    const profile = await ensureProfile(
      user,
      authUser,
      schoolId,
      positions.get(user.position).id
    );
    const role = roles.get(roleCodeFor(user));

    await ensureProfileRole(profile.id, role.id, user.username);

    results.push({
      nama: user.full_name,
      username: user.username,
      password: user.nip,
      jabatan: user.position,
      role: role.name,
    });
  }

  console.table(results);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
