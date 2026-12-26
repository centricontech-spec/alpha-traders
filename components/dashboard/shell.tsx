"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { settingsStore, useMember } from "@/lib/dashboard/member";
import { useSite } from "@/lib/dashboard/site-data";
import { CrossIcon, LockIcon, MoreIcon, PauseIcon, PlayIcon } from "./icons";
import { accountView, navGroups, navItems, tabItems } from "./nav";
import { Brand, Scene } from "./scene";
import { useSlider } from "./slider";
import { Ticker } from "./ticker";

function Menu({ path }: { path: string }) {
  const { plan } = useMember();
  const nav = useSlider<HTMLElement>('[aria-current="page"]', path);
  return (
    <nav ref={nav} aria-label="Dashboard" className="ef-nav">
      {navGroups.map((group, i) => (
        <div key={group.name ?? i} role={group.name ? "group" : undefined} aria-labelledby={group.name && `ef-group-${i}`}>
          {group.name && (
            <p className="ef-nav-name ef-long" id={`ef-group-${i}`}>
              {group.name}
            </p>
          )}
          {group.items.map(({ href, name, short, icon: Icon, prime }) => {
            const locked = prime && plan === "free";
            return (
              <Link
                key={href}
                href={href}
                aria-current={path === href ? "page" : undefined}
                aria-label={locked ? `${name}, with Prime` : undefined}
              >
                <Icon />
                {short ? (
                  <>
                    <span className="ef-long">{name}</span>
                    <span className="ef-short">{short}</span>
                  </>
                ) : (
                  name
                )}
                {locked && <LockIcon className="ef-nav-end" />}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function Account({ path }: { path: string }) {
  const { name, plan } = useMember();
  const { motion, zone } = settingsStore.use();
  const label = motion ? "Pause the moving background" : "Play the moving background";
  return (
    <div className="ef-account-row flex items-center gap-1">
      <Link
        href="/dashboard/account"
        className="ef-account"
        aria-current={path === "/dashboard/account" ? "page" : undefined}
      >
        <span className="ef-face" aria-hidden="true">
          {(name || "Y").charAt(0).toUpperCase()}
        </span>
        <span className="min-w-0 leading-tight">
          <span className="ef-long block truncate">{name || "Your account"}</span>
          <span className="ef-long ef-dim ef-small block">{plan === "prime" ? "Prime" : "Free account"}</span>
        </span>
      </Link>
      <button
        type="button"
        className="ef-icon-btn"
        aria-label={label}
        title={label}
        onClick={() => settingsStore.set({ zone, motion: !motion })}
      >
        {motion ? <PauseIcon /> : <PlayIcon />}
      </button>
    </div>
  );
}

/** The full menu on a phone */
function Drawer({ ref, path }: { ref: React.RefObject<HTMLDialogElement | null>; path: string }) {
  const { member } = useSite();
  // Close when the screen behind it changes
  useLayoutEffect(() => {
    const dialog = ref.current;
    return () => dialog?.close();
  }, [ref, path]);

  return (
    <dialog
      ref={ref}
      className="ef-drawer"
      aria-label="Menu"
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
    >
      <div className="flex items-center justify-between pl-2">
        <span className="text-lg font-medium">Menu</span>
        <button type="button" className="ef-icon-btn" aria-label="Close menu" onClick={() => ref.current?.close()}>
          <CrossIcon />
        </button>
      </div>
      <Menu path={path} />
      {member?.staff && (
        <Link href="/admin" className="ef-btn">
          Admin panel
        </Link>
      )}
      <Account path={path} />
    </dialog>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { member } = useSite();
  const { motion } = settingsStore.use();
  const menu = useRef<HTMLDialogElement>(null);
  const tabs = useSlider<HTMLElement>('[aria-current="page"]', path);
  const view = navItems.find((i) => i.href === path)?.view ?? accountView;

  return (
    <Scene view={view}>
      <a
        href="#content"
        className="ef-btn ef-btn--gold fixed left-3 top-3 z-50 not-focus-visible:pointer-events-none not-focus-visible:opacity-0"
      >
        Skip to the content
      </a>
      <header className="ef-top">
        <Brand href="/dashboard" />
        <Link href="/dashboard/account" className="ef-face" aria-label="Your account">
          <AccountLetter />
        </Link>
      </header>
      <div className="ef-slab" data-glass="">
        <aside className="ef-side" data-glass-side="">
          <Brand href="/dashboard" />
          <Menu path={path} />
          <div className="mt-auto grid gap-3">
            {member?.staff && (
              <Link href="/admin" className="ef-btn">
                Admin panel
              </Link>
            )}
            <Account path={path} />
          </div>
        </aside>
        <div className="ef-main">
          <main id="content" tabIndex={-1} className="min-h-0 min-w-0 outline-none">
            {children}
          </main>
          <Ticker still={!motion} />
        </div>
      </div>
      <nav ref={tabs} aria-label="Main screens" className="ef-tabs">
        {tabItems.map(({ href, name, short, icon: Icon }) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
            <Icon />
            {short ?? name}
          </Link>
        ))}
        <button type="button" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>
          <MoreIcon />
          More
        </button>
      </nav>
      <Drawer ref={menu} path={path} />
    </Scene>
  );
}

function AccountLetter() {
  const { name } = useMember();
  return <span aria-hidden="true">{(name || "Y").charAt(0).toUpperCase()}</span>;
}
