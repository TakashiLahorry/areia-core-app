import { User } from "./user";


export interface Auth {
    accessCode: string;
    password: string;
    forceSession?: boolean;
}

export interface AuthResponse {
    access_token: string;
    user: User;
}

export interface PasswordResetRequestPayload {
    accessCode: string;
}

export interface PasswordResetConfirmPayload {
    accessCode: string;
    recoveryCode: string;
    newPassword: string;
}