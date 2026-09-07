const { createClient } = require('@supabase/supabase-js');

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

async function run() {
  const typoName = 'Guru Pendidika Agama';
  const correctName = 'Guru Pendidikan Agama';

  // 1. Get both positions
  const { data: positions, error } = await supabaseAdmin.from('positions').select('id, name').in('name', [typoName, correctName]);
  if (error) {
    console.error(error);
    return;
  }

  const typoPos = positions.find(p => p.name === typoName);
  const correctPos = positions.find(p => p.name === correctName);

  if (!typoPos) {
    console.log(`Jabatan '${typoName}' tidak ditemukan. Mungkin sudah terhapus.`);
    return;
  }

  if (correctPos) {
    // 2. Update any profiles using typoPos to use correctPos
    const { error: updateError } = await supabaseAdmin.from('profiles')
      .update({ position_id: correctPos.id })
      .eq('position_id', typoPos.id);
      
    if (updateError) {
      console.error(`Gagal update profil:`, updateError);
      return;
    }
    console.log(`Berhasil memindahkan pengguna dari '${typoName}' ke '${correctName}'.`);
  }

  // 3. Delete the typo position
  const { error: deleteError } = await supabaseAdmin.from('positions')
    .delete()
    .eq('id', typoPos.id);

  if (deleteError) {
    console.error(`Gagal menghapus jabatan:`, deleteError);
  } else {
    console.log(`Jabatan typo '${typoName}' berhasil dihapus secara permanen.`);
  }
}
run();
