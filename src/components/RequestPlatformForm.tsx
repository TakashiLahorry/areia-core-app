import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Check } from "lucide-react";
import { digitsOnly } from "@/lib/brazil-contact";
import { evolutionMessageService } from "@/service/evolution";

export function RequestPlatformForm() {
  const supportInstanceId = import.meta.env.VITE_SUPPORT_EVOLUTION_INSTANCE_ID;
  const supportWhatsapp = import.meta.env.VITE_SUPPORT_WHATSAPP_NUMBER;
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    storeName: "",
    message: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Validação básica
    if (!formData.name || !formData.email || !formData.phone) {
      alert("Por favor, preencha todos os campos obrigatórios");
      setIsLoading(false);
      return;
    }

    if (!supportInstanceId?.trim() || !supportWhatsapp?.trim()) {
      alert("Configuração de contato indisponível no momento.");
      setIsLoading(false);
      return;
    }

    const message = [
      "Olá! Gostaria de adquirir/saber mais sobre a plataforma Areia.",
      "",
      "📌 *Dados do solicitante*",
      `- Nome: ${formData.name}`,
      `- E-mail: ${formData.email}`,
      `- WhatsApp: ${formData.phone}`,
      `- Loja/Empresa: ${formData.storeName || "Não informado"}`,
      formData.message ? `- Mensagem: ${formData.message}` : "- Mensagem: Não informada",
      "",
      "Aguardo o retorno. Obrigado!",
    ].join("\n");

    const targetNumber = digitsOnly(supportWhatsapp);
    if (!targetNumber) {
      alert("Número de contato inválido.");
      setIsLoading(false);
      return;
    }
    try {
      await evolutionMessageService.sendText(supportInstanceId, {
        number: targetNumber,
        text: message,
      });
      setShowSuccess(true);
      setFormData({ name: "", email: "", phone: "", storeName: "", message: "" });
      setTimeout(() => setShowSuccess(false), 5000);
    } catch (error) {
      console.error(error);
      alert("Não foi possível enviar sua solicitação agora.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      {showSuccess && (
        <Alert className="mb-6 border-success/50 bg-success/10">
          <Check className="h-4 w-4 text-success" />
          <AlertDescription className="text-success">
            ✨ Perfeito! Sua solicitação foi enviada. Em breve entraremos em contato com você!
          </AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="name" className="text-base">
              Nome completo
            </Label>
            <Input
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Seu nome"
              className="mt-2 h-10"
              required
            />
          </div>
          <div>
            <Label htmlFor="email" className="text-base">
              Email
            </Label>
            <Input
              id="email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="seu@email.com"
              className="mt-2 h-10"
              required
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="phone" className="text-base">
              WhatsApp
            </Label>
            <Input
              id="phone"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="(85) 99999-9999"
              className="mt-2 h-10"
              required
            />
          </div>
          <div>
            <Label htmlFor="storeName" className="text-base">
              Nome da sua loja/empresa
            </Label>
            <Input
              id="storeName"
              name="storeName"
              value={formData.storeName}
              onChange={handleChange}
              placeholder="Ex: Boutique Sul"
              className="mt-2 h-10"
            />
          </div>
        </div>

        <div>
          <Label htmlFor="message" className="text-base">
            Mensagem (opcional)
          </Label>
          <Textarea
            id="message"
            name="message"
            value={formData.message}
            onChange={handleChange}
            placeholder="Conte-nos mais sobre seu negócio ou dúvidas que possua..."
            className="mt-2 min-h-32 resize-none"
          />
        </div>

        <Button type="submit" size="lg" className="w-full h-12 text-base bg-coral text-coral-foreground hover:bg-coral/70" disabled={isLoading}>
          {isLoading ? "Enviando..." : "Enviar solicitação"}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          Sua solicitação será enviada diretamente para nosso WhatsApp de atendimento.
        </p>
      </form>
    </div>
  );
}
