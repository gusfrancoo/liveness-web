"use client";

import { Avatar, Button, Drawer, Dropdown, Label } from "@heroui/react";
import {
  Bell,
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  Settings,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

import {
  navigationSections,
  type NavigationItem,
} from "@/components/layouts/navigation";
import { useAuth } from "@/modules/auth/auth-provider";

const cx = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(" ");

function Brand() {
  return (
    <div className="flex min-w-0 items-center gap-3">

      <div className="min-w-0 leading-none">
        <p className="truncate text-[15px] font-semibold tracking-[-0.02em] text-slate-950">
          Prova de Vida
        </p>
        <p className="mt-1 text-[10px] font-medium tracking-[0.16em] text-slate-400">
          LIVENESS
        </p>
      </div>
    </div>
  );
}

function NavigationTree({
  items,
  depth = 0,
  onNavigate,
}: {
  items: NavigationItem[];
  depth?: number;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const [openItems, setOpenItems] = useState<string[]>(["Relacionamento"]);

  const toggleItem = (label: string) => {
    setOpenItems((current) =>
      current.includes(label)
        ? current.filter((item) => item !== label)
        : [...current, label],
    );
  };

  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const hasChildren = Boolean(item.children?.length);
        const isOpen = openItems.includes(item.label);
        const isActive = Boolean(item.href && pathname === item.href);
        const Icon = item.icon;
        const itemClassName = cx(
          "group relative flex min-h-10 w-full items-center rounded-lg text-left text-[13px] font-medium outline-none transition-colors duration-150",
          "gap-3 px-3",
          depth > 0 && "pl-4",
          isActive
            ? "bg-blue-50 text-blue-700"
            : "text-slate-600 hover:bg-slate-50 hover:text-slate-950 focus-visible:ring-2 focus-visible:ring-blue-500/30",
        );

        const content = (
          <>
            {isActive && (
              <span className="absolute inset-y-2 left-0 w-0.5 rounded-r-full bg-blue-600" />
            )}
            {Icon && (
              <Icon
                aria-hidden="true"
                className={cx(
                  "size-[18px] shrink-0 transition-colors",
                  isActive
                    ? "text-blue-600"
                    : "text-slate-400 group-hover:text-slate-700",
                )}
                strokeWidth={1.8}
              />
            )}
            <span className="min-w-0 flex-1 truncate">{item.label}</span>
            {hasChildren && (
              <ChevronDown
                aria-hidden="true"
                className={cx(
                  "size-4 text-slate-400 transition-transform duration-200",
                  isOpen && "rotate-180",
                )}
              />
            )}
          </>
        );

        return (
          <li key={item.label}>
            {item.href ? (
              <Link
                aria-current={isActive ? "page" : undefined}
                className={itemClassName}
                href={item.href}
                onClick={onNavigate}
              >
                {content}
              </Link>
            ) : (
              <button
                aria-expanded={hasChildren ? isOpen : undefined}
                className={itemClassName}
                onClick={() => hasChildren && toggleItem(item.label)}
                type="button"
              >
                {content}
              </button>
            )}

            {hasChildren && (
              <div
                className={cx(
                  "grid transition-[grid-template-rows] duration-200 ease-out",
                  isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                )}
              >
                <div className="overflow-hidden">
                  <div className="ml-[21px] border-l border-slate-200 py-1 pl-2">
                    <NavigationTree
                      depth={depth + 1}
                      items={item.children ?? []}
                      onNavigate={onNavigate}
                    />
                  </div>
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function SidebarNavigation({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Navegação principal" className="flex-1 overflow-y-auto px-3 py-4">
      <div className="space-y-6">
        {navigationSections.map((section) => (
          <section key={section.label}>
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
              {section.label}
            </p>
            <NavigationTree
              items={section.items}
              onNavigate={onNavigate}
            />
          </section>
        ))}
      </div>
    </nav>
  );
}

function UserMenu({
  compact = false,
  onNavigate,
}: {
  compact?: boolean;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const initials = user?.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <Dropdown>
      <Button
        aria-label="Abrir menu do usuário"
        className={cx(
          "h-auto min-w-0 justify-start rounded-xl border border-transparent bg-transparent p-2 text-slate-700 hover:border-slate-200 hover:bg-slate-50",
          compact ? "w-11 justify-center" : "w-full",
        )}
        variant="ghost"
      >
        <Avatar className="size-8 shrink-0 bg-blue-100 text-xs font-semibold text-blue-700">
          <Avatar.Fallback>{initials}</Avatar.Fallback>
        </Avatar>
        {!compact && (
          <>
            <span className="min-w-0 flex-1 text-left">
              <span className="block truncate text-xs font-semibold text-slate-800">
                {user?.name}
              </span>
              <span className="mt-0.5 block truncate text-[11px] font-normal text-slate-400">
                {user?.email}
              </span>
            </span>
            <ChevronRight aria-hidden="true" className="size-4 text-slate-400" />
          </>
        )}
      </Button>
      <Dropdown.Popover className="min-w-56" placement="top start">
        <Dropdown.Menu aria-label="Opções da conta">
          <Dropdown.Item
            id="profile"
            onAction={() => {
              router.push("/profile");
              onNavigate?.();
            }}
            textValue="Meu perfil"
          >
            <UserRound aria-hidden="true" className="size-4" />
            <Label>Meu perfil</Label>
          </Dropdown.Item>
          <Dropdown.Item id="settings" textValue="Configurações">
            <Settings aria-hidden="true" className="size-4" />
            <Label>Configurações</Label>
          </Dropdown.Item>
          <Dropdown.Item id="logout" onAction={signOut} textValue="Sair">
            <LogOut aria-hidden="true" className="size-4" />
            <Label>Sair</Label>
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}

function MobileNavigation() {
  return (
    <Drawer>
      <Button
        aria-label="Abrir menu"
        className="text-slate-600 lg:hidden"
        isIconOnly
        size="sm"
        variant="ghost"
      >
        <Menu aria-hidden="true" className="size-5" />
      </Button>
      <Drawer.Backdrop>
        <Drawer.Content className="w-[min(88vw,300px)] bg-white" placement="left">
          <Drawer.Dialog aria-label="Menu principal">
            {({ close }) => (
              <>
                <div className="flex h-[72px] items-center justify-between border-b border-slate-100 px-5">
                  <Brand />
                  <Button
                    aria-label="Fechar menu"
                    isIconOnly
                    onPress={close}
                    size="sm"
                    variant="ghost"
                  >
                    <X aria-hidden="true" className="size-5" />
                  </Button>
                </div>
                <SidebarNavigation onNavigate={close} />
                <div className="border-t border-slate-100 p-3">
                  <UserMenu onNavigate={close} />
                </div>
              </>
            )}
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </Drawer>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen grid-cols-1 bg-[#f7f9fc] lg:grid-cols-[264px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-slate-200/80 bg-white lg:flex">
        <div className="flex h-[72px] items-center border-b border-slate-100 px-5">
          <Brand />
        </div>

        <SidebarNavigation />
        <div className="border-t border-slate-100 p-3">
          <UserMenu />
        </div>
      </aside>

      <div className="min-w-0 ">
        <header className="sticky top-0 z-20 flex h-[72px] items-center gap-3 border-b border-slate-200/80 bg-white px-4 sm:px-6 lg:px-8">
          <MobileNavigation />
          <div className="lg:hidden">
            <Brand />
          </div>

          <div className="ml-auto flex items-center gap-1">
            <Button
              aria-label="Notificações"
              className="text-slate-500 hover:bg-slate-100 hover:text-blue-600 border rounded-md border-gray-300 shadow"
              isIconOnly
              size="sm"
              variant="ghost"
            >
              <Bell aria-hidden="true" className="size-[18px]" />
            </Button>
            <div className="hidden sm:block lg:hidden">
              <UserMenu compact />
            </div>
          </div>
        </header>

        <main className="min-h-[calc(100vh-72px)] p-4 sm:p-6 lg:p-8">
          <div className="mx-auto w-full max-w-[1440px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
