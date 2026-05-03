import { User } from "./user";


export interface Auth {
    accessCode: string;
    password: string;
}

export interface AuthResponse {
    access_token: string;
    user: User;
}