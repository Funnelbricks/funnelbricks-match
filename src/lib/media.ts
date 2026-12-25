// No imports: the node test loads this file directly.
export const MAX_MEDIA = 6
const TYPES = ['jpg', 'jpeg', 'png', 'webp', 'mp4', 'webm', 'mov']

export const extension = (name: string) => name.split(/[?#]/)[0].split('.').pop()!.toLowerCase()
export const isVideo = (src: string) => ['mp4', 'webm', 'mov'].includes(extension(src))

export function mediaProblem(file: { name: string; size: number }) {
  if (!TYPES.includes(extension(file.name))) return `${file.name}: kies een foto (JPG, PNG, WebP) of video (MP4, WebM, MOV).`
  if (file.size > (isVideo(file.name) ? 30 : 8) * 1024 * 1024) return `${file.name} is te groot: foto’s maximaal 8 MB, video’s 30 MB.`
  return ''
}
