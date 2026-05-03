export interface User {
    id: string;
    name: string;
    email: string;
    tenant: string;
    active: boolean;
    changedPassword: boolean;
}