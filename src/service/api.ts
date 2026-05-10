/* eslint-disable @typescript-eslint/no-explicit-any */
import axios, { AxiosInstance, AxiosRequestConfig } from "axios";

export interface ApiRequestConfig extends Omit<
    AxiosRequestConfig,
    "url" | "method" | "data"
> {
    params?: Record<string, string | number | boolean>;
    body?: unknown;
}

export interface ApiResponse<T> {
    data: T;
    code: number;
    status: string;
    message?: string;
}

export interface ApiValidationErrorItem {
    field: string;
    messages: string[];
}

export interface ApiErrorResponse {
    message: string;
    status: number;
    error?: string;
    errors?: ApiValidationErrorItem[];
}

export interface TokenResponse {
    access_token: string;
    user: any;
}

export class ApiClient {
    private instance: AxiosInstance;
    private token: string | null = null;

    constructor(
        baseURL: string = import.meta.env.VITE_API_URL || "http://localhost:3001",
    ) {
        this.instance = axios.create({
            baseURL,
            headers: {
                "Content-Type": "application/json",
            },
        });

        this.instance.interceptors.request.use((config) => {
            if (this.token) {
                config.headers.Authorization = `Bearer ${this.token}`;
            }
            return config;
        });

        this.instance.interceptors.response.use(
            (response) => response,
            (error) => {
                if (error.response?.status === 401) {
                    this.clearToken();
                    window.location.href = "/login";
                }
                return Promise.reject(error);
            },
        );
    }

    setToken(token: string): void {
        this.token = token;
        localStorage.setItem("auth_token", token);
    }

    getToken(): string | null {
        return this.token;
    }

    clearToken(): void {
        this.token = null;
        localStorage.removeItem("auth_token");
    }

    loadToken(): void {
        const token = localStorage.getItem("auth_token");
        if (token) {
            this.token = token;
        }
    }

    /**
     * GET binário (ex.: PDF) com mesmo auth e tratamento de erros JSON do Nest.
     */
    async getBinary(
        endpoint: string,
        config?: Pick<ApiRequestConfig, "params" | "headers">,
    ): Promise<{
        data: ArrayBuffer;
        contentDisposition?: string;
        status: number;
    }> {
        try {
            const response = await this.instance.request<ArrayBuffer>({
                url: endpoint,
                method: "GET",
                params: config?.params,
                headers: config?.headers,
                responseType: "arraybuffer",
            });

            const cd = response.headers["content-disposition"];
            return {
                data: response.data,
                contentDisposition: typeof cd === "string" ? cd : undefined,
                status: response.status,
            };
        } catch (error: any) {
            let message =
                error.response?.data?.message ||
                error.message ||
                "Erro desconhecido no servidor";

            if (error.response?.data instanceof ArrayBuffer) {
                try {
                    const text = new TextDecoder().decode(error.response.data);
                    const parsed = JSON.parse(text);
                    message = parsed.message || message;
                } catch {
                    /* ignorar parse */
                }
            }

            throw {
                message,
                status: error.response?.status || 0,
                error: error.response?.data?.error || message,
            } as ApiErrorResponse;
        }
    }

    async request<T>(
        method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
        endpoint: string,
        config?: ApiRequestConfig,
    ): Promise<ApiResponse<T>> {
        try {
            const response = await this.instance.request({
                url: endpoint,
                method,
                params: config?.params,
                data: config?.body,
                headers: config?.headers,
            });

            const { data } = response;

            if (data.status !== undefined || data.code !== undefined) {
                return {
                    data: data.data ?? data,
                    code: data.code ?? response.status,
                    status: data.status ?? "SUCCESS",
                    message: data.message ?? response.statusText,
                };
            }

            return {
                data: data as T,
                code: response.status,
                status: "SUCCESS",
                message: response.statusText,
            };
        } catch (error: any) {
            const data = error.response?.data;
            let message =
                (typeof data?.message === "string" ? data.message : null) ||
                error.message ||
                "Erro desconhecido no servidor";
            if (Array.isArray(data?.message)) {
                message = (data.message as string[]).join(" ");
            }

            throw {
                message,
                status: error.response?.status || 0,
                error: data?.error || message,
                errors: Array.isArray(data?.errors) ? data.errors : undefined,
            } as ApiErrorResponse;
        }
    }

    get<T>(endpoint: string, config?: ApiRequestConfig): Promise<ApiResponse<T>> {
        return this.request<T>("GET", endpoint, config);
    }

    post<T>(
        endpoint: string,
        config?: ApiRequestConfig,
    ): Promise<ApiResponse<T>> {
        return this.request<T>("POST", endpoint, config);
    }

    put<T>(endpoint: string, config?: ApiRequestConfig): Promise<ApiResponse<T>> {
        return this.request<T>("PUT", endpoint, config);
    }

    patch<T>(
        endpoint: string,
        config?: ApiRequestConfig,
    ): Promise<ApiResponse<T>> {
        return this.request<T>("PATCH", endpoint, config);
    }

    delete<T>(
        endpoint: string,
        config?: ApiRequestConfig,
    ): Promise<ApiResponse<T>> {
        return this.request<T>("DELETE", endpoint, config);
    }
}

export abstract class CRUDService<T> {
    protected client: ApiClient;
    protected endpoint: string;

    constructor(client: ApiClient, endpoint: string) {
        this.client = client;
        this.endpoint = endpoint;
    }

    async getAll(
        params?: Record<string, string | number | boolean>,
    ): Promise<ApiResponse<T[]>> {
        return this.client.get<T[]>(this.endpoint, { params });
    }

    async getById(id: string | number): Promise<ApiResponse<T>> {
        return this.client.get<T>(`${this.endpoint}/${id}`);
    }

    async create(data: Partial<T>): Promise<ApiResponse<T>> {
        return this.client.post<T>(this.endpoint, { body: data });
    }

    async update(id: string | number, data: Partial<T>): Promise<ApiResponse<T>> {
        return this.client.patch<T>(`${this.endpoint}/${id}`, { body: data });
    }

    async patch(id: string | number, data: Partial<T>): Promise<ApiResponse<T>> {
        return this.client.patch<T>(`${this.endpoint}/${id}`, { body: data });
    }

    async delete(id: string | number): Promise<ApiResponse<void>> {
        return this.client.delete<void>(`${this.endpoint}/${id}`);
    }

    async bulkDelete(ids: (string | number)[]): Promise<ApiResponse<void>> {
        return this.client.post<void>(`${this.endpoint}/bulk-delete`, {
            body: { ids },
        });
    }

    async search(query: string): Promise<ApiResponse<T[]>> {
        return this.client.get<T[]>(this.endpoint, { params: { q: query } });
    }
}

export const apiClient = new ApiClient();
apiClient.loadToken();

export const get = <T>(endpoint: string, config?: ApiRequestConfig) =>
    apiClient.get<T>(endpoint, config);

export const post = <T>(
    endpoint: string,
    config?: ApiRequestConfig & { body?: unknown },
) => apiClient.post<T>(endpoint, config);

export const put = <T>(
    endpoint: string,
    config?: ApiRequestConfig & { body?: unknown },
) => apiClient.put<T>(endpoint, config);

export const patch = <T>(
    endpoint: string,
    config?: ApiRequestConfig & { body?: unknown },
) => apiClient.patch<T>(endpoint, config);

export const deleteRequest = <T>(endpoint: string, config?: ApiRequestConfig) =>
    apiClient.delete<T>(endpoint, config);

export const setToken = (token: string) => {
    apiClient.setToken(token);
};

export const getToken = () => apiClient.getToken();

export const clearToken = () => {
    apiClient.clearToken();
};