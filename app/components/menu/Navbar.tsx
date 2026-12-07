
"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const menuItems = [
  { href: "/", icon: "home" },
  { href: "/vocabulary", icon: "book" },
  { href: "/themes", icon: "themes" },
  { href: "/tests", icon: "tests" },
];

function Icon({ name }: { name: string }) {
  const common = {
    width: 23,
    height: 23,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  switch (name) {
    case "home":
      return (
        <svg {...common}>
          <path d="m3 10 9-7 9 7" />
          <path d="M5 9v11h14V9" />
          <path d="M9 20v-6h6v6" />
        </svg>
      );

    case "book":
      return (
        <svg {...common}>
          <path d="M12 7v14" />
          <path d="M3 18V5a2 2 0 0 1 2-2h3a4 4 0 0 1 4 4 4 4 0 0 1 4-4h3a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-4a3 3 0 0 0-3 2 3 3 0 0 0-3-2H5a2 2 0 0 1-2-2Z" />
        </svg>
      );

    case "themes":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="8" height="8" rx="2" />
          <rect x="13" y="3" width="8" height="8" rx="2" />
          <rect x="3" y="13" width="8" height="8" rx="2" />
          <rect x="13" y="13" width="8" height="8" rx="2" />
        </svg>
      );

    case "tests":
      return (
        <svg {...common}>
          <rect x="5" y="4" width="14" height="18" rx="2" />
          <path d="M9 4V3h6v1" />
          <path d="m8 11 1.5 1.5L12 10" />
          <path d="M14 11h2" />
          <path d="m8 17 1.5 1.5L12 16" />
          <path d="M14 17h2" />
        </svg>
      );

    case "profile":
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
      );
  }
}

export default function Navbar() {
  const pathname = usePathname();

  return (
    <>
      {/* TOP HEADER */}
      <header className="
        fixed top-0 left-0 z-50 w-full
        flex h-[76px] items-center justify-between
        bg-black px-5
      ">
        {/* LOGO */}
<Link
  href="/"
  aria-label="Home"
  className="flex items-center gap-2"
>
  <Image
    src="/Navbar/Logotype.png"
    alt="LLbETE Logo"
    width={30}
    height={30}
    priority
    className="object-contain"
  />

  <span className="text-white text-sm font-bold tracking-wide">
    LLbETe
  </span>
</Link>

        {/* PROFILE */}
        <Link
          href="/profile"
          className={`
            flex items-center gap-2 text-sm font-semibold
            transition-colors
            ${
              pathname.startsWith("/profile")
                ? "text-[#00FFB2]"
                : "text-white hover:text-[#00FFB2]"
            }
          `}
        >
        
          <Icon name="profile" />
        </Link>
      </header>

      {/* BOTTOM NAVIGATION */}
      <nav className="
        fixed bottom-0 left-0 z-50 w-full
        border-t border-white/10
        bg-black/95 backdrop-blur-xl
        pb-[env(safe-area-inset-bottom)]
      ">
        <div className="
          mx-auto flex h-[76px] max-w-2xl
          items-center justify-around px-2
        ">
          {menuItems.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href ||
                  pathname.startsWith(item.href + "/");

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`
                  flex h-full flex-1 flex-col
                  items-center justify-center gap-1.5
                  transition-colors duration-200
                  ${
                    isActive
                      ? "text-[#00FFB2]"
                      : "text-white hover:text-[#00FFB2]"
                  }
                `}
              >
                <Icon name={item.icon} />

          
            
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
