'use client'

import { useEffect, useRef } from 'react'

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
  maxWidth?: string
}

export function Modal({ isOpen, onClose, title, children, maxWidth = '500px' }: ModalProps) {
  const modalRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (isOpen) {
      document.addEventListener('keydown', handleEsc)
      document.body.style.overflow = 'hidden'
      // Trap focus
      setTimeout(() => {
        const firstFocusable = modalRef.current?.querySelector(
          'button, input, select, textarea, [tabindex]:not([tabindex="-1"])'
        ) as HTMLElement
        firstFocusable?.focus()
      }, 100)
    }
    return () => {
      document.removeEventListener('keydown', handleEsc)
      document.body.style.overflow = ''
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center modal-backdrop"
      style={{ background: 'rgba(0,0,0,0.85)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        ref={modalRef}
        className="modal-content w-full md:w-auto md:rounded-xl overflow-y-auto"
        style={{
          background: '#1a1a1a',
          border: '2px solid #e6d54f',
          padding: '1.5rem',
          maxWidth: maxWidth,
          maxHeight: '90vh',
          // Mobile: full screen
          height: 'auto',
        }}
        // Override for mobile
        role="document"
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h3
            id="modal-title"
            className="text-xl font-bold text-[#e6d54f]"
          >
            {title}
          </h3>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center border border-[#555] text-[#888] hover:border-red-500 hover:text-red-400 hover:bg-red-900/20 transition-all"
            aria-label="Close modal"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {children}
      </div>

      <style jsx>{`
        @media (max-width: 768px) {
          div[role="document"] {
            position: fixed !important;
            bottom: 0 !important;
            left: 0 !important;
            right: 0 !important;
            border-radius: 1rem 1rem 0 0 !important;
            max-height: 95vh !important;
            max-width: 100% !important;
          }
        }
      `}</style>
    </div>
  )
}
