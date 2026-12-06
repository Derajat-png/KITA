import { motion, useReducedMotion } from 'framer-motion'

/**
 * Stiker kucing menggemaskan memeluk hati merah dengan outline putih ala stiker vinyl kekinian.
 */
export function KittyHeartSticker({ className = '' }) {
  return (
    <svg
      viewBox="0 0 96 96"
      aria-hidden="true"
      className={`drop-shadow-[0_6px_12px_rgba(70,50,40,0.16)] ${className}`}
    >
      {/* Outline putih stiker */}
      <g stroke="#FFFFFF" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" fill="#FFFFFF">
        <path d="M24 38 L22 18 L39 29 Q48 26 57 29 L74 18 L72 38 Q78 46 77 57 Q75 76 48 77 Q21 76 19 57 Q18 46 24 38 Z" />
        <path d="M48 76 C36 67 31 61 31 54 C31 49 35 46 39 46 C43 46 46 48 48 51 C50 48 53 46 57 46 C61 46 65 49 65 54 C65 61 60 67 48 76 Z" />
      </g>
      {/* Kepala kucing krem hangat */}
      <path
        d="M24 38 L22 18 L39 29 Q48 26 57 29 L74 18 L72 38 Q78 46 77 57 Q75 76 48 77 Q21 76 19 57 Q18 46 24 38 Z"
        fill="#FFF3E4"
        stroke="#4A352D"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Telinga dalam pink */}
      <polygon points="27,34 26,23 35,30" fill="#F4A8B8" />
      <polygon points="69,34 70,23 61,30" fill="#F4A8B8" />
      {/* Mata imut & pipi merona */}
      <circle cx="37" cy="44" r="3" fill="#3B2922" />
      <circle cx="59" cy="44" r="3" fill="#3B2922" />
      <circle cx="36" cy="43" r="1" fill="#FFFFFF" />
      <circle cx="58" cy="43" r="1" fill="#FFFFFF" />
      <ellipse cx="30" cy="49" rx="4.2" ry="2.4" fill="#F6A5B5" opacity="0.75" />
      <ellipse cx="66" cy="49" rx="4.2" ry="2.4" fill="#F6A5B5" opacity="0.75" />
      {/* Hidung & mulut ":3" */}
      <polygon points="46,47 50,47 48,49.5" fill="#E87A90" />
      <path
        d="M44 51 Q46 53 48 50.5 Q50 53 52 51"
        fill="none"
        stroke="#4A352D"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Kumis */}
      <path d="M16 45 L24 46 M15 50 L24 50 M80 45 L72 46 M81 50 L72 50" stroke="#7A6258" strokeWidth="1.5" strokeLinecap="round" />
      {/* Hati merah yang dipeluk */}
      <path
        d="M48 76 C36 67 31 61 31 54 C31 49 35 46 39 46 C43 46 46 48 48 51 C50 48 53 46 57 46 C61 46 65 49 65 54 C65 61 60 67 48 76 Z"
        fill="#D63838"
        stroke="#FFFFFF"
        strokeWidth="2"
      />
      <path d="M36 52 Q38 49 41 50" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

/**
 * Stiker wajah kucing ceria (^ ◡ ^) dengan hati kecil melayang.
 */
export function HappyKittySticker({ className = '' }) {
  return (
    <svg
      viewBox="0 0 92 92"
      aria-hidden="true"
      className={`drop-shadow-[0_6px_12px_rgba(70,50,40,0.16)] ${className}`}
    >
      <g stroke="#FFFFFF" strokeWidth="9" strokeLinejoin="round" fill="#FFFFFF">
        <path d="M22 39 L20 20 L37 30 Q46 27 55 30 L72 20 L70 39 Q76 47 75 58 Q73 75 46 76 Q19 75 17 58 Q16 47 22 39 Z" />
        <path d="M69 24 C66 21 63 23 63 26 C63 29 69 33 69 33 C69 33 75 29 75 26 C75 23 72 21 69 24 Z" />
      </g>
      <path
        d="M22 39 L20 20 L37 30 Q46 27 55 30 L72 20 L70 39 Q76 47 75 58 Q73 75 46 76 Q19 75 17 58 Q16 47 22 39 Z"
        fill="#FFEAD7"
        stroke="#4A352D"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <polygon points="25,35 24,25 33,31" fill="#F4A8B8" />
      <polygon points="67,35 68,25 59,31" fill="#F4A8B8" />
      {/* Mata senang ^ ^ */}
      <path d="M31 48 Q35 42 39 48" fill="none" stroke="#3B2922" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M53 48 Q57 42 61 48" fill="none" stroke="#3B2922" strokeWidth="2.4" strokeLinecap="round" />
      <ellipse cx="29" cy="54" rx="4.5" ry="2.5" fill="#F59FB0" opacity="0.8" />
      <ellipse cx="63" cy="54" rx="4.5" ry="2.5" fill="#F59FB0" opacity="0.8" />
      <path
        d="M42 54 Q44 57 46 54 Q48 57 50 54"
        fill="none"
        stroke="#4A352D"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Hati mungil di pojok atas */}
      <path
        d="M69 22 C66 19 62 21 62 24.5 C62 28 69 32.5 69 32.5 C69 32.5 76 28 76 24.5 C76 21 72 19 69 22 Z"
        fill="#D63838"
      />
    </svg>
  )
}

/**
 * Stiker jejak kaki kucing pink menggemaskan.
 */
export function CatPawSticker({ className = '' }) {
  return (
    <svg
      viewBox="0 0 84 84"
      aria-hidden="true"
      className={`drop-shadow-[0_6px_12px_rgba(70,50,40,0.15)] ${className}`}
    >
      <g stroke="#FFFFFF" strokeWidth="8" fill="#FFFFFF" strokeLinejoin="round">
        <ellipse cx="42" cy="53" rx="18" ry="15" />
        <ellipse cx="22" cy="36" rx="6.5" ry="8.5" transform="rotate(-18 22 36)" />
        <ellipse cx="35" cy="25" rx="6.5" ry="9" transform="rotate(-6 35 25)" />
        <ellipse cx="50" cy="25" rx="6.5" ry="9" transform="rotate(6 50 25)" />
        <ellipse cx="62" cy="36" rx="6.5" ry="8.5" transform="rotate(18 62 36)" />
      </g>
      <ellipse cx="42" cy="53" rx="18" ry="15" fill="#FFF2E8" stroke="#5B4238" strokeWidth="2.2" />
      <ellipse cx="22" cy="36" rx="6.5" ry="8.5" transform="rotate(-18 22 36)" fill="#FFF2E8" stroke="#5B4238" strokeWidth="2.2" />
      <ellipse cx="35" cy="25" rx="6.5" ry="9" transform="rotate(-6 35 25)" fill="#FFF2E8" stroke="#5B4238" strokeWidth="2.2" />
      <ellipse cx="50" cy="25" rx="6.5" ry="9" transform="rotate(6 50 25)" fill="#FFF2E8" stroke="#5B4238" strokeWidth="2.2" />
      <ellipse cx="62" cy="36" rx="6.5" ry="8.5" transform="rotate(18 62 36)" fill="#FFF2E8" stroke="#5B4238" strokeWidth="2.2" />
      {/* Bantalan pink */}
      <path d="M42 61 C36 57 33 53 33 49 C33 46 36 44 39 44 C41 44 42 46 42 46 C42 46 43 44 45 44 C48 44 51 46 51 49 C51 53 48 57 42 61 Z" fill="#F29CB0" />
      <circle cx="22" cy="36" r="3" fill="#F29CB0" />
      <circle cx="35" cy="25" r="3.2" fill="#F29CB0" />
      <circle cx="50" cy="25" r="3.2" fill="#F29CB0" />
      <circle cx="62" cy="36" r="3" fill="#F29CB0" />
    </svg>
  )
}

/**
 * Stiker love mengkilap dengan kilau bintang kekinian.
 */
export function HeartSparkleSticker({ className = '' }) {
  return (
    <svg
      viewBox="0 0 88 88"
      aria-hidden="true"
      className={`drop-shadow-[0_6px_12px_rgba(155,45,32,0.2)] ${className}`}
    >
      <path
        d="M44 72 C24 58 15 47 15 34 C15 24 23 17 32 17 C38 17 42 20 44 24 C46 20 50 17 56 17 C65 17 73 24 73 34 C73 47 64 58 44 72 Z"
        fill="#FFFFFF"
        stroke="#FFFFFF"
        strokeWidth="10"
        strokeLinejoin="round"
      />
      <path
        d="M44 72 C24 58 15 47 15 34 C15 24 23 17 32 17 C38 17 42 20 44 24 C46 20 50 17 56 17 C65 17 73 24 73 34 C73 47 64 58 44 72 Z"
        fill="#D63838"
      />
      <path d="M24 30 Q27 23 34 24" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="2.8" strokeLinecap="round" />
      {/* Bintang kilau */}
      <path d="M68 15 L70 20 L75 22 L70 24 L68 29 L66 24 L61 22 L66 20 Z" fill="#F6C85F" stroke="#FFFFFF" strokeWidth="2" strokeLinejoin="round" />
      <path d="M18 60 L19.5 63.5 L23 65 L19.5 66.5 L18 70 L16.5 66.5 L13 65 L16.5 63.5 Z" fill="#F6C85F" stroke="#FFFFFF" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  )
}

/**
 * Stiker pita coquette manis warna dusty pink / marun.
 */
export function RibbonBowSticker({ className = '' }) {
  return (
    <svg
      viewBox="0 0 92 76"
      aria-hidden="true"
      className={`drop-shadow-[0_6px_12px_rgba(70,50,40,0.16)] ${className}`}
    >
      <g stroke="#FFFFFF" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" fill="#FFFFFF">
        <path d="M46 33 C34 17 16 14 14 27 C12 39 28 43 46 36 Z" />
        <path d="M46 33 C58 17 76 14 78 27 C80 39 64 43 46 36 Z" />
        <path d="M42 36 L26 62 L35 58 L41 64 L46 39" />
        <path d="M50 36 L66 62 L57 58 L51 64 L46 39" />
      </g>
      <path d="M42 36 L26 62 L35 58 L41 64 L46 39" fill="#E38CA0" stroke="#7E3546" strokeWidth="2" strokeLinejoin="round" />
      <path d="M50 36 L66 62 L57 58 L51 64 L46 39" fill="#E38CA0" stroke="#7E3546" strokeWidth="2" strokeLinejoin="round" />
      <path d="M46 33 C34 17 16 14 14 27 C12 39 28 43 46 36 Z" fill="#F1A7B8" stroke="#7E3546" strokeWidth="2" strokeLinejoin="round" />
      <path d="M46 33 C58 17 76 14 78 27 C80 39 64 43 46 36 Z" fill="#F1A7B8" stroke="#7E3546" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="46" cy="35" r="6" fill="#E38CA0" stroke="#7E3546" strokeWidth="2" />
    </svg>
  )
}

/**
 * Stiker bunga aster & bintang kecil ceria.
 */
export function DaisySparkleSticker({ className = '' }) {
  return (
    <svg
      viewBox="0 0 84 84"
      aria-hidden="true"
      className={`drop-shadow-[0_6px_12px_rgba(70,50,40,0.14)] ${className}`}
    >
      <g stroke="#FFFFFF" strokeWidth="8" fill="#FFFFFF" strokeLinejoin="round">
        <circle cx="42" cy="22" r="9" />
        <circle cx="59" cy="32" r="9" />
        <circle cx="59" cy="52" r="9" />
        <circle cx="42" cy="62" r="9" />
        <circle cx="25" cy="52" r="9" />
        <circle cx="25" cy="32" r="9" />
      </g>
      <circle cx="42" cy="22" r="9" fill="#FFFDF9" stroke="#D8A7B2" strokeWidth="1.8" />
      <circle cx="59" cy="32" r="9" fill="#FFFDF9" stroke="#D8A7B2" strokeWidth="1.8" />
      <circle cx="59" cy="52" r="9" fill="#FFFDF9" stroke="#D8A7B2" strokeWidth="1.8" />
      <circle cx="42" cy="62" r="9" fill="#FFFDF9" stroke="#D8A7B2" strokeWidth="1.8" />
      <circle cx="25" cy="52" r="9" fill="#FFFDF9" stroke="#D8A7B2" strokeWidth="1.8" />
      <circle cx="25" cy="32" r="9" fill="#FFFDF9" stroke="#D8A7B2" strokeWidth="1.8" />
      <circle cx="42" cy="42" r="10.5" fill="#F8CB64" stroke="#B88425" strokeWidth="1.6" />
      {/* Wajah tersenyum kecil */}
      <circle cx="38.5" cy="40.5" r="1.3" fill="#4A352D" />
      <circle cx="45.5" cy="40.5" r="1.3" fill="#4A352D" />
      <path d="M39.5 44.5 Q42 47 44.5 44.5" fill="none" stroke="#4A352D" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

/**
 * Stiker/ikon boneka beruang kecil dengan ekspresi sedih lembut (tanpa menangis)
 * yang sedang memegang hati merah.
 */
export function PlushieHeartDoll({ className = '' }) {
  return (
    <svg
      viewBox="0 0 110 118"
      aria-hidden="true"
      className={`drop-shadow-[0_10px_18px_rgba(70,48,38,0.22)] ${className}`}
    >
      {/* Outline putih stiker agar boneka tampak menonjol rapi */}
      <g stroke="#FFFFFF" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" fill="#FFFFFF">
        <ellipse cx="30" cy="30" rx="12" ry="11.5" transform="rotate(-14 30 30)" />
        <ellipse cx="80" cy="30" rx="12" ry="11.5" transform="rotate(14 80 30)" />
        <ellipse cx="55" cy="46" rx="28" ry="24" />
        <ellipse cx="55" cy="82" rx="24" ry="23" />
        <ellipse cx="30" cy="76" rx="9" ry="12" transform="rotate(24 30 76)" />
        <ellipse cx="80" cy="76" rx="9" ry="12" transform="rotate(-24 80 76)" />
        <ellipse cx="38" cy="102" rx="10" ry="7.5" />
        <ellipse cx="72" cy="102" rx="10" ry="7.5" />
      </g>

      {/* Telinga boneka sedikit turun agar tampak murung */}
      <ellipse cx="30" cy="30" rx="12" ry="11.5" transform="rotate(-14 30 30)" fill="#E8C29D" stroke="#5A3E2E" strokeWidth="2.3" />
      <ellipse cx="80" cy="30" rx="12" ry="11.5" transform="rotate(14 80 30)" fill="#E8C29D" stroke="#5A3E2E" strokeWidth="2.3" />
      <ellipse cx="30.5" cy="31" rx="6.5" ry="6" transform="rotate(-14 30.5 31)" fill="#F5D9C0" />
      <ellipse cx="79.5" cy="31" rx="6.5" ry="6" transform="rotate(14 79.5 31)" fill="#F5D9C0" />

      {/* Badan & kaki boneka */}
      <ellipse cx="55" cy="82" rx="23" ry="22" fill="#E8C29D" stroke="#5A3E2E" strokeWidth="2.3" />
      <ellipse cx="38" cy="102" rx="9.5" ry="7" fill="#DDB28A" stroke="#5A3E2E" strokeWidth="2.1" />
      <ellipse cx="72" cy="102" rx="9.5" ry="7" fill="#DDB28A" stroke="#5A3E2E" strokeWidth="2.1" />
      <circle cx="38" cy="102" r="4" fill="#F6D8BF" />
      <circle cx="72" cy="102" r="4" fill="#F6D8BF" />

      {/* Kepala boneka */}
      <ellipse cx="55" cy="46" rx="27.5" ry="23.5" fill="#EED0B0" stroke="#5A3E2E" strokeWidth="2.3" />
      {/* Moncong krem lembut */}
      <ellipse cx="55" cy="52" rx="11.5" ry="8.5" fill="#FFF2E3" />

      {/* Alis sedih menukik ke luar (tanpa air mata) */}
      <path d="M38.5 39.2 Q42.5 38 46.5 35.6" fill="none" stroke="#5A3E2E" strokeWidth="2" strokeLinecap="round" />
      <path d="M63.5 35.6 Q67.5 38 71.5 39.2" fill="none" stroke="#5A3E2E" strokeWidth="2" strokeLinecap="round" />

      {/* Mata kancing sayu & pipi lembut */}
      <circle cx="43" cy="43.5" r="3.1" fill="#3B261D" />
      <circle cx="67" cy="43.5" r="3.1" fill="#3B261D" />
      <circle cx="42" cy="42.4" r="1.05" fill="#FFFFFF" />
      <circle cx="66" cy="42.4" r="1.05" fill="#FFFFFF" />
      <ellipse cx="35.5" cy="49.5" rx="4.2" ry="2.3" fill="#F39EAE" opacity="0.48" />
      <ellipse cx="74.5" cy="49.5" rx="4.2" ry="2.3" fill="#F39EAE" opacity="0.48" />

      {/* Hidung & mulut cemberut sedih */}
      <ellipse cx="55" cy="48.5" rx="3.4" ry="2.3" fill="#5A3E2E" />
      <path d="M50.5 55.5 Q55 51.8 59.5 55.5" fill="none" stroke="#5A3E2E" strokeWidth="1.9" strokeLinecap="round" />

      {/* Hati merah yang dipegang di dada */}
      <path
        d="M55 92 C41 81 35 74 35 66 C35 60 40 56 45 56 C50 56 53 59 55 62 C57 59 60 56 65 56 C70 56 75 60 75 66 C75 74 69 81 55 92 Z"
        fill="#D63838"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M41 64 Q43 60 47 61"
        fill="none"
        stroke="rgba(255,255,255,0.6)"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Kedua tangan mungil boneka memeluk hati */}
      <ellipse
        cx="33"
        cy="75"
        rx="7.5"
        ry="10.5"
        transform="rotate(28 33 75)"
        fill="#EED0B0"
        stroke="#5A3E2E"
        strokeWidth="2.1"
      />
      <ellipse
        cx="77"
        cy="75"
        rx="7.5"
        ry="10.5"
        transform="rotate(-28 77 75)"
        fill="#EED0B0"
        stroke="#5A3E2E"
        strokeWidth="2.1"
      />
    </svg>
  )
}

const STICKER_PRESETS = {
  intro: [
    { id: 'intro-kitty', Component: HappyKittySticker, pos: 'left-3 top-5 sm:left-10 sm:top-10', size: 'h-16 w-16 sm:h-24 sm:w-24', rotate: -10, floatY: 6, delay: 0 },
    { id: 'intro-ribbon', Component: RibbonBowSticker, pos: 'right-3 top-6 sm:right-12 sm:top-12', size: 'h-14 w-16 sm:h-20 sm:w-24', rotate: 12, floatY: -6, delay: 0.4 },
    { id: 'intro-paw', Component: CatPawSticker, pos: 'left-4 bottom-6 sm:left-12 sm:bottom-12', size: 'h-14 w-14 sm:h-20 sm:w-20', rotate: -14, floatY: -5, delay: 0.7 },
    { id: 'intro-heart', Component: HeartSparkleSticker, pos: 'right-4 bottom-5 sm:right-12 sm:bottom-10', size: 'h-14 w-14 sm:h-22 sm:w-22', rotate: 9, floatY: 5, delay: 0.2 },
  ],
  letter: [
    { id: 'letter-kitty', Component: KittyHeartSticker, pos: 'left-2 top-3 sm:left-8 sm:top-8', size: 'h-14 w-14 sm:h-22 sm:w-22', rotate: -8, floatY: 5, delay: 0 },
    { id: 'letter-ribbon', Component: RibbonBowSticker, pos: 'right-2 top-3 sm:right-10 sm:top-8', size: 'h-12 w-14 sm:h-18 sm:w-22', rotate: 10, floatY: -5, delay: 0.3 },
    { id: 'letter-daisy', Component: DaisySparkleSticker, pos: 'left-3 bottom-4 sm:left-10 sm:bottom-8', size: 'h-12 w-12 sm:h-18 sm:w-18', rotate: -12, floatY: -4, delay: 0.5 },
    { id: 'letter-heart', Component: HeartSparkleSticker, pos: 'right-3 bottom-4 sm:right-10 sm:bottom-8', size: 'h-12 w-12 sm:h-20 sm:w-20', rotate: 8, floatY: 5, delay: 0.2 },
  ],
  dashboard: [
    { id: 'dash-kitty', Component: KittyHeartSticker, pos: 'left-2 top-20 hidden lg:block xl:left-6', size: 'h-20 w-20', rotate: -10, floatY: 6, delay: 0 },
    { id: 'dash-ribbon', Component: RibbonBowSticker, pos: 'right-2 top-24 hidden lg:block xl:right-6', size: 'h-18 w-20', rotate: 12, floatY: -5, delay: 0.4 },
    { id: 'dash-paw', Component: CatPawSticker, pos: 'left-3 bottom-8 hidden lg:block xl:left-8', size: 'h-18 w-18', rotate: -12, floatY: -5, delay: 0.6 },
    { id: 'dash-heart', Component: HeartSparkleSticker, pos: 'right-3 top-64 hidden lg:block xl:right-8', size: 'h-18 w-18', rotate: 10, floatY: 6, delay: 0.2 },
  ],
  image: [
    { id: 'img-kitty', Component: HappyKittySticker, pos: 'left-2 top-20 hidden lg:block xl:left-6', size: 'h-20 w-20', rotate: -8, floatY: 6, delay: 0 },
    { id: 'img-daisy', Component: DaisySparkleSticker, pos: 'right-3 top-24 hidden lg:block xl:right-7', size: 'h-18 w-18', rotate: 12, floatY: -5, delay: 0.35 },
    { id: 'img-heart', Component: HeartSparkleSticker, pos: 'left-3 bottom-8 hidden lg:block xl:left-8', size: 'h-20 w-20', rotate: -10, floatY: -5, delay: 0.55 },
    { id: 'img-paw', Component: CatPawSticker, pos: 'right-3 top-64 hidden lg:block xl:right-8', size: 'h-18 w-18', rotate: 11, floatY: 5, delay: 0.2 },
  ],
}

/**
 * Kumpulan stiker lucu kekinian (kucing, love, pita, jejak kaki, bunga)
 * yang tampil di setiap halaman tanpa menghalangi tombol atau teks.
 */
export function CuteStickers({ variant = 'intro' }) {
  const prefersReducedMotion = useReducedMotion()
  const items = STICKER_PRESETS[variant] ?? STICKER_PRESETS.intro

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-10 overflow-hidden select-none">
      {items.map(({ id, Component, pos, size, rotate, floatY, delay }) => (
        <motion.div
          key={id}
          className={`absolute ${pos}`}
          initial={{ opacity: 0, scale: 0.85, rotate }}
          animate={
            prefersReducedMotion
              ? { opacity: 0.95, scale: 1, rotate }
              : {
                  opacity: 0.95,
                  scale: 1,
                  rotate: [rotate, rotate + 2.5, rotate],
                  y: [0, floatY, 0],
                }
          }
          transition={
            prefersReducedMotion
              ? { duration: 0.3 }
              : {
                  opacity: { duration: 0.45, delay },
                  scale: { duration: 0.45, delay },
                  rotate: { duration: 4.6, repeat: Infinity, ease: 'easeInOut', delay },
                  y: { duration: 3.8, repeat: Infinity, ease: 'easeInOut', delay },
                }
          }
        >
          <Component className={size} />
        </motion.div>
      ))}
    </div>
  )
}

export default CuteStickers
