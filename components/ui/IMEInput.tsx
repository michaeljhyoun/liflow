'use client'

import React, { useRef, useCallback, useEffect } from 'react'

/**
 * IME-safe Input — 완전 해결판
 *
 * 문제:
 *   - value prop + controlled 방식 → 한글 입력 중 React re-render로 커서 이탈
 *   - defaultValue만 쓰면 모달 재열기 시 이전 값 잔류
 *
 * 해결:
 *   - input을 uncontrolled (defaultValue) 로 동작
 *   - 외부 value 변경을 ref를 통해 직접 DOM에 반영 (key prop 없이도 동작)
 *   - IME composition 중에는 onValueChange 호출 억제
 *   - key prop을 쓰면 완전 remount → 가장 확실한 초기화
 */

interface IMESafeInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  onValueChange: (value: string) => void
  value?: string
}

export function IMESafeInput({ onValueChange, value, className, ...props }: IMESafeInputProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const composingRef = useRef(false)
  const prevValueRef = useRef(value)

  // value 외부 변경 시 DOM에 직접 반영 (composition 중 아닐 때만)
  useEffect(() => {
    if (inputRef.current && !composingRef.current && value !== prevValueRef.current) {
      const el = inputRef.current
      const cursor = el.selectionStart
      el.value = value ?? ''
      // 커서 위치 복원 (가능한 경우)
      try { el.setSelectionRange(cursor, cursor) } catch {}
      prevValueRef.current = value
    }
  }, [value])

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
    const v = (e.target as HTMLInputElement).value
    prevValueRef.current = v
    onValueChange(v)
  }, [onValueChange])

  return (
    <input
      ref={inputRef}
      {...props}
      className={className || 'input-field'}
      defaultValue={value}
      onChange={handleChange}
      onCompositionStart={handleCompositionStart}
      onCompositionEnd={handleCompositionEnd}
    />
  )
}

interface IMESafeTextareaProps extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange' | 'value'> {
  onValueChange: (value: string) => void
  value?: string
}

export function IMESafeTextarea({ onValueChange, value, className, ...props }: IMESafeTextareaProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const composingRef = useRef(false)
  const prevValueRef = useRef(value)

  // value 외부 변경 시 DOM에 직접 반영
  useEffect(() => {
    if (textareaRef.current && !composingRef.current && value !== prevValueRef.current) {
      textareaRef.current.value = value ?? ''
      prevValueRef.current = value
    }
  }, [value])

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
    const v = (e.target as HTMLTextAreaElement).value
    prevValueRef.current = v
    onValueChange(v)
  }, [onValueChange])

  return (
    <textarea
      ref={textareaRef}
      {...props}
      className={className || 'input-field'}
      defaultValue={value}
      onChange={handleChange}
      onCompositionStart={handleCompositionStart}
      onCompositionEnd={handleCompositionEnd}
    />
  )
}
