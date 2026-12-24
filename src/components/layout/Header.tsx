"use client";

import { blogHref } from "@/lib/blog/urls";
import { SITE_URL } from "@/lib/seo";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ChevronDown,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { LOGO_HORIZONTAL_BLACK, LOGO_HORIZONTAL_WHITE } from "@/data/site";
import { useAuth } from "@/components/providers/AuthProvider";
import LoginModal from "@/components/ui/LoginModal";

const institutionalLinks = [
  { label: "Palavra do Presidente", href: "/institucional" },
  { label: "Nossa História", href: "/institucional/historia" },
  { label: "Diretoria", href: "/institucional/diretoria" },
  { label: "Congregações", href: "/congregacoes" },
];
const sectionLinks = [
  { label: "Cultos", href: "/cultos" },
  { label: "Ministérios", href: "/ministerios" },
  { label: "Notícias", href: "/#noticias" },
  { label: "Blog", href: "/blog" },
  { label: "Eventos", href: "/eventos" },
  { label: "Contato", href: "/contato" },
];

// No computador, o menu fica mais curto: notícias, blog e eventos num grupo.
const newsLinks = [
  { label: "Notícias", href: "/#noticias" },
  { label: "Blog", href: "/blog" },
  { label: "Eventos", href: "/eventos" },
];

/**
 * Abre o login quando a URL traz ?login. Fica separado porque ler a URL tira o
 * componente do HTML inicial, e o menu precisa estar nele para os buscadores.
 */
function LoginFromUrl({ onLogin }: { onLogin: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!searchParams?.get("login")) return;
    onLogin();
    router.replace(pathname || "/", { scroll: false });
  }, [searchParams, router, pathname, onLogin]);

  return null;
}

export default function Header({ isBlog = false }: { isBlog?: boolean }) {
  const pathname = usePathname() || "";
  const router = useRouter();
  const headerRef = useRef<HTMLElement | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [menuMaxHeight, setMenuMaxHeight] = useState<number | null>(null);
  const { isStaff, logout } = useAuth();

  const isHome = !isBlog && pathname === "/";
  const isHostedBlog = isBlog && process.env.NODE_ENV !== "development";
  const navHref = (href: string) => href === "/blog" ? blogHref() : isHostedBlog ? `${SITE_URL}${href}` : href;
  const isInstitutional =
    !isBlog && (pathname.startsWith("/institucional") || pathname === "/congregacoes");
  // A home e a /mensagem são escuras do início ao fim: o cabeçalho nunca fica
  // branco nelas.
  const isSolid = isBlog || (!isHome && pathname !== "/mensagem");

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [pathname]);

  useEffect(() => {
    if (!headerRef.current) return;
    const headerHeight = headerRef.current.offsetHeight;
    const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
    setMenuMaxHeight(Math.max(viewportHeight - headerHeight, 0));
  }, [isScrolled, isMenuOpen]);

  useEffect(() => {
    if (!headerRef.current) return;
    const updateMenuMetrics = () => {
      if (!headerRef.current) return;
      const headerHeight = headerRef.current.offsetHeight;
      const viewportHeight =
        window.visualViewport?.height ?? window.innerHeight;
      setMenuMaxHeight(Math.max(viewportHeight - headerHeight, 0));
    };

    updateMenuMetrics();
    const handleResize = () => updateMenuMetrics();
    const visualViewport = window.visualViewport;
    window.addEventListener("resize", handleResize);
    visualViewport?.addEventListener("resize", handleResize);
    visualViewport?.addEventListener("scroll", handleResize);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(headerRef.current);
    }

    return () => {
      window.removeEventListener("resize", handleResize);
      visualViewport?.removeEventListener("resize", handleResize);
      visualViewport?.removeEventListener("scroll", handleResize);
      resizeObserver?.disconnect();
    };
  }, []);

  const openLogin = useCallback(() => {
    if (isHostedBlog) {
      window.location.assign(`${SITE_URL}/?login=1`);
      return;
    }
    setIsLoginOpen(true);
    setIsMenuOpen(false);
  }, [isHostedBlog]);

  useEffect(() => {
    if (!isMenuOpen) return;
    if (window.matchMedia("(max-width: 1279px)").matches) {
      return;
    }
    const originalOverflow = document.body.style.overflow;
    const originalPadding = document.body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.paddingRight = originalPadding;
    };
  }, [isMenuOpen]);

  const baseLinkClasses =
    "px-3 py-2 rounded-full text-sm font-bold tracking-wide transition-all duration-300 relative group overflow-hidden";
  const linkTone = isSolid
    ? "text-slate-600 hover:text-blue-700"
    : "text-white/90 hover:text-white";
  const hoverBg = isSolid ? "bg-blue-50" : "bg-white/10";
  const mobileMenuBg = isSolid ? "bg-white" : "bg-brand";
  const mobileLinkText = isSolid
    ? "text-slate-600 hover:text-blue-700"
    : "text-white/90 hover:text-white";
  const mobileLinkHover = isSolid ? "hover:bg-blue-50" : "hover:bg-white/10";
  const mobileBorder = isSolid ? "border-slate-50" : "border-white/10";

  const handleLogout = async () => {
    await logout();
    setIsMenuOpen(false);
    if (isHostedBlog) window.location.assign(SITE_URL);
    else router.push("/");
  };

  const simpleLink = (label: string, href: string) => (
    <Link
      href={navHref(href)}
      className={`${baseLinkClasses} ${linkTone} ${
        isSolid && !isBlog && pathname.startsWith(href) ? "text-blue-700" : ""
      }`}
    >
      <span className="relative z-10">{label}</span>
      <span
        className={`pointer-events-none absolute inset-0 ${hoverBg} opacity-0 group-hover:opacity-100 rounded-full transition-opacity duration-300`}
      ></span>
    </Link>
  );

  const dropdown = (
    label: string,
    href: string,
    items: { label: string; href: string }[],
    active: boolean
  ) => (
    <div className="group/menu relative">
      <Link
        href={navHref(href)}
        className={`${baseLinkClasses} block ${linkTone} ${
          active && isSolid ? "text-blue-700 bg-blue-50" : ""
        }`}
      >
        <span className="relative z-10 flex items-center gap-1">
          {label}
          <ChevronDown size={16} aria-hidden="true" />
        </span>
        <span
          className={`pointer-events-none absolute inset-0 ${hoverBg} opacity-0 group-hover:opacity-100 rounded-full transition-opacity duration-300`}
        ></span>
      </Link>
      <div className="invisible absolute left-0 top-full pt-3 opacity-0 transition-[opacity,visibility] duration-200 group-focus-within/menu:visible group-focus-within/menu:opacity-100 group-hover/menu:visible group-hover/menu:opacity-100">
        <ul
          className={`w-60 rounded-2xl border p-2 shadow-xl ${
            isSolid ? "border-slate-100 bg-white" : "border-white/15 bg-night"
          }`}
        >
          {items.map((item) => (
            <li key={item.href}>
              <Link
                href={navHref(item.href)}
                // O foco manteria o menu aberto na página seguinte.
                onClick={(event) => event.currentTarget.blur()}
                className={`block rounded-xl px-4 py-2.5 text-sm font-bold transition-colors ${mobileLinkText} ${mobileLinkHover}`}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );

  return (
    <header
      ref={headerRef}
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ease-in-out ${
        isSolid
          ? "bg-white/95 backdrop-blur-md shadow-md"
          : isMenuOpen
            ? "bg-brand shadow-md"
            : isScrolled
              ? "bg-night/60 backdrop-blur-xl border-b border-white/10"
              : "bg-transparent py-2"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 lg:h-18 items-center justify-between xl:grid xl:grid-cols-[auto_1fr_auto] xl:gap-6">
          <Link
            href={navHref("/")}
            className="flex items-center gap-3 cursor-pointer flex-shrink-0"
            onClick={() => setIsMenuOpen(false)}
          >
            <img
              src={isSolid ? LOGO_HORIZONTAL_BLACK : LOGO_HORIZONTAL_WHITE}
              alt="Assembleia de Deus Santa Maria - RS"
              className="h-10 lg:h-11 w-auto max-w-none"
            />
          </Link>

          <nav className="hidden xl:flex items-center space-x-1 justify-self-center">
            {/* Só com CSS, para os links já estarem no HTML. */}
            {dropdown(
              "Institucional",
              "/institucional",
              institutionalLinks,
              isInstitutional
            )}
            {simpleLink("Cultos", "/cultos")}
            {simpleLink("Ministérios", "/ministerios")}
            {dropdown(
              "Novidades",
              "/blog",
              newsLinks,
              isBlog || pathname === "/eventos"
            )}
            {simpleLink("Contato", "/contato")}
            {simpleLink("Contribua", "/contribua")}
          </nav>

          <div className="flex items-center justify-self-end">
            <div className="hidden xl:flex items-center gap-2">
              {isStaff ? (
                <>
                  <Link
                    href={navHref("/admin")}
                    className={`px-5 py-2 rounded-full text-sm font-bold transition-all shadow-lg hover:shadow-xl flex items-center gap-2 transform hover:-translate-y-0.5 ${
                      isSolid
                        ? "bg-green-600 hover:bg-green-700 text-white"
                        : "bg-white text-green-700 hover:bg-green-50"
                    }`}
                  >
                    <LayoutDashboard size={18} />
                    <span>Painel</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className={`px-4 py-2 rounded-full text-sm font-bold transition-all border flex items-center gap-2 ${
                      isSolid
                        ? "border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200"
                        : "border-white/40 text-white hover:bg-white/15"
                    }`}
                  >
                    <LogOut size={18} aria-hidden="true" />
                    <span className="sr-only">Sair</span>
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href={navHref("/carteirinha")}
                    className={`px-5 py-2 rounded-full text-sm font-bold transition-all border flex items-center gap-2 ${
                      isSolid
                        ? "border-slate-200 text-slate-700 hover:bg-slate-50"
                        : "border-white/40 text-white hover:bg-white/15"
                    }`}
                  >
                    Carteirinha
                  </Link>
                  <button
                    type="button"
                    onClick={openLogin}
                    aria-label="Acesso da equipe"
                    title="Acesso da equipe"
                    className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                      isSolid
                        ? "text-slate-500 hover:bg-slate-100 hover:text-blue-700"
                        : "text-white/80 hover:bg-white/15 hover:text-white"
                    }`}
                  >
                    <LogIn size={19} aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            <button
              className={`xl:hidden transition-colors duration-300 p-2 -mr-2 ${
                isSolid ? "text-slate-800" : "text-white"
              }`}
              onClick={() => setIsMenuOpen((open) => !open)}
              aria-expanded={isMenuOpen}
              aria-label={isMenuOpen ? "Fechar menu" : "Abrir menu"}
            >
              {isMenuOpen ? <X size={28} /> : <Menu size={28} />}
            </button>
          </div>
        </div>
      </div>

      {isMenuOpen && (
        <div
          className={`xl:hidden absolute top-full left-0 w-full border-t shadow-xl animate-fade-in overflow-y-auto ${mobileMenuBg} ${
            isSolid ? "border-slate-100" : "border-white/10"
          }`}
          style={
            menuMaxHeight !== null
              ? { maxHeight: `${menuMaxHeight}px` }
              : undefined
          }
        >
          <div
            className="px-4 py-6 space-y-2"
            style={{
              paddingBottom: "calc(env(safe-area-inset-bottom) + 1.5rem)",
            }}
          >
            <Link
              href={navHref("/")}
              onClick={() => setIsMenuOpen(false)}
              className={`block w-full text-left px-4 py-3 text-base font-bold rounded-xl transition-colors border-b ${mobileLinkText} ${mobileLinkHover} ${mobileBorder}`}
            >
              Início
            </Link>
            <Link
              href={navHref("/institucional")}
              onClick={() => setIsMenuOpen(false)}
              className={`block w-full text-left px-4 py-3 text-base font-bold rounded-xl transition-colors border-b ${mobileLinkText} ${mobileLinkHover} ${mobileBorder}`}
            >
              Institucional
            </Link>
            {institutionalLinks.slice(1).map((item) => (
              <Link
                key={item.href}
                href={navHref(item.href)}
                onClick={() => setIsMenuOpen(false)}
                className={`block w-full rounded-xl py-2.5 pl-8 pr-4 text-left text-base font-semibold transition-colors ${mobileLinkText} ${mobileLinkHover}`}
              >
                {item.label}
              </Link>
            ))}
            {[...sectionLinks, { label: "Contribua", href: "/contribua" }].map(
              (item) => (
                <Link
                  key={item.label}
                  href={navHref(item.href)}
                  onClick={() => setIsMenuOpen(false)}
                  className={`block w-full text-left px-4 py-3 text-base font-bold rounded-xl transition-colors border-b last:border-0 ${mobileLinkText} ${mobileLinkHover} ${mobileBorder}`}
                >
                  {item.label}
                </Link>
              )
            )}
            <div className="pt-4 mt-2">
              {isStaff ? (
                <div className="space-y-3">
                  <Link
                    href={navHref("/admin")}
                    onClick={() => setIsMenuOpen(false)}
                    className={`w-full px-5 py-4 rounded-xl font-bold flex items-center justify-center gap-2 shadow-md text-lg ${
                      isSolid
                        ? "bg-green-600 hover:bg-green-700 text-white"
                        : "bg-white text-green-700 hover:bg-white/90"
                    }`}
                  >
                    <LayoutDashboard size={20} />
                    Painel
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className={`w-full px-5 py-4 rounded-xl font-bold flex items-center justify-center gap-2 text-lg border ${
                      isSolid
                        ? "border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200"
                        : "border-white/40 text-white hover:bg-white/15"
                    }`}
                  >
                    <LogOut size={20} />
                    Sair
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <Link
                    href={navHref("/carteirinha")}
                    onClick={() => setIsMenuOpen(false)}
                    className={`w-full px-5 py-4 rounded-xl font-bold flex items-center justify-center gap-2 text-lg border ${
                      isSolid
                        ? "border-slate-200 text-slate-700 hover:bg-slate-50"
                        : "border-white/40 text-white hover:bg-white/15"
                    }`}
                  >
                    Carteirinha
                  </Link>
                  <button
                    type="button"
                    onClick={openLogin}
                    className={`w-full px-5 py-4 rounded-xl font-bold flex items-center justify-center gap-2 shadow-md text-lg ${
                      isSolid
                        ? "bg-blue-600 hover:bg-blue-700 text-white"
                        : "bg-white text-blue-900 hover:bg-white/90"
                    }`}
                  >
                    <LogIn size={20} />
                    Acesso
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <Suspense fallback={null}>
        <LoginFromUrl onLogin={openLogin} />
      </Suspense>
      <LoginModal open={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
    </header>
  );
}
