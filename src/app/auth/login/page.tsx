import { Suspense } from "react";
import { LoginForm } from "@/components/AuthForms";
export const metadata = { title: "Log in" };
export default function Page() { return <div className="wrap py-14"><Suspense><LoginForm /></Suspense></div>; }
