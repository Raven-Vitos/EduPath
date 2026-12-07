<template>
  <!-- Одна лекция → три пути → три разных задания -->
  <svg viewBox="0 0 520 400" role="img" aria-labelledby="pi-title pi-desc" class="h-auto w-full">
    <title id="pi-title">Принцип адаптивного обучения</title>
    <desc id="pi-desc">Одна лекция разветвляется на три пути — базовый, средний и продвинутый, каждый ведёт к заданию в контексте интересов обучающегося.</desc>
    <!-- лист бумаги на фоне -->
    <rect x="18" y="22" width="484" height="356" rx="28" fill="#E3EBDD" />
    <g opacity="0.55" stroke="#CDDBC4" stroke-width="1">
      <path v-for="i in 8" :key="i" :d="`M18 ${22 + i * 42} H502`" />
    </g>
    <!-- книга-лекция -->
    <g transform="translate(46 150)">
      <rect width="104" height="100" rx="14" fill="#FFFFFF" stroke="#316B55" stroke-width="2.5" />
      <path d="M52 16 V86" stroke="#316B55" stroke-width="2" />
      <path d="M16 30 H40 M16 42 H40 M16 54 H34 M64 30 H88 M64 42 H88 M64 54 H80" stroke="#263C32" stroke-width="2.4" stroke-linecap="round" opacity="0.55" />
      <text x="52" y="124" text-anchor="middle" font-family="Lora, serif" font-size="17" font-weight="600" fill="#263C32">Лекция</text>
    </g>
    <!-- три пути -->
    <path class="draw-path" d="M150 200 C 230 200, 250 92, 346 92" stroke="#DBB67D" stroke-width="5" fill="none" stroke-linecap="round" />
    <path class="draw-path" style="animation-delay:.25s" d="M150 200 C 240 200, 270 200, 346 200" stroke="#316B55" stroke-width="5" fill="none" stroke-linecap="round" />
    <path class="draw-path" style="animation-delay:.5s" d="M150 200 C 230 200, 250 308, 346 308" stroke="#24503F" stroke-width="5" fill="none" stroke-linecap="round" />
    <circle cx="150" cy="200" r="8" fill="#316B55" />
    <!-- карточки заданий -->
    <g class="appear appear-2" transform="translate(346 58)">
      <rect width="146" height="68" rx="16" fill="#FFFFFF" stroke="#DBB67D" stroke-width="2.5" />
      <circle cx="30" cy="34" r="16" fill="#F3E6CF" />
      <path d="M26 41 V26 l10 -3 V38" stroke="#263C32" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round" />
      <circle cx="23.5" cy="41" r="3.5" fill="#263C32" /><circle cx="33.5" cy="38" r="3.5" fill="#263C32" />
      <text x="56" y="30" font-family="Golos Text, sans-serif" font-size="13" font-weight="600" fill="#263C32">Базовый</text>
      <text x="56" y="48" font-family="Golos Text, sans-serif" font-size="12" fill="#4D6157">музыка</text>
    </g>
    <g class="appear appear-3" transform="translate(346 166)">
      <rect width="146" height="68" rx="16" fill="#FFFFFF" stroke="#316B55" stroke-width="2.5" />
      <circle cx="30" cy="34" r="16" fill="#E3EBDD" />
      <circle cx="30" cy="34" r="9" stroke="#263C32" stroke-width="2.2" fill="none" />
      <path d="M21 34 H39 M30 25 C26 30 26 38 30 43 M30 25 C34 30 34 38 30 43" stroke="#263C32" stroke-width="1.6" fill="none" />
      <text x="56" y="30" font-family="Golos Text, sans-serif" font-size="13" font-weight="600" fill="#263C32">Средний</text>
      <text x="56" y="48" font-family="Golos Text, sans-serif" font-size="12" fill="#4D6157">спорт</text>
    </g>
    <g class="appear appear-4" transform="translate(346 274)">
      <rect width="146" height="68" rx="16" fill="#316B55" />
      <circle cx="30" cy="34" r="16" fill="#24503F" />
      <rect x="19" y="28" width="22" height="13" rx="6" stroke="#F7F6F0" stroke-width="2" fill="none" />
      <path d="M25 32 V37 M22.5 34.5 H27.5" stroke="#F7F6F0" stroke-width="1.8" stroke-linecap="round" />
      <circle cx="35" cy="33" r="1.4" fill="#DBB67D" /><circle cx="36" cy="37" r="1.4" fill="#DBB67D" />
      <text x="56" y="30" font-family="Golos Text, sans-serif" font-size="13" font-weight="600" fill="#FFFFFF">Продвинутый</text>
      <text x="56" y="48" font-family="Golos Text, sans-serif" font-size="12" fill="#E3EBDD">игры</text>
    </g>
  </svg>
</template>
