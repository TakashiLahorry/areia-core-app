import { useAuth } from "@/contexts/AuthContext";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

export const useLogin = () => {
    const navigate = useNavigate();
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({
        accessCode: '',
        password: ''
    });
    const { login } = useAuth();

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => {
        const { name, value } = e.target;
        setFormData((prev) => {
            const updated = { ...prev, [name]: value };
            return updated;
        });
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const success = await login(formData.accessCode, formData.password);
            if (!success) {
                toast.error("Codigo de acesso ou senha incorretos");
                return;
            }

            localStorage.setItem("last_access_code", formData.accessCode.trim());
            sessionStorage.setItem("admin_splash_after_login", "1");
            navigate('/admin');
        } catch {
            toast.error("Ocorreu um erro ao fazer login");
        } finally {
            setIsLoading(false);
        }
    };

    return {
        isLoading,
        handleLogin,
        handleInputChange,
        formData
    }
}