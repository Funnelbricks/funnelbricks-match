// Stock photo per id, used when a company has not added its own media
export const photo = (id: string) => `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/photos/p${([...id].reduce((n, c) => n + c.charCodeAt(0), 0) % 8) + 1}.jpg`

/** The company's first photo or video, else the stock photo. */
export const cover = (v: { id: string; media?: string[] }) => v.media?.[0] ?? photo(v.id)
