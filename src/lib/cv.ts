import { createClient, DEMO } from '@/lib/supabase/client'

const TYPES = ['pdf', 'doc', 'docx']

export function cvProblem(file: File) {
  if (!TYPES.includes(file.name.split('.').pop()!.toLowerCase())) return 'Kies een PDF- of Word-bestand.'
  if (file.size > 5 * 1024 * 1024) return 'Het bestand mag maximaal 5 MB zijn.'
  return ''
}

// The chosen file waits here until there is an account to upload it to (it survives the OAuth redirect)
export function idb<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((ok, fail) => {
    const open = indexedDB.open('workstr', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('files')
    open.onerror = () => fail(open.error)
    open.onsuccess = () => {
      const request = run(open.result.transaction('files', mode).objectStore('files'))
      request.onsuccess = () => ok(request.result)
      request.onerror = () => fail(request.error)
    }
  })
}

export const keepCv = (file: File) => idb('readwrite', s => s.put(file, 'cv'))
export const keptCv = () => idb<File | undefined>('readonly', s => s.get('cv'))

/** Stores the file and returns what goes into candidates.cv_url. */
export async function uploadCv(userId: string, file: File) {
  if (DEMO) {
    await keepCv(file)
    return `local:${file.name}`
  }
  const path = `${userId}/cv.${file.name.split('.').pop()!.toLowerCase()}`
  const { error } = await createClient().storage.from('cvs').upload(path, file, { upsert: true, contentType: file.type })
  if (error) throw new Error(error.message)
  return path
}

export async function openCv(cvUrl: string) {
  // Open the tab inside the click, otherwise the browser blocks it after an await
  const tab = window.open('', '_blank')
  if (!tab) return
  tab.opener = null
  let url = /^https?:\/\//.test(cvUrl) ? cvUrl : ''
  if (!url && cvUrl.startsWith('local:')) {
    const file = await keptCv()
    if (file) url = URL.createObjectURL(file)
  } else if (!url && !DEMO) {
    url = (await createClient().storage.from('cvs').createSignedUrl(cvUrl, 60)).data?.signedUrl ?? ''
  }
  if (url) tab.location.href = url
  else tab.close()
}
