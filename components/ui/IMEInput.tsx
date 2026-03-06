'use client'

import React, { useRef, useCallback, useEffect } from 'react'

// IME-safe Input: 한글/중문/일문 IME 입력 시 커서 이탈 문제 해결
// composition 중에는 controlled → uncontrolled 전환하여 커서 위치 유지
interface IMESafeInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  value: string
  onValueChange: (value: string) => void
}

export function IMESafeInput({ value, onValueChange, className, ...props }: IMESafeInputProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const composingRef = useRef(false)
  const prevValueRef = useRef(value)

  // 외부 value 변경 시에만 DOM 업데이트 (composition 중에는 건드리지 않음)
  useEffect(() => {
    if (!composingRef.current && inputRef.current && inputRef.current.value !== value) {
      inputRef.current.value = value
    }
    prevValueRef.current = value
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
    const newVal = (e.target as HTMLInputElement).value
    onValueChange(newVal)
  }, [onValueChange])

  return (
    <input
      {...props}
      ref={inputRef}
      className={className || 'input-field'}
      defaultValue={value}
      onChange={handleChange}
      onCompositionStart={handleCompositionStart}
      onCompositionEnd={handleCompositionEnd}
    />
  )
}

// IME-safe Textarea
interface IMESafeTextareaProps extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange' | 'value'> {
  value: string
  onValueChange: (value: string) => void
}

export function IMESafeTextarea({ value, onValueChange, className, ...props }: IMESafeTextareaProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const composingRef = useRef(false)

  useEffect(() => {
    if (!composingRef.current && textareaRef.current && textareaRef.current.value !== value) {
      textareaRef.current.value = value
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
    onValueChange((e.target as HTMLTextAreaElement).value)
  }, [onValueChange])

  return (
    <textarea
      {...props}
      ref={textareaRef}
      className={className || 'input-field'}
      defaultValue={value}
      onChange={handleChange}
      onCompositionStart={handleCompositionStart}
      onCompositionEnd={handleCompositionEnd}
    />
  )
}
