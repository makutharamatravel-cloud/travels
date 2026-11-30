import { redirect } from "next/navigation";

/** Guests have no account. Admin sign-in stays at /admin/login. */
export default function LoginRedirectPage() {
  redirect("/");
}