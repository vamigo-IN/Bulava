'use client';

import { Bell, CalendarHeart, CheckCircle2, ChevronDown, GalleryVerticalEnd, House, IdCard, Inbox, LayoutGrid, LogOut, ReceiptIndianRupee, ShieldCheck, UserRound } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { ApiError, apiPost } from '@/lib/api';
import { I18nProvider, useT } from '@/lib/i18n';
import { useMe, useNotifications } from '@/lib/queries';
import { cn } from '@/lib/utils';
import { Spinner } from '@/components/ui/primitives';
import { BrandLogo } from '@/components/marketing/brand-logo';
import { LoadError } from './load-error';
import { notificationView } from './notification-text';

/** The session ended: lib/api is already taking the browser to the sign-in page. */
const sessionGone = (error: unknown) => error instanceof ApiError && error.status === 401 && (error.code === 'UNAUTHENTICATED' || error.code === 'SESSION_EXPIRED');

const MENU_MOTION = {
  initial: { opacity: 0, y: -6, scale: 0.97 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -6, scale: 0.97 },
  transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] as const },
};
const MENU_PANEL = 'absolute right-0 z-50 mt-2 origin-top-right overflow-hidden rounded-2xl border border-gold-200/80 bg-white shadow-lift';

/** Closes a popover on a click outside it or on Escape. */
function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [ref, open, close]);
}

function Notifications() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const client = useQueryClient();
  const list = useNotifications();
  const unread = list.data?.filter((n) => !n.readAt).length ?? 0;
  useDismiss(box, open, () => setOpen(false));
  const markAll = async () => {
    await Promise.all((list.data ?? []).filter((n) => !n.readAt).map((n) => apiPost(`/notifications/${n.id}/read`).catch(() => undefined)));
    await client.invalidateQueries({ queryKey: ['notifications'] });
  };
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen(!open);
          if (!open) void markAll();
        }}
        aria-expanded={open}
        aria-label={t('notif.title')}
        className={cn('relative grid size-10 place-items-center rounded-full text-stone-700 transition-colors duration-300 hover:bg-sand hover:text-ink', open && 'bg-sand text-ink')}
      >
        <Bell aria-hidden className="size-[18px]" />
        {unread ? (
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute top-1 right-1 grid min-w-4 place-items-center rounded-full bg-brand-700 px-1 text-[10px] leading-4 font-bold text-white ring-2 ring-ivory">
            {unread > 9 ? '9+' : unread}
          </motion.span>
        ) : null}
      </button>
      <AnimatePresence>
        {open ? (
          // Phones: a panel pinned under the header, inside the screen; wider screens: a popover under the bell.
          <motion.div {...MENU_MOTION} className={cn(MENU_PANEL, 'fixed inset-x-4 top-16 w-auto origin-top sm:absolute sm:inset-x-auto sm:top-full sm:w-[22rem] sm:origin-top-right')}>
            <p className="border-b border-gold-100 px-5 py-4 font-display text-xl">{t('notif.title')}</p>
            <ul className="max-h-96 overflow-y-auto">
              {list.data?.length ? (
                list.data.map((n, i) => {
                  const { icon: Icon, text, href, reply } = notificationView(t, n);
                  return (
                    <motion.li key={n.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }} className="border-b border-gold-100 last:border-0">
                      <div className="flex gap-3 px-5 py-3.5 text-sm transition-colors duration-200 hover:bg-gold-100/30">
                        <span aria-hidden className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700 ring-1 ring-brand-100">
                          <Icon className="size-4" />
                        </span>
                        <div className="min-w-0">
                          {href ? (
                            <Link href={href} onClick={() => setOpen(false)} className="font-medium text-ink transition-colors hover:text-brand-700">
                              {text}
                            </Link>
                          ) : (
                            <span className="font-medium text-ink">{text}</span>
                          )}
                          <p className="mt-0.5 text-xs text-stone-500">{new Date(n.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</p>
                          {reply ? (
                            <a href={reply} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs font-semibold text-brand-700 hover:underline">
                              {t('notif.replyOnWhatsApp')}
                            </a>
                          ) : null}
                        </div>
                      </div>
                    </motion.li>
                  );
                })
              ) : (
                <li className="flex flex-col items-center gap-2 px-5 py-10 text-center text-sm text-stone-500">
                  <CheckCircle2 aria-hidden className="size-6 text-gold-500" />
                  {t('notif.empty')}
                </li>
              )}
            </ul>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function AccountMenu({ name, desk, onLogout }: { name?: string; desk: boolean; onLogout: () => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useDismiss(box, open, () => setOpen(false));
  const item = 'flex min-h-11 w-full items-center gap-3 px-4 text-left text-sm text-stone-700 transition-colors duration-200 hover:bg-gold-100/40 hover:text-ink';
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={cn('flex min-h-10 items-center gap-2 rounded-full py-1 pr-2 pl-1 transition-colors duration-300 hover:bg-sand sm:pr-3', open && 'bg-sand')}
      >
        <span className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-brand-600 to-brand-900 text-sm font-semibold text-gold-200 ring-2 ring-gold-300/40">{name?.[0]?.toUpperCase() ?? '·'}</span>
        <span className="hidden max-w-32 truncate text-sm font-medium sm:inline">{name}</span>
        <ChevronDown aria-hidden className={cn('size-4 text-stone-500 transition-transform duration-300', open && 'rotate-180')} />
      </button>
      <AnimatePresence>
        {open ? (
          <motion.div {...MENU_MOTION} role="menu" className={cn(MENU_PANEL, 'w-56 py-1.5')}>
            <Link role="menuitem" href="/dashboard" onClick={() => setOpen(false)} className={cn(item, 'sm:hidden')}>
              <House aria-hidden className="size-4 text-gold-600" />
              {t('dash.nav.home')}
            </Link>
            <Link role="menuitem" href="/dashboard/events" onClick={() => setOpen(false)} className={cn(item, 'sm:hidden')}>
              <CalendarHeart aria-hidden className="size-4 text-gold-600" />
              {t('dash.nav.events')}
            </Link>
            <Link role="menuitem" href="/templates" onClick={() => setOpen(false)} className={cn(item, 'sm:hidden')}>
              <LayoutGrid aria-hidden className="size-4 text-gold-600" />
              {t('nav.templates')}
            </Link>
            <Link role="menuitem" href="/cards" onClick={() => setOpen(false)} className={cn(item, 'sm:hidden')}>
              <IdCard aria-hidden className="size-4 text-gold-600" />
              {t('nav.cards')}
            </Link>
            {desk ? (
              <Link role="menuitem" href="/dashboard/desk" onClick={() => setOpen(false)} className={cn(item, 'sm:hidden')}>
                <Inbox aria-hidden className="size-4 text-gold-600" />
                {t('dash.nav.desk')}
              </Link>
            ) : null}
            {/* The cards saved in the account (ADR-077). */}
            <Link role="menuitem" href="/dashboard/cards" onClick={() => setOpen(false)} className={item}>
              <GalleryVerticalEnd aria-hidden className="size-4 text-gold-600" />
              {t('dash.nav.myCards')}
            </Link>
            <Link role="menuitem" href="/dashboard/account" onClick={() => setOpen(false)} className={item}>
              <UserRound aria-hidden className="size-4 text-gold-600" />
              {t('dash.nav.account')}
            </Link>
            <Link role="menuitem" href="/dashboard/payments" onClick={() => setOpen(false)} className={item}>
              <ReceiptIndianRupee aria-hidden className="size-4 text-gold-600" />
              {t('dash.nav.payments')}
            </Link>
            <div className="my-1.5 h-px bg-gold-100" />
            <button role="menuitem" type="button" onClick={onLogout} className={item}>
              <LogOut aria-hidden className="size-4 text-gold-600" />
              {t('auth.logout')}
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const client = useQueryClient();
  const me = useMe();
  const [scrolled, setScrolled] = useState(false);
  const scrollSentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sentinel = scrollSentinel.current;
    if (!sentinel || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setScrolled(!entry?.isIntersecting));
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  const logout = async () => {
    await apiPost('/auth/logout').catch(() => undefined);
    client.clear();
    router.replace('/login');
  };

  // Preview providers (and staff who manage previews) work on the preview desk (ADR-076).
  const desk = Boolean(me.data?.platformPermissions?.includes('preview.work'));
  const nav = [
    { href: '/dashboard', label: t('dash.nav.home'), active: pathname === '/dashboard' },
    { href: '/dashboard/events', label: t('dash.nav.events'), active: pathname.startsWith('/dashboard/events') },
    ...(desk ? [{ href: '/dashboard/desk', label: t('dash.nav.desk'), active: pathname.startsWith('/dashboard/desk') }] : []),
    { href: '/templates', label: t('nav.templates'), active: false },
    // Digital cards: designed and downloaded without an event (included in plans that remove the watermark); the account's own are under My cards.
    { href: '/cards', label: t('nav.cards'), active: pathname.startsWith('/dashboard/cards') },
  ];

  return (
    <div className="relative isolate min-h-dvh bg-ivory">
      <div ref={scrollSentinel} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 h-1 w-px" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-96 bg-[radial-gradient(ellipse_60%_80%_at_50%_0%,rgba(227,197,133,0.22),transparent_70%)]" />
      <header className={cn('sticky top-0 z-30 transition-[background-color,box-shadow] duration-300', scrolled ? 'bg-ivory/85 shadow-[0_1px_0_rgba(184,137,43,0.2),0_10px_30px_-20px_rgba(28,25,23,0.3)] backdrop-blur-xl backdrop-saturate-150' : 'bg-transparent')}>
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <BrandLogo href="/dashboard" />
            <nav aria-label="Dashboard" className="hidden items-center gap-0.5 rounded-full border border-gold-200/80 bg-white/60 p-1 sm:flex">
              {nav.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={n.active ? 'page' : undefined}
                  className={cn('rounded-full px-4 py-1.5 text-sm font-medium transition-colors duration-300', n.active ? 'bg-night-900 text-ivory' : 'text-stone-600 hover:text-ink')}
                >
                  {n.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-1">
            <Notifications />
            <AccountMenu name={me.data?.name} desk={desk} onLogout={logout} />
          </div>
        </div>
      </header>
      {me.data?.provisional && !pathname.startsWith('/dashboard/claim') ? (
        // An account made from a WhatsApp number alone: it can design and preview, but must be secured to publish.
        <section aria-label={t('claim.banner.cta')} className="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold-300 bg-gold-100/70 px-4 py-3 text-sm text-ink">
            <p className="flex min-w-0 flex-1 items-start gap-2">
              <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-gold-700" />
              <span>{t('claim.banner')}</span>
            </p>
            {/* Back to this exact page afterwards, query included (a plan's checkout keeps its plan and event). */}
            <Link href={`/dashboard/claim?next=${encodeURIComponent(search.size ? `${pathname}?${search.toString()}` : pathname)}`} className="btn-3d min-h-10 rounded-xl px-4 text-sm">
              {t('claim.banner.cta')}
            </Link>
          </div>
        </section>
      ) : null}
      <main
        // Nothing inside may widen the page on a phone: wide content is clipped, not scrolled.
        className="mx-auto max-w-7xl overflow-x-clip px-4 pt-4 pb-16 sm:px-6 sm:pt-6"
      >
        {me.isPending || (me.isError && sessionGone(me.error)) ? (
          // A lost session is on its way to the sign-in page (lib/api): wait rather than flash an error.
          <Spinner label={t('common.loading')} />
        ) : me.isError && !me.data ? (
          // Anything else (no signal, the API down for a moment) says so and retries, never a blank page.
          <LoadError error={me.error} onRetry={() => void me.refetch()} retrying={me.isFetching} />
        ) : (
          children
        )}
      </main>
    </div>
  );
}

export function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <I18nProvider language="en">
      <Shell>{children}</Shell>
    </I18nProvider>
  );
}
