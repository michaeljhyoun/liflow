'use client'

interface TabNavigationProps {
  activeTab: string
  onTabChange: (tab: string) => void
}

const tabs = [
  {
    id: 'todo',
    label: 'Tasks',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
      </svg>
    ),
  },
  {
    id: 'finance',
    label: 'Finance',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    id: 'education',
    label: 'Education',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
      </svg>
    ),
  },
  {
    id: 'calendar',
    label: 'Calendar',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ),
  },
]

export function TabNavigation({ activeTab, onTabChange }: TabNavigationProps) {
  return (
    <>
      {/* Desktop: Right vertical tabs */}
      <nav
        className="hidden md:flex fixed right-0 top-0 bottom-0 flex-col items-center justify-center z-30 gap-2 py-4"
        style={{
          width: '60px',
          top: '82px',
          background: 'rgba(0,0,0,0.97)',
          borderLeft: '1px solid #1a1a1a',
        }}
        aria-label="Main navigation"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`w-11 h-11 flex items-center justify-center rounded-lg transition-all duration-300 group relative ${
              activeTab === tab.id
                ? 'bg-[#e6d54f] text-black'
                : 'text-[#888] hover:text-[#e6d54f] hover:-translate-x-1'
            }`}
            aria-label={tab.label}
            title={tab.label}
          >
            {tab.icon}
            {/* Tooltip */}
            <span className="absolute right-14 bg-[#1a1a1a] text-white text-xs px-2 py-1 rounded border border-[#333] whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
              {tab.label}
            </span>
          </button>
        ))}
      </nav>

      {/* Mobile: Bottom tabs */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 flex"
        style={{
          height: '60px',
          background: 'rgba(0,0,0,0.98)',
          borderTop: '2px solid #e6d54f',
        }}
        aria-label="Main navigation"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`flex-1 flex flex-col items-center justify-center gap-1 transition-all duration-300 ${
              activeTab === tab.id ? 'text-[#e6d54f]' : 'text-[#666]'
            }`}
            aria-label={tab.label}
          >
            {tab.icon}
            {activeTab === tab.id && (
              <span className="text-[0.65rem] font-semibold uppercase tracking-wide">
                {tab.label}
              </span>
            )}
          </button>
        ))}
      </nav>
    </>
  )
}
