const invokeHost: unique symbol = Symbol('invokeHost');
declare const hostMethods: unique symbol;
declare const hostSignatures: unique symbol;

type HostMethod = (...args: unknown[]) => unknown;

type HostDefinition<T> = {
  [K in keyof T]: K extends string
    ? K extends 'then'
      ? never
      : T[K] extends (...args: infer _Args) => unknown
        ? T[K]
        : T[K] extends object
          ? HostDefinition<T[K]>
          : never
    : never;
};

export type RemoteApi<T> = {
  readonly [K in keyof T]: T[K] extends (...args: infer TArgs) => infer TResult
    ? (...args: TArgs) => Promise<Awaited<TResult>>
    : RemoteApi<T[K]>;
};

// Rotate each extracted overload to the front so inference can see the others.
// A generic signature can infer the same arguments and result on each rotation.
type AwaitedOverloads<T, Seen = unknown, Repeated = false> = T extends (
  ...args: infer TArgs
) => infer TResult
  ? | ((...args: TArgs) => Promise<Awaited<TResult>>)
    | (Seen extends (...args: TArgs) => TResult
        ? Repeated extends true
          ? never
          : AwaitedOverloads<
              Seen & T,
              Seen & ((...args: TArgs) => TResult),
              true
            >
        : AwaitedOverloads<Seen & T, Seen & ((...args: TArgs) => TResult)>)
  : never;

type UnionToIntersection<T> = (
  T extends unknown ? (value: T) => void : never
) extends (value: infer TIntersection) => void
  ? TIntersection
  : never;

type HostCallSignatures<T> = T extends (...args: infer _Args) => unknown
  ? UnionToIntersection<AwaitedOverloads<T>>
  : { readonly [K in keyof T]: HostCallSignatures<T[K]> };

export type WorkerRpc<THost = object> = {
  readonly [invokeHost]: (path: string[], args: unknown[]) => unknown;
  // The generic default retains THost for inference without comparing raw returns.
  readonly [hostMethods]?: <TMethods = THost>() => TMethods;
} & HostCallSignatures<{ readonly [hostSignatures]?: THost }>;

/** Snapshot the callbacks exposed to each execution that uses this configuration. */
export function createWorkerRpc<THost extends object>(
  methods: THost & HostDefinition<THost>,
): WorkerRpc<THost> {
  const exposed = new Map<string, HostMethod>();
  const ancestors = new Set<object>();

  const collect = (namespace: object, path: string[]): void => {
    const prototype: unknown = Object.getPrototypeOf(namespace);
    if (
      (prototype !== Object.prototype && prototype !== null) ||
      ancestors.has(namespace)
    ) {
      throw new TypeError(
        'Worker RPC namespaces must be plain acyclic objects.',
      );
    }
    ancestors.add(namespace);
    for (const key of Reflect.ownKeys(namespace)) {
      const descriptor = Object.getOwnPropertyDescriptor(namespace, key);
      if (!descriptor?.enumerable) continue;
      if (
        typeof key !== 'string' ||
        key === 'then' ||
        !('value' in descriptor)
      ) {
        throw new TypeError(
          'Worker RPC members must be named data properties other than "then".',
        );
      }
      const value: unknown = descriptor.value;
      const member = [...path, key];
      if (typeof value === 'function') {
        exposed.set(JSON.stringify(member), (...args) =>
          Reflect.apply(value, namespace, args),
        );
      } else if (value !== null && typeof value === 'object') {
        collect(value, member);
      } else {
        throw new TypeError(
          'Worker RPC members must be functions or namespaces.',
        );
      }
    }
    ancestors.delete(namespace);
  };
  collect(methods, []);

  return Object.freeze({
    [invokeHost]: (path: string[], args: unknown[]): unknown => {
      if (
        !Array.isArray(path) ||
        !path.every((key) => typeof key === 'string') ||
        !Array.isArray(args)
      ) {
        throw new TypeError('Invalid worker RPC arguments.');
      }
      const method = exposed.get(JSON.stringify(path));
      if (!method)
        throw new Error(`Unknown worker RPC method ${path.join('.')}.`);
      return method(...args);
    },
  });
}

export function callHost(
  rpc: WorkerRpc | undefined,
  path: string[],
  args: unknown[],
): unknown {
  if (!rpc) throw new Error('This worker execution has no host RPC methods.');
  return rpc[invokeHost](path, args);
}

export function createHostProxy<THost>(
  call: (path: string[], args: unknown[]) => Promise<unknown>,
): RemoteApi<THost> {
  const proxy = (path: string[]): object =>
    new Proxy((...args: unknown[]) => call(path, args), {
      get: (_, key) =>
        typeof key === 'string' && key !== 'then'
          ? proxy([...path, key])
          : undefined,
    });
  return proxy([]) as RemoteApi<THost>;
}
