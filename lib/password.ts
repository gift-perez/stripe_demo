/** Supabase needs at least 6; bcrypt reads only the first 72 bytes. */
export const MIN_PASSWORD = 8;
export const MAX_PASSWORD = 72;
