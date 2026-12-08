/* ==========================================
   MA POCHE - INITIALISATION SUPABASE
   Session persistante
========================================== */

const SUPABASE_URL = "https://wtpwsupeizzgjfmnmglf.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_F25qSVImZ9UqYrpoSUShbw_GOUbv8mw";

window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    {
        auth: {
            storage: window.localStorage,
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
        }
    }
);