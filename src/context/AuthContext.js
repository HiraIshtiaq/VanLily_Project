import * as SecureStore from "expo-secure-store";
import { createContext, useEffect, useState } from "react";
import { Platform } from "react-native";

export const AuthContext = createContext(null);

const SESSION_KEY = "vanlily_session";
const ACCOUNTS_KEY = "vanlily_accounts";
const isWeb = Platform.OS === "web";

async function readData(key) {
  let raw;

  if (isWeb) {
    raw = localStorage.getItem(key);
  } else {
    raw = await SecureStore.getItemAsync(key);
  }

  return raw ? JSON.parse(raw) : null;
}

async function saveData(key, data) {
  const raw = JSON.stringify(data);

  if (isWeb) {
    localStorage.setItem(key, raw);
  } else {
    await SecureStore.setItemAsync(key, raw);
  }
}

async function removeData(key) {
  if (isWeb) {
    localStorage.removeItem(key);
  } else {
    await SecureStore.deleteItemAsync(key);
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    readData(SESSION_KEY)
      .then((savedUser) => {
        setUser(savedUser);
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => {
        setChecking(false);
      });
  }, []);

  async function signUp(name, email, password, phone) {
    const accounts = (await readData(ACCOUNTS_KEY)) || [];

    const existingAccount = accounts.find((account) => account.email === email);

    if (existingAccount) {
      throw new Error("An account with this email already exists.");
    }

    const newUser = {
      name,
      email,
      phone,
      password,
      role: null,
    };

    accounts.push(newUser);

    await saveData(ACCOUNTS_KEY, accounts);
    await saveData(SESSION_KEY, newUser);

    setUser(newUser);
  }

  async function signIn(email, password) {
    const accounts = (await readData(ACCOUNTS_KEY)) || [];

    const account = accounts.find(
      (item) => item.email === email && item.password === password,
    );

    if (!account) {
      throw new Error("Invalid email or password.");
    }

    await saveData(SESSION_KEY, account);
    setUser(account);
    return account;
  }

  async function setRole(selectedRole) {
    if (!user) {
      throw new Error("Please sign in first.");
    }
    if (user.role) {
      throw new Error("Role is already assigned.");
    }

    const accounts = (await readData(ACCOUNTS_KEY)) || [];

    const updatedUser = {
      ...user,
      role: selectedRole,
    };

    const updatedAccounts = accounts.map((account) =>
      account.email === user.email ? updatedUser : account,
    );

    await saveData(ACCOUNTS_KEY, updatedAccounts);
    await saveData(SESSION_KEY, updatedUser);

    setUser(updatedUser);
  }

  async function signOut() {
    await removeData(SESSION_KEY);
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        checking,
        signUp,
        signIn,
        setRole,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
