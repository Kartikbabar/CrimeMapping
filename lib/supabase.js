import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

// Initialize Supabase Client
export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// File Upload Service - Routes through server-side API to bypass Supabase RLS policies
export const FileService = {
  async uploadFile(file, path, onProgress) {
    if (!file) {
      console.warn("[FileService] No file provided for upload");
      return null;
    }
    
    console.log(`[FileService] Starting upload: ${file.name} to ${path}`);
    
    return new Promise(async (resolve, reject) => {
      try {
        if (onProgress) onProgress(10);

        const formData = new FormData();
        formData.append('file', file);
        formData.append('path', path);
        
        if (onProgress) onProgress(30);

        const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
          // Adding a signal if you want to support cancellation later
        });
        
        if (onProgress) onProgress(70);

        const result = await response.json();
        
        if (!response.ok) {
          const errorMsg = result.error || `Upload failed with status ${response.status}`;
          console.error(`[FileService] Server error: ${errorMsg}`);
          throw new Error(errorMsg);
        }
        
        console.log("[FileService] Upload successfully completed");
        if (onProgress) onProgress(100);
        
        resolve(result);
      } catch (error) {
        console.error("[FileService] Exception during upload:", error);
        // Make sure the error message is clear for the UI
        reject(new Error(error.message || "Network failure or server unreachable"));
      }
    });
  }
};
