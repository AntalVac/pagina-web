// Configuración Supabase de AntalVac - PRUEBAS

const SUPABASE_URL = "https://moyclmsxsqiecvhaskzt.supabase.co";

const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_S-2I9wRj5Vtbg0tVL8WAtw_PwVKLcf-";

const cliente = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);
