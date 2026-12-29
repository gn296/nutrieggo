export default function MoveButtons({ rows, index, name, mover }) {
  const button = (by, label) => (
    <button type="button" className="text-link tap relative z-10" disabled={mover.busy} aria-label={`${label}: ${name}`} onClick={() => mover.move(rows, index, index + by)}>{label}</button>
  )
  return <span className="flex gap-4">{index > 0 && button(-1, 'Up')}{index < rows.length - 1 && button(1, 'Down')}</span>
}
