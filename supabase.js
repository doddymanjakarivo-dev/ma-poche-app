
const SUPABASE_URL = "https://oskumfmxyuugtmotnwlx.supabase.co";

// Remplace cette valeur par ta clé sb_publishable_...
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_v2rlxXYKljrHKNUJ074Kew_rv17OImB";

window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

console.log("Connexion Supabase initialisée !");
