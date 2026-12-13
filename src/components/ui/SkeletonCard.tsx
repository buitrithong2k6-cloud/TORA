import { Card } from './Card.tsx'

export interface SkeletonCardProps {
  lines?: number
  minHeightClass?: string
  className?: string
}

export function SkeletonCard({
  lines = 3,
  minHeightClass = 'min-h-[120px]',
  className = '',
}: SkeletonCardProps) {
  const rowWidths = ['w-2/5', 'w-full', 'w-4/5', 'w-3/5']
  const rows = Array.from({ length: lines }, (_, index) => index)

  return (
    <Card
      aria-busy="true"
      aria-label="Đang tải dữ liệu"
      className={`${minHeightClass} flex flex-col justify-center gap-3 ${className}`}
    >
      {rows.map((idx) => (
        <div
          key={idx}
          className={`h-3.5 rounded-full bg-[var(--tora-bg-surface-muted)] animate-pulse ${rowWidths[idx % rowWidths.length]}`}
        />
      ))}
    </Card>
  )
}
