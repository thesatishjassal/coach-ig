import { AuthForm } from "./AuthForm";
import { AuthFrame } from "./AuthFrame";
import { OpenAccounts } from "./OpenAccounts";
import { PreviewEntry } from "./PreviewEntry";

/** Log in, sign up, forgot, reset, and the founder's own log in. mode says which. */
export function AuthPage({ mode, google, sample, preview, open }) {
  return (
    <AuthFrame mode={mode} preview={preview}>
      {preview ? (
        <PreviewEntry />
      ) : open ? (
        <OpenAccounts mode={mode} accounts={open} />
      ) : (
        <AuthForm mode={mode} google={google} sample={sample} />
      )}
    </AuthFrame>
  );
}
