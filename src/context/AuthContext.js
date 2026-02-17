// context/AuthContext.js
import React, { createContext, useState, useContext, useEffect, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as authApi from '../services/authApi';
import { setUnauthorizedHandler } from '../services/apiClient';
import { resetToLogin } from '../navigation/RootNavigation';

const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(null);
  const unauthorizedRef = useRef(false);

  useEffect(() => {
    // Check if user is logged in on app start
    checkLoginStatus();
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(async () => {
      if (unauthorizedRef.current) return;
      unauthorizedRef.current = true;
      await authApi.logout();
      setUser(null);
      setToken(null);
      resetToLogin();
      setTimeout(() => {
        unauthorizedRef.current = false;
      }, 2000);
    });
  }, []);

  const checkLoginStatus = async () => {
    try {
      const isLoggedIn = await authApi.isAuthenticated();
      if (isLoggedIn) {
        // Get user data from storage
        const userData = await AsyncStorage.getItem('userData');
        const savedToken = await AsyncStorage.getItem('authToken');
        
        setUser(userData ? JSON.parse(userData) : null);
        setToken(savedToken);
        authApi.setAuthToken(savedToken);
      }
    } catch (error) {
      console.error('Auth check error:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshAuthState = async () => {
    await checkLoginStatus();
  };

  const signIn = async (username, password) => {
    setLoading(true);
    try {
      const result = await authApi.login(username, password);
      if (result.success) {
        setUser(result.data.user);
        setToken(result.data.token);
        return { success: true };
      }
      return { success: false, error: result.error };
    } catch (error) {
      return { success: false, error: error.message };
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    await authApi.logout();
    setUser(null);
    setToken(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        signIn,
        signOut,
        refreshAuthState,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
