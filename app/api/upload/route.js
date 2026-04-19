import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

// Server-side Supabase client using service role key (bypasses RLS completely)
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function POST(request) {
  console.log('[Upload API] Request received');
  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const path = formData.get('path') || 'uploads';

    if (!file) {
      console.error('[Upload API] No file found in form data');
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    console.log(`[Upload API] Processing file: ${file.name}, Size: ${file.size}, Path: ${path}`);

    // Convert file to buffer for server-side upload
    const buffer = Buffer.from(await file.arrayBuffer());
    const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '');
    const filePath = `${path}/${Date.now()}_${safeName}`;

    console.log(`[Upload API] Destination path: ${filePath}`);

    const { data: uploadData, error } = await supabaseAdmin.storage
      .from('evidence')
      .upload(filePath, buffer, {
        contentType: file.type,
        cacheControl: '3600',
        upsert: false
      });
 
    if (error) {
      console.error('[Upload API] Supabase storage error:', error);
      // If bucket is missing, try to create it and retry once
      if (error.message?.includes('bucket not found') || error.error === 'Bucket not found') {
         console.log('[Upload API] Attempting to create missing "evidence" bucket...');
         await supabaseAdmin.storage.createBucket('evidence', { public: true });
         // Retry upload
         const { data: retryData, error: retryError } = await supabaseAdmin.storage
           .from('evidence')
           .upload(filePath, buffer, { contentType: file.type });
         
         if (retryError) return NextResponse.json({ error: 'Storage bucket missing and auto-creation failed: ' + retryError.message }, { status: 500 });
         // success on retry
         return processUploadResult(filePath, file);
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return processUploadResult(filePath, file);
  } catch (err) {
    console.error('[Upload API] Unexpected error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

async function processUploadResult(filePath, file) {
    // Get the public URL
    const { data: urlData } = supabaseAdmin.storage
      .from('evidence')
      .getPublicUrl(filePath);

    if (!urlData?.publicUrl) {
      console.error('[Upload API] Failed to generate public URL');
      throw new Error('Failed to generate public URL for uploaded file');
    }

    console.log(`[Upload API] Final URL: ${urlData.publicUrl}`);

    return NextResponse.json({
      url: urlData.publicUrl,
      name: file.name,
      type: file.type,
      size: file.size,
      uploadedAt: new Date().toISOString()
    });
}
