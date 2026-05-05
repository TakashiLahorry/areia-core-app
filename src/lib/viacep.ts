export interface ViaCepResponse {
  cep?: string;
  logradouro?: string;
  complemento?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
  erro?: boolean;
}

export async function fetchViaCep(zipDigits: string): Promise<ViaCepResponse | null> {
  const cep = zipDigits.replace(/\D/g, "").slice(0, 8);
  if (cep.length !== 8) return null;
  const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
  if (!res.ok) return null;
  const data = (await res.json()) as ViaCepResponse;
  if (data.erro) return null;
  return data;
}
