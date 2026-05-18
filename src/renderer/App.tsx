import { useCallback, useEffect, useMemo, useState } from 'react'
import { endOfDay, startOfDay, subDays } from 'date-fns'
import type { ItemWithState, Space, TakrorExport } from '@shared/types'
import { ErrorBoundary } from '@renderer/components/ErrorBoundary'
import { Sidebar } from '@renderer/components/Sidebar'
import { FloatingActionButton } from '@renderer/components/FloatingActionButton'
import { ReviewPanel } from '@renderer/components/ReviewPanel'
import { ItemModal } from '@renderer/components/ItemModal'
import { SpaceModal } from '@renderer/components/SpaceModal'
import { SearchPalette } from '@renderer/components/SearchPalette'
import { ImportResolveModal } from '@renderer/components/ImportResolveModal'
import { Toast, type ToastMessage } from '@renderer/components/Toast'
import { ConfirmModal } from '@renderer/components/ConfirmModal'
import { TodayPage } from '@renderer/pages/TodayPage'
import { MasteredPage } from '@renderer/pages/MasteredPage'
import { StatsPage } from '@renderer/pages/StatsPage'
import { SettingsPage } from '@renderer/pages/SettingsPage'
import { OnboardingPage } from '@renderer/pages/OnboardingPage'
import { useItemsStore } from '@renderer/store/itemsStore'
import { useSpacesStore } from '@renderer/store/spacesStore'
import { useSettingsStore } from '@renderer/store/settingsStore'
import { useStatsStore } from '@renderer/store/statsStore'
import { useKeyboardShortcuts } from '@renderer/hooks/useKeyboardShortcuts'
import { useTheme } from '@renderer/hooks/useTheme'
import { unwrapIpc } from '@renderer/utils/ipc'

type Page = 'today' | 'mastered' | 'stats' | 'settings'

function App() {
  const [page, setPage] = useState<Page>('today')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [reviewItem, setReviewItem] = useState<ItemWithState | null>(null)
  const [itemModalOpen, setItemModalOpen] = useState(false)
  const [spaceModalOpen, setSpaceModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<ItemWithState | null>(null)
  const [editingSpace, setEditingSpace] = useState<Space | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [importModalOpen, setImportModalOpen] = useState(false)
  const [pendingImport, setPendingImport] = useState<TakrorExport | null>(null)
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false)
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const { settings, appInfo, load: loadSettings, update: updateSettings } = useSettingsStore()
  const {
    spaces,
    activeSpaceId,
    load: loadSpaces,
    setActiveSpaceId,
    create: createSpace,
    update: updateSpace,
  } = useSpacesStore()
  const {
    items,
    load: loadItems,
    create: createItem,
    update: updateItem,
    review: reviewItemStore,
    markMastered,
    restore,
    resetAll,
  } = useItemsStore()
  const { dailyStats, reviewLogs, load: loadStats } = useStatsStore()

  const refreshStats = useCallback(async () => {
    const end = endOfDay(new Date()).getTime()
    const start = startOfDay(subDays(new Date(), 365)).getTime()
    await loadStats({ start, end })
  }, [loadStats])

  const pushToast = useCallback((message: string, variant: ToastMessage['variant']) => {
    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`
    setToasts((prev) => [...prev, { id, message, variant }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id))
    }, 4000)
  }, [])

  useEffect(() => {
    loadSettings()
    loadSpaces()
  }, [loadSettings, loadSpaces])

  useEffect(() => {
    loadItems()
    refreshStats()
  }, [loadItems, refreshStats])

  useEffect(() => {
    if (settings?.defaultSpaceId && activeSpaceId === null) {
      const exists = spaces.some((space) => space.id === settings.defaultSpaceId)
      if (exists) {
        setActiveSpaceId(settings.defaultSpaceId)
      }
    }
  }, [settings, spaces, setActiveSpaceId, activeSpaceId])

  useTheme(settings?.theme ?? 'system')

  useKeyboardShortcuts({
    onNewItem: () => setItemModalOpen(true),
    onSearch: () => setSearchOpen(true),
    onSettings: () => setPage('settings'),
    onEscape: () => {
      setSearchOpen(false)
      setItemModalOpen(false)
      setSpaceModalOpen(false)
      setReviewItem(null)
      setImportModalOpen(false)
      setResetConfirmOpen(false)
    },
    onSwitchSpace: (id) => setActiveSpaceId(id),
    spaces,
  })


  const activeItems = useMemo(() => {
    if (!activeSpaceId) {
      return items
    }
    return items.filter((item) => item.spaceId === activeSpaceId)
  }, [activeSpaceId, items])

  const masteredItems = useMemo(() => {
    return items.filter((item) => {
      if (item.status !== 'mastered') {
        return false
      }
      if (activeSpaceId) {
        return item.spaceId === activeSpaceId
      }
      return true
    })
  }, [items, activeSpaceId])

  const handleReview = async (rating: 1 | 2 | 3 | 4) => {
    if (!reviewItem || !settings) {
      return
    }
    await reviewItemStore(reviewItem, rating, settings.requestedRetention)
    setReviewItem(null)
    await refreshStats()
  }

  const handleExport = async (spaceId: number) => {
    try {
      await unwrapIpc(window.takror.exportSpace(spaceId))
      pushToast('Space muvaffaqiyatli eksport qilindi', 'success')
    } catch (error) {
      pushToast((error as Error).message, 'error')
    }
  }

  const applyImport = useCallback(async (data: TakrorExport, mode: 'merge' | 'rename', newName?: string) => {
    try {
      const result = await unwrapIpc(window.takror.applyImport({ data, mode, newName }))
      pushToast(`${result.imported} ta mavzu import qilindi`, 'success')
      setPendingImport(null)
      await loadSpaces()
      await loadItems()
      await refreshStats()
    } catch (error) {
      pushToast((error as Error).message, 'error')
    }
  }, [loadItems, loadSpaces, pushToast, refreshStats])

  const resolveImport = useCallback(async (data: TakrorExport) => {
    const conflict = spaces.find((space) => space.name === data.space.name)
    if (conflict) {
      setPendingImport(data)
      setImportModalOpen(true)
      return
    }
    await applyImport(data, 'merge')
  }, [applyImport, spaces])

  const handleImport = useCallback(async () => {
    try {
      const result = await unwrapIpc(window.takror.pickImportFile())
      await resolveImport(result.data)
    } catch (error) {
      pushToast((error as Error).message, 'error')
    }
  }, [pushToast, resolveImport])

  const handleImportFromPath = useCallback(async (filePath: string) => {
    try {
      const result = await unwrapIpc(window.takror.importFromPath(filePath))
      await resolveImport(result.data)
    } catch (error) {
      pushToast((error as Error).message, 'error')
    }
  }, [pushToast, resolveImport])

  useEffect(() => {
    const handleDragOver = (event: DragEvent) => {
      event.preventDefault()
    }
    const handleDrop = (event: DragEvent) => {
      event.preventDefault()
      const file = event.dataTransfer?.files?.[0]
      const filePath = (file as { path?: string })?.path
      if (filePath) {
        handleImportFromPath(filePath)
      }
    }
    window.addEventListener('dragover', handleDragOver)
    window.addEventListener('drop', handleDrop)
    return () => {
      window.removeEventListener('dragover', handleDragOver)
      window.removeEventListener('drop', handleDrop)
    }
  }, [handleImportFromPath])

  const handleReset = async () => {
    await resetAll()
    await loadItems()
    await refreshStats()
    pushToast("Ma'lumotlar o'chirildi", 'success')
    setResetConfirmOpen(false)
  }

  if (!settings) {
    return <div className="p-6 text-sm text-text-muted">Yuklanmoqda...</div>
  }

  if (!settings.onboardingComplete) {
    return (
      <OnboardingPage
        onComplete={() => updateSettings({ onboardingComplete: true })}
        onCreateSpace={async (input) => {
          const created = await createSpace(input)
          await loadSpaces()
          await loadItems()
          setActiveSpaceId(created.id)
          return { id: created.id }
        }}
        onCreateItem={async (input) => {
          await createItem(input)
          await loadItems()
        }}
      />
    )
  }

  return (
    <ErrorBoundary>
      <div className="flex h-screen bg-bg-primary text-text-primary">
        <Sidebar
          spaces={spaces}
          activeSpaceId={activeSpaceId}
          activePage={page}
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed((value) => !value)}
          onSelectSpace={setActiveSpaceId}
          onNewSpace={() => {
            setEditingSpace(null)
            setSpaceModalOpen(true)
          }}
          onNavigate={setPage}
        />

        <div className="flex flex-1 flex-col">
          <main className="flex-1 overflow-y-auto p-6">
            {page === 'today' && (
              <TodayPage
                items={activeItems}
                spaces={spaces}
                settings={settings}
                activeSpaceId={activeSpaceId}
                onSelectSpace={setActiveSpaceId}
                onOpenSettings={() => setPage('settings')}
                onReview={(item) => setReviewItem(item)}
                onEdit={(item) => {
                  setEditingItem(item)
                  setItemModalOpen(true)
                }}
                onMaster={(item) => markMastered(item.id)}
              />
            )}
            {page === 'mastered' && (
              <MasteredPage items={masteredItems} spaces={spaces} onRestore={restore} />
            )}
            {page === 'stats' && (
              <StatsPage
                dailyStats={dailyStats}
                reviewLogs={reviewLogs}
                items={items}
                spaces={spaces}
                settings={settings}
              />
            )}
            {page === 'settings' && (
              <SettingsPage
                settings={settings}
                appInfo={appInfo}
                spaces={spaces}
                onUpdate={updateSettings}
                onEditSpace={(space) => {
                  setEditingSpace(space)
                  setSpaceModalOpen(true)
                }}
                onExport={handleExport}
                onImport={handleImport}
                onOpenDbFolder={async () => {
                  try {
                    await unwrapIpc(window.takror.openDatabaseFolder())
                  } catch (error) {
                    pushToast((error as Error).message, 'error')
                  }
                }}
                onReset={() => setResetConfirmOpen(true)}
              />
            )}
          </main>
        </div>

        <FloatingActionButton
          onClick={() => {
            setEditingItem(null)
            setItemModalOpen(true)
          }}
        />

        <ReviewPanel
          item={reviewItem}
          open={Boolean(reviewItem)}
          onClose={() => setReviewItem(null)}
          onRate={handleReview}
        />

        <ItemModal
          open={itemModalOpen}
          onClose={() => {
            setItemModalOpen(false)
            setEditingItem(null)
          }}
          spaces={spaces}
          editing={editingItem}
          onCreate={async (input) => {
            await createItem(input)
            await loadItems()
          }}
          onUpdate={async (input) => {
            await updateItem(input)
            await loadItems()
          }}
        />

        <SpaceModal
          open={spaceModalOpen}
          onClose={() => {
            setSpaceModalOpen(false)
            setEditingSpace(null)
          }}
          editing={editingSpace}
          onSave={async (payload) => {
            if (editingSpace) {
              await updateSpace({
                id: editingSpace.id,
                sortOrder: editingSpace.sortOrder,
                ...payload,
              })
            } else {
              const created = await createSpace(payload)
              setActiveSpaceId(created.id)
            }
            await loadSpaces()
          }}
        />

        <SearchPalette
          open={searchOpen}
          items={items}
          spaces={spaces}
          onClose={() => setSearchOpen(false)}
          onSelect={(item) => {
            setEditingItem(item)
            setItemModalOpen(true)
          }}
        />

        <ImportResolveModal
          open={importModalOpen}
          spaceName={pendingImport?.space.name ?? ''}
          onCancel={() => {
            setImportModalOpen(false)
            setPendingImport(null)
          }}
          onMerge={() => {
            if (pendingImport) {
              applyImport(pendingImport, 'merge')
              setImportModalOpen(false)
            }
          }}
          onRename={(newName) => {
            if (pendingImport) {
              applyImport(pendingImport, 'rename', newName)
              setImportModalOpen(false)
            }
          }}
        />

        <ConfirmModal
          open={resetConfirmOpen}
          title="Tasdiqlash"
          description="Barcha ma'lumotlar o'chiriladi. Davom etamizmi?"
          confirmLabel="O'chirish"
          onCancel={() => setResetConfirmOpen(false)}
          onConfirm={handleReset}
        />

        <Toast
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((toast) => toast.id !== id))}
        />
      </div>
    </ErrorBoundary>
  )
}

export default App
