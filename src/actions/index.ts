import type { Action } from "./define";
import { accountActions } from "./account";
import { studentActions } from "./student";
import { adminActions } from "./admin";

export const actions: Record<string, Action> = { ...accountActions, ...studentActions, ...adminActions };
