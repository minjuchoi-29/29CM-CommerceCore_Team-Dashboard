"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import GuideModal from "@/app/components/GuideModal";
import QuickLinksModal from "@/app/components/QuickLinksModal";

type Props = {
  user?: { name?: string | null; email?: string | null };
  logoutAction: () => Promise<void>;
};

type OpenMenu = "pm" | "tools" | "priority" | "user" | null;

const ADMIN_EMAILS = (
  process.env.NEXT_PUBLIC_ADMIN_ONLY_EMAILS ??
  process.env.NEXT_PUBLIC_ROADMAP_ALLOWED_EMAILS ??
  ""
)
  .split(",")
  .map(email => email.trim().toLowerCase())
  .filter(Boolean);

function isAdmin(email: string | null | undefined): boolean {
  return !!email && ADMIN_EMAILS.includes(email.toLowerCase());
}

const NAV_ITEMS = [
  { href: "/", label: "전체 과제" },
  { href: "/etr-review", label: "ETR 검토" },
  { href: "/monthly", label: "월별 현황" },
] as const;

const PM_ITEMS = [
  { href: "/roadmap", label: "로드맵" },
  { href: "/resources", label: "리소스 현황" },
  { href: "/reports", label: "보고서" },
  { href: "/data-sources", label: "데이터 소스" },
] as const;

// ── Yeolmu 우선순위 대시보드 (분기별) ────────────────────────────────────
// 최신 분기는 PRIMARY_PRIORITY. 과거 분기는 PREVIOUS_PRIORITIES 배열에 누적.
// 분기 전환 시: 기존 PRIMARY 를 PREVIOUS 맨 앞으로 이동, 새 분기를 PRIMARY 로 승격.
const PRIMARY_PRIORITY = {
  period: "2027-Q1",
  label: "Q1 우선순위",
  url: "https://yeolmu.inhouse.musinsa.io/d/1lP6BVVWyqnCVCSUXzMBGHsoNObriWIfg",
} as const;

const PREVIOUS_PRIORITIES = [
  {
    period: "2026-Q4",
    label: "Q4 우선순위",
    url: "https://yeolmu.lab.musinsa.io/d/15iiyJXxcDhrPS3t89lb12R5LIDUF48qD",
  },
] as const;

export default function SidebarNav({ user, logoutAction }: Props) {
  const pathname = usePathname();
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [quickLinksOpen, setQuickLinksOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const canSeeAdmin = isAdmin(user?.email);

  useEffect(() => {
    if (!openMenu) return;
    const closeOnOutside = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setOpenMenu(null);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenMenu(null);
    };
    window.addEventListener("pointerdown", closeOnOutside);
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("pointerdown", closeOnOutside);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [openMenu]);

  const isActive = (href: string) => href === "/" ? pathname === "/" : pathname.startsWith(href);
  const isPmActive = PM_ITEMS.some(item => isActive(item.href));

  function handleHomeNavigate() {
    window.dispatchEvent(new CustomEvent("home-navigate"));
  }

  function handleBrandRefresh(event: React.MouseEvent<HTMLAnchorElement>) {
    // 새 탭 열기 같은 브라우저 기본 동작은 유지한다.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    event.preventDefault();
    if (window.location.pathname === "/" && !window.location.search && !window.location.hash) {
      window.location.reload();
      return;
    }
    window.location.assign("/");
  }

  function toggleMenu(menu: Exclude<OpenMenu, null>) {
    setOpenMenu(current => current === menu ? null : menu);
  }

  function navStyle(active: boolean): React.CSSProperties {
    return {
      color: active ? "#173f49" : "var(--text-muted)",
      background: active ? "#e8f1f2" : "transparent",
      border: active ? "1px solid #bfd2d6" : "1px solid transparent",
    };
  }

  const dropdownStyle: React.CSSProperties = {
    background: "var(--bg-canvas)",
    border: "1px solid var(--border-2)",
    boxShadow: "0 16px 40px rgba(31, 49, 65, 0.16)",
  };

  return (
    <>
      <header
        ref={headerRef}
        className="sticky top-0 z-[200] h-14 flex items-center gap-3 px-4"
        style={{ background: "var(--bg-canvas)", borderBottom: "1px solid var(--border)" }}
      >
        <Link
          href="/"
          onClick={handleBrandRefresh}
          aria-label="대시보드를 새로고침하고 전체 과제 현황으로 이동"
          title="대시보드 새로고침"
          className="group flex shrink-0 items-center gap-2.5 rounded-lg pr-3 outline-none focus-visible:ring-2 focus-visible:ring-[#78d6c6]"
        >
          <span
            className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg text-[11px] font-extrabold tracking-[-0.04em] text-white transition-transform group-hover:scale-[1.03]"
            style={{ background: "#173f49" }}
          >
            29
            <span className="absolute right-[5px] top-[5px] h-1 w-1 rounded-full" style={{ background: "#78d6c6" }} />
          </span>
          <span className="hidden leading-tight sm:block">
            <strong className="block text-[13px]" style={{ color: "var(--text-primary)" }}>Commerce Core</strong>
            <span className="block text-[10px]" style={{ color: "var(--text-subtle)" }}>Team Dashboard</span>
          </span>
        </Link>

        <span className="hidden h-5 w-px shrink-0 sm:block" style={{ background: "var(--border)" }} />

        <nav className="flex min-w-0 flex-1 items-center gap-1 overflow-visible" aria-label="주요 메뉴">
          {/* 화면 링크만 가로 스크롤한다. 드롭다운은 이 영역 밖에 두어 세로로 잘리지 않게 한다. */}
          <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
            {NAV_ITEMS.map(item => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  if (item.href === "/") handleHomeNavigate();
                  setOpenMenu(null);
                }}
                aria-current={isActive(item.href) ? "page" : undefined}
                className="shrink-0 rounded-md px-3 py-2 text-[12px] font-semibold transition-colors"
                style={navStyle(isActive(item.href))}
              >
                {item.label}
              </Link>
            ))}

            <Link
              href="/owner-dashboard"
              onClick={() => setOpenMenu(null)}
              aria-current={isActive("/owner-dashboard") ? "page" : undefined}
              className="flex shrink-0 items-center gap-1.5 rounded-md px-3 py-2 text-[12px] font-semibold transition-colors"
              style={navStyle(isActive("/owner-dashboard"))}
            >
              담당자
              <span className="rounded px-1 py-0.5 text-[8px] font-bold" style={{ background: "#f0f3f6", color: "#657589" }}>BETA</span>
            </Link>
          </div>

          {canSeeAdmin && (
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => toggleMenu("pm")}
                aria-haspopup="menu"
                aria-expanded={openMenu === "pm"}
                className="flex items-center gap-1.5 rounded-md px-3 py-2 text-[12px] font-semibold"
                style={navStyle(isPmActive || openMenu === "pm")}
              >
                PM 운영 <span className="text-[9px]">▾</span>
              </button>
              {openMenu === "pm" && (
                <div role="menu" aria-label="PM 운영" className="absolute left-0 top-[calc(100%+8px)] z-[230] w-48 overflow-hidden rounded-xl p-1.5" style={dropdownStyle}>
                  {PM_ITEMS.map(item => (
                    <Link
                      key={item.href}
                      href={item.href}
                      role="menuitem"
                      onClick={() => setOpenMenu(null)}
                      className="block rounded-lg px-3 py-2.5 text-[12px] font-medium"
                      style={{ color: isActive(item.href) ? "#173f49" : "var(--text-secondary)", background: isActive(item.href) ? "#e8f1f2" : "transparent" }}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => toggleMenu("tools")}
              aria-haspopup="menu"
              aria-expanded={openMenu === "tools"}
              className="flex items-center gap-1.5 rounded-md px-3 py-2 text-[12px] font-semibold"
              style={navStyle(openMenu === "tools" || isActive("/weekly-guide"))}
            >
              도구 <span className="text-[9px]">▾</span>
            </button>
            {openMenu === "tools" && (
              <div role="menu" aria-label="도구" className="absolute left-0 top-[calc(100%+8px)] z-[230] w-52 overflow-hidden rounded-xl p-1.5" style={dropdownStyle}>
                <button role="menuitem" type="button" onClick={() => { setOpenMenu(null); setGuideOpen(true); }} className="block w-full rounded-lg px-3 py-2.5 text-left text-[12px] font-medium" style={{ color: "var(--text-secondary)" }}>사용 가이드</button>
                <Link role="menuitem" href="/weekly-guide" onClick={() => setOpenMenu(null)} className="block rounded-lg px-3 py-2.5 text-[12px] font-medium" style={{ color: "var(--text-secondary)" }}>위클리 작성 가이드</Link>
                <button role="menuitem" type="button" onClick={() => { setOpenMenu(null); setQuickLinksOpen(true); }} className="block w-full rounded-lg px-3 py-2.5 text-left text-[12px] font-medium" style={{ color: "var(--text-secondary)" }}>퀵 링크</button>
                <div className="px-3 py-2 text-[10px]" style={{ color: "var(--text-subtle)" }}>캘린더 · 준비 중</div>
              </div>
            )}
          </div>
        </nav>

        {/* 우측 상단 CTA — 최신 분기 Yeolmu 대시보드 (split button).
            본문 버튼 = 바로 링크 / 우측 ▾ = 과거 분기 이력 popover. */}
        <div className="relative hidden shrink-0 lg:block">
          <div
            className="flex items-stretch rounded-md shadow-sm"
            style={{ border: "1px solid #173f49" }}
          >
            <a
              href={PRIMARY_PRIORITY.url}
              target="_blank"
              rel="noopener noreferrer"
              title={`Yeolmu ${PRIMARY_PRIORITY.period} 과제 우선순위 대시보드 · 새 탭에서 열림`}
              className="inline-flex items-center gap-1.5 rounded-l-md px-3 py-2 text-[12px] font-bold transition-colors"
              style={{ background: "#173f49", color: "#ffffff" }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "#0f2d33"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "#173f49"; }}
            >
              <span aria-hidden style={{ color: "#78d6c6" }}>●</span>
              {PRIMARY_PRIORITY.label}
              <span aria-hidden>↗</span>
            </a>
            <button
              type="button"
              onClick={() => toggleMenu("priority")}
              aria-haspopup="menu"
              aria-expanded={openMenu === "priority"}
              aria-label="이전 분기 우선순위 이력"
              title="이전 분기 우선순위 이력"
              className="inline-flex items-center rounded-r-md px-2 text-[10px] font-bold transition-colors"
              style={{ background: "#173f49", color: "#ffffff", borderLeft: "1px solid rgba(120,214,198,0.35)" }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "#0f2d33"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "#173f49"; }}
            >
              <span aria-hidden>▾</span>
            </button>
          </div>
          {openMenu === "priority" && (
            <div
              role="menu"
              aria-label="이전 분기 우선순위 이력"
              className="absolute right-0 top-[calc(100%+8px)] z-[230] w-64 overflow-hidden rounded-xl p-1.5"
              style={dropdownStyle}
            >
              <div className="px-3 pt-1 pb-1.5 text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-subtle)" }}>
                이전 이력
              </div>
              {PREVIOUS_PRIORITIES.map(p => (
                <a
                  key={p.period}
                  role="menuitem"
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setOpenMenu(null)}
                  className="flex items-center justify-between rounded-lg px-3 py-2.5 text-[12px] font-medium transition-colors"
                  style={{ color: "var(--text-secondary)" }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "var(--bg-item)"; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "transparent"; }}
                >
                  <span className="flex items-baseline gap-1.5">
                    <span>{p.label}</span>
                    <span className="text-[10px]" style={{ color: "var(--text-subtle)" }}>{p.period}</span>
                  </span>
                  <span aria-hidden style={{ color: "var(--text-subtle)" }}>↗</span>
                </a>
              ))}
            </div>
          )}
        </div>

        {user && (
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => toggleMenu("user")}
              aria-expanded={openMenu === "user"}
              aria-label="사용자 메뉴"
              className="flex h-9 items-center gap-2 rounded-lg px-1.5 pr-2"
              style={{ border: "1px solid var(--border-2)", background: "var(--bg-item)" }}
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white" style={{ background: "#315b67" }}>{user.name?.charAt(0) ?? "?"}</span>
              <span className="hidden max-w-24 truncate text-[11px] font-semibold xl:block" style={{ color: "var(--text-secondary)" }}>{user.name}</span>
              <span className="text-[9px]" style={{ color: "var(--text-subtle)" }}>▾</span>
            </button>
            {openMenu === "user" && (
              <div className="absolute right-0 top-[calc(100%+8px)] w-64 overflow-hidden rounded-xl p-2" style={dropdownStyle}>
                <div className="rounded-lg px-3 py-2.5" style={{ background: "var(--bg-overlay)" }}>
                  <p className="truncate text-[12px] font-semibold" style={{ color: "var(--text-primary)" }}>{user.name}</p>
                  <p className="mt-0.5 truncate text-[10px]" style={{ color: "var(--text-subtle)" }}>{user.email}</p>
                </div>
                <a href={PRIMARY_PRIORITY.url} target="_blank" rel="noopener noreferrer" className="block rounded-lg px-3 py-2.5 text-[12px] font-semibold lg:hidden" style={{ color: "#ffffff", background: "#173f49", border: "1px solid #173f49" }}>{PRIMARY_PRIORITY.label} ↗</a>
                {PREVIOUS_PRIORITIES.map(p => (
                  <a key={p.period} href={p.url} target="_blank" rel="noopener noreferrer" className="block rounded-lg px-3 py-2.5 text-[12px] font-medium lg:hidden" style={{ color: "var(--text-secondary)" }}>
                    {p.label} <span className="text-[10px]" style={{ color: "var(--text-subtle)" }}>· {p.period}</span> ↗
                  </a>
                ))}
                <form action={logoutAction}>
                  <button type="submit" className="block w-full rounded-lg px-3 py-2.5 text-left text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>로그아웃</button>
                </form>
              </div>
            )}
          </div>
        )}
      </header>

      {guideOpen && <GuideModal onClose={() => setGuideOpen(false)} />}
      {quickLinksOpen && <QuickLinksModal onClose={() => setQuickLinksOpen(false)} />}
    </>
  );
}
