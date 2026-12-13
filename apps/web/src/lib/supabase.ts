import { createClient } from "@supabase/supabase-js";
import { loadWebConfig } from "@/config";

const config = loadWebConfig(import.meta.env);

export const supabase = createClient(config.VITE_SUPABASE_URL, config.VITE_SUPABASE_ANON_KEY);
