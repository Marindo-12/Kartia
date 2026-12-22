import Image from "next/image";
import Link from "next/link";
import { navLinks } from "@/data/welcome";
import { auth } from "@/lib/auth";
import "./site-nav.css";

export default async function SiteNav() {
  const session = await auth();
  return (
    <nav className="site-nav" aria-label="Navigation principale">
      <a className="logo" href="#top">
        <Image alt="" height={1024} priority src="/images/logo.png" width={1536} />
        Kartati
      </a>
      <div className="links">
        {navLinks.map(({ href, label }) => (
          <a key={href} href={href}>
            <span>{label}</span>
            <span aria-hidden="true">{label}</span>
          </a>
        ))}
      </div>
      <div className="nav-actions">
        {session?.user ? (
          <Link className="btn mag" href="/dashboard">Dashboard</Link>
        ) : (
          <Link className="btn mag" href="/login" scroll={false}>Se connecter</Link>
        )}
      </div>
    </nav>
  );
}
