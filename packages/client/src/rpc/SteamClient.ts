import { rpcClient } from "@project/shared/src/thirdparty/TRPCClient";
import type { IPCService } from "../../../electron/src/IPCService";
import { saveBeforeClosing } from "../game/LoadSave";

export function isSteam(): boolean {
   return typeof IPCBridge !== "undefined";
}

export const SteamClient = rpcClient<IPCService>({
   request: (method: string, params: any[]) => {
      if (typeof IPCBridge === "undefined") {
         throw new Error("SteamClient is not defined");
      }
      return IPCBridge.rpcCall(method, params);
   },
});

let closing: Promise<void> | null = null;

if (typeof IPCBridge !== "undefined") {
   IPCBridge.onClose(() => {
      closing ??= saveBeforeClosing()
         .then(
            () => SteamClient.quit(),
            (error) => SteamClient.closeFailed(String(error)),
         )
         .finally(() => {
            closing = null;
         });
   });
}

export function openUrl(url: string): void {
   if (isSteam()) {
      SteamClient.openUrl(url);
      return;
   }
   window.open(url, "_blank");
}
