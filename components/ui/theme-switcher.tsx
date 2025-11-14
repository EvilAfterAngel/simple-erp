"use client"

import * as React from "react"
import { Check, Palette } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { THEME_COLORS, useThemeColor } from "../app-theme-provider"


export function ThemeSwitcher() {
  const { themeColor, setThemeColor } = useThemeColor()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon">
          <Palette className="h-[1.2rem] w-[1.2rem]" />
          <span className="sr-only">Switch color theme</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {THEME_COLORS.map((theme) => (
          <DropdownMenuItem key={theme.name} onClick={() => setThemeColor(theme.class)}>
            <div className={cn("flex w-full items-center gap-2", theme.class)}>
               <span
                className="flex h-5 w-5 items-center justify-center rounded-full"
                style={{ backgroundColor: `oklch(var(--primary))` }}
              />
              <span>{theme.name}</span>
            </div>
            {themeColor === theme.class && <Check className="ml-auto h-4 w-4" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}