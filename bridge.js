//import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// SUPABASE CONFIGURATION

const SUPABASE_URL = "https://jnrtxexsnpmmnvjaexyx.supabase.co";
const SUPABASE_KEY = "sb_publishable_RBWmPMHOV21G7e8KXzNTog_5h04i1xU";

// INITIALIZE CLIENT


 const COORDS_URL =
    "https://jnrtxexsnpmmnvjaexyx.supabase.co/storage/v1/object/sign/coMap/coords.json?token=eyJraWQiOiIxM2ExOGM2Ny1lZDQzLTQ3MDUtOWI5ZS03ZDE5YjA5OWY0YjUiLCJhbGciOiJFUzI1NiJ9.eyJ1cmwiOiJjb01hcC9jb29yZHMuanNvbiIsInNjb3BlIjoiZG93bmxvYWQiLCJpYXQiOjE3OTY5MjM5OTUsImV4cCI6MTgyODQ1OTk5NX0.BieAQoc8Y8HKBe_-q6SykDFQoTyTgIUU79VgpsycfiXjPszg9CPiLRwmiuBq9J9WmVzDplS9G-99JN67rGar3w";

/*
 const spb = createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
    },
});*/

   // const spb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const spb = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY,
    {
        auth: {
           /* autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: true,*/
                   autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: true,
            storage: window.localStorage
        },
    }
);
// GLOBAL ACCESS (OPTIONAL)

window.COORDS_URL = COORDS_URL;
window.supabaseq = spb;
