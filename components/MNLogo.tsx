type Size = 'sm' | 'lg'

export default function MNLogo({ size = 'sm' }: { size?: Size }) {
  const dim = size === 'lg' ? 56 : 38
  const r = size === 'lg' ? 13 : 9
  const fontSize = size === 'lg' ? 18 : 14
  const mX = size === 'lg' ? 3 : 2
  const nX = size === 'lg' ? 13 : 10
  const y = size === 'lg' ? 22 : 17

  return (
    <div
      className="flex items-center justify-center flex-shrink-0"
      style={{ width: dim, height: dim, borderRadius: r, background: '#2563EB' }}
    >
      <svg width={dim * 0.65} height={dim * 0.65} viewBox="0 0 24 24" fill="none">
        <text
          x={mX} y={y}
          fontFamily="Inter, sans-serif"
          fontSize={fontSize}
          fontWeight="700"
          fill="rgba(255,255,255,0.4)"
        >M</text>
        <text
          x={nX} y={y}
          fontFamily="Inter, sans-serif"
          fontSize={fontSize}
          fontWeight="700"
          fill="#fff"
        >N</text>
      </svg>
    </div>
  )
}
