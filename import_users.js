const { createClient } = require('@supabase/supabase-js');
const xlsx = require('xlsx');

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

async function run() {
  const workbook = xlsx.readFile('D:/PROJECT/MINDASIH/Template_Import_Pengguna_MINDASIH.xlsx');
  const sheetName = workbook.SheetNames[0];
  const data = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

  const { data: roles } = await supabaseAdmin.from('roles').select('id, code, name');
  const { data: positions } = await supabaseAdmin.from('positions').select('id, name');
  
  // Menggunakan school ID yang ada
  const schoolId = 'fa36b070-0991-47bc-83a3-f383a6d8df3e';

  let successCount = 0;
  let failCount = 0;

  for (const row of data) {
    try {
      const fullName = row['Nama Lengkap'] ? row['Nama Lengkap'].trim() : null;
      let username = row['Username'] ? String(row['Username']).trim() : null;
      const nip = row['NIP'] ? String(row['NIP']).trim() : null;
      const nis = row['NIS'] ? String(row['NIS']).trim() : null;
      const roleName = row['Role'] ? row['Role'].trim() : null;
      const positionName = row['Jabatan'] ? row['Jabatan'].trim() : null;
      const className = row['Kelas'] ? String(row['Kelas']).trim() : null;

      if (!fullName) continue;
      if (!username) {
         username = nip || nis || `user_${Date.now()}`;
      }
      
      let roleCode = 'TEACHER';
      if (roleName === 'Kepala Sekolah') roleCode = 'HEADMASTER';
      else if (roleName === 'Guru') roleCode = 'TEACHER';
      else if (roleName === 'Siswa') roleCode = 'STUDENT';
      else if (roleName === 'Admin Sekolah' || roleName === 'Admin') roleCode = 'ADMIN';
      else if (roleName === 'Tenaga Kependidikan' || roleName === 'Tendik' || roleName === 'Staff') roleCode = 'STAFF';

      let employeeType = 'GURU';
      if (roleCode === 'HEADMASTER') employeeType = 'KEPALA_SEKOLAH';
      else if (roleCode === 'STUDENT') employeeType = 'SISWA';
      else if (roleCode === 'STAFF') employeeType = 'TENAGA_PENDIDIKAN';
      else if (roleCode === 'ADMIN') employeeType = 'ADMIN';

      const roleObj = roles.find(r => r.code === roleCode);
      const positionObj = positions.find(p => p.name === positionName);

      const slug = username.toLowerCase().replace(/[^a-z0-9._-]/g, ".").replace(/\.+/g, ".").replace(/^\.+|\.+$/g, "");
      const email = `${slug || "user"}@users.mindasih.sch.id`;
      
      let password = username;
      if (roleCode === 'ADMIN') password = username || 'Admin123#';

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
        console.error(`Failed auth for ${fullName}:`, authError.message);
        failCount++;
        continue;
      }

      const authUserId = authUser.user.id;

      const { data: profile, error: profileError } = await supabaseAdmin.from('profiles').insert({
        user_id: authUserId,
        full_name: fullName,
        username: username,
        email: email,
        employee_number: nip || null,
        student_number: nis || null,
        employee_type: employeeType,
        class_name: className || null,
        school_id: schoolId,
        position_id: positionObj ? positionObj.id : null,
        is_active: true,
        must_change_password: true,
        first_login: true,
      }).select('id').single();

      if (profileError) {
        console.error(`Failed profile for ${fullName}:`, profileError.message);
        await supabaseAdmin.auth.admin.deleteUser(authUserId);
        failCount++;
        continue;
      }

      if (roleObj) {
        await supabaseAdmin.from('profile_roles').insert({
          profile_id: profile.id,
          role_id: roleObj.id,
        });
      }

      console.log(`Successfully imported: ${fullName}`);
      successCount++;
    } catch (e) {
      console.error(`Error processing ${row['Nama Lengkap']}:`, e.message);
      failCount++;
    }
  }
  
  console.log(`\nImport selesai! Berhasil: ${successCount}, Gagal: ${failCount}`);
}

run();
