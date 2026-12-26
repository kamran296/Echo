import { isClerkAPIResponseError } from "@clerk/expo";

export function messageFor(error: unknown) {
  if (isClerkAPIResponseError(error))
    return error.errors[0]?.longMessage ?? error.errors[0]?.message;
  return error instanceof Error
    ? error.message
    : "Something went wrong, Try again.";
}
