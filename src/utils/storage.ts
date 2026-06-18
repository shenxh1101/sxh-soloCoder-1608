const PREFIX = 'fams_'

export const setStorage = <T>(key: string, value: T): void => {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch (e) {
    console.error('Storage set error:', e)
  }
}

export const getStorage = <T>(key: string, defaultValue: T): T => {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (raw === null) return defaultValue
    return JSON.parse(raw) as T
  } catch (e) {
    console.error('Storage get error:', e)
    return defaultValue
  }
}

export const removeStorage = (key: string): void => {
  localStorage.removeItem(PREFIX + key)
}

export const clearAll = (): void => {
  Object.keys(localStorage)
    .filter(k => k.startsWith(PREFIX))
    .forEach(k => localStorage.removeItem(k))
}
