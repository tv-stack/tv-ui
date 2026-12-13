// What @solidjs/router imports from @solidjs/web/server-functions, for an app with no server: the
// Vite preset (./vite) points that module here, so its client (about 13 KB, plus seroval in lazy
// chunks) stays out of the bundle. The router only calls these for server functions, `query` over a
// server, and form posts to them; an app on a static host has none. Subscribing at mount does nothing.

/** The header a server function's redirect comes in: never sent without a server. */
export const REDIRECT_HEADER = "X-Server-Function-Redirect";
/** No redirect without a server. */
export const decodeRedirectHeaderValue = (_value: string | null): undefined => undefined;
/** Nothing to subscribe to without a server: returns a no-op unsubscribe. */
export const subscribeFlightData = (_consumer: unknown) => () => {};
/** No server function URL without a server. */
export const parseServerFunctionActionUrl = (_url: string): undefined => undefined;
const none = (): never => {
  throw new Error("This app has no server functions.");
};
/** Throws: this app has no server functions. */
export const decodeResponsePayload = none;
/** Throws: this app has no server functions. */
export const createServerReference = none;
/** The function itself: nothing to keep live without a server. */
export const live = <T>(fn: T): T => fn;
