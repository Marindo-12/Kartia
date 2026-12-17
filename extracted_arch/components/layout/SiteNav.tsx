import Image from "next/image";
import Link from "next/link";
import { navLinks } from "@/data/welcome";
import "./site-nav.css";

export default function SiteNav() {
  return (
    <nav>
      <a className="logo" href="#top">
        <Image alt="" height={1024} priority src="/images/logo.png" width={1536} />
        Kartia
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
        <Link className="btn btn-login mag" href="/login">Se connecter</Link>
        <a className="btn mag" href="#contact">Demander une démo</a>
      </div>
    </nav>
  );
}
