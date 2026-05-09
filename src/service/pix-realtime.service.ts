import { io, Socket } from "socket.io-client";
import type { PixGatewayStatus } from "@/types/pix-payment";

export interface PixStatusRealtimeEvent {
  paymentId: string;
  gatewayPaymentId: string | null;
  status: PixGatewayStatus | null;
  approved: boolean;
  provider: string;
  orderId: string | null;
  installmentId: string | null;
}

function resolveWsBaseUrl() {
  const explicitWsUrl = (import.meta.env.VITE_WS_URL as string | undefined)?.trim();
  if (explicitWsUrl) {
    return explicitWsUrl;
  }

  const apiUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim();
  if (!apiUrl) {
    return "http://localhost:3000";
  }

  try {
    const parsed = new URL(apiUrl);
    parsed.protocol = parsed.protocol === "https:" ? "wss:" : "ws:";
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return apiUrl.replace(/\/$/, "");
  }
}

export function createPixRealtimeSocket() {
  return io(`${resolveWsBaseUrl()}/payments`, {
    transports: ["websocket", "polling"],
    autoConnect: false,
  });
}

export function subscribePixStatus(
  socket: Socket,
  paymentId: string,
  callback: (event: PixStatusRealtimeEvent) => void,
) {
  const handleStatus = (event: PixStatusRealtimeEvent) => {
    if (event?.paymentId !== paymentId) {
      return;
    }
    callback(event);
  };

  socket.on("pix:status", handleStatus);
  socket.emit("pix:watch", { paymentId });

  return () => {
    socket.emit("pix:unwatch", { paymentId });
    socket.off("pix:status", handleStatus);
  };
}
