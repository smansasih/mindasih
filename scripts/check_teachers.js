const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const envContent = fs.readFileSync('.env.local', 'utf8');
envContent.split('\n').forEach(line => {
  const match = line.match(/^\s*([\w_]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    let val = (match[2] || '').trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    process.env[match[1]] = val;
  }
});

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function checkAllScores() {
  const { data: allLpa } = await supabase.from('lesson_plan_analyses').select('teacher_name, subject, headmaster_notes, status');
  console.log('Total LPAs:', allLpa?.length);
  allLpa?.forEach(l => {
    let score = 'N/A';
    if (l.headmaster_notes) {
      try {
        const parsed = JSON.parse(l.headmaster_notes);
        if (parsed.scores) {
          const total = Object.values(parsed.scores).reduce((a, b) => a + Number(b), 0);
          score = total + '/44 (' + ((total/44)*100).toFixed(1) + '%)';
        }
      } catch(e) {
        score = 'Parse Error';
      }
    }
    console.log(l.teacher_name, '-', l.subject, '-> Score:', score, 'Status:', l.status);
  });
}

checkAllScores();
