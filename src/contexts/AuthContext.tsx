import { AuthService } from "@/service/auth.service";
import { apiClient } from "@/service/api";
import { User } from "@/types/user";
import React, {
    createContext,
    useContext,
    useState,
    useCallback,
    useEffect,
} from "react";

interface AuthContextType {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (email: string, password: string) => Promise<boolean>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const authService = new AuthService(apiClient);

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

                console.log(response.data);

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
        async (accessCode: string, password: string): Promise<boolean> => {
            setIsLoading(true);
            try {
                const response = await authService.login({ accessCode, password });
                if (response.data && response.data.user) {
                    setUser(response.data.user);
                    return true;
                }
                return false;
            } catch (error) {
                console.error("Erro ao fazer login:", error);
                return false;
            } finally {
                setIsLoading(false);
            }
        },
        [],
    );

    const logout = useCallback(() => {
        authService.logout();
        localStorage.removeItem("auth_token");
        apiClient.clearToken(); // importante!
        setUser(null);
    }, []);

    const value = {
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        logout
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