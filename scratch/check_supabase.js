const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkBuckets() {
  console.log('Checking Supabase connectivity and buckets...');
  console.log('URL:', process.env.NEXT_PUBLIC_SUPABASE_URL);
  
  const { data: buckets, error } = await supabase.storage.listBuckets();
  
  if (error) {
    console.error('Error listing buckets:', error);
    return;
  }
  
  console.log('Buckets found:', buckets.map(b => b.name));
  
  const evidenceBucket = buckets.find(b => b.name === 'evidence');
  if (evidenceBucket) {
    console.log('Bucket "evidence" exists.');
  } else {
    console.error('Bucket "evidence" is MISSING!');
  }
}

checkBuckets();
