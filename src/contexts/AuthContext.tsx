import { AuthService } from "@/service/auth.service";
import { apiClient } from "@/service/api";
import { User } from "@/types/user";
import { normalizeAxiosApiError } from "@/lib/api-error";
import React, {
    createContext,
    useContext,
    useState,
    useCallback,
    useEffect,
    useMemo,
} from "react";

export type AuthLoginResult =
    | "success"
    | "invalid_credentials"
    | "session_elsewhere"
    | "error";

interface AuthContextType {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (
        accessCode: string,
        password: string,
        options?: { forceSession?: boolean },
    ) => Promise<AuthLoginResult>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const authService = useMemo(() => new AuthService(apiClient), []);

    useEffect(() => {
        const initAuth = async () => {
            const token = localStorage.getItem("auth_token");

            if (!token) {
                setIsLoading(false);
                return;
            }

            apiClient.setToken(token);

            try {
                const response = await apiClient.get<{ valid: boolean; user: User }>(
                    "/auth/me",
                );

                if (response.data.valid) {
                    setUser(response.data.user);
                } else {
                    apiClient.clearToken();
                    setUser(null);
                }
            } catch (error) {
                apiClient.clearToken();
                setUser(null);
            } finally {
                setIsLoading(false);
            }
        };

        initAuth();
    }, []);

    const login = useCallback(
        async (
            accessCode: string,
            password: string,
            options?: { forceSession?: boolean },
        ): Promise<AuthLoginResult> => {
            setIsLoading(true);
            try {
                const response = await authService.login({
                    accessCode,
                    password,
                    ...(options?.forceSession ? { forceSession: true } : {}),
                });
                if (response.data && response.data.user) {
                    setUser(response.data.user);
                    return "success";
                }
                return "error";
            } catch (error: unknown) {
                const { status } = normalizeAxiosApiError(error);
                if (status === 409) {
                    return "session_elsewhere";
                }
                if (status === 404) {
                    return "invalid_credentials";
                }
                console.error("Erro ao fazer login:", error);
                return "error";
            } finally {
                setIsLoading(false);
            }
        },
        [authService],
    );

    const logout = useCallback(() => {
        authService.logout();
        localStorage.removeItem("auth_token");
        apiClient.clearToken();
        setUser(null);
    }, [authService]);

    const value = {
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        logout,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}
