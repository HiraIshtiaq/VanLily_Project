import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing Supabase configuration. Create a .env file with EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.",
  );
}

// Supabase auth needs a storage adapter with the Web Storage API
// shape (getItem/setItem/removeItem). AsyncStorage provides that on
// native; on web we use window.localStorage — but only when `window`
// actually exists, because Expo Router's server export runs this
// module in Node where `window` is undefined and touching it throws
// "window is not defined" inside SupabaseAuthClient.
const safeWebStorage = {
  getItem: (key) =>
    typeof window !== "undefined" ? window.localStorage.getItem(key) : null,
  setItem: (key, value) => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(key, value);
    }
  },
  removeItem: (key) => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(key);
    }
  },
};

// On native (and during server export, where Platform.OS reports
// "web" but there is no DOM) pick the adapter that cannot touch
// browser globals. AsyncStorage also has a web implementation, but
// routing web through localStorage keeps behaviour identical to a
// standard Supabase web client.
const authStorage = Platform.OS === "web" ? safeWebStorage : AsyncStorage;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: authStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
