// src/pages/auth/signin.tsx
import SignInForm from "@/components/signin";

/**
 * Sign In Page
 * Note: Authentication and redirection are now handled at the edge by proxy.ts
 */
export default function SignInPage() {
  return <SignInForm />;
}
