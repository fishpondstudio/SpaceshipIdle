export function jsonEncode(obj: unknown): string {
   return JSON.stringify(obj, replacer);
}

export function jsonDecode<T>(json: string): T {
   return JSON.parse(json, reviver) as T;
}

function replacer(key: string, value: unknown): unknown {
   if (value instanceof Map) {
      return {
         $type: "Map",
         value: Array.from(value.entries()),
      };
   }
   if (value instanceof Set) {
      return {
         $type: "Set",
         value: Array.from(value.values()),
      };
   }
   if (typeof value === "bigint") {
      return {
         $type: "BigInt",
         value: String(value),
      };
   }
   return value;
}

function reviver(key: string, value: any): any {
   if (typeof value === "object" && value !== null) {
      if (value.$type === "Map") {
         return new Map(value.value);
      }
      if (value.$type === "Set") {
         return new Set(value.value);
      }
      if (value.$type === "BigInt") {
         return BigInt(value.value);
      }
   }
   return value;
}
