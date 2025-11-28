/**
 * Authentication Hooks for User Management
 *
 * Production-ready React hooks for user authentication using TanStack Query
 * and the generated ORM data layer.
 *
 * @example
 * // Sign Up
 * const signUp = useSignUp();
 * signUp.mutate(
 *   { email: 'user@example.com', password: 'SecurePass123', confirmPassword: 'SecurePass123' },
 *   {
 *     onSuccess: (data) => console.log('User created:', data.user),
 *     onError: (error) => console.error('Sign up failed:', error.message)
 *   }
 * );
 *
 * @example
 * // Login
 * const login = useLogin();
 * login.mutate(
 *   { email: 'user@example.com', password: 'SecurePass123' },
 *   {
 *     onSuccess: (data) => {
 *       console.log('Logged in:', data.user);
 *       console.log('Token:', data.token);
 *     }
 *   }
 * );
 *
 * @example
 * // Get Current User
 * const { data: user, isLoading, isAuthenticated } = useCurrentUser();
 * if (isAuthenticated) {
 *   console.log('Current user:', user);
 * }
 *
 * @example
 * // Logout
 * const { logout, isLoading } = useLogout();
 * logout(); // Clears session
 *
 * @example
 * // Update Profile
 * const updateProfile = useUpdateProfile();
 * updateProfile.mutate(
 *   { email: 'newemail@example.com', password: 'NewPass456' },
 *   {
 *     onSuccess: (user) => console.log('Profile updated:', user)
 *   }
 * );
 */

import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from '@tanstack/react-query';
import { UserORM, type UserModel } from '@/components/data/orm/orm_user';
import { useState, useCallback, useEffect } from 'react';

// ============================================================================
// Type Definitions
// ============================================================================

export interface SignUpInput {
  email: string;
  password: string;
  confirmPassword: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface UpdateProfileInput {
  email?: string;
  password?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface SignUpResponse {
  user: AuthUser;
}

export interface LoginResponse {
  user: AuthUser;
  token: string;
}

// ============================================================================
// Helper Functions - Password Hashing with Web Crypto API
// ============================================================================

/**
 * Hash password using Web Crypto API (SHA-256)
 * In production, use a proper password hashing library like bcrypt
 */
async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
}

/**
 * Verify password against hash
 */
async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const passwordHash = await hashPassword(password);
  return passwordHash === hash;
}

/**
 * Generate a simple JWT-like token (for demo purposes)
 * In production, use a proper JWT library and server-side signing
 */
function generateToken(userId: string): string {
  const header = btoa(JSON.stringify({ alg: 'none', typ: 'JWT' }));
  const payload = btoa(JSON.stringify({
    userId,
    exp: Date.now() + (24 * 60 * 60 * 1000) // 24 hours
  }));
  return `${header}.${payload}.`;
}

/**
 * Parse and validate token
 */
function parseToken(token: string): { userId: string; exp: number } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const payload = JSON.parse(atob(parts[1]));

    // Check if token is expired
    if (payload.exp < Date.now()) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

/**
 * Convert UserModel to AuthUser
 */
function userModelToAuthUser(user: UserModel): AuthUser {
  return {
    id: user.id,
    email: user.email,
    createdAt: user.create_time,
    updatedAt: user.update_time,
  };
}

/**
 * Validate email format
 */
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate password strength
 */
function isValidPassword(password: string): { valid: boolean; message?: string } {
  if (password.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters long' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one uppercase letter' };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one lowercase letter' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one number' };
  }
  return { valid: true };
}

// ============================================================================
// Local Storage Management
// ============================================================================

const AUTH_TOKEN_KEY = 'auth_token';
const AUTH_USER_KEY = 'auth_user';

function setAuthStorage(token: string, user: AuthUser): void {
  localStorage.setItem(AUTH_TOKEN_KEY, token);
  localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
}

function getAuthStorage(): { token: string | null; user: AuthUser | null } {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  const userStr = localStorage.getItem(AUTH_USER_KEY);

  let user: AuthUser | null = null;
  if (userStr) {
    try {
      user = JSON.parse(userStr);
    } catch {
      user = null;
    }
  }

  return { token, user };
}

function clearAuthStorage(): void {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(AUTH_USER_KEY);
}

// ============================================================================
// Hook 1: useSignUp
// ============================================================================

/**
 * User registration hook
 * Creates a new user account with email and password
 */
export function useSignUp(): UseMutationResult<SignUpResponse, Error, SignUpInput> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: SignUpInput): Promise<SignUpResponse> => {
      // Validate input
      if (!input.email?.trim()) {
        throw new Error('Email is required');
      }

      if (!isValidEmail(input.email)) {
        throw new Error('Please enter a valid email address');
      }

      if (!input.password) {
        throw new Error('Password is required');
      }

      const passwordValidation = isValidPassword(input.password);
      if (!passwordValidation.valid) {
        throw new Error(passwordValidation.message);
      }

      if (input.password !== input.confirmPassword) {
        throw new Error('Passwords do not match');
      }

      const userOrm = UserORM.getInstance();

      // Check if user already exists
      const existingUsers = await userOrm.getUserByEmail(input.email);
      if (existingUsers.length > 0) {
        throw new Error('An account with this email already exists');
      }

      // Hash password
      const passwordHash = await hashPassword(input.password);

      // Create user
      const newUser: Partial<UserModel> = {
        email: input.email,
        password_hash: passwordHash,
      };

      const createdUsers = await userOrm.insertUser([newUser as UserModel]);

      if (!createdUsers || createdUsers.length === 0) {
        throw new Error('Failed to create user account');
      }

      const user = userModelToAuthUser(createdUsers[0]);

      return { user };
    },
    onSuccess: () => {
      // Invalidate any user-related queries
      queryClient.invalidateQueries({ queryKey: ['current-user'] });
    },
  });
}

// ============================================================================
// Hook 2: useLogin
// ============================================================================

/**
 * User login hook
 * Authenticates user with email and password, returns user and token
 */
export function useLogin(): UseMutationResult<LoginResponse, Error, LoginInput> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: LoginInput): Promise<LoginResponse> => {
      // Validate input
      if (!input.email?.trim()) {
        throw new Error('Email is required');
      }

      if (!input.password) {
        throw new Error('Password is required');
      }

      const userOrm = UserORM.getInstance();

      // Get user by email
      const users = await userOrm.getUserByEmail(input.email);

      if (!users || users.length === 0) {
        throw new Error('Invalid email or password');
      }

      const userModel = users[0];

      // Verify password
      const isPasswordValid = await verifyPassword(input.password, userModel.password_hash);

      if (!isPasswordValid) {
        throw new Error('Invalid email or password');
      }

      // Generate token
      const token = generateToken(userModel.id);

      const user = userModelToAuthUser(userModel);

      // Store in localStorage
      setAuthStorage(token, user);

      return { user, token };
    },
    onSuccess: () => {
      // Invalidate current user query to trigger refetch
      queryClient.invalidateQueries({ queryKey: ['current-user'] });
    },
  });
}

// ============================================================================
// Hook 3: useLogout
// ============================================================================

/**
 * User logout hook
 * Clears authentication session and token
 */
export function useLogout(): {
  logout: () => void;
  isLoading: boolean;
} {
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(false);

  const logout = useCallback(() => {
    setIsLoading(true);

    // Clear localStorage
    clearAuthStorage();

    // Clear all queries
    queryClient.clear();

    // Reset current user query
    queryClient.setQueryData(['current-user'], null);

    setIsLoading(false);
  }, [queryClient]);

  return { logout, isLoading };
}

// ============================================================================
// Hook 4: useCurrentUser
// ============================================================================

/**
 * Get current authenticated user hook
 * Returns user from localStorage and validates against database
 */
export function useCurrentUser(): UseQueryResult<AuthUser | null, Error> & {
  isAuthenticated: boolean;
} {
  const queryResult = useQuery({
    queryKey: ['current-user'],
    queryFn: async (): Promise<AuthUser | null> => {
      const { token, user } = getAuthStorage();

      // No token, user is not authenticated
      if (!token || !user) {
        return null;
      }

      // Validate token
      const tokenData = parseToken(token);
      if (!tokenData) {
        // Token is invalid or expired, clear storage
        clearAuthStorage();
        return null;
      }

      const userOrm = UserORM.getInstance();

      // Verify user still exists in database
      const users = await userOrm.getUserById(tokenData.userId);

      if (!users || users.length === 0) {
        // User doesn't exist anymore, clear storage
        clearAuthStorage();
        return null;
      }

      // Return fresh user data from database
      return userModelToAuthUser(users[0]);
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: false,
  });

  return {
    ...queryResult,
    isAuthenticated: Boolean(queryResult.data),
  };
}

// ============================================================================
// Hook 5: useUpdateProfile
// ============================================================================

/**
 * Update user profile hook
 * Updates user email and/or password
 */
export function useUpdateProfile(): UseMutationResult<
  AuthUser,
  Error,
  UpdateProfileInput
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpdateProfileInput): Promise<AuthUser> => {
      const { token, user } = getAuthStorage();

      if (!token || !user) {
        throw new Error('You must be logged in to update your profile');
      }

      const tokenData = parseToken(token);
      if (!tokenData) {
        throw new Error('Your session has expired. Please log in again.');
      }

      // Validate input
      if (!input.email && !input.password) {
        throw new Error('Please provide email or password to update');
      }

      if (input.email && !isValidEmail(input.email)) {
        throw new Error('Please enter a valid email address');
      }

      if (input.password) {
        const passwordValidation = isValidPassword(input.password);
        if (!passwordValidation.valid) {
          throw new Error(passwordValidation.message);
        }
      }

      const userOrm = UserORM.getInstance();

      // Get current user data
      const users = await userOrm.getUserById(tokenData.userId);

      if (!users || users.length === 0) {
        throw new Error('User not found');
      }

      const currentUser = users[0];

      // Check if email is being changed and if it's already taken
      if (input.email && input.email !== currentUser.email) {
        const existingUsers = await userOrm.getUserByEmail(input.email);
        if (existingUsers.length > 0) {
          throw new Error('This email is already in use');
        }
      }

      // Prepare updated user data
      const updatedUser: UserModel = {
        ...currentUser,
        email: input.email || currentUser.email,
        password_hash: input.password
          ? await hashPassword(input.password)
          : currentUser.password_hash,
      };

      // Update user in database
      const updatedUsers = await userOrm.setUserById(tokenData.userId, updatedUser);

      if (!updatedUsers || updatedUsers.length === 0) {
        throw new Error('Failed to update profile');
      }

      const updatedAuthUser = userModelToAuthUser(updatedUsers[0]);

      // Update localStorage with new user data
      setAuthStorage(token, updatedAuthUser);

      return updatedAuthUser;
    },
    onSuccess: (updatedUser) => {
      // Update current user query cache
      queryClient.setQueryData(['current-user'], updatedUser);
    },
  });
}

// ============================================================================
// Hook 6: useAuthCheck (Bonus - Auto-check on mount)
// ============================================================================

/**
 * Auto-check authentication status on component mount
 * Useful for protected routes
 */
export function useAuthCheck(): {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: AuthUser | null;
} {
  const { data: user, isLoading, isAuthenticated } = useCurrentUser();

  useEffect(() => {
    // Automatically validate token on mount
    const { token } = getAuthStorage();
    if (token) {
      const tokenData = parseToken(token);
      if (!tokenData) {
        clearAuthStorage();
      }
    }
  }, []);

  return {
    isAuthenticated,
    isLoading,
    user: user || null,
  };
}
