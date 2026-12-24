import { FunctionsFetchError, FunctionsHttpError, FunctionsRelayError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

/** Why a backend call failed, in terms a beginner can act on. */
export type FailureKind = "offline" | "timeout" | "busy" | "credits" | "network" | "server";

export class FunctionCallError extends Error {
  kind: FailureKind;
  constructor(kind: FailureKind, message: string) {
    super(message);
    this.name = "FunctionCallError";
    this.kind = kind;
  }
}

const MESSAGES: Record<FailureKind, string> = {
  offline: "You are offline. This step needs the internet. Lessons, saved projects and board notes still work.",
  timeout: "That took too long. Check your connection and try again.",
  busy: "The AI helper is busy right now. Wait a minute and try again.",
  credits: "The AI helper has run out of credits. The app owner needs to top them up.",
  network: "Could not reach the server. Check your connection and try again.",
  server: "Something went wrong on our side. Please try again.",
};

// The AI replies have different shapes per action, so callers describe the part they read.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ApiResult = any;

interface Options {
  body?: Record<string, unknown>;
  /** Give up after this long. AI calls are slow, so the default is generous. */
  timeoutMs?: number | null;
}

type Outcome<T> = { data: T; error: null } | { data: null; error: FunctionCallError };

const fail = (kind: FailureKind, message?: string): Outcome<never> => ({
  data: null,
  error: new FunctionCallError(kind, message || MESSAGES[kind]),
});

/**
 * Calls a backend function with a time limit and plain-language errors.
 * Works like supabase.functions.invoke, with two differences:
 *  - it never hangs: it stops waiting after `timeoutMs`
 *  - a safety refusal (HTTP 422 with `refused: true`) comes back as data, not as an error,
 *    so screens can show the "this idea cannot be built safely" message.
 */
export async function invokeFunction<T = ApiResult>(name: string, options: Options = {}): Promise<Outcome<T>> {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return fail("offline");

  const controller = new AbortController();
  let timedOut = false;
  const timer = options.timeoutMs === null ? undefined : setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, options.timeoutMs ?? 70_000);

  try {
    const { data, error } = await supabase.functions.invoke(name, { body: options.body, signal: controller.signal });
    if (!error) return { data: data as T, error: null };

    if (timedOut) return fail("timeout");
    if (error instanceof FunctionsHttpError) {
      const response = error.context as Response;
      const payload = await response.json().catch(() => null);
      if (payload && typeof payload === "object" && payload.refused === true) return { data: payload as T, error: null };
      if (response.status === 429) return fail("busy");
      if (response.status === 402) return fail("credits");
      const message = payload && typeof payload.error === "string" ? payload.error : undefined;
      return fail("server", message);
    }
    if (error instanceof FunctionsRelayError || error instanceof FunctionsFetchError) {
      return fail(navigator.onLine === false ? "offline" : "network");
    }
    return fail("server");
  } catch {
    return fail(timedOut ? "timeout" : navigator.onLine === false ? "offline" : "network");
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}
