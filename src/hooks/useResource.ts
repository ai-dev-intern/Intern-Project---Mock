import { useCallback, useEffect, useRef, useState } from 'react'

export function useResource<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const { current: request } = useRef({ sequence: 0 })
  const refresh = useCallback(async () => {
    const current = ++request.sequence
    setLoading(true)
    setError('')
    try {
      const result = await load()
      if (current === request.sequence) setData(result)
    } catch (error) {
      if (current === request.sequence)
        setError(error instanceof Error ? error.message : 'Something went wrong.')
    } finally {
      if (current === request.sequence) setLoading(false)
    }
  }, [load, request])
  useEffect(() => {
    void refresh()
    return () => {
      request.sequence++
    }
  }, [refresh, request])
  return { data, loading, error, refresh }
}
