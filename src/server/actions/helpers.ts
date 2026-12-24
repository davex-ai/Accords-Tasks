import { actionError, type ActionResult } from "@/lib/action-result";
import { issuesToFieldErrors } from "@/lib/validation";

export function validationFailure(error: {
  issues: { path: PropertyKey[]; message: string }[];
}): ActionResult<never> {
  const issues = error.issues;
  return actionError(
    issues[0]?.message ?? "Please check your input.",
    issuesToFieldErrors(issues),
  );
}
