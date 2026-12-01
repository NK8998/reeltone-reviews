import { redirect } from "next/navigation";
import { authIssuer } from "@/lib/auth/config";
import { currentUser } from "@/lib/serverBackend";

export default async function ProfilePage() {
  if (!await currentUser()) redirect("/auth/sign-in?next=/profile");
  const issuer = authIssuer();
  if (!issuer) return null;
  redirect(new URL("/account", issuer).href);
}
