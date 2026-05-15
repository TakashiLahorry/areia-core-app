import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { REGEXP_ONLY_DIGITS_AND_CHARS } from "input-otp";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ArrowLeft } from "lucide-react";
import { useLogin } from "@/hooks/use-login";
import { AuthService } from "@/service/auth.service";
import { apiClient } from "@/service/api";
import { toast } from "sonner";

type Testimonial = {
  quote: string;
  name: string;
  store: string;
};

const testimonials: Testimonial[] = [
  {
    quote: "Em uma tarde montei o catálogo, configurei os horários e comecei a receber pedidos no mesmo dia.",
    name: "Ana Lopes",
    store: "Norte Store",
  },
  {
    quote: "O PDV ficou simples para a equipe e agora registramos recebimentos sem planilhas espalhadas.",
    name: "Carlos Mendes",
    store: "Atelier Luma",
  },
  {
    quote: "A loja ficou profissional no celular e no computador. Ficou muito mais fácil fechar pedidos.",
    name: "Juliana Costa",
    store: "Tecno Base",
  },
];

export default function Login() {
  const {
    isLoading,
    handleLogin,
    handleInputChange,
    handleAccessCodeChange,
    formData,
    sessionDialogOpen,
    handleForceSessionLogin,
    handleCancelForceSession,
  } = useLogin();
  const [activeTestimonial, setActiveTestimonial] = useState(0);
  const authService = useMemo(() => new AuthService(apiClient), []);
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const [resetAccessCode, setResetAccessCode] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [recoverySent, setRecoverySent] = useState(false);
  const [isRequestingCode, setIsRequestingCode] = useState(false);
  const [isConfirmingReset, setIsConfirmingReset] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveTestimonial((prev) => (prev + 1) % testimonials.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  const currentTestimonial = testimonials[activeTestimonial];
  const initial = currentTestimonial.name.charAt(0).toUpperCase();

  const resetRecoveryFlow = () => {
    setRecoveryCode("");
    setNewPassword("");
    setRecoverySent(false);
    setIsRequestingCode(false);
    setIsConfirmingReset(false);
  };

  const handleOpenForgotPassword = () => {
    setResetAccessCode(formData.accessCode.trim() || localStorage.getItem("last_access_code") || "");
    resetRecoveryFlow();
    setForgotPasswordOpen(true);
  };

  const handleRequestRecoveryCode = async () => {
    const normalizedAccessCode = resetAccessCode.trim();
    if (!normalizedAccessCode) {
      toast.error("Informe o codigo de acesso para recuperar a senha.");
      return;
    }

    setIsRequestingCode(true);
    try {
      await authService.requestPasswordReset({
        accessCode: normalizedAccessCode,
      });
      setRecoverySent(true);
      toast.success("Enviamos o codigo de recuperacao para o email cadastrado.");
    } catch (error) {
      console.error(error);
      toast.error("Nao foi possivel enviar o codigo de recuperacao.");
    } finally {
      setIsRequestingCode(false);
    }
  };

  const handleConfirmPasswordReset = async () => {
    const normalizedAccessCode = resetAccessCode.trim();
    const normalizedRecoveryCode = recoveryCode.trim();
    const normalizedPassword = newPassword.trim();

    if (!normalizedAccessCode || !normalizedRecoveryCode || !normalizedPassword) {
      toast.error("Preencha codigo de acesso, codigo de recuperacao e nova senha.");
      return;
    }

    setIsConfirmingReset(true);
    try {
      await authService.confirmPasswordReset({
        accessCode: normalizedAccessCode,
        recoveryCode: normalizedRecoveryCode,
        newPassword: normalizedPassword,
      });
      localStorage.setItem("last_access_code", normalizedAccessCode);
      toast.success("Senha alterada com sucesso. Entre com a nova senha.");
      setForgotPasswordOpen(false);
      resetRecoveryFlow();
    } catch (error) {
      console.error(error);
      toast.error("Nao foi possivel confirmar a nova senha.");
    } finally {
      setIsConfirmingReset(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-secondary/30">
      <div className="absolute inset-0 bg-surface pointer-events-none" />
      <div className="absolute inset-0 bg-mesh opacity-45 pointer-events-none" />
      <div className="relative z-10 grid min-h-screen lg:grid-cols-2">
        <div className="flex flex-col p-6 sm:p-10">
          <div className="flex items-center justify-between gap-4">
            <Logo />
            <Link
              to="/"
              className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/80 px-3 py-1.5 shadow-sm transition-colors hover:bg-muted/50"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Voltar
            </Link>
          </div>

          <div className="flex flex-1 flex-col items-center justify-center py-12 sm:py-16">
            <div className="w-full max-w-md space-y-8">
              <div className="rounded-bento border border-border/60 bg-card/95 p-6 shadow-card backdrop-blur-sm">
                <div className="space-y-1.5 mb-6">
                  <h1 className="font-sans text-2xl sm:text-3xl font-bold tracking-tight">
                    Entrar
                  </h1>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Acesse o painel da sua loja com o código e a senha enviados por e-mail.
                  </p>
                </div>

                <form className="space-y-4" onSubmit={handleLogin}>
                  <div className="space-y-2">
                    <Label htmlFor="accessCode" className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Código de acesso
                    </Label>
                    <InputOTP
                      id="accessCode"
                      maxLength={6}
                      value={formData.accessCode}
                      onChange={handleAccessCodeChange}
                      pattern={REGEXP_ONLY_DIGITS_AND_CHARS}
                      inputMode="text"
                      autoComplete="username"
                      containerClassName="justify-center sm:justify-start"
                    >
                      <InputOTPGroup className="gap-2">
                        {Array.from({ length: 6 }, (_, index) => (
                          <InputOTPSlot
                            key={index}
                            index={index}
                            className="h-11 w-10 rounded-xl border border-border/80 bg-background text-base font-semibold uppercase first:rounded-xl last:rounded-xl"
                          />
                        ))}
                      </InputOTPGroup>
                    </InputOTP>
                    <input
                      type="hidden"
                      name="accessCode"
                      value={formData.accessCode}
                      required
                      tabIndex={-1}
                      aria-hidden
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="password" className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Senha
                      </Label>
                      <button
                        type="button"
                        className="text-xs text-coral hover:text-foreground underline-offset-4 hover:underline"
                        onClick={handleOpenForgotPassword}
                      >
                        Esqueceu a Senha?
                      </button>
                    </div>
                    <Input
                      id="password"
                      name="password"
                      type="password"
                      placeholder="••••••••"
                      required
                      value={formData.password}
                      onChange={handleInputChange}
                      className="h-11 rounded-full border-border/80 bg-background px-4"
                      autoComplete="current-password"
                    />
                  </div>
                  <Button type="submit" className="mt-2 h-11 w-full rounded-full font-semibold" disabled={isLoading}>
                    {isLoading ? "Entrando…" : "Entrar"}
                  </Button>
                </form>
              </div>

              <p className="text-center text-xs text-muted-foreground px-1">
                Precisa de ajuda? Use a recuperação de senha ou fale com o suporte da sua operação.
              </p>
            </div>
          </div>

          <div className="text-xs text-muted-foreground pb-4 sm:pb-0">© Areiia</div>
        </div>

        <div className="hidden lg:flex relative flex-col justify-center border-l border-border/60 bg-card/40 p-10 xl:p-14">
          <div className="absolute inset-0 bg-mesh opacity-35 pointer-events-none" />
          <div className="relative rounded-bento border border-border/50 bg-card/85 p-8 xl:p-10 shadow-card backdrop-blur-md max-w-lg mx-auto w-full">
            <p className="text-[11px] uppercase tracking-wider text-coral font-medium mb-4">
              Depoimentos
            </p>
            <blockquote
              key={`${currentTestimonial.name}-${activeTestimonial}`}
              className="animate-in-fade duration-500"
            >
              <p className="font-sans text-xl xl:text-2xl font-semibold leading-snug tracking-tight text-balance text-foreground">
                “{currentTestimonial.quote}”
              </p>
              <footer className="mt-6 flex items-center gap-3">
                <div className="grid h-11 w-11 place-items-center rounded-full border border-border/70 bg-primary text-primary-foreground text-sm font-bold shadow-sm">
                  {initial}
                </div>
                <div className="text-sm min-w-0">
                  <div className="font-semibold truncate">{currentTestimonial.name}</div>
                  <div className="text-muted-foreground truncate">{currentTestimonial.store}</div>
                </div>
              </footer>
              <div className="mt-5 flex items-center gap-1.5">
                {testimonials.map((t, idx) => (
                  <span
                    key={t.name}
                    className={`h-1.5 rounded-full transition-all ${idx === activeTestimonial ? "w-6 bg-primary" : "w-1.5 bg-primary/25"
                      }`}
                  />
                ))}
              </div>
            </blockquote>
          </div>
        </div>
      </div>

      <Dialog open={forgotPasswordOpen} onOpenChange={setForgotPasswordOpen}>
        <DialogContent className="sm:max-w-md rounded-bento border-border/60 shadow-card">
          <DialogHeader>
            <DialogTitle className="font-sans text-lg font-semibold tracking-tight">Recuperar senha</DialogTitle>
            <DialogDescription className="text-muted-foreground leading-relaxed">
              Informe seu código de acesso para receber um código de recuperação por e-mail.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-1">
            <div className="space-y-2">
              <Label htmlFor="reset-access-code">Código de acesso</Label>
              <Input
                id="reset-access-code"
                value={resetAccessCode}
                onChange={(event) => setResetAccessCode(event.target.value)}
                placeholder="FG8TTV"
                className="rounded-full border-border/80 h-10"
              />
            </div>

            {recoverySent && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="reset-recovery-code">Código de recuperação</Label>
                  <Input
                    id="reset-recovery-code"
                    value={recoveryCode}
                    onChange={(event) => setRecoveryCode(event.target.value)}
                    placeholder="123456"
                    className="rounded-full border-border/80 h-10"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reset-new-password">Nova senha</Label>
                  <Input
                    id="reset-new-password"
                    type="password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    placeholder="NovaSenha@123"
                    className="rounded-full border-border/80 h-10"
                  />
                </div>
              </>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            {!recoverySent ? (
              <Button
                type="button"
                className="rounded-full"
                onClick={() => void handleRequestRecoveryCode()}
                disabled={isRequestingCode}
              >
                {isRequestingCode ? "Enviando..." : "Enviar codigo por email"}
              </Button>
            ) : (
              <Button
                type="button"
                className="rounded-full"
                onClick={() => void handleConfirmPasswordReset()}
                disabled={isConfirmingReset}
              >
                {isConfirmingReset ? "Atualizando..." : "Confirmar nova senha"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={sessionDialogOpen} onOpenChange={(open) => { if (!open) handleCancelForceSession(); }}>
        <AlertDialogContent className="sm:max-w-md rounded-bento border-border/60 shadow-card">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-sans text-lg font-semibold tracking-tight">
              Sessão ativa em outro dispositivo
            </AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground leading-relaxed">
              Este usuário já está conectado em outro lugar. Para acessar aqui, a sessão anterior será encerrada.
              Se preferir manter o outro acesso ativo, cancele e continue usando-o.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-0">
            <AlertDialogCancel type="button" className="rounded-full" onClick={handleCancelForceSession}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              type="button"
              className="rounded-full"
              onClick={(e) => {
                e.preventDefault();
                void handleForceSessionLogin();
              }}
            >
              Forçar login
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
