import { Suspense } from 'react'
import Messenger from '@/components/Messenger'

export default function ChatPage() {
  return (
    <Suspense>
      <Messenger />
    </Suspense>
  )
}
