/** Logotype COUCOU BORDEL (typo large et massive + script « the boat »). */
export function Logo({ size = 'xl', script = 'the boat', split = false }: { size?: 'xl' | 'md' | 'sm'; script?: string; split?: boolean }) {
  const word = 'CoucouBordel'
  return (
    <div className={`logo logo-${size}`} aria-label="COUCOU BORDEL">
      <span className="logo-word" aria-hidden>
        {split
          ? word.split('').map((ch, i) => (
              <span key={i} className="logo-ch">
                {ch}
              </span>
            ))
          : word}
      </span>
      {script && (
        <span className="logo-script" aria-hidden>
          {script}
        </span>
      )}
    </div>
  )
}
