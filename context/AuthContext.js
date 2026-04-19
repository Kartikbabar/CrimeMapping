'use client';
import { createContext, useContext } from 'react';
import { SessionProvider, useSession, signIn, signOut } from 'next-auth/react';

const AuthContext = createContext({});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const { data: session, status } = useSession();
  const loading = status === 'loading';
  const user = session?.user || null;
  const userData = user;

  const login = async (email, password, district, stationId) => {
    try {
      const res = await signIn('credentials', {
        redirect: false,
        email,
        password
      });

      if (res?.error) {
        return { success: false, error: res.error };
      }

      // Route based on mock logic
      const role = email.toLowerCase().includes('@mahapolice.gov.in') ? 'police' : 'citizen';
      const redirectPath = role === 'police' ? '/dashboard' : '/citizen/dashboard';
      
      return { success: true, redirectPath, role };
    } catch (error) {
      console.error("Login logic error:", error);
      return { success: false, error: 'Connection error' };
    }
  };

  const logout = async () => {
    await signOut({ redirect: true, callbackUrl: '/auth' });
    return { success: true };
  };

  const citizenSignup = async (email, password, userData) => {
    try {
      const res = await fetch('/api/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, ...userData, role: 'citizen' })
      });
      const data = await res.json();
      if (data.error) return { success: false, error: data.error };
      return { success: true };
    } catch (error) {
      return { success: false, error: 'Signup failed. Please try again.' };
    }
  };

  const policeSignup = async (email, password, userData) => {
    try {
      const res = await fetch('/api/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, ...userData, role: 'police' })
      });
      const data = await res.json();
      if (data.error) return { success: false, error: data.error };
      return { success: true };
    } catch (error) {
      return { success: false, error: 'Police registration failed.' };
    }
  };

  const socialSignIn = async (provider) => {
    try {
      await signIn(provider, { callbackUrl: '/citizen/dashboard' });
      return { success: true };
    } catch (error) {
      console.error("Social login error:", error);
      return { success: false, error: 'Social authentication failed' };
    }
  };

  const value = {
    user,
    userData,
    loading,
    citizenSignup,
    policeSignup,
    socialSignIn,
    login,
    logout
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// The main provider wrapper injected into app/layout.js
export const AppProviders = ({ children }) => (
  <SessionProvider>
    <AuthProvider>{children}</AuthProvider>
  </SessionProvider>
);
