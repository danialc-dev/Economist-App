import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://fylcetlabxmbfilbcykz.supabase.co';
const supabaseKey = 'sb_publishable_n-QtyOoR29urOQMormQ_1w_6PU6ZB1N';
const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data, error } = await supabase.from('categories').insert([{ name: 'Teste' }]).select();
  console.log('Insert Data:', data);
  console.log('Insert Error:', error);
}
run();
