type RpcOptions = {
   request: (method: string, params: any[]) => Promise<any>;
};

type Promisify<T> = T extends (...args: any[]) => Promise<any>
   ? T // already a promise
   : T extends (...args: infer A) => infer R
     ? (...args: A) => Promise<R>
     : T; // not a function;

type PromisifyMethods<T extends object> = {
   [K in keyof T]: Promisify<T[K]>;
};

export function rpcClient<T extends object>(options: RpcOptions) {
   return new Proxy(
      {},
      {
         /* istanbul ignore next */
         get(target, prop, receiver) {
            if (typeof prop === "symbol") return;
            if (prop.startsWith("$")) return;
            if (prop in Object.prototype) return;
            if (prop === "toJSON") return;
            return (...args: any) => options.request(prop.toString(), args);
         },
      },
   ) as PromisifyMethods<T>;
}
