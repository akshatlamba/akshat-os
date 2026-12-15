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
      className={`group flex h-[34px] w-full items-center overflow-hidden rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] ${
        active
          ? expanded
            ? "border border-[#111111]/14 bg-[#111111]/[0.07] text-[#111111] shadow-[inset_0_1px_0_rgba(255,255,255,0.75)]"
            : "text-white"
          : "border border-transparent text-[#5F5F5F] hover:bg-[#111111]/[0.06] hover:text-[#111111]"
      }`}
    >
      {/* Icon slot stays locked at identical X/Y across collapsed & expanded */}
      <span
        className={`flex h-[34px] w-[36px] shrink-0 items-center justify-center rounded-full transition-all duration-200 ${
          active
            ? "bg-[#111111] text-white shadow-[0_4px_14px_rgba(17,17,17,0.22)]"
            : "text-[#5F5F5F] group-hover:text-[#111111]"
        }`}
      >
        <Icon size={16} strokeWidth={active ? 2.1 : 1.75} />
      </span>

      {/* Label fades in slightly after width opens, and fades out fast on collapse */}
      <span
        className={`ml-2.5 whitespace-nowrap pr-3 text-xs transition-all ${
          active ? "font-semibold text-[#111111]" : "font-medium"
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
        className={`absolute left-1.5 h-px w-6 bg-[rgba(17,17,17,0.12)] transition-opacity duration-150 ${
          expanded ? "opacity-0" : "opacity-100 delay-75"
        }`}
      />
      {/* Expanded micro-heading in the exact same 16px vertical slot (zero jump!) */}
      <span
        className={`whitespace-nowrap px-2 text-[10px] font-semibold tracking-wider text-[#8A8A86] transition-all motion-reduce:transition-none ${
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
        className={`smoked-glass-sidebar sidebar-rainbow-orbit fixed left-4 top-1/2 z-50 hidden max-h-[calc(100vh-24px)] -translate-y-1/2 flex-col backdrop-blur-[28px] backdrop-saturate-[140%] transition-[width,border-radius] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none md:left-5 md:flex ${
          isExpanded
            ? "w-[260px] rounded-[24px]"
            : "w-[56px] rounded-[28px]"
        }`}
      >
        <div className="flex max-h-[calc(100vh-24px)] min-h-0 flex-1 flex-col overflow-hidden rounded-[inherit] px-2.5 py-3">
          {/* Specular top-edge reflection */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-4 top-0 z-10 h-px bg-gradient-to-r from-white/80 via-white/40 to-transparent"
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
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#111111] text-white shadow-[0_4px_14px_rgba(17,17,17,0.22)] transition-transform duration-200 hover:scale-105 hover:bg-[#2A2A2A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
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
              <p className="text-[13px] font-semibold tracking-wide text-[#111111]">
                AKSHAT OS
              </p>
              <p className="font-mono text-[10px] text-[#7B7B7B]">
                Command Center
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleExpanded}
            tabIndex={isExpanded ? 0 : -1}
            aria-label="Collapse sidebar"
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#111111]/12 bg-[#111111]/[0.05] text-[#5F5F5F] transition-all hover:bg-[#111111]/[0.1] hover:text-[#111111] ${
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
        <div className="relative z-10 border-t border-[#111111]/10 pt-2">
          <Link
            href="/settings"
            title={isExpanded ? undefined : `${userName} — Settings`}
            className="group flex h-9 w-full items-center overflow-hidden rounded-full transition-colors duration-150 hover:bg-[#111111]/[0.06]"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#111111] font-display text-xs font-bold text-white ring-2 ring-[#111111]/15 transition group-hover:ring-[#111111]/40">
              {userInitial}
            </span>
            <div
              className={`ml-2.5 min-w-0 whitespace-nowrap transition-all ${
                isExpanded
                  ? "translate-x-0 opacity-100 delay-75 duration-200"
                  : "-translate-x-2 pointer-events-none opacity-0 delay-0 duration-100"
              }`}
            >
              <p className="truncate text-xs font-semibold text-[#111111]">
                {userName}
              </p>
              <p className="truncate text-[10px] text-[#7B7B7B]">
                {state.settings.subtitle}
              </p>
            </div>
          </Link>
        </div>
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
                  ? "bg-[#111111] text-white"
                  : "text-[#5F5F5F] hover:text-[#111111]"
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
          className="flex min-h-[44px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-full px-3 py-1 text-[11px] font-semibold text-[#5F5F5F] transition hover:text-[#111111]"
        >
          <AppsIcon />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile Click-to-Expand Navigation Drawer */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#111111]/35 p-4 backdrop-blur-md md:hidden"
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
            className="smoked-glass-sidebar max-h-[85vh] w-full max-w-xs overflow-y-auto rounded-[24px] p-5 text-[#111111] backdrop-blur-[28px] backdrop-saturate-[140%]"
          >
            <div className="mb-4 flex items-center justify-between border-b border-[#111111]/10 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#111111] text-white">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M12 3L20 19H16.2L12 10.4L7.8 19H4L12 3Z" fill="currentColor" />
                    <circle cx="12" cy="17.5" r="2" fill="currentColor" />
                  </svg>
                </span>
                <h2 className="text-sm font-semibold tracking-wide text-[#111111]">
                  AKSHAT OS
                </h2>
              </div>
              <button
                type="button"
                onClick={onCloseMobileDrawer}
                aria-label="Close navigation menu"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F1F1EE] text-[#5F5F5F] hover:text-[#111111]"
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
                        ? "bg-[#111111] font-semibold text-white"
                        : "text-[#3A3A3A] hover:bg-[#111111]/[0.06] hover:text-[#111111]"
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
