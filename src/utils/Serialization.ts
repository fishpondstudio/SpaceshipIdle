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
      // `new Map(undefined)` and `BigInt("")` are valid, so damaged data would silently become empty
      if (value.$type === "Map") {
         if (!Array.isArray(value.value) || !value.value.every((e: unknown) => Array.isArray(e) && e.length === 2)) {
            throw new Error(`Map "${key}" has no contents`);
         }
         return new Map(value.value);
      }
      if (value.$type === "Set") {
         if (!Array.isArray(value.value)) {
            throw new Error(`Set "${key}" has no contents`);
         }
         return new Set(value.value);
      }
      if (value.$type === "BigInt") {
         if (typeof value.value !== "string" || !value.value) {
            throw new Error(`BigInt "${key}" has no contents`);
         }
         return BigInt(value.value);
      }
   }
   return value;
}
