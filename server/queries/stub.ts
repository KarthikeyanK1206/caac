// Thrown by a query stub until WP4 implements it. (queries/ may not import commands/, design §3.)
export function notImplemented(what: string, wp: string): never {
  throw new Error(`${what} is not implemented yet (${wp})`);
}
