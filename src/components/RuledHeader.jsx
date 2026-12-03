// A section header in the broadcast voice (iOS RuledHeader).
export default function RuledHeader({ children, as: Tag = 'h2', className = '' }) {
  return <Tag className={`ruled-header ${className}`}>{children}</Tag>
}
