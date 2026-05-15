import { useAuth } from "@/contexts/AuthContext";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

export const useLogin = () => {
    const navigate = useNavigate();
    const [sessionDialogOpen, setSessionDialogOpen] = useState(false);
    const [formData, setFormData] = useState({
        accessCode: "",
        password: "",
    });
    const { login, isLoading } = useAuth();

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => {
        const { name, value } = e.target;
        setFormData((prev) => {
            const updated = { ...prev, [name]: value };
            return updated;
        });
    };

    const handleAccessCodeChange = (value: string) => {
        setFormData((prev) => ({ ...prev, accessCode: value.toUpperCase() }));
    };

    const runLogin = async (forceSession: boolean) => {
        try {
            const outcome = await login(formData.accessCode, formData.password, {
                forceSession,
            });
            if (outcome === "success") {
                localStorage.setItem("last_access_code", formData.accessCode.trim());
                sessionStorage.setItem("admin_splash_after_login", "1");
                setSessionDialogOpen(false);
                navigate("/admin");
                return true;
            }
            if (outcome === "session_elsewhere") {
                setSessionDialogOpen(true);
                return false;
            }
            if (outcome === "invalid_credentials") {
                toast.error("Código de acesso ou senha incorretos");
                return false;
            }
            toast.error("Ocorreu um erro ao fazer login");
            return false;
        } catch {
            toast.error("Ocorreu um erro ao fazer login");
            return false;
        }
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        await runLogin(false);
    };

    const handleForceSessionLogin = async () => {
        await runLogin(true);
    };

    const handleCancelForceSession = () => {
        setSessionDialogOpen(false);
    };

    return {
        isLoading,
        handleLogin,
        handleInputChange,
        handleAccessCodeChange,
        formData,
        sessionDialogOpen,
        handleForceSessionLogin,
        handleCancelForceSession,
    };
};
