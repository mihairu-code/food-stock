import { Plus } from 'lucide-react'

interface AddRowProps {
  label: string
  onClick: () => void
  coach?: string
}

export function AddRow({ label, onClick, coach }: AddRowProps) {
  return (
    <button className="add-row" type="button" data-coach={coach} onClick={onClick}>
      <Plus size={16} /> {label}
    </button>
  )
}
