import { create } from 'zustand'
import type { ItemWithState, Rating } from '@shared/types'
import type { ItemInput, ItemUpdate } from '@shared/ipc'
import { unwrapIpc } from '@renderer/utils/ipc'
import { scheduleCard } from '@renderer/utils/fsrs'

interface ItemsState {
  items: ItemWithState[]
  completedIds: number[]
  load: (spaceId?: number | null) => Promise<void>
  create: (input: ItemInput) => Promise<ItemWithState>
  update: (input: ItemUpdate) => Promise<ItemWithState>
  remove: (id: number) => Promise<void>
  review: (item: ItemWithState, rating: Rating, requestedRetention: number) => Promise<void>
  markMastered: (id: number) => Promise<void>
  restore: (id: number) => Promise<void>
  defer: (itemIds: number[], newDueDate: number) => Promise<void>
  resetAll: () => Promise<void>
}

export const useItemsStore = create<ItemsState>((set, get) => ({
  items: [],
  completedIds: [],
  load: async (spaceId) => {
    const filter = spaceId ? { spaceId } : undefined
    const items = await unwrapIpc(window.takror.getItems(filter))
    set({ items, completedIds: [] })
  },
  create: async (input) => {
    const created = await unwrapIpc(window.takror.createItem(input))
    set((state) => ({ items: [created, ...state.items] }))
    return created
  },
  update: async (input) => {
    const updated = await unwrapIpc(window.takror.updateItem(input))
    set((state) => ({
      items: state.items.map((item) => (item.id === updated.id ? updated : item)),
    }))
    return updated
  },
  remove: async (id) => {
    await unwrapIpc(window.takror.deleteItem(id))
    set((state) => ({ items: state.items.filter((item) => item.id !== id) }))
  },
  review: async (item, rating, requestedRetention) => {
    const now = Date.now()
    const scheduled = scheduleCard({
      card: item.fsrs,
      rating,
      now,
      priority: item.priority,
      requestedRetention,
    })

    await unwrapIpc(
      window.takror.logReview({
        itemId: item.id,
        rating,
        scheduledDays: scheduled.scheduledDays,
        elapsedDays: scheduled.elapsedDays,
        state: scheduled.nextState,
      }),
    )

    set((state) => ({
      items: state.items.map((existing) =>
        existing.id === item.id
          ? { ...existing, fsrs: scheduled.nextState }
          : existing,
      ),
      completedIds: state.completedIds.includes(item.id)
        ? state.completedIds
        : [...state.completedIds, item.id],
    }))
  },
  markMastered: async (id) => {
    const updated = await unwrapIpc(window.takror.markItemMastered(id))
    set((state) => ({
      items: state.items.map((item) => (item.id === id ? updated : item)),
    }))
  },
  restore: async (id) => {
    const updated = await unwrapIpc(window.takror.restoreItem(id))
    set((state) => ({
      items: state.items.map((item) => (item.id === id ? updated : item)),
    }))
  },
  defer: async (itemIds, newDueDate) => {
    await unwrapIpc(window.takror.deferItems({ itemIds, newDueDate }))
    set((state) => ({
      items: state.items.map((item) =>
        itemIds.includes(item.id) ? { ...item, fsrs: { ...item.fsrs, dueDate: newDueDate } } : item,
      ),
    }))
  },
  resetAll: async () => {
    await unwrapIpc(window.takror.resetAllData())
    set({ items: [], completedIds: [] })
  },
}))
