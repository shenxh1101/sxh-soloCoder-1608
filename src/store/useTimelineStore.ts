import { create } from 'zustand'
import type { TimelineEvent } from '../types'
import { getStorage, setStorage } from '../utils/storage'
import { generateId } from '../utils/format'

interface TimelineState {
  events: TimelineEvent[]
  initData: () => void
  addEvent: (event: Omit<TimelineEvent, 'id'>) => void
  getEventsByAssetId: (assetId: string) => TimelineEvent[]
  getAllEvents: () => TimelineEvent[]
}

export const useTimelineStore = create<TimelineState>((set, get) => ({
  events: [],

  initData: () => {
    const stored = getStorage<TimelineEvent[]>('timeline_events', null)
    set({ events: stored || [] })
  },

  addEvent: (event) => {
    const newEvent: TimelineEvent = { ...event, id: 'tle_' + generateId() }
    const events = [...get().events, newEvent]
    set({ events })
    setStorage('timeline_events', events)
  },

  getEventsByAssetId: (assetId) => {
    return get()
      .events.filter(e => e.assetId === assetId)
      .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
  },

  getAllEvents: () => {
    return [...get().events].sort(
      (a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()
    )
  }
}))
