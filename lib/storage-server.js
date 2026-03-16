import { supabase } from './supabase';
import fs from 'fs';


/**
 * Uploads a local file to a Supabase Storage bucket.
 * 
 * @param {string} filePath - Absolute path to the local file
 * @param {string} bucketName - Name of the Supabase bucket
 * @param {string} destinationPath - Path inside the bucket (e.g., "outputs/video_123.mp4")
 * @returns {Promise<{data: any, error: any}>}
 */
export async function uploadToSupabase(filePath, bucketName, destinationPath) {
  try {
    const fileBuffer = fs.readFileSync(filePath);

    const { data, error } = await supabase
      .storage
      .from(bucketName)
      .upload(destinationPath, fileBuffer, {
        contentType: 'video/mp4',
        upsert: true
      });

    return { data, error };
  } catch (err) {
    console.error('Upload Error:', err);
    return { data: null, error: err };
  }
}

/**
 * Gets the public URL for a file in a Supabase bucket.
 * 
 * @param {string} bucketName 
 * @param {string} path 
 * @returns {string}
 */
export function getPublicUrl(bucketName, path) {
  const { data } = supabase.storage.from(bucketName).getPublicUrl(path);
  return data.publicUrl;
}
