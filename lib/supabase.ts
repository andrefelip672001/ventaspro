import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_KEY;

export const supabaseListo = Boolean(url && key);

export const supabase = createClient(url ?? "http://localhost:54321", key ?? "sin-clave");
