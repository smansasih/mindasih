const fs = require('fs');
const path = require('path');

// Auto-load .env.local if exists
const envPath = path.resolve(__dirname, '.env.local');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  for (const line of envContent.split(/\r?\n/)) {
    const match = line.match(/^\s*([^#][^=]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      const val = match[2].trim().replace(/^['"]|['"]$/g, "");
      process.env[key] = val;
    }
  }
}

const { createClient } = require('@supabase/supabase-js');

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

async function run() {
  const username = 'superadmin';
  const email = 'superadmin@mindasih.sch.id';
  const password = 'SuperAdmin123#';
  const fullName = 'Super Admin MINDASIH';
  const roleCode = 'SUPER_ADMIN';

  const { data: roles } = await supabaseAdmin.from('roles').select('id, code, name');
  const roleObj = roles.find(r => r.code === roleCode);

  if (!roleObj) {
    console.error('SUPER_ADMIN role not found');
    return;
  }

  // 1. Create auth user
  const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password: password,
    email_confirm: true,
    user_metadata: {
      full_name: fullName,
      username,
      role: roleCode,
    },
  });

  if (authError) {
    console.error(`Failed auth:`, authError.message);
    return;
  }

  const authUserId = authUser.user.id;

  // 2. Insert profile
  const { data: profile, error: profileError } = await supabaseAdmin.from('profiles').insert({
    user_id: authUserId,
    full_name: fullName,
    username: username,
    email: email,
    employee_type: 'ADMIN',
    is_active: true,
    must_change_password: true,
    first_login: true,
  }).select('id').single();

  if (profileError) {
    console.error(`Failed profile:`, profileError.message);
    await supabaseAdmin.auth.admin.deleteUser(authUserId);
    return;
  }

  // 3. Assign role
  await supabaseAdmin.from('profile_roles').insert({
    profile_id: profile.id,
    role_id: roleObj.id,
  });

  console.log(`Akun Super Admin berhasil dibuat!`);
  console.log(`Username : ${username}`);
  console.log(`Password : ${password}`);
}

run();
