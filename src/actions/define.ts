import type { z } from "zod";
import type { SessionUser } from "@/lib/auth";
import type { Permission } from "@/lib/rbac";

export interface Ctx<U = SessionUser> {
  user: U;
  ip: string;
  userAgent: string;
  token?: string;
  /** Set or clear the session cookie on the response. */
  setSession(token: string | null): void;
}
/** `redirect` navigates the browser; `message` is shown as confirmation; anything else is returned as data. */
export type Result = { message?: string; redirect?: string; [k: string]: unknown } | void;

export interface Action {
  access: "public" | "user" | Permission;
  schema: z.ZodType<any>;
  run(input: any, ctx: Ctx<any>): Promise<Result>;
}

export function action<S extends z.ZodType<any>>(access: "user" | Permission, schema: S, run: (input: z.output<S>, ctx: Ctx) => Promise<Result>): Action {
  return { access, schema, run };
}
export function publicAction<S extends z.ZodType<any>>(schema: S, run: (input: z.output<S>, ctx: Ctx<SessionUser | null>) => Promise<Result>): Action {
  return { access: "public", schema, run };
}
