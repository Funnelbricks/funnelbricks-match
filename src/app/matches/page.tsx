import { Suspense } from 'react'
import Messenger from '@/components/Messenger'

export default function MatchesPage() {
  return (
    <Suspense>
      <Messenger />
    </Suspense>
  )
}
