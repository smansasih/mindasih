const { createClient } = require('@supabase/supabase-js');

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

async function run() {
  const { data: profiles, error } = await supabaseAdmin.from('profiles').select('user_id, full_name, profile_roles(roles(code))');
  if (error) {
    console.error(error);
    return;
  }
  
  const excludedRoles = ['SUPER_ADMIN', 'ADMIN', 'HEADMASTER'];
  let updatedCount = 0;

  for (const profile of profiles) {
    // Some profiles might have multiple roles, but let's check the first one
    const roleCode = profile.profile_roles?.[0]?.roles?.code;
    
    if (roleCode && !excludedRoles.includes(roleCode)) {
      const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(profile.user_id, {
        password: 'smansasih'
      });
      
      if (updateError) {
        console.error(`Failed to update ${profile.full_name}: ${updateError.message}`);
      } else {
        // Also update profiles table to force password change if desired? 
        // We'll just reset the auth password as requested.
        console.log(`Updated password for ${profile.full_name} (${roleCode})`);
        updatedCount++;
      }
    }
  }
  console.log(`\nBerhasil mengubah password untuk ${updatedCount} pengguna.`);
}
run();
