import { idb } from '@/lib/cv'
import { extension } from '@/lib/media'
import { createClient, DEMO } from '@/lib/supabase/client'

/** Stores the file and returns what goes into vacancies.media. */
export async function uploadMedia(companyId: string, file: File) {
  const name = `${crypto.randomUUID()}.${extension(file.name)}`
  if (DEMO) {
    // The demo has no server: the file stays in this browser
    await idb('readwrite', s => s.put(file, name))
    return `local:${name}`
  }
  const bucket = createClient().storage.from('media')
  const { error } = await bucket.upload(`${companyId}/${name}`, file, { contentType: file.type })
  if (error) throw new Error(error.message)
  return bucket.getPublicUrl(`${companyId}/${name}`).data.publicUrl
}

export async function removeMedia(src: string) {
  if (src.startsWith('local:')) return void (await idb('readwrite', s => s.delete(src.slice(6))))
  const path = src.split('/storage/v1/object/public/media/')[1]
  if (!DEMO && path) await createClient().storage.from('media').remove([path])
}

export const storedMedia = (src: string) => idb<Blob | undefined>('readonly', s => s.get(src.slice(6)))
