import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
    getCurrentUser,
    login,
    logout,
    register,
    requestPasswordReset,
    resendVerificationEmail,
    resetPassword,
    verifyEmail,
} from '../services/auth.service';
import { useAuth } from '../stores/authstore';
import { isUnauthorizedError } from '../utils/apiError';

export const authKeys = {
    currentUser: ['auth', 'me'] as const,
};

/**
 * Checks the session cookie once (GET /auth/me) and mirrors the result into the auth store,
 * which route guards and pages read synchronously.
 */
export const useCurrentUser = () => {
    const setAuthenticated = useAuth((state) => state.setAuthenticated);
    const setUnauthenticated = useAuth((state) => state.setUnauthenticated);
    const setUnavailable = useAuth((state) => state.setUnavailable);

    const query = useQuery({
        queryKey: authKeys.currentUser,
        queryFn: getCurrentUser,
        retry: false,
        staleTime: Infinity,
        refetchOnWindowFocus: false,
    });

    useEffect(() => {
        if (query.data) {
            setAuthenticated(query.data.data.user);
        } else if (query.error) {
            if (isUnauthorizedError(query.error)) {
                setUnauthenticated();
            } else {
                console.error('Unable to verify the current session:', query.error);
                setUnavailable();
            }
        }
    }, [query.data, query.error, setAuthenticated, setUnauthenticated, setUnavailable]);

    return query;
};

export const useLogin = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: login,
        onSuccess: (response) => {
            queryClient.setQueryData(authKeys.currentUser, response);
            useAuth.getState().setAuthenticated(response.data.user);
        },
    });
};

export const useRegister = () => useMutation({
    mutationFn: register,
});

/** Signs the user out and drops every cached query so the next user never sees stale data. */
export const useLogout = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: logout,
        onSuccess: () => {
            queryClient.clear();
            useAuth.getState().setUnauthenticated();
        },
    });
};

export const useVerifyEmail = () => useMutation({
    mutationFn: verifyEmail,
});

export const useResendVerificationEmail = () => useMutation({
    mutationFn: resendVerificationEmail,
});

export const useRequestPasswordReset = () => useMutation({
    mutationFn: requestPasswordReset,
});

/** Resetting a password ends every session on the backend, so clear local auth state too. */
export const useResetPassword = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ token, password }: { token: string; password: string }) => resetPassword(token, password),
        onSuccess: () => {
            queryClient.clear();
            useAuth.getState().setUnauthenticated();
        },
    });
};
