import { formatNumber } from "@project/shared/src/utils/Helper";
import type { Resource } from "../../game/definitions/Resource";

export function ResourceAmount({ res, amount }: { res: Resource; amount: number }): string {
   return formatNumber(amount);
}
