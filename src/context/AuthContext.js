import { createContext, useState } from "react";
export const AuthContext = createContext();
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const login = (selectedRole) => {
    setRole(selectedRole);
    setUser({
      role: selectedRole,
    });
  };

  const signUp = (name, email, password) => {
    setUser({
      name: name,
      email: email,
    });
  };

  const signOut = () => {
    setUser(null);
    setRole(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        setRole,
        login,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
