import { createContext, useCallback, useEffect, useRef, useState } from "react";
import { unregisterPushToken } from "../lib/pushNotifications";
import { supabase } from "../lib/supabase";
import { endTrip } from "../lib/tripTracker";

export const AuthContext = createContext(null);

async function fetchProfile(userId) {
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, name, phone, role, cnic_number, cnic_front_path, cnic_back_path",
    )
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    console.warn("Could not load profile:", error.message);
    throw new Error("Could not load your account. Check your connection.");
  }

  return data;
}

function buildUser(authUser, profile) {
  if (!authUser) return null;

  return {
    id: authUser.id,
    name: profile?.name || authUser.user_metadata?.name || "",
    email: authUser.email || "",
    phone: profile?.phone || authUser.user_metadata?.phone || "",
    role: profile?.role || null,
    cnicNumber: profile?.cnic_number || "",
    cnicFrontPath: profile?.cnic_front_path || null,
    cnicBackPath: profile?.cnic_back_path || null,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  const [loadFailed, setLoadFailed] = useState(false);

  const busyRef = useRef(false);

  const restoreSession = useCallback(async () => {
    try {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();

      if (!session?.user) {
        setUser(null);

        setLoadFailed(error?.name === "AuthRetryableFetchError");
        return;
      }

      const profile = await fetchProfile(session.user.id);
      setUser(buildUser(session.user, profile));
      setLoadFailed(false);
    } catch (error) {
      console.warn("Session restore failed:", error.message);
      setLoadFailed(true);
    } finally {
      setChecking(false);
    }
  }, []);

  const reload = useCallback(() => {
    setChecking(true);
    return restoreSession();
  }, [restoreSession]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    restoreSession();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        setUser(null);
        return;
      }
      if (event === "INITIAL_SESSION" || !session?.user) return;

      setTimeout(async () => {
        if (busyRef.current) return;
        try {
          const profile = await fetchProfile(session.user.id);
          setUser(buildUser(session.user, profile));
          setLoadFailed(false);
        } catch {}
      }, 0);
    });

    return () => subscription.unsubscribe();
  }, [restoreSession]);

  async function signUp(name, email, password, phone) {
    busyRef.current = true;
    try {
      return await createAccount(name, email, password, phone);
    } finally {
      busyRef.current = false;
    }
  }

  async function createAccount(name, email, password, phone) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name, phone },
      },
    });

    if (error) {
      throw new Error(error.message);
    }

    const authUser = data.user;

    if (authUser) {
      await supabase.from("profiles").upsert({
        id: authUser.id,
        name,
        phone,
        role: null,
      });
    }

    if (!data.session) return false;

    setUser(buildUser(authUser, { name, phone }));
    return true;
  }

  async function signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      throw new Error(
        error.name === "AuthRetryableFetchError"
          ? "Check your internet connection and try again."
          : error.code === "email_not_confirmed"
            ? "Confirm your email first, using the link we sent you."
            : "Invalid email or password.",
      );
    }

    const profile = await fetchProfile(data.user.id);
    const loggedInUser = buildUser(data.user, profile);

    setUser(loggedInUser);
    setLoadFailed(false);
    return loggedInUser;
  }

  async function setRole(selectedRole) {
    if (!user) {
      throw new Error("Please sign in first.");
    }
    if (user.role) {
      throw new Error("Role is already assigned.");
    }

    const { data, error } = await supabase
      .from("profiles")
      .update({ role: selectedRole })
      .eq("id", user.id)
      .select("id");

    if (error || !data?.length) {
      throw new Error("Unable to save your role. Please try again.");
    }

    setUser({ ...user, role: selectedRole });
  }

  async function updateIdentity({ cnicNumber, cnicFrontPath, cnicBackPath }) {
    if (!user) {
      throw new Error("Please sign in first.");
    }

    const updates = {};
    if (cnicNumber !== undefined) updates.cnic_number = cnicNumber;
    if (cnicFrontPath !== undefined) updates.cnic_front_path = cnicFrontPath;
    if (cnicBackPath !== undefined) updates.cnic_back_path = cnicBackPath;

    const { error } = await supabase
      .from("profiles")
      .update(updates)
      .eq("id", user.id);

    if (error) {
      throw new Error("Unable to save identity details. Please try again.");
    }

    const profile = await fetchProfile(user.id);
    setUser(
      buildUser({ id: user.id, email: user.email, user_metadata: {} }, profile),
    );
  }

  async function signOut() {
    await endTrip();
    await unregisterPushToken();
    const { error } = await supabase.auth.signOut();

    if (error) {
      throw new Error("Unable to logout. Check your internet connection.");
    }
    setUser(null);
    setLoadFailed(false);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        checking,
        loadFailed,
        reload,
        signUp,
        signIn,
        setRole,
        updateIdentity,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
