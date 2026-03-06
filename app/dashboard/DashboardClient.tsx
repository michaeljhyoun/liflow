'use client'

import { useState } from 'react'
import { Header } from '@/components/dashboard/Header'
import { TabNavigation } from '@/components/dashboard/TabNavigation'
import { TodoTab } from '@/components/dashboard/TodoTab'
import { FinanceTab } from '@/components/dashboard/FinanceTab'
import { EducationTab } from '@/components/dashboard/EducationTab'
import { CalendarTab } from '@/components/dashboard/CalendarTab'
import { ToastContainer } from '@/components/ui/Toast'

export default function DashboardClient() {
  const [activeTab, setActiveTab] = useState('todo')

  const renderTab = () => {
    switch (activeTab) {
      case 'todo': return <TodoTab />
      case 'finance': return <FinanceTab />
      case 'education': return <EducationTab />
      case 'calendar': return <CalendarTab />
      default: return <TodoTab />
    }
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Scripture Banner */}
      <div
        className="fixed top-0 left-0 right-0 z-50 flex items-center justify-center"
        style={{ height: '32px', background: 'rgba(10,10,10,0.98)', borderBottom: '1px solid #1a1a1a' }}
      >
        <span className="scripture-banner text-[#fff9d4] text-[0.9rem] sm:text-[1.1rem]">
          The Lord is my shepherd.
          <span className="text-[0.6rem] italic ml-2 opacity-70 hidden sm:inline">Psalm 23:1</span>
        </span>
      </div>

      {/* Header */}
      <Header />

      {/* Tab Navigation */}
      <TabNavigation activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Main Content */}
      <main
        className="overflow-y-auto"
        style={{
          marginTop: '82px',
          marginRight: '0',
          paddingBottom: '80px',
          minHeight: 'calc(100vh - 82px)',
        }}
      >
        {/* Desktop: right margin for tab nav */}
        <style jsx>{`
          @media (min-width: 768px) {
            main {
              margin-right: 60px !important;
              padding-bottom: 2rem !important;
            }
          }
        `}</style>
        <div className="max-w-4xl mx-auto px-4 md:px-6 py-6">
          {renderTab()}
        </div>
      </main>

      {/* Toast Notifications */}
      <ToastContainer />
    </div>
  )
}
