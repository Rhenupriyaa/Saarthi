// Tabs — Saarthi UI primitive (T010)
// Simple controlled tab pattern using local state. No external dep.

import { cn } from 'cn'
import { createContext, useContext, useState } from 'react'

interface TabsContextValue {
  activeTab: string
  setActiveTab: (id: string) => void
}

const TabsContext = createContext<TabsContextValue | null>(null)

function useTabs() {
  const ctx = useContext(TabsContext)
  if (!ctx) throw new Error('useTabs must be used inside <Tabs>')
  return ctx
}

interface TabsProps {
  defaultTab: string
  children: React.ReactNode
  className?: string
}

function Tabs({ defaultTab, children, className }: TabsProps) {
  const [activeTab, setActiveTab] = useState(defaultTab)
  return (
    <TabsContext.Provider value={{ activeTab, setActiveTab }}>
      <div className={cn('flex flex-col', className)}>{children}</div>
    </TabsContext.Provider>
  )
}

function TabList({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      role="tablist"
      className={cn(
        'flex gap-1 border-b border-[var(--color-border)] mb-4',
        className,
      )}
      {...props}
    />
  )
}

interface TabTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  tabId: string
}

function TabTrigger({ tabId, className, children, ...props }: TabTriggerProps) {
  const { activeTab, setActiveTab } = useTabs()
  const isActive = activeTab === tabId
  return (
    <button
      type="button"
      role="tab"
      aria-selected={isActive}
      aria-controls={`tabpanel-${tabId}`}
      id={`tab-${tabId}`}
      onClick={() => setActiveTab(tabId)}
      className={cn(
        'px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] rounded-t-sm',
        isActive
          ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
          : 'border-transparent text-[var(--color-muted)] hover:text-[var(--color-text)]',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}

interface TabPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  tabId: string
}

function TabPanel({ tabId, className, ...props }: TabPanelProps) {
  const { activeTab } = useTabs()
  if (activeTab !== tabId) return null
  return (
    <div
      role="tabpanel"
      id={`tabpanel-${tabId}`}
      aria-labelledby={`tab-${tabId}`}
      className={cn('', className)}
      {...props}
    />
  )
}

export { Tabs, TabList, TabTrigger, TabPanel }
