const { createClient } = require('@supabase/supabase-js');
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

async function checkRLS() {
  const { data, error } = await supabaseAdmin.from('app_config').select('*').limit(1);
  console.log("Can query app_config:", data ? "Yes" : "No", error);
}

checkRLS();
