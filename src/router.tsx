import { useCallback, useEffect, useState } from 'react'

/** Minimal history router — enough for the few pages this slice has. */
export function useRoute() {
  const [path, setPath] = useState(() => window.location.pathname)
  /** which plan, which price list: data for the page, not part of the route */
  const [search, setSearch] = useState(() => window.location.search)

  useEffect(() => {
    const onPop = () => {
      setPath(window.location.pathname)
      setSearch(window.location.search)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  /**
   * `replace` is for a page that sends you somewhere else the moment it
   * opens: a report with no call behind it, say. Pushing would leave the
   * dead URL in the history, and Back would bounce off it forever.
   */
  const navigate = useCallback((to: string, options?: { replace?: boolean }) => {
    if (to === window.location.pathname + window.location.search) return
    if (options?.replace) window.history.replaceState({}, '', to)
    else window.history.pushState({}, '', to)
    // the path alone decides which page renders, so it is stored on its own
    setPath(window.location.pathname)
    setSearch(window.location.search)
    window.scrollTo({ top: 0 })
  }, [])

  const back = useCallback(() => {
    if (window.history.length > 1) window.history.back()
    else navigate('/')
  }, [navigate])

  return { path, search, navigate, back }
}
