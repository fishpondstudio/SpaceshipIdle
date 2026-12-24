import type { Resource } from "../../game/definitions/Resource";
import { formatNumber } from "../../utils/Helper";

export function ResourceAmount({ res, amount }: { res: Resource; amount: number }): string {
   return formatNumber(amount);
}
