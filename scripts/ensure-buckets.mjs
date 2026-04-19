import { createClient } from '@supabase/supabase-js';

// Hardcoded for the script execution since we have the values
const supabaseUrl = "https://yjlruyrxpmiaccekxept.supabase.co";
const supabaseServiceKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlqbHJ1eXJ4cG1pYWNjZWt4ZXB0Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NDE4MzE4NCwiZXhwIjoyMDg5NzU5MTg0fQ.89FKiFYrN3O7TLGQ0g8sgOLe2i6r5mx5u0A3IfCN11w";

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function ensureBucket() {
  console.log('--- Supabase Storage Initialization ---');
  
  const { data: buckets, error: listError } = await supabase.storage.listBuckets();
  
  if (listError) {
    console.error('Error listing buckets:', listError.message);
    return;
  }
  
  const bucketName = 'evidence';
  const exists = buckets.find(b => b.name === bucketName);
  
  if (!exists) {
    console.log(`Bucket "${bucketName}" not found. Creating...`);
    const { data, error: createError } = await supabase.storage.createBucket(bucketName, {
      public: true,
      fileSizeLimit: 52428800, // 50MB
    });
    
    if (createError) {
      console.error(`Failed to create bucket:`, createError.message);
    } else {
      console.log(`Bucket "${bucketName}" created successfully with public access.`);
    }
  } else {
    console.log(`Bucket "${bucketName}" already exists.`);
    // Ensure it's public just in case
    await supabase.storage.updateBucket(bucketName, { public: true });
    console.log(`Bucket "${bucketName}" set to public.`);
  }
  
  console.log('--- Initialization Complete ---');
}

ensureBucket();
