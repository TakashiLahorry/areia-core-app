import axios, { AxiosInstance, AxiosRequestConfig } from "axios";

export interface ApiRequestConfig
    extends Omit<AxiosRequestConfig, "url" | "method" | "data"> {
    params?: Record<string, string | number | boolean>;
    body?: unknown;
}

export interface ApiErrorResponse {
    message: string;
    status: number;
    error?: string;
}

export class EvolutionClient {
    private instance: AxiosInstance;

    constructor(
        baseURL: string = import.meta.env.VITE_EVOLUTION_API_URL
    ) {
        this.instance = axios.create({
            baseURL,
            headers: {
                "Content-Type": "application/json",
                apikey: import.meta.env.VITE_EVOLUTION_API_KEY,
            },
        });
    }

    async request<T>(
        method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
        endpoint: string,
        config?: ApiRequestConfig
    ): Promise<T> {
        try {
            const response = await this.instance.request({
                url: endpoint,
                method,
                params: config?.params,
                data: config?.body,
                headers: config?.headers,
            });

            return response.data as T;
        } catch (error: any) {
            throw {
                message:
                    error.response?.data?.message ||
                    error.message ||
                    "Erro na Evolution",
                status: error.response?.status || 0,
                error: error.response?.data,
            } as ApiErrorResponse;
        }
    }

    get<T>(endpoint: string, config?: ApiRequestConfig) {
        return this.request<T>("GET", endpoint, config);
    }

    post<T>(endpoint: string, config?: ApiRequestConfig) {
        return this.request<T>("POST", endpoint, config);
    }

    patch<T>(endpoint: string, config?: ApiRequestConfig) {
        return this.request<T>("PATCH", endpoint, config);
    }

    put<T>(endpoint: string, config?: ApiRequestConfig) {
        return this.request<T>("PUT", endpoint, config);
    }

    delete<T>(endpoint: string, config?: ApiRequestConfig) {
        return this.request<T>("DELETE", endpoint, config);
    }
}

export abstract class CRUDEvoService<T> {
    protected client: EvolutionClient;
    protected endpoint: string;

    constructor(client: EvolutionClient, endpoint: string) {
        this.client = client;
        this.endpoint = endpoint;
    }

    async getAll(
        params?: Record<string, string | number | boolean>,
    ): Promise<T[]> {
        return this.client.get<T[]>(this.endpoint, { params });
    }

    async getById(id: string | number): Promise<T> {
        return this.client.get<T>(`${this.endpoint}/${id}`);
    }

    async create(data: Partial<T>): Promise<T> {
        return this.client.post<T>(this.endpoint, { body: data });
    }

    async update(id: string | number, data: Partial<T>): Promise<T> {
        return this.client.patch<T>(`${this.endpoint}/${id}`, { body: data });
    }

    async patch(id: string | number, data: Partial<T>): Promise<T> {
        return this.client.patch<T>(`${this.endpoint}/${id}`, { body: data });
    }

    async put(id: string | number, data: Partial<T>): Promise<T> {
        return this.client.put<T>(`${this.endpoint}/${id}`, { body: data });
    }

    async delete(id: string | number): Promise<void> {
        return this.client.delete<void>(`${this.endpoint}/${id}`);
    }
}

export const evolutionClient = new EvolutionClient();