"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

export type MarketingNavLink = { href: string; label: string; fragment?: boolean };

export function MobileMarketingMenu({ links }: { links: MarketingNavLink[] }) {
  const pathname = usePathname();
  return <MobileMenu key={pathname} links={links} />;
}

function MobileMenu({ links }: { links: MarketingNavLink[] }) {
  const [open, setOpen] = useState(false);
  const group = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const closeMenu = () => setOpen(false);

  useEffect(() => {
    if (!open) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(false);
      toggle.current?.focus({ preventScroll: true });
    }

    function handleOutsidePointer(event: PointerEvent) {
      if (event.target instanceof Node && !group.current?.contains(event.target)) setOpen(false);
    }

    const desktop = window.matchMedia("(min-width: 768px)");
    function handleDesktop(event: MediaQueryListEvent) {
      if (event.matches) setOpen(false);
    }

    document.addEventListener("keydown", handleEscape);
    document.addEventListener("pointerdown", handleOutsidePointer);
    desktop.addEventListener("change", handleDesktop);
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.removeEventListener("pointerdown", handleOutsidePointer);
      desktop.removeEventListener("change", handleDesktop);
    };
  }, [open]);

  return (
    <div
      className="oc-marketing-mobile"
      ref={group}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) closeMenu();
      }}
    >
      <button
        className="oc-marketing-toggle"
        type="button"
        aria-controls={menuId}
        aria-expanded={open}
        aria-label={open ? "Close menu" : "Open menu"}
        ref={toggle}
        onClick={() => setOpen(!open)}
      >
        {open ? <X aria-hidden="true" size={21} /> : <Menu aria-hidden="true" size={21} />}
      </button>
      <ul className="oc-marketing-drawer" id={menuId} inert={!open} data-open={open}>
        {links.map(({ href, label, fragment }) => (
          <li key={href}>
            {fragment ? (
              <a href={href} onClick={closeMenu}>{label}</a>
            ) : (
              <Link href={href} onClick={closeMenu}>{label}</Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
