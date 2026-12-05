import Link from "next/link";
export default function NotFound() {
  return (
    <div className="wrap section text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-2 text-4xl">Page not found</h1>
      <p className="mt-3 text-ink-soft">The page you are looking for does not exist or was removed.</p>
      <Link href="/" className="btn-primary mt-6">Go home</Link>
    </div>
  );
}
