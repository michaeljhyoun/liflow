'use client'

import React, { useRef, useCallback } from 'react'

/**
 * IME-safe Input
 * 
 * 핵심 원칙: input은 완전 uncontrolled로 동작시키되,
 * 외부 value 변경(모달 열릴 때 초기값 세팅)은 key prop으로 처리.
 * 
 * 사용법:
 *   <IMESafeInput
 *     key={modalOpenCount}   ← 모달 열릴 때마다 새 숫자로 바꿔서 리셋
 *     defaultValue={form.task}
 *     onValueChange={v => setForm(p => ({...p, task: v}))}
 *   />
 * 
 * 또는 value + onValueChange 동시 사용도 지원 (내부에서 uncontrolled 처리)
 */

interface IMESafeInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  onValueChange: (value: string) => void
  value?: string
}

export function IMESafeInput({ onValueChange, value, defaultValue, className, ...props }: IMESafeInputProps) {
  const composingRef = useRef(false)

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (!composingRef.current) {
      onValueChange(e.target.value)
    }
  }, [onValueChange])

  const handleCompositionStart = useCallback(() => {
    composingRef.current = true
  }, [])

  const handleCompositionEnd = useCallback((e: React.CompositionEvent<HTMLInputElement>) => {
    composingRef.current = false
    onValueChange((e.target as HTMLInputElement).value)
  }, [onValueChange])

  // value가 있으면 defaultValue로 변환해서 uncontrolled로 동작
  // key prop으로 외부에서 리셋 제어
  return (
    <input
      {...props}
      className={className || 'input-field'}
      defaultValue={value !== undefined ? value : defaultValue}
      onChange={handleChange}
      onCompositionStart={handleCompositionStart}
      onCompositionEnd={handleCompositionEnd}
    />
  )
}

interface IMESafeTextareaProps extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> {
  onValueChange: (value: string) => void
  value?: string
}

export function IMESafeTextarea({ onValueChange, value, defaultValue, className, ...props }: IMESafeTextareaProps) {
  const composingRef = useRef(false)

  const handleChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (!composingRef.current) {
      onValueChange(e.target.value)
    }
  }, [onValueChange])

  const handleCompositionStart = useCallback(() => {
    composingRef.current = true
  }, [])

  const handleCompositionEnd = useCallback((e: React.CompositionEvent<HTMLTextAreaElement>) => {
    composingRef.current = false
    onValueChange((e.target as HTMLTextAreaElement).value)
  }, [onValueChange])

  return (
    <textarea
      {...props}
      className={className || 'input-field'}
      defaultValue={value !== undefined ? value : defaultValue}
      onChange={handleChange}
      onCompositionStart={handleCompositionStart}
      onCompositionEnd={handleCompositionEnd}
    />
  )
}
