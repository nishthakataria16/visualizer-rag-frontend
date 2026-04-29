'use client'

import { useState } from 'react'
import { Dialog, DialogBackdrop, DialogPanel, TransitionChild } from '@headlessui/react'
import {
  Bars3Icon,
  ChatBubbleLeftRightIcon,
  ShareIcon,
  QuestionMarkCircleIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline'

const navigation = [
  { name: 'Chat', href: '#', icon: ChatBubbleLeftRightIcon, current: true, id: 'chat' },
]

function classNames(...classes: (string | undefined | false)[]): string {
  return classes.filter(Boolean).join(' ')
}

interface DashboardLayoutProps {
  children: React.ReactNode
  sidePanel?: React.ReactNode
  activeTab: string
  onTabChange: (tab: string) => void
  isSidePanelCollapsed?: boolean
}

export default function DashboardLayout({
  children,
  sidePanel,
  activeTab,
  onTabChange,
  isSidePanelCollapsed = false
}: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const updatedNavigation = navigation.map(item => ({
    ...item,
    current: item.id === activeTab
  }))

  return (
    <>
      <div className="min-h-screen bg-gray-50">
        <Dialog open={sidebarOpen} onClose={setSidebarOpen} className="relative z-50 lg:hidden">
          <DialogBackdrop
            transition
            className="fixed inset-0 bg-gray-900/80 transition-opacity duration-300 ease-linear data-closed:opacity-0"
          />

          <div className="fixed inset-0 flex">
            <DialogPanel
              transition
              className="relative mr-16 flex w-full max-w-xs flex-1 transform transition duration-300 ease-in-out data-closed:-translate-x-full"
            >
              <TransitionChild>
                <div className="absolute top-0 left-full flex w-16 justify-center pt-5 duration-300 ease-in-out data-closed:opacity-0">
                  <button type="button" onClick={() => setSidebarOpen(false)} className="-m-2.5 p-2.5">
                    <span className="sr-only">Close sidebar</span>
                    <XMarkIcon aria-hidden="true" className="size-6 text-sidebar-foreground" />
                  </button>
                </div>
              </TransitionChild>

              <div className="flex grow flex-col gap-y-5 overflow-y-auto bg-sidebar px-6 pb-2 ring-1 ring-sidebar-border/20">
                <div className="flex h-16 shrink-0 items-center">
                  <div className="flex items-center space-x-2">
                    <ShareIcon className="h-8 w-8 text-primary" />
                    <span className="text-sidebar-foreground font-semibold text-lg">VisualizerAI</span>
                  </div>
                </div>
                <nav className="flex flex-1 flex-col">
                  <ul role="list" className="-mx-2 flex-1 space-y-1">
                    {updatedNavigation.map((item) => (
                      <li key={item.name}>
                        <button
                          onClick={() => onTabChange(item.id)}
                          className={classNames(
                            item.current
                              ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-sm'
                              : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground',
                            'group flex gap-x-3 rounded-lg p-2.5 text-sm font-medium w-full text-left transition-all duration-200',
                          )}
                        >
                          <item.icon aria-hidden="true" className="size-6 shrink-0" />
                          {item.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                </nav>
              </div>
            </DialogPanel>
          </div>
        </Dialog>

        {/* Static sidebar for desktop */}
        <div className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-50 lg:block lg:w-20 lg:overflow-y-auto lg:bg-sidebar lg:pb-4">
          <div className="flex h-16 shrink-0 items-center justify-center">
            <ShareIcon className="h-8 w-8 text-primary" />
          </div>
          <nav className="mt-8">
            <ul role="list" className="flex flex-col items-center space-y-1">
              {updatedNavigation.map((item) => (
                <li key={item.name}>
                  <button
                    onClick={() => onTabChange(item.id)}
                    className={classNames(
                      item.current ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-sm' : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground',
                      'group flex gap-x-3 rounded-lg p-3 text-sm font-medium transition-all duration-200',
                    )}
                    title={item.name}
                  >
                    <item.icon aria-hidden="true" className="size-6 shrink-0" />
                    <span className="sr-only">{item.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="sticky top-0 z-40 flex items-center gap-x-6 bg-card border-b border-border px-4 py-4 shadow-sm sm:px-6 lg:hidden">
          <button type="button" onClick={() => setSidebarOpen(true)} className="-m-2.5 p-2.5 text-foreground lg:hidden">
            <span className="sr-only">Open sidebar</span>
            <Bars3Icon aria-hidden="true" className="size-6" />
          </button>
          <div className="flex-1 text-sm/6 font-semibold text-foreground">
            {updatedNavigation.find(item => item.current)?.name || 'Dashboard'}
          </div>
          <QuestionMarkCircleIcon className="size-6 text-muted-foreground" />
        </div>

        <main className="lg:pl-20 h-screen">
          <div className={`${sidePanel && !isSidePanelCollapsed ? 'xl:pl-96' : 'xl:pl-0'} h-full transition-all duration-300`}>
            <div className="h-full overflow-hidden">
              {children}
            </div>
          </div>
        </main>

        {sidePanel && (
          <aside className={`fixed inset-y-0 left-20 hidden xl:block transition-all duration-300 ${
            isSidePanelCollapsed
              ? 'w-0 overflow-hidden'
              : 'w-96 overflow-y-auto border-r border-border bg-card px-4 py-6 sm:px-6 lg:px-8'
          }`}>
            {!isSidePanelCollapsed && sidePanel}
          </aside>
        )}
      </div>
    </>
  )
}