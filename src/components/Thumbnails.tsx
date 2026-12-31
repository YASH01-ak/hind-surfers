import React from 'react';
import { Character, TrainConfig, WeatherConfig } from '../game/types';
import { TRAIN_BRANDING } from '../game/constants';

export const CharacterThumb: React.FC<{ character: Character; size?: number }> = ({
  character: c,
  size = 48
}) => {
  const isSupreme = Boolean(c.isSupreme);
  const gid = `char-bg-${c.id}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="shrink-0 rounded-xl overflow-hidden"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          {isSupreme ? (
            <>
              <stop offset="0%" stopColor="#1e1b4b" />
              <stop offset="52%" stopColor="#4c1d95" />
              <stop offset="100%" stopColor="#92400e" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="100%" stopColor={c.shirtColor} stopOpacity="0.45" />
            </>
          )}
        </linearGradient>
        {isSupreme && (
          <radialGradient id="akansha-halo" cx="50%" cy="38%" r="50%">
            <stop offset="0%" stopColor="#fef08a" stopOpacity="0.85" />
            <stop offset="60%" stopColor="#ffd700" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#ffd700" stopOpacity="0" />
          </radialGradient>
        )}
      </defs>

      <rect width="64" height="64" rx="12" fill={`url(#${gid})`} />
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="11"
        fill="none"
        stroke={isSupreme ? '#ffd700' : c.accentColor}
        strokeOpacity={isSupreme ? 0.9 : 0.45}
        strokeWidth={isSupreme ? 2 : 1.2}
      />

      {isSupreme && (
        <>
          <circle cx="32" cy="28" r="24" fill="url(#akansha-halo)" />
          {/* Orbiting diamond sparkles */}
          <polygon points="12,18 14.5,22 12,26 9.5,22" fill="#e0f2fe" />
          <polygon points="52,15 54,18.5 52,22 50,18.5" fill="#fde047" />
          <polygon points="10,42 12,45 10,48 8,45" fill="#fde047" />
          <polygon points="54,40 56.5,44 54,48 51.5,44" fill="#bae6fd" />
        </>
      )}

      {/* Shoulders / Torso */}
      {isSupreme ? (
        <>
          {/* Flowing royal cape */}
          <path d="M16 42 Q32 34 48 42 L53 64 L11 64 Z" fill="#312e81" />
          <path d="M20 42 L44 42 L46 64 L18 64 Z" fill={c.shirtColor} />
          <path d="M20 44 L44 58" stroke="#ffd700" strokeWidth="3" />
          <circle cx="32" cy="48" r="3" fill="#38bdf8" stroke="#ffd700" strokeWidth="1" />
        </>
      ) : (
        <>
          <path d="M16 64 Q18 42 32 42 Q46 42 48 64 Z" fill={c.shirtColor} />
          <path d="M26 42 L32 50 L38 42" fill="none" stroke={c.accentColor} strokeWidth="2.4" />
        </>
      )}

      {/* Hair behind head for long/styled characters */}
      {(isSupreme || c.id === 'maya' || c.id === 'riya' || c.id === 'zoya' || c.id === 'tara' || c.id === 'ananya' || c.id === 'meera') && (
        <path
          d={isSupreme ? 'M19 28 Q17 44 21 52 L43 52 Q47 44 45 28 Z' : 'M20 26 Q19 38 22 42 L42 42 Q45 38 44 26 Z'}
          fill={c.hairColor}
        />
      )}

      {/* Neck & Head */}
      <rect x="28" y="36" width="8" height="8" rx="3" fill={c.skinColor} />
      <circle cx="32" cy="27" r="11.5" fill={c.skinColor} />

      {/* Eyes & Smile */}
      {c.accessory !== 'astro_helmet' && c.accessory !== 'ninja_mask' && c.accessory !== 'knight_crest' && (
        <>
          <circle cx="28" cy="27" r="1.5" fill="#1e1b18" />
          <circle cx="36" cy="27" r="1.5" fill="#1e1b18" />
          <path
            d="M28.5 31.8 Q32 34.2 35.5 31.8"
            fill="none"
            stroke="#5b2c1a"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </>
      )}

      {/* Distinct Headgear / Accessories */}
      {c.accessory === 'cap' && (
        <>
          <path d="M20 24 Q22 12 32 12 Q42 12 44 24 Z" fill={c.capColor} />
          <path d="M29 22 L49 23 L46 26 L29 25 Z" fill={c.capColor} />
        </>
      )}
      {c.accessory === 'beanie' && (
        <>
          <path d="M20 25 Q22 11 32 11 Q42 11 44 25 Z" fill={c.capColor} />
          <rect x="20" y="21" width="24" height="4.5" rx="2" fill={c.accentColor} />
        </>
      )}
      {c.accessory === 'bandana' && (
        <>
          <path d="M20 22 Q32 18 44 22 L44 25 Q32 21 20 25 Z" fill={c.capColor} />
          <circle cx="43" cy="24" r="2.6" fill={c.accentColor} />
        </>
      )}
      {c.accessory === 'visor' && (
        <>
          <rect x="20.5" y="23.5" width="23" height="6" rx="2.5" fill="#0f172a" stroke={c.accentColor} strokeWidth="1.3" />
          <line x1="23" y1="26.5" x2="41" y2="26.5" stroke="#22d3ee" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      {c.accessory === 'headband' && (
        <>
          <path d="M21 22 Q24 14 32 14 Q40 14 43 22 Z" fill={c.hairColor} />
          <rect x="20" y="20.5" width="24" height="3.6" rx="1.6" fill={c.capColor} />
          <path d="M43 22 L50 18 L48 25 Z" fill={c.accentColor} />
        </>
      )}
      {c.accessory === 'headphones' && (
        <>
          <path d="M20 25 Q20 12 32 12 Q44 12 44 25" fill="none" stroke={c.accentColor} strokeWidth="2.8" />
          <rect x="17.5" y="23" width="5" height="9" rx="2.5" fill={c.capColor} />
          <rect x="41.5" y="23" width="5" height="9" rx="2.5" fill={c.capColor} />
        </>
      )}
      {c.accessory === 'ninja_mask' && (
        <>
          <path d="M20.5 27 Q32 30 43.5 27 L42 36 Q32 40 22 36 Z" fill="#09090b" />
          <path d="M20.5 24 Q22 14 32 14 Q42 14 43.5 24 Z" fill="#18181b" />
          <rect x="24" y="24.5" width="5" height="2.2" rx="1" fill="#ef4444" />
          <rect x="35" y="24.5" width="5" height="2.2" rx="1" fill="#ef4444" />
        </>
      )}
      {c.accessory === 'pilot_goggles' && (
        <>
          <path d="M20 23 Q22 13 32 13 Q42 13 44 23 Z" fill={c.capColor} />
          <circle cx="27" cy="21" r="4.2" fill="#0f172a" stroke="#f59e0b" strokeWidth="1.6" />
          <circle cx="37" cy="21" r="4.2" fill="#0f172a" stroke="#f59e0b" strokeWidth="1.6" />
          <circle cx="26" cy="20" r="1.2" fill="#bae6fd" />
          <circle cx="36" cy="20" r="1.2" fill="#bae6fd" />
        </>
      )}
      {c.accessory === 'welder_goggles' && (
        <>
          <path d="M20 24 Q22 12 32 12 Q42 12 44 24 Z" fill={c.capColor} />
          <circle cx="27" cy="22" r="4" fill="#1e293b" stroke="#fde047" strokeWidth="1.5" />
          <circle cx="37" cy="22" r="4" fill="#1e293b" stroke="#fde047" strokeWidth="1.5" />
        </>
      )}
      {c.accessory === 'star_mic' && (
        <>
          <path d="M21 22 Q24 13 32 13 Q40 13 43 22 Z" fill={c.hairColor} />
          <path d="M43 28 L35 33" stroke="#e2e8f0" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="34.5" cy="33.5" r="2" fill="#fde047" />
          <polygon points="32,8 33.4,12 37.5,12 34.2,14.5 35.4,18 32,15.8 28.6,18 29.8,14.5 26.5,12 30.6,12" fill="#fde047" />
        </>
      )}
      {c.accessory === 'astro_helmet' && (
        <>
          <circle cx="32" cy="26" r="14.5" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.4" />
          <rect x="21" y="19" width="22" height="14" rx="7" fill="#0ea5e9" stroke="#1e293b" strokeWidth="1.5" />
          <path d="M24 23 Q28 20 33 21" fill="none" stroke="#e0f2fe" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {c.accessory === 'hood' && (
        <>
          <path d="M16 36 Q18 10 32 10 Q46 10 48 36 L42 36 Q42 18 32 18 Q22 18 22 36 Z" fill={c.capColor} />
          <circle cx="28" cy="27" r="1.4" fill="#c084fc" />
          <circle cx="36" cy="27" r="1.4" fill="#c084fc" />
        </>
      )}
      {c.accessory === 'knight_crest' && (
        <>
          <path d="M20 26 Q20 12 32 12 Q44 12 44 26 L41 37 Q32 41 23 37 Z" fill="#1e3a8a" stroke="#38bdf8" strokeWidth="1.4" />
          <path d="M24 25 L40 25" stroke="#38bdf8" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M32 7 L35 14 L29 14 Z" fill="#38bdf8" />
        </>
      )}
      {c.accessory === 'crown' && (
        <>
          <path d="M21 20 L23 11 L28 16 L32 9 L36 16 L41 11 L43 20 Z" fill="#facc15" stroke="#92400e" strokeWidth="1.2" />
          <circle cx="32" cy="17" r="1.7" fill="#ef4444" />
        </>
      )}
      {c.accessory === 'akansha_supreme' && (
        <>
          <path d="M21 21 Q22 14 32 14 Q42 14 43 21 Z" fill={c.hairColor} />
          {/* Radiant golden diadem crown */}
          <path
            d="M21 19 L24 11 L28 15 L32 7 L36 15 L40 11 L43 19 Z"
            fill="#ffd700"
            stroke="#fef08a"
            strokeWidth="1"
          />
          <polygon points="32,10 34.4,14 32,18 29.6,14" fill="#e0f2fe" />
          <ellipse cx="32" cy="11" rx="14" ry="3.2" fill="none" stroke="#fef08a" strokeWidth="1.2" strokeOpacity="0.85" />
        </>
      )}
    </svg>
  );
};

export const TrainLogo: React.FC<{ train: TrainConfig; size?: number }> = ({ train: t, size = 34 }) => {
  const brand = TRAIN_BRANDING[t.id];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className="shrink-0 rounded-lg"
      aria-hidden="true"
    >
      <rect x="2" y="2" width="44" height="44" rx="10" fill={t.primaryColor} stroke={t.accentColor} strokeWidth="3" />
      <rect x="2" y="28" width="44" height="18" rx="8" fill={t.secondaryColor} />
      <rect x="6" y="6" width="36" height="18" rx="5" fill="#0b1120" fillOpacity="0.88" />
      <text
        x="24"
        y="19"
        textAnchor="middle"
        fill={t.accentColor}
        fontSize="10.5"
        fontWeight="900"
        fontFamily="system-ui, sans-serif"
      >
        {brand.code}
      </text>
      <circle cx="13" cy="37" r="3" fill={t.glowColor} />
      <circle cx="35" cy="37" r="3" fill={t.glowColor} />
      <rect x="19" y="35" width="10" height="4" rx="2" fill="#f8fafc" fillOpacity="0.9" />
    </svg>
  );
};

export const TrainThumb: React.FC<{ train: TrainConfig; width?: number; height?: number }> = ({
  train: t,
  width = 74,
  height = 46
}) => {
  const gid = `train-bg-${t.id}`;
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 96 58"
      className="shrink-0 rounded-xl overflow-hidden"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
      </defs>
      <rect width="96" height="58" rx="10" fill={`url(#${gid})`} />
      <rect
        x="1"
        y="1"
        width="94"
        height="56"
        rx="9"
        fill="none"
        stroke={t.accentColor}
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />
      {/* Track line */}
      <line x1="6" y1="47" x2="90" y2="47" stroke="#64748b" strokeWidth="2.5" />
      <line x1="6" y1="50" x2="90" y2="50" stroke="#334155" strokeWidth="2" strokeDasharray="5 4" />

      {/* Train silhouette per TrainId */}
      {t.id === 'bullet_train' && (
        <>
          <path d="M10 41 L10 25 Q10 20 18 20 L65 20 Q82 22 89 35 Q90 41 82 41 Z" fill={t.primaryColor} />
          <path d="M10 31 L84 31 L87 35 L10 35 Z" fill={t.secondaryColor} />
          <path d="M68 23 Q79 25 83 31 L68 31 Z" fill="#0f172a" />
          {[18, 28, 38, 48, 58].map((x) => (
            <rect key={x} x={x} y="23" width="6" height="5" rx="1.2" fill="#0f172a" />
          ))}
          <circle cx="84" cy="37" r="2.2" fill={t.glowColor} />
        </>
      )}

      {t.id === 'solar_hypertrain' && (
        <>
          <path d="M10 41 L10 26 Q14 19 24 19 L63 19 Q80 19 89 34 L86 41 Z" fill={t.primaryColor} />
          {/* Blue photovoltaic roof panels */}
          <rect x="18" y="16" width="44" height="4" rx="1.5" fill="#0284c7" stroke="#38bdf8" strokeWidth="0.8" />
          <path d="M12 31 L82 31 L84 35 L12 35 Z" fill={t.secondaryColor} />
          <path d="M65 21 Q77 22 82 30 L65 30 Z" fill="#0ea5e9" />
          {[17, 27, 37, 47, 56].map((x) => (
            <rect key={x} x={x} y="23" width="7" height="6" rx="2" fill="#0284c7" />
          ))}
          <circle cx="84" cy="37" r="2.2" fill={t.glowColor} />
        </>
      )}

      {t.id === 'steam_loco' && (
        <>
          {/* Steam puff */}
          <circle cx="71" cy="11" r="4.5" fill="#cbd5e1" fillOpacity="0.65" />
          <circle cx="62" cy="9" r="5.5" fill="#e2e8f0" fillOpacity="0.55" />
          {/* Cab */}
          <rect x="12" y="17" width="24" height="23" rx="2" fill={t.primaryColor} />
          <rect x="16" y="21" width="9" height="8" rx="1" fill="#fbbf24" />
          {/* Boiler */}
          <rect x="34" y="23" width="42" height="17" rx="3" fill={t.primaryColor} />
          <rect x="44" y="22" width="3" height="18" fill={t.accentColor} />
          <rect x="59" y="22" width="3" height="18" fill={t.accentColor} />
          {/* Smokestack */}
          <path d="M67 14 L75 14 L73 24 L69 24 Z" fill="#292524" />
          {/* Cowcatcher */}
          <polygon points="76,34 86,42 76,42" fill={t.secondaryColor} />
          {/* Big heritage wheels */}
          {[22, 39, 53, 68].map((x) => (
            <circle key={x} cx={x} cy="41" r="5" fill="#18181b" stroke={t.secondaryColor} strokeWidth="2" />
          ))}
        </>
      )}

      {t.id === 'cargo_freight' && (
        <>
          {/* Diesel cab */}
          <path d="M60 40 L60 19 L77 19 L84 28 L84 40 Z" fill={t.secondaryColor} />
          <rect x="65" y="22" width="10" height="7" rx="1" fill="#0f172a" />
          {/* Twin shipping containers */}
          <rect x="10" y="21" width="23" height="18" rx="1.5" fill={t.primaryColor} stroke="#44403c" strokeWidth="1" />
          <rect x="35" y="21" width="23" height="18" rx="1.5" fill="#3b82f6" stroke="#1e3a8a" strokeWidth="1" />
          {[14, 19, 24, 29].map((x) => (
            <line key={x} x1={x} y1="22" x2={x} y2="38" stroke="#000" strokeOpacity="0.25" strokeWidth="1.2" />
          ))}
          {[39, 44, 49, 54].map((x) => (
            <line key={x} x1={x} y1="22" x2={x} y2="38" stroke="#000" strokeOpacity="0.25" strokeWidth="1.2" />
          ))}
          <rect x="10" y="39" width="74" height="3" fill="#292524" />
          {[18, 30, 44, 56, 70, 79].map((x) => (
            <circle key={x} cx={x} cy="43.5" r="2.8" fill="#18181b" stroke="#94a3b8" strokeWidth="1" />
          ))}
        </>
      )}

      {t.id === 'double_decker' && (
        <>
          <rect x="10" y="13" width="76" height="28" rx="4" fill={t.primaryColor} />
          <rect x="10" y="25" width="76" height="4" fill={t.secondaryColor} />
          {/* Upper tier windows */}
          {[16, 28, 40, 52, 64].map((x) => (
            <rect key={`u-${x}`} x={x} y="16" width="9" height="6" rx="1" fill="#0f172a" />
          ))}
          {/* Lower tier windows */}
          {[16, 28, 40, 52, 64].map((x) => (
            <rect key={`l-${x}`} x={x} y="31" width="9" height="6" rx="1" fill="#0f172a" />
          ))}
          <rect x="76" y="17" width="8" height="12" rx="1.5" fill="#0f172a" />
          <circle cx="83" cy="36" r="2.2" fill={t.glowColor} />
        </>
      )}

      {t.id === 'neon_maglev' && (
        <>
          {/* Glowing levitation strip under train */}
          <rect x="10" y="42" width="76" height="3" rx="1.5" fill="#00f5d4" />
          <path d="M9 38 L12 24 L20 20 L68 20 L88 33 L85 38 Z" fill={t.primaryColor} stroke="#f72585" strokeWidth="1.2" />
          <path d="M12 31 L84 31" stroke="#00f5d4" strokeWidth="2.2" />
          <path d="M12 26 L75 26" stroke="#f72585" strokeWidth="1.6" />
          <path d="M68 22 L82 30 L68 30 Z" fill="#00f5d4" />
          <circle cx="84" cy="35" r="2" fill="#00f5d4" />
        </>
      )}

      {t.id === 'royal_gold' && (
        <>
          <rect x="10" y="18" width="75" height="23" rx="4" fill={t.primaryColor} stroke="#d4af37" strokeWidth="2" />
          <rect x="10" y="29" width="75" height="4" fill="#d4af37" />
          <rect x="16" y="14" width="63" height="4" rx="2" fill="#d4af37" />
          {[17, 29, 41, 53, 65].map((x) => (
            <rect key={x} x={x} y="21" width="8" height="6" rx="2" fill="#fef08a" stroke="#b45309" strokeWidth="1" />
          ))}
          <circle cx="82" cy="35" r="2.4" fill="#fef08a" />
        </>
      )}

      {t.id === 'military_armored' && (
        <>
          <path d="M10 40 L10 23 L22 19 L74 19 L86 29 L86 40 Z" fill={t.primaryColor} stroke="#1f2419" strokeWidth="1.4" />
          <rect x="18" y="26" width="52" height="6" fill={t.secondaryColor} />
          {/* Radar/turret dome */}
          <rect x="38" y="13" width="16" height="6" rx="2" fill="#272f22" />
          <line x1="54" y1="15.5" x2="67" y2="14" stroke="#eab308" strokeWidth="2" strokeLinecap="round" />
          <rect x="16" y="34" width="62" height="2.5" fill="#eab308" />
          {[20, 34, 48, 62, 76].map((x) => (
            <circle key={x} cx={x} cy="42.5" r="3" fill="#18181b" stroke="#52525b" strokeWidth="1.2" />
          ))}
        </>
      )}

      {t.id === 'hazard_tanker' && (
        <>
          {/* Cab */}
          <path d="M64 40 L64 21 L78 21 L85 29 L85 40 Z" fill="#18181b" stroke="#eab308" strokeWidth="1.2" />
          <rect x="69" y="24" width="9" height="6" rx="1" fill="#fb923c" />
          {/* Pressurized yellow ribbed tank */}
          <rect x="10" y="21" width="52" height="17" rx="8.5" fill={t.primaryColor} stroke="#18181b" strokeWidth="1.2" />
          {[23, 36, 49].map((x) => (
            <line key={x} x1={x} y1="21" x2={x} y2="38" stroke="#18181b" strokeWidth="2.4" />
          ))}
          <polygon points="36,25 40,33 32,33" fill="#18181b" />
          <rect x="10" y="38.5" width="75" height="3" fill="#3f3f46" />
          {[18, 32, 46, 58, 72, 80].map((x) => (
            <circle key={x} cx={x} cy="43.5" r="2.6" fill="#18181b" stroke="#94a3b8" strokeWidth="1" />
          ))}
        </>
      )}

      {t.id === 'city_metro' && (
        <>
          <rect x="10" y="19" width="74" height="22" rx="4" fill={t.primaryColor} />
          <rect x="10" y="31" width="74" height="4.5" fill={t.secondaryColor} />
          {[16, 28, 40, 52, 64].map((x) => (
            <rect key={x} x={x} y="22" width="8.5" height="7" rx="1.2" fill="#0f172a" />
          ))}
          <rect x="75" y="22" width="7" height="9" rx="1.5" fill="#0f172a" />
          <circle cx="81" cy="37" r="2.1" fill={t.glowColor} />
        </>
      )}
    </svg>
  );
};

export const WeatherThumb: React.FC<{ weather: WeatherConfig; size?: number }> = ({
  weather: w,
  size = 48
}) => {
  const gid = `wx-bg-${w.id}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="shrink-0 rounded-xl overflow-hidden"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={w.swatchColors[0]} />
          <stop offset="55%" stopColor={w.swatchColors[1]} />
          <stop offset="100%" stopColor={w.swatchColors[2]} />
        </linearGradient>
      </defs>

      <rect width="64" height="64" rx="12" fill={`url(#${gid})`} />
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="11"
        fill="none"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1.2"
      />

      {/* Horizon & perspective rails */}
      <path d="M0 46 L64 46 L64 64 L0 64 Z" fill="rgba(10,12,20,0.45)" />
      <line x1="28" y1="46" x2="10" y2="64" stroke="rgba(255,255,255,0.45)" strokeWidth="1.8" />
      <line x1="36" y1="46" x2="54" y2="64" stroke="rgba(255,255,255,0.45)" strokeWidth="1.8" />

      {/* Distinct Weather Glyph */}
      {w.id === 'sunny_day' && (
        <>
          <circle cx="32" cy="24" r="10" fill="#fde047" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={32 + Math.cos(rad) * 13}
                y1={24 + Math.sin(rad) * 13}
                x2={32 + Math.cos(rad) * 17}
                y2={24 + Math.sin(rad) * 17}
                stroke="#fef08a"
                strokeWidth="2"
                strokeLinecap="round"
              />
            );
          })}
        </>
      )}

      {w.id === 'monsoon_rain' && (
        <>
          <path d="M18 26 Q22 17 31 19 Q39 14 45 22 Q50 23 48 28 L19 28 Z" fill="#cbd5e1" />
          {[20, 28, 36, 44].map((x, idx) => (
            <line
              key={x}
              x1={x}
              y1={31 + (idx % 2) * 3}
              x2={x - 4}
              y2={41 + (idx % 2) * 3}
              stroke="#7dd3fc"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          ))}
        </>
      )}

      {w.id === 'thunderstorm' && (
        <>
          <path d="M17 24 Q21 15 31 17 Q39 12 45 20 Q49 21 47 26 L18 26 Z" fill="#64748b" />
          <polygon points="33,24 26,35 32,35 28,45 40,32 33,32" fill="#fef08a" />
        </>
      )}

      {w.id === 'winter_fog' && (
        <>
          {[16, 24, 32, 40].map((y, idx) => (
            <rect
              key={y}
              x={10 + (idx % 2) * 6}
              y={y}
              width={40 - (idx % 2) * 4}
              height="4"
              rx="2"
              fill="#f8fafc"
              fillOpacity={0.85 - idx * 0.1}
            />
          ))}
        </>
      )}

      {w.id === 'arctic_blizzard' && (
        <>
          {[
            [18, 16], [34, 13], [48, 22], [24, 28], [40, 32], [16, 38], [32, 39], [46, 40]
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i % 2 === 0 ? 2.8 : 2} fill="#ffffff" />
          ))}
        </>
      )}

      {w.id === 'desert_sandstorm' && (
        <>
          <path d="M8 20 Q28 12 48 20" fill="none" stroke="#fef08a" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M12 29 Q32 22 54 29" fill="none" stroke="#fde68a" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M10 38 Q30 33 50 38" fill="none" stroke="#fcd34d" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}

      {w.id === 'neon_night' && (
        <>
          <circle cx="32" cy="24" r="10" fill="none" stroke="#f72585" strokeWidth="2.5" />
          <line x1="12" y1="26" x2="52" y2="26" stroke="#00f5d4" strokeWidth="2" />
          <line x1="16" y1="32" x2="48" y2="32" stroke="#f72585" strokeWidth="1.6" />
          <line x1="20" y1="38" x2="44" y2="38" stroke="#00f5d4" strokeWidth="1.6" />
        </>
      )}

      {w.id === 'autumn_leaves' && (
        <>
          {[
            [20, 18, '#f59e0b', 20],
            [40, 16, '#ef4444', -30],
            [30, 30, '#fb923c', 45],
            [46, 33, '#facc15', -15]
          ].map(([x, y, col, rot], idx) => (
            <ellipse
              key={idx}
              cx={Number(x)}
              cy={Number(y)}
              rx="5.5"
              ry="3"
              fill={String(col)}
              transform={`rotate(${rot} ${x} ${y})`}
            />
          ))}
        </>
      )}

      {w.id === 'volcanic_ash' && (
        <>
          <polygon points="14,46 28,24 36,24 50,46" fill="#292524" />
          <circle cx="32" cy="20" r="3" fill="#f97316" />
          <circle cx="24" cy="14" r="2.2" fill="#fb923c" />
          <circle cx="41" cy="12" r="2.6" fill="#ef4444" />
          <circle cx="46" cy="24" r="1.8" fill="#fde047" />
        </>
      )}

      {w.id === 'aurora_borealis' && (
        <>
          <path d="M4 30 Q20 10 36 24 T60 16" fill="none" stroke="#34d399" strokeWidth="4.5" strokeLinecap="round" strokeOpacity="0.9" />
          <path d="M6 38 Q24 20 40 32 T58 24" fill="none" stroke="#818cf8" strokeWidth="3.5" strokeLinecap="round" strokeOpacity="0.85" />
          <circle cx="16" cy="12" r="1.3" fill="#fff" />
          <circle cx="48" cy="10" r="1.5" fill="#fff" />
        </>
      )}

      {w.id === 'blood_moon' && (
        <>
          <circle cx="32" cy="24" r="12" fill="#ff2a3c" />
          <circle cx="32" cy="24" r="9.2" fill="#1a0509" />
        </>
      )}

      {w.id === 'rainbow_mist' && (
        <>
          <path d="M12 42 A20 20 0 0 1 52 42" fill="none" stroke="#ef4444" strokeWidth="2.8" />
          <path d="M15.5 42 A16.5 16.5 0 0 1 48.5 42" fill="none" stroke="#facc15" strokeWidth="2.8" />
          <path d="M19 42 A13 13 0 0 1 45 42" fill="none" stroke="#22c55e" strokeWidth="2.8" />
          <path d="M22.5 42 A9.5 9.5 0 0 1 41.5 42" fill="none" stroke="#38bdf8" strokeWidth="2.8" />
        </>
      )}

      {w.id === 'acid_rain' && (
        <>
          <path d="M18 24 Q22 15 32 17 Q40 13 46 21 Q50 23 47 27 L19 27 Z" fill="#365314" />
          {[22, 32, 42].map((x, idx) => (
            <path
              key={x}
              d={`M${x} ${30 + (idx % 2) * 3} Q${x + 3.5} ${36 + (idx % 2) * 3} ${x} ${41 + (idx % 2) * 3} Q${x - 3.5} ${36 + (idx % 2) * 3} ${x} ${30 + (idx % 2) * 3} Z`}
              fill="#a3e635"
            />
          ))}
        </>
      )}

      {w.id === 'cherry_blossom' && (
        <>
          {[
            [20, 17, -25],
            [42, 16, 30],
            [31, 29, 15],
            [18, 34, 40],
            [46, 33, -20]
          ].map(([x, y, rot], idx) => (
            <ellipse
              key={idx}
              cx={x}
              cy={y}
              rx="4.8"
              ry="2.8"
              fill={idx % 2 === 0 ? '#fce7f3' : '#f472b6'}
              transform={`rotate(${rot} ${x} ${y})`}
            />
          ))}
        </>
      )}

      {w.id === 'cosmic_starfall' && (
        <>
          <circle cx="16" cy="14" r="1.6" fill="#fff" />
          <circle cx="48" cy="14" r="1.8" fill="#c4b5fd" />
          <circle cx="42" cy="36" r="1.5" fill="#7dd3fc" />
          <line x1="16" y1="36" x2="39" y2="14" stroke="#f0abfc" strokeWidth="2.4" strokeLinecap="round" />
          <polygon points="41,11 43,16 48,16 44,19 45,24 41,21 37,24 38,19 34,16 39,16" fill="#fde047" />
        </>
      )}
    </svg>
  );
};
