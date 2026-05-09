import { Payment } from "./payment";

export type PixGatewayProvider = "mercadopago" | string;

export type PixGatewayStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "cancelled"
  | "expired"
  | string;

export interface PixPaymentData {
  provider: PixGatewayProvider;
  paymentId?: string;
  status: PixGatewayStatus;
  statusDetail?: string;
  qrCode: string;
  qrCodeBase64?: string;
  ticketUrl?: string;
  publicKey?: string;
}

export interface PaymentWithPix extends Payment {
  status?: PixGatewayStatus;
  statusDetail?: string;
  pix?: PixPaymentData;
}
