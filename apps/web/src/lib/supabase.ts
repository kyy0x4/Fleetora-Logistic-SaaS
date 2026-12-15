import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/**
 * Client Supabase untuk mode Vercel + Supabase langsung.
 * Null bila env belum diatur — pemanggil wajib fallback ke data demo.
 * Anon key memang publishable; keamanan dibaca dari RLS + view/function
 * fleetora_* di database (tabel dasar tetap tertutup untuk anon).
 */
export const supabase: SupabaseClient | null =
  url && anonKey ? createClient(url, anonKey) : null
