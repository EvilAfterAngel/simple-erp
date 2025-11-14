"use client"

import * as React from "react"
import { ThemeProvider as NextThemesProvider } from "next-themes"
import type { ThemeProviderProps } from "next-themes"

export const THEME_COLORS = [
  { name: "Default", class: "theme-default" },
  { name: "Blue", class: "theme-blue" },
  { name: "Green", class: "theme-green" },
  { name: "Orange", class: "theme-orange" },
  { name: "Red", class: "theme-red" },
  { name: "Rose", class: "theme-rose" },
  { name: "Violet", class: "theme-violet" },
  { name: "Yellow", class: "theme-yellow" },
]

interface ThemeColorContextType {
  themeColor: string
  setThemeColor: (theme: string) => void
}

const ThemeColorContext = React.createContext<ThemeColorContextType>({
  themeColor: THEME_COLORS[0].class,
  setThemeColor: () => {},
})

export const useThemeColor = () => React.useContext(ThemeColorContext)

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  const [themeColor, setThemeColorState] = React.useState(THEME_COLORS[0].class)

  React.useEffect(() => {
    const storedTheme = localStorage.getItem("ui-theme-color") || THEME_COLORS[0].class
    setThemeColorState(storedTheme)
  }, [])

  React.useEffect(() => {
    const body = window.document.body
    THEME_COLORS.forEach(({ class: className }) => {
      body.classList.remove(className)
    })
    if (themeColor !== 'theme-default') {
        body.classList.add(themeColor)
    }
    localStorage.setItem("ui-theme-color", themeColor)
  }, [themeColor])

  return (
    <ThemeColorContext.Provider value={{ themeColor, setThemeColor: setThemeColorState }}>
      <NextThemesProvider {...props}>{children}</NextThemesProvider>
    </ThemeColorContext.Provider>
  )
}