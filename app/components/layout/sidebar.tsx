"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, X } from "lucide-react";
import {
  isSectionEnabled,
  navigationItems,
  settingsItem,
  type NavItemConfig,
} from "@/app/lib/navigation";
import { useOsStore } from "@/app/lib/os-store";
import { AppsIcon } from "./sidebar-icons";

function isActiveRoute(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function MorphNavItem({
  item,
  active,
  expanded,
}: {
  item: NavItemConfig;
  active: boolean;
  expanded: boolean;
}) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      title={expanded ? undefined : item.label}
      aria-label={item.label}
      aria-current={active ? "page" : undefined}
      className={`group flex h-[34px] w-full items-center overflow-hidden rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6B8FF] ${
        active
          ? expanded
            ? "border border-[#C6B8FF]/30 bg-[#C6B8FF]/16 text-[#DDD4FF] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_20px_rgba(198,184,255,0.12)]"
            : "text-[#1D0E4D]"
          : "border border-transparent text-[#C2C5DB] hover:bg-white/[0.08] hover:text-[#DEE1F8] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
      }`}
    >
      {/* Icon slot stays locked at identical X/Y across collapsed & expanded */}
      <span
        className={`flex h-[34px] w-[36px] shrink-0 items-center justify-center rounded-full transition-all duration-200 ${
          active
            ? "bg-[#C6B8FF] text-[#1D0E4D] shadow-[0_0_18px_rgba(198,184,255,0.45),inset_0_1px_0_rgba(255,255,255,0.45)]"
            : "text-[#C2C5DB] group-hover:text-[#DDD4FF]"
        }`}
      >
        <Icon size={16} strokeWidth={active ? 2.1 : 1.75} />
      </span>

      {/* Label fades in slightly after width opens, and fades out fast on collapse */}
      <span
        className={`ml-2.5 whitespace-nowrap pr-3 text-xs transition-all ${
          active ? "font-semibold text-[#DDD4FF]" : "font-medium"
        } ${
          expanded
            ? "translate-x-0 opacity-100 delay-75 duration-200"
            : "-translate-x-2 pointer-events-none opacity-0 delay-0 duration-100"
        }`}
      >
        {item.label}
      </span>
    </Link>
  );
}

function GroupHeaderSlot({
  label,
  expanded,
}: {
  label: string;
  expanded: boolean;
}) {
  return (
    <div className="relative flex h-4 w-full shrink-0 items-center overflow-hidden">
      {/* Collapsed hairline divider */}
      <span
        aria-hidden="true"
        className={`absolute left-1.5 h-px w-6 bg-[rgba(220,210,255,0.16)] transition-opacity duration-150 ${
          expanded ? "opacity-0" : "opacity-100 delay-75"
        }`}
      />
      {/* Expanded micro-heading in the exact same 16px vertical slot (zero jump!) */}
      <span
        className={`whitespace-nowrap px-2 text-[10px] font-semibold tracking-wider text-[#A8ADBE] transition-all motion-reduce:transition-none ${
          expanded
            ? "translate-x-0 opacity-100 delay-75 duration-200"
            : "-translate-x-1.5 opacity-0 delay-0 duration-100"
        }`}
      >
        {label}
      </span>
    </div>
  );
}

export default function Sidebar({
  mobileDrawerOpen,
  onOpenMobileDrawer,
  onCloseMobileDrawer,
}: {
  mobileDrawerOpen: boolean;
  onOpenMobileDrawer: () => void;
  onCloseMobileDrawer: () => void;
}) {
  const pathname = usePathname();
  const { state } = useOsStore();

  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const collapseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isExpanded = hovered || pinned;

  const userName = state.settings.name?.trim() || "Member";
  const userInitial = userName.charAt(0).toUpperCase();

  const visibleNavItems = navigationItems.filter((item) =>
    isSectionEnabled(state.settings.enabledSections, item.href)
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && (hovered || pinned)) {
        setPinned(false);
        setHovered(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [hovered, pinned]);

  useEffect(() => {
    return () => {
      if (collapseTimerRef.current) clearTimeout(collapseTimerRef.current);
    };
  }, []);

  function handleMouseEnter() {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(hover: none)").matches
    ) {
      return;
    }
    if (collapseTimerRef.current) {
      clearTimeout(collapseTimerRef.current);
      collapseTimerRef.current = null;
    }
    setHovered(true);
  }

  function handleMouseLeave() {
    if (pinned) return;
    if (collapseTimerRef.current) clearTimeout(collapseTimerRef.current);
    collapseTimerRef.current = setTimeout(() => {
      setHovered(false);
    }, 160);
  }

  function handleToggleExpanded() {
    if (collapseTimerRef.current) {
      clearTimeout(collapseTimerRef.current);
      collapseTimerRef.current = null;
    }
    if (isExpanded) {
      setPinned(false);
      setHovered(false);
    } else {
      setPinned(true);
    }
  }

  const workspaceItems = visibleNavItems.filter((i) => i.group === "workspace");
  const growthItems = visibleNavItems.filter((i) => i.group === "growth");
  const lifestyleItems = visibleNavItems.filter((i) => i.group === "lifestyle");
  const weeklyItem = visibleNavItems.find((i) => i.href === "/weekly-review");

  const mobileBottomItems = [
    navigationItems[0],
    navigationItems[1],
    visibleNavItems.find((i) => i.href === "/projects") ?? navigationItems[2],
    visibleNavItems.find((i) => i.href === "/habits") ?? settingsItem,
  ];

  return (
    <>
      {/* Desktop & Tablet Unified Dynamic Island Floating Sidebar (Single frosted-glass layer) */}
      <aside
        aria-label={
          isExpanded
            ? "Expanded Floating Navigation"
            : "Floating Navigation Dock"
        }
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={`smoked-glass-sidebar fixed left-4 top-1/2 z-50 hidden max-h-[calc(100vh-24px)] -translate-y-1/2 flex-col overflow-hidden px-2.5 py-3 backdrop-blur-[28px] backdrop-saturate-[140%] transition-[width,border-radius] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none md:left-5 md:flex ${
          isExpanded
            ? "w-[260px] rounded-[24px]"
            : "w-[56px] rounded-[28px]"
        }`}
      >
        {/* Specular top-edge reflection */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-4 top-0 z-10 h-px bg-gradient-to-r from-white/25 via-white/15 to-transparent"
        />

        {/* Top Brand + Collapse Control (Pinned height, zero jump) */}
        <div className="relative z-10 flex h-10 w-full shrink-0 items-center justify-between">
          <div className="flex min-w-0 items-center">
            <button
              type="button"
              onClick={handleToggleExpanded}
              aria-expanded={isExpanded}
              aria-label={
                isExpanded
                  ? "Collapse AKSHAT OS Sidebar"
                  : "Expand AKSHAT OS Sidebar"
              }
              title={isExpanded ? "Collapse Sidebar" : "Expand AKSHAT OS Sidebar"}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#C6B8FF] text-[#1D0E4D] shadow-[0_0_18px_rgba(198,184,255,0.42),inset_0_1px_0_rgba(255,255,255,0.45)] transition-transform duration-200 hover:scale-105 hover:bg-[#DDD4FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DDD4FF]"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 3L20 19H16.2L12 10.4L7.8 19H4L12 3Z" fill="currentColor" />
                <circle cx="12" cy="17.5" r="2" fill="currentColor" />
              </svg>
            </button>

            <div
              className={`ml-2.5 min-w-0 whitespace-nowrap transition-all ${
                isExpanded
                  ? "translate-x-0 opacity-100 delay-75 duration-200"
                  : "-translate-x-2 pointer-events-none opacity-0 delay-0 duration-100"
              }`}
            >
              <p className="text-[13px] font-semibold tracking-wide text-[#DEE1F8]">
                AKSHAT OS
              </p>
              <p className="font-mono text-[10px] text-[#C2C5DB]">
                Command Center
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleExpanded}
            tabIndex={isExpanded ? 0 : -1}
            aria-label="Collapse sidebar"
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-[#C2C5DB] transition-all hover:bg-white/[0.12] hover:text-[#DDD4FF] ${
              isExpanded
                ? "scale-100 opacity-100 delay-100 duration-200"
                : "pointer-events-none scale-75 opacity-0 delay-0 duration-100"
            }`}
          >
            <ChevronLeft size={15} />
          </button>
        </div>

        {/* Unified Scrollable Navigation (Icons never unmount or move vertically) */}
        <nav
          className="no-scrollbar relative z-10 my-1.5 flex flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden"
          aria-label="Primary Sections"
        >
          <GroupHeaderSlot label="WORKSPACE" expanded={isExpanded} />
          {workspaceItems.map((item) => (
            <MorphNavItem
              key={item.href}
              item={item}
              expanded={isExpanded}
              active={isActiveRoute(pathname, item.href)}
            />
          ))}

          <GroupHeaderSlot label="GROWTH" expanded={isExpanded} />
          {growthItems.map((item) => (
            <MorphNavItem
              key={item.href}
              item={item}
              expanded={isExpanded}
              active={isActiveRoute(pathname, item.href)}
            />
          ))}

          <GroupHeaderSlot label="LIFESTYLE" expanded={isExpanded} />
          {lifestyleItems.map((item) => (
            <MorphNavItem
              key={item.href}
              item={item}
              expanded={isExpanded}
              active={isActiveRoute(pathname, item.href)}
            />
          ))}

          <GroupHeaderSlot label="INSIGHTS & SYSTEM" expanded={isExpanded} />
          {weeklyItem && (
            <MorphNavItem
              item={weeklyItem}
              expanded={isExpanded}
              active={isActiveRoute(pathname, weeklyItem.href)}
            />
          )}
          <MorphNavItem
            item={settingsItem}
            expanded={isExpanded}
            active={isActiveRoute(pathname, settingsItem.href)}
          />
        </nav>

        {/* Bottom Profile Row */}
        <div className="relative z-10 border-t border-white/10 pt-2">
          <Link
            href="/settings"
            title={isExpanded ? undefined : `${userName} — Settings`}
            className="group flex h-9 w-full items-center overflow-hidden rounded-full transition-colors duration-150 hover:bg-white/[0.07]"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#003D5E] font-display text-xs font-bold text-[#CCE5FF] ring-2 ring-[#C6B8FF]/45 transition group-hover:ring-[#DDD4FF]">
              {userInitial}
            </span>
            <div
              className={`ml-2.5 min-w-0 whitespace-nowrap transition-all ${
                isExpanded
                  ? "translate-x-0 opacity-100 delay-75 duration-200"
                  : "-translate-x-2 pointer-events-none opacity-0 delay-0 duration-100"
              }`}
            >
              <p className="truncate text-xs font-semibold text-[#DEE1F8]">
                {userName}
              </p>
              <p className="truncate text-[10px] text-[#C2C5DB]">
                {state.settings.subtitle}
              </p>
            </div>
          </Link>
        </div>
      </aside>

      {/* Mobile Compact Floating Bottom Dock */}
      <nav
        aria-label="Mobile Floating Navigation"
        className="smoked-glass-sidebar fixed inset-x-3 bottom-3 z-40 flex items-center justify-around rounded-[28px] px-2 py-1.5 backdrop-blur-[28px] backdrop-saturate-[140%] md:hidden"
      >
        {mobileBottomItems.map((item) => {
          const Icon = item.icon;
          const active = isActiveRoute(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-[44px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                active
                  ? "bg-[#C6B8FF] text-[#1D0E4D]"
                  : "text-[#C2C5DB] hover:text-[#DDD4FF]"
              }`}
            >
              <Icon size={18} />
              <span>{item.shortLabel}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={onOpenMobileDrawer}
          aria-expanded={mobileDrawerOpen}
          className="flex min-h-[44px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-full px-3 py-1 text-[11px] font-semibold text-[#C2C5DB] transition hover:text-[#DDD4FF]"
        >
          <AppsIcon />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile Click-to-Expand Navigation Drawer */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#090D1D]/80 p-4 backdrop-blur-md md:hidden"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              onCloseMobileDrawer();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="All Sections"
            className="smoked-glass-sidebar max-h-[85vh] w-full max-w-xs overflow-y-auto rounded-[24px] p-5 text-[#DEE1F8] backdrop-blur-[28px] backdrop-saturate-[140%]"
          >
            <div className="mb-4 flex items-center justify-between border-b border-[rgba(220,210,255,0.14)] pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#C6B8FF] text-[#1D0E4D]">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M12 3L20 19H16.2L12 10.4L7.8 19H4L12 3Z" fill="currentColor" />
                    <circle cx="12" cy="17.5" r="2" fill="currentColor" />
                  </svg>
                </span>
                <h2 className="text-sm font-semibold tracking-wide text-[#DEE1F8]">
                  AKSHAT OS
                </h2>
              </div>
              <button
                type="button"
                onClick={onCloseMobileDrawer}
                aria-label="Close navigation menu"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#25293A] text-[#C2C5DB] hover:text-[#DDD4FF]"
              >
                <X size={16} />
              </button>
            </div>

            <nav className="flex flex-col gap-1">
              {[...visibleNavItems, settingsItem].map((item) => {
                const Icon = item.icon;
                const active = isActiveRoute(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onCloseMobileDrawer}
                    className={`flex min-h-[42px] items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${
                      active
                        ? "border border-[#C6B8FF]/35 bg-[#C6B8FF]/20 font-semibold text-[#DDD4FF]"
                        : "text-[#DEE1F8] hover:bg-[#25293A]"
                    }`}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
