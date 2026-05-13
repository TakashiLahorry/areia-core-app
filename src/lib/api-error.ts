import type { ApiErrorResponse, ApiValidationErrorItem } from "@/service/api";

export type { ApiValidationErrorItem };

const STOCK_AND_ORDER_PATTERNS: Array<{ test: RegExp; pt: string }> = [
  {
    test: /insufficient\s+variant\s+stock/i,
    pt: "Estoque insuficiente para uma das variações do produto. Ajuste as quantidades ou repor estoque.",
  },
  {
    test: /insufficient\s+product\s+stock/i,
    pt: "Estoque insuficiente para um dos produtos. Ajuste as quantidades ou repor estoque.",
  },
  {
    test: /insufficient.*stock/i,
    pt: "Estoque insuficiente para concluir a operação. Verifique os itens do pedido.",
  },
  {
    test: /user not found/i,
    pt: "Usuário não encontrado.",
  },
  {
    test: /password incorrect/i,
    pt: "Senha incorreta.",
  },
  {
    test: /SESSION_ACTIVE_ELSEWHERE/i,
    pt: "Já existe uma sessão ativa em outro dispositivo.",
  },
  {
    test: /old password is incorrect/i,
    pt: "A senha atual está incorreta.",
  },
  {
    test: /validation failed/i,
    pt: "Alguns dados enviados são inválidos. Confira os campos destacados.",
  },
];

/** Traduz mensagens comuns retornadas pela API (inglês) para português claro. */
export function translateApiMessage(message: string): string {
  const t = message.trim();
  if (!t) return "Ocorreu um erro inesperado.";
  for (const { test, pt } of STOCK_AND_ORDER_PATTERNS) {
    if (test.test(t)) {
      const detail = t.replace(/^[^:]+:\s*/i, "").trim();
      if (detail && detail !== t && !test.test(detail)) {
        return `${pt} (${detail})`;
      }
      return pt;
    }
  }
  return t;
}

function isApiErrorResponse(x: unknown): x is ApiErrorResponse {
  return (
    typeof x === "object" &&
    x !== null &&
    "message" in x &&
    typeof (x as ApiErrorResponse).message === "string"
  );
}

/** Extrai lista estruturada de erros de validação do payload Nest/class-validator. */
export function getValidationErrorsFromPayload(data: unknown): ApiValidationErrorItem[] {
  if (data == null || typeof data !== "object") return [];
  const errors = (data as { errors?: unknown }).errors;
  if (!Array.isArray(errors)) return [];
  return errors
    .map((e) => {
      if (e == null || typeof e !== "object") return null;
      const field = String((e as { field?: string }).field ?? "");
      const messages = (e as { messages?: unknown }).messages;
      const list = Array.isArray(messages)
        ? messages.map((m) => String(m))
        : [];
      if (!field || list.length === 0) return null;
      return { field, messages: list };
    })
    .filter(Boolean) as ApiValidationErrorItem[];
}

export function validationErrorsToFieldMap(
  items: ApiValidationErrorItem[],
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const e of items) {
    out[e.field] = e.messages.map(translateApiMessage).join(" ");
  }
  return out;
}

/** Mensagem única para toast/snackbar a partir de um erro de API ou desconhecido. */
export function getUserFacingApiMessage(error: unknown): string {
  if (isApiErrorResponse(error)) {
    const raw = error.message;
    const structured = getValidationErrorsFromPayload(error);
    if (structured.length > 0) {
      const parts = structured.flatMap((s) => s.messages.map(translateApiMessage));
      return parts.join(" ") || translateApiMessage(raw);
    }
    return translateApiMessage(raw);
  }
  if (error instanceof Error) {
    return translateApiMessage(error.message);
  }
  return "Não foi possível concluir a operação. Tente novamente.";
}

export function normalizeAxiosApiError(error: unknown): {
  message: string;
  status: number;
  errors: ApiValidationErrorItem[];
  fieldErrors: Record<string, string>;
} {
  if (isApiErrorResponse(error)) {
    const errors = error.errors ?? [];
    const fieldErrors = validationErrorsToFieldMap(errors);
    return {
      message: getUserFacingApiMessage(error),
      status: error.status,
      errors,
      fieldErrors,
    };
  }

  const err = error as {
    message?: string;
    status?: number;
    errors?: ApiValidationErrorItem[];
    response?: { data?: unknown; status?: number };
  };

  const data = err.response?.data as Record<string, unknown> | undefined;
  const status = err.response?.status ?? err.status ?? 0;

  let message =
    (typeof data?.message === "string" ? data.message : null) ||
    err.message ||
    "Erro desconhecido no servidor";

  if (Array.isArray(data?.message)) {
    message = (data!.message as string[]).join(" ");
  }

  const errors = getValidationErrorsFromPayload(data);
  const fieldErrors = validationErrorsToFieldMap(errors);

  return {
    message: translateApiMessage(message),
    status,
    errors,
    fieldErrors,
  };
}
