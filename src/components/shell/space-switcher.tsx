"use client";

import { useTransition } from "react";
import { Check, ChevronsUpDown, Lock, LogIn, Users } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { openSpace, switchUser } from "@/app/login/actions";

export function SpaceSwitcher({
  userName,
  central,
  others,
}: {
  userName: string;
  central: boolean;
  others: { id: string; name: string }[];
}) {
  const [pending, startTransition] = useTransition();
  const Icon = central ? Users : Lock;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            disabled={pending}
            aria-label="Trocar de espaço"
            className="flex w-full items-center gap-2 rounded-md border border-sidebar-border bg-sidebar-accent/40 px-2.5 py-2 text-left text-sm outline-none ring-ring/50 hover:bg-sidebar-accent focus-visible:ring-2 disabled:opacity-60"
          />
        }
      >
        <Icon className="size-4 shrink-0" />
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="truncate font-medium">{central ? "Central" : userName}</span>
          <span className="text-[11px] text-sidebar-foreground/60">
            {central ? "Compartilhado" : "Espaço privado"}
          </span>
        </span>
        <ChevronsUpDown className="size-3.5 shrink-0 opacity-60" />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Espaço</DropdownMenuLabel>
          <DropdownMenuItem onClick={() => startTransition(() => openSpace("private"))}>
            <Lock className="size-4" />
            {userName}
            {central ? null : <Check className="ml-auto size-4" />}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => startTransition(() => openSpace("central"))}>
            <Users className="size-4" />
            Central
            {central ? <Check className="ml-auto size-4" /> : null}
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Trocar colaborador</DropdownMenuLabel>
          {others.map((other) => (
            <DropdownMenuItem
              key={other.id}
              onClick={() => startTransition(() => switchUser(other.id))}
            >
              <LogIn className="size-4" />
              Entrar como {other.name}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
