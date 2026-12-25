// ponytail: stock photo per id until companies can upload their own
export const photo = (id: string) => `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/photos/p${([...id].reduce((n, c) => n + c.charCodeAt(0), 0) % 8) + 1}.jpg`
