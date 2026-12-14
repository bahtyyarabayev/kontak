import { useCallback, useEffect, useState } from 'react'

const STORAGE_KEY = 'kontak_dark_mode'

function applyThemeClass(enabled: boolean) {
  document.documentElement.classList.toggle('dark', enabled)
}

export function useDarkMode() {
  const [enabled, setEnabled] = useState(() => localStorage.getItem(STORAGE_KEY) === '1')

  useEffect(() => {
    applyThemeClass(enabled)
  }, [enabled])

  const setDarkMode = useCallback((value: boolean) => {
    localStorage.setItem(STORAGE_KEY, value ? '1' : '0')
    setEnabled(value)
  }, [])

  return { darkMode: enabled, setDarkMode }
}
