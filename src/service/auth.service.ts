
import { Auth, AuthResponse } from "@/types/auth";
import { ApiClient, ApiResponse, clearToken, setToken } from "./api";


export class AuthService {
    private client: ApiClient;

    constructor(client: ApiClient) {
        this.client = client;
    }

    async login(credentials: Auth): Promise<ApiResponse<AuthResponse>> {
        const response = await this.client.post<AuthResponse>("/auth", {
            body: credentials,
        });

        if (response.data && response.data.access_token) {
            setToken(response.data.access_token);
        }

        return response;
    }

    logout(): void {
        clearToken();
    }

    getStoredToken(): string | null {
        return this.client.getToken();
    }

    setStoredToken(token: string): void {
        setToken(token);
    }
}