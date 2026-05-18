import { create } from 'zustand'
import type { Space } from '@shared/types'
import type { SpaceInput, SpaceUpdate } from '@shared/ipc'
import { unwrapIpc } from '@renderer/utils/ipc'

interface SpacesState {
  spaces: Space[]
  activeSpaceId: number | null
  load: () => Promise<void>
  setActiveSpaceId: (id: number | null) => void
  create: (input: SpaceInput) => Promise<Space>
  update: (input: SpaceUpdate) => Promise<Space>
  remove: (id: number) => Promise<void>
}

export const useSpacesStore = create<SpacesState>((set, get) => ({
  spaces: [],
  activeSpaceId: null,
  load: async () => {
    const spaces = await unwrapIpc(window.takror.getSpaces())
    set((state) => ({
      spaces,
      activeSpaceId: state.activeSpaceId ?? (spaces[0]?.id ?? null),
    }))
  },
  setActiveSpaceId: (id) => set({ activeSpaceId: id }),
  create: async (input) => {
    const space = await unwrapIpc(window.takror.createSpace(input))
    set((state) => ({ spaces: [...state.spaces, space] }))
    return space
  },
  update: async (input) => {
    const updated = await unwrapIpc(window.takror.updateSpace(input))
    set((state) => ({
      spaces: state.spaces.map((space) => (space.id === updated.id ? updated : space)),
    }))
    return updated
  },
  remove: async (id) => {
    await unwrapIpc(window.takror.deleteSpace(id))
    set((state) => ({
      spaces: state.spaces.filter((space) => space.id !== id),
      activeSpaceId: state.activeSpaceId === id ? null : state.activeSpaceId,
    }))
  },
}))
