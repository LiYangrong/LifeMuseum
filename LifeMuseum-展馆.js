// The campus and quick filing views share the same architectural drawings and saved hall order.
const Campus = (() => {
  const models = ['斜切入口','悬挑雨篷','圆形环廊','折板群峰'];
  document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <defs>
    <filter id="ground-shadow" x="-16%" y="-70%" width="132%" height="250%" color-interpolation-filters="sRGB">
      <feDropShadow dx="0" dy="1.9" stdDeviation="1.7" flood-color="#292929" flood-opacity=".34"/>
      <feDropShadow dx="1.1" dy="3.6" stdDeviation="4.2" flood-color="#5a5a5a" flood-opacity=".19"/>
    </filter>
    <symbol id="building-0" viewBox="0 0 222 120">
    <defs>
    <linearGradient id="lmArch1-face" x2="0.7" y2="1">
    <stop offset="0" stop-color="#fff"/>
    <stop offset="0.5" stop-color="#fafafa"/>
    <stop offset="1" stop-color="#d6d7da"/>
    </linearGradient>
    <linearGradient id="lmArch1-edge" x2="1" y2="0.25">
    <stop offset="0" stop-color="#b8b9bc"/>
    <stop offset="0.5" stop-color="#9c9da0"/>
    <stop offset="1" stop-color="#7c7d80"/>
    </linearGradient>
    <linearGradient id="lmArch1-reveal" x2="0" y2="1">
    <stop offset="0" stop-color="#a7a7a7"/>
    <stop offset="1" stop-color="#818181"/>
    </linearGradient>
    <linearGradient id="lmArch1-glazing" x2="0" y2="1">
    <stop offset="0" stop-color="#bbbbbb"/>
    <stop offset="0.5" stop-color="#dbdbdb"/>
    <stop offset="1" stop-color="#f4f4f4"/>
    </linearGradient>
    <linearGradient id="lmArch1-canopy" x2="0.2" y2="1">
    <stop offset="0" stop-color="#fcfdff"/>
    <stop offset="0.5" stop-color="#c5c6c9"/>
    <stop offset="1" stop-color="#919295"/>
    </linearGradient>
    </defs>
    <path d="M9 95 64 83 207 91 166 110Z" fill="#7b7c7f" filter="url(#ground-shadow)"/>
    <path d="M10 94 62 82 206 89 166 107Z" fill="#d9dadd" stroke="none" stroke-width="1"/>
    <path d="M24 63 133 41 120 100 24 93Z" fill="url(#lmArch1-glazing)" stroke="none" stroke-width="1"/>
    <path d="M27 65v28M38.333 65.833v28M49.667 66.667v28M61 67.5v28M72.333 68.333v28M83.667 69.167v28M95 70v28" fill="none" stroke="#828282" stroke-width="1.65"/>
    <path d="M25 85 92 89M56 95V79L73 80V97" fill="none" stroke="#848484" stroke-width="1.9"/>
    <path d="M20 67 137 37 99 75 20 82Z" fill="#828282" stroke="none" stroke-width="1"/>
    <path d="M8 76 111 53 90 69 24 80Z" fill="url(#lmArch1-reveal)" stroke="none" stroke-width="1"/>
    <path d="M111 53 103 77 77 98 58 96Z" fill="#939393" stroke="none" stroke-width="1"/>
    <path d="M71 84 82 74 82 96 71 96Z" fill="#787878" stroke="none" stroke-width="1"/>
    <path d="M165 8 206 24 206 90 165 107Z" fill="url(#lmArch1-edge)" stroke="#8d8e91" stroke-width="1"/>
    <path d="M8 39 165 8V107L66 99 111 53 8 76Z" fill="url(#lmArch1-face)" stroke="#b2b3b6" stroke-width="1.15"/>
    <path d="M10 40 163 10V104" fill="none" stroke="#fff" stroke-width="1.65"/>
    <path d="M8.5 76 111 53 66 99" fill="none" stroke="#a0a1a4" stroke-width="1.15"/>
    <path d="M60 29V63M128 16V104M9 58 165 33M166 33 205 43" fill="none" stroke="#c1c2c5" stroke-width="0.58"/>
    <path d="M128 44 165 39V55L128 58Z" fill="#818181" stroke="none" stroke-width="1"/>
    <path d="M131 46 162 42V52L131 55Z" fill="url(#lmArch1-glazing)" stroke="none" stroke-width="1"/>
    <path d="M143 44V55M154 42V54" fill="none" stroke="#747474" stroke-width="1.75"/>
    <path d="M165 39 186 44V58L165 55Z" fill="#838383" stroke="none" stroke-width="1"/>
    <path d="M167 43 183 46V55L167 52Z" fill="#c6c6c6" stroke="none" stroke-width="1"/>
    <path d="M176 44V54" fill="none" stroke="#838383" stroke-width="1.4"/>
    <path d="M15 96 165 108 208 91" fill="none" stroke="#5c5d60" stroke-width="1"/>
    </symbol>
<symbol id="building-1" viewBox="0 0 222 120">
    <defs>
    <linearGradient id="lmArch2-face" x2="0.7" y2="1">
    <stop offset="0" stop-color="#fff"/>
    <stop offset="0.5" stop-color="#fafafa"/>
    <stop offset="1" stop-color="#d6d7da"/>
    </linearGradient>
    <linearGradient id="lmArch2-edge" x2="1" y2="0.25">
    <stop offset="0" stop-color="#b8b9bc"/>
    <stop offset="0.5" stop-color="#9c9da0"/>
    <stop offset="1" stop-color="#7c7d80"/>
    </linearGradient>
    <linearGradient id="lmArch2-reveal" x2="0" y2="1">
    <stop offset="0" stop-color="#a7a7a7"/>
    <stop offset="1" stop-color="#818181"/>
    </linearGradient>
    <linearGradient id="lmArch2-glazing" x2="0" y2="1">
    <stop offset="0" stop-color="#bbbbbb"/>
    <stop offset="0.5" stop-color="#dbdbdb"/>
    <stop offset="1" stop-color="#f4f4f4"/>
    </linearGradient>
    <linearGradient id="lmArch2-canopy" x2="0.2" y2="1">
    <stop offset="0" stop-color="#fcfdff"/>
    <stop offset="0.5" stop-color="#c5c6c9"/>
    <stop offset="1" stop-color="#919295"/>
    </linearGradient>
    </defs>
    <path d="M8 96 56 85 209 92 169 110Z" fill="#737477" filter="url(#ground-shadow)"/>
    <path d="M8 94 56 83 209 90 169 107Z" fill="#d6d7da" stroke="none" stroke-width="1"/>
    <path d="M167 10 206 23 206 90 167 105Z" fill="url(#lmArch2-edge)" stroke="#8d8e91" stroke-width="1"/>
    <path d="M16 21 166 11 166 104 16 94Z" fill="#979797" stroke="none" stroke-width="1"/>
    <path d="M23 32 158 25 158 102 23 93Z" fill="url(#lmArch2-glazing)" stroke="none" stroke-width="1"/>
    <path d="M28 32v61M42 31.444v62.444M56 30.889v63.889M70 30.333v65.333M84 29.778v66.778M98 29.222v68.222M112 28.667v69.667M126 28.111v71.111M140 27.556v72.556M154 27v74" fill="none" stroke="#828282" stroke-width="1.65"/>
    <path d="M23 46 156 42M26 81 155 86M27 92 156 101" fill="none" stroke="#848484" stroke-width="1.45"/>
    <path d="M24 58 158 47 158 72 26 79Z" fill="#989898" stroke="none" stroke-width="1"/>
    <path d="M36 66 41 66V94L36 94Z" fill="#787878" stroke="none" stroke-width="1"/>
    <path d="M78 74 110 75V100L78 98Z" fill="#828282" stroke="none" stroke-width="1"/>
    <path d="M81 77 93 77V97L81 96ZM96 77 107 78V98L96 97Z" fill="#e9e9e9" stroke="none" stroke-width="1"/>
    <path d="M12 95V19L167 10V105L150 104V26L25 32V96Z" fill="url(#lmArch2-face)" stroke="#b2b3b6" stroke-width="1.15"/>
    <path d="M25 32 33 37V96L25 96Z" fill="url(#lmArch2-edge)" stroke="none" stroke-width="1"/>
    <path d="M25 32 150 26 150 30 33 37Z" fill="url(#lmArch2-reveal)" stroke="none" stroke-width="1"/>
    <path d="M14 94V21L165 12V103" fill="none" stroke="#fff" stroke-width="1.7"/>
    <path d="M52 18V30M112 14V28M13 75H24M151 78H167M168 78 205 70" fill="none" stroke="#adaeb1" stroke-width="0.65"/>
    <path d="M5 55 144 43 151 58 34 73Z" fill="url(#lmArch2-reveal)" stroke="none" stroke-width="1"/>
    <path d="M5 51 144 39V47L5 58Z" fill="url(#lmArch2-canopy)" stroke="#9a9b9e" stroke-width="1"/>
    <path d="M144 39 151 49V58L144 47Z" fill="#7e7f82" stroke="none" stroke-width="1"/>
    <path d="M7 52 142 40" fill="none" stroke="#fff" stroke-width="1.25"/>
    <path d="M8 95 169 108 209 91" fill="none" stroke="#6b6c6f" stroke-width="1.15"/>
    </symbol>
<symbol id="building-2" viewBox="0 0 222 120">
    <defs>
    <linearGradient id="lmArch3-face" x2="0.7" y2="1">
    <stop offset="0" stop-color="#fff"/>
    <stop offset="0.5" stop-color="#fafafa"/>
    <stop offset="1" stop-color="#d6d7da"/>
    </linearGradient>
    <linearGradient id="lmArch3-edge" x2="1" y2="0.25">
    <stop offset="0" stop-color="#b8b9bc"/>
    <stop offset="0.5" stop-color="#9c9da0"/>
    <stop offset="1" stop-color="#7c7d80"/>
    </linearGradient>
    <linearGradient id="lmArch3-reveal" x2="0" y2="1">
    <stop offset="0" stop-color="#a7a7a7"/>
    <stop offset="1" stop-color="#818181"/>
    </linearGradient>
    <linearGradient id="lmArch3-glazing" x2="0" y2="1">
    <stop offset="0" stop-color="#bbbbbb"/>
    <stop offset="0.5" stop-color="#dbdbdb"/>
    <stop offset="1" stop-color="#f4f4f4"/>
    </linearGradient>
    <linearGradient id="lmArch3-canopy" x2="0.2" y2="1">
    <stop offset="0" stop-color="#fcfdff"/>
    <stop offset="0.5" stop-color="#c5c6c9"/>
    <stop offset="1" stop-color="#919295"/>
    </linearGradient>
    </defs>
    <defs>
    <linearGradient id="lmArch3-drum" x2="1" y2="0">
    <stop offset="0" stop-color="#b2b3b6"/>
    <stop offset="0.167" stop-color="#e6e7ea"/>
    <stop offset="0.333" stop-color="#fff"/>
    <stop offset="0.5" stop-color="#f7f8fb"/>
    <stop offset="0.667" stop-color="#dfe0e3"/>
    <stop offset="0.833" stop-color="#b0b1b4"/>
    <stop offset="1" stop-color="#88898c"/>
    </linearGradient>
    <linearGradient id="lmArch3-pane" x2="1" y2="0.05">
    <stop offset="0" stop-color="#a9a9a9"/>
    <stop offset="0.167" stop-color="#c2c2c2"/>
    <stop offset="0.333" stop-color="#d8d8d8"/>
    <stop offset="0.5" stop-color="#f5f5f5"/>
    <stop offset="0.667" stop-color="#d5d5d5"/>
    <stop offset="0.833" stop-color="#bdbdbd"/>
    <stop offset="1" stop-color="#a4a4a4"/>
    </linearGradient>
    </defs>
    <ellipse cx="111" cy="93" rx="95" ry="22" fill="#7d7e81" filter="url(#ground-shadow)"/>
    <path d="M16 90 A95 22 0 0 0 206 90v3 A95 22 0 0 1 16 93Z" fill="url(#lmArch3-drum)" stroke="#949598" stroke-width="0.9"/>
    <ellipse cx="111" cy="90" rx="95" ry="22" fill="#eaebee" stroke="#afb0b3" stroke-width="0.9"/>
    <path d="M31 57 A80 22 0 0 0 191 57v34 A80 22 0 0 1 31 91Z" fill="url(#lmArch3-pane)" stroke="#848484" stroke-width="0.85"/>
    <path d="M31 57v34M32.362 61.042v34M36.402 64.947v34M42.983 68.582v34M51.879 71.821v34M62.789 74.556v34M75.341 76.694v34M89.107 78.16v34M103.619 78.906v34M118.381 78.906v34M132.893 78.16v34M146.659 76.694v34M159.211 74.556v34M170.121 71.821v34M179.017 68.582v34M185.598 64.947v34M189.638 61.042v34M191 57v34" fill="none" stroke="#828282" stroke-width="1.05"/>
    <path d="M31 70 A80 22 0 0 0 191 70" fill="none" stroke="#838383" stroke-width="1.35"/>
    <path d="M31 71 A80 22 0 0 0 191 71" fill="none" stroke="#a4a5a8" stroke-width="0.45"/>
    <path d="M88 77 Q111 81 134 77 V111 Q111 115 88 111Z" fill="#8a8a8a" stroke="none" stroke-width="1"/>
    <path d="M91 83 Q111 86 131 83 V110 Q111 113 91 110Z" fill="url(#lmArch3-glazing)" stroke="none" stroke-width="1"/>
    <path d="M111 85V113 M91 102Q111 105 131 102" fill="none" stroke="#828282" stroke-width="1.4"/>
    <path d="M106 96v6 M116 96v6" fill="none" stroke="#e2e3e6" stroke-width="1"/>
    <path d="M12 29 A99 22 0 0 0 210 29v30 A99 22 0 0 1 12 59Z" fill="url(#lmArch3-drum)" stroke="#a8a9ac" stroke-width="1.05"/>
    <path d="M12 56 A99 22 0 0 0 210 56" fill="none" stroke="#9d9ea1" stroke-width="0.6"/>
    <path d="M12 57 A99 22 0 0 0 210 57" fill="none" stroke="#fbfcff" stroke-width="0.8"/>
    <ellipse cx="111" cy="29" rx="99" ry="22" fill="#f9fafd" stroke="#adaeb1" stroke-width="1"/>
    <ellipse cx="111" cy="29" rx="88" ry="18" fill="#edeef1" stroke="#bbbcbf" stroke-width="0.75"/>
    <ellipse cx="111" cy="29" rx="56" ry="12" fill="#7a7b7e" stroke="#9b9c9f" stroke-width="0.6"/>
    <ellipse cx="111" cy="30" rx="54" ry="10" fill="#909090" stroke="none" stroke-width="1"/>
    <ellipse cx="111" cy="30" rx="51" ry="8" fill="url(#lmArch3-glazing)" stroke="none" stroke-width="1"/>
    <path d="M62 29H160M75 24L75 36 M95 22V38 M111 22V38 M127 22V38 M147 24V36" fill="none" stroke="#838383" stroke-width="1.2"/>
    <path d="M25 41V69 M61 48V78 M111 51V81 M162 48V78 M195 41V71" fill="none" stroke="#aeafb2" stroke-width="0.6"/>
    <path d="M12 30 A99 22 0 0 0 210 30" fill="none" stroke="#fff" stroke-width="1.1"/>
    </symbol>
<symbol id="building-3" viewBox="0 0 222 120">
    <defs>
    <linearGradient id="lmArch4-face" x2="0.7" y2="1">
    <stop offset="0" stop-color="#fff"/>
    <stop offset="0.5" stop-color="#fafafa"/>
    <stop offset="1" stop-color="#d6d7da"/>
    </linearGradient>
    <linearGradient id="lmArch4-edge" x2="1" y2="0.25">
    <stop offset="0" stop-color="#b8b9bc"/>
    <stop offset="0.5" stop-color="#9c9da0"/>
    <stop offset="1" stop-color="#7c7d80"/>
    </linearGradient>
    <linearGradient id="lmArch4-reveal" x2="0" y2="1">
    <stop offset="0" stop-color="#a7a7a7"/>
    <stop offset="1" stop-color="#818181"/>
    </linearGradient>
    <linearGradient id="lmArch4-glazing" x2="0" y2="1">
    <stop offset="0" stop-color="#bbbbbb"/>
    <stop offset="0.5" stop-color="#dbdbdb"/>
    <stop offset="1" stop-color="#f4f4f4"/>
    </linearGradient>
    <linearGradient id="lmArch4-canopy" x2="0.2" y2="1">
    <stop offset="0" stop-color="#fcfdff"/>
    <stop offset="0.5" stop-color="#c5c6c9"/>
    <stop offset="1" stop-color="#919295"/>
    </linearGradient>
    </defs>
    <defs>
    <linearGradient id="lmArch4-slot" x2="1" y2="0.4">
    <stop offset="0" stop-color="#b0b0b0"/>
    <stop offset="0.333" stop-color="#d5d5d5"/>
    <stop offset="0.667" stop-color="#f1f1f1"/>
    <stop offset="1" stop-color="#bdbdbd"/>
    </linearGradient>
    </defs>
    <path d="M9 95 58 84 209 92 166 111Z" fill="#7d7e81" filter="url(#ground-shadow)"/>
    <path d="M9 93 58 82 209 90 166 108Z" fill="#e3e4e7" stroke="none" stroke-width="1"/>
    <path d="M23 61 55 55 74 41 114 38 135 22 200 39 200 90 166 105 23 93Z" fill="url(#lmArch4-slot)" stroke="#888888" stroke-width="1"/>
    <path d="M20 69 165 54 165 107 20 94Z" fill="url(#lmArch4-glazing)" stroke="none" stroke-width="1"/>
    <path d="M24 70v24M34.462 68.923v25.846M44.923 67.846v27.692M55.385 66.769v29.538M65.846 65.692v31.385M76.308 64.615v33.231M86.769 63.538v35.077M97.231 62.462v36.923M107.692 61.385v38.769M118.154 60.308v40.615M128.615 59.231v42.462M139.077 58.154v44.308M149.538 57.077v46.154M160 56v48" fill="none" stroke="#828282" stroke-width="1.65"/>
    <path d="M21 81L166 82 M20 73L165 66" fill="none" stroke="#8a8a8a" stroke-width="1.5"/>
    <path d="M135 22L177 38L200 44V91L166 107L135 104Z" fill="url(#lmArch4-slot)" stroke="none" stroke-width="1"/>
    <path d="M178 32l25 6V91L178 103Z" fill="url(#lmArch4-edge)" stroke="#8d8e91" stroke-width="1"/>
    <path d="M135 4L178 32V103L135 99Z" fill="url(#lmArch4-face)" stroke="#b2b3b6" stroke-width="1.15"/>
    <path d="M136 6L177 34V101" fill="none" stroke="#ffffff" stroke-width="1.5"/>
    <path d="M135 80L178 83 M155.64 17.44V101" fill="none" stroke="#bcbdc0" stroke-width="0.58"/>
    <path d="M114 44L135 22V105L114 103Z" fill="url(#lmArch4-slot)" stroke="none" stroke-width="1"/>
    <path d="M122 36V104 M130 28V104 M114 65L135 61 M114 80L135 79" fill="none" stroke="#848484" stroke-width="1.2"/>
    <path d="M114 51l14 6V96.28L114 103Z" fill="url(#lmArch4-edge)" stroke="#8d8e91" stroke-width="1"/>
    <path d="M74 25L114 51V103L74 99Z" fill="url(#lmArch4-face)" stroke="#b2b3b6" stroke-width="1.15"/>
    <path d="M75 27L113 53V101" fill="none" stroke="#ffffff" stroke-width="1.5"/>
    <path d="M74 80L114 83 M93.2 37.48V101" fill="none" stroke="#bcbdc0" stroke-width="0.58"/>
    <path d="M55 60L74 41V99L55 97Z" fill="url(#lmArch4-slot)" stroke="none" stroke-width="1"/>
    <path d="M61 54V97 M68 47V98 M55 77H74" fill="none" stroke="#848484" stroke-width="1.1"/>
    <path d="M55 69l13 6V90.76L55 97Z" fill="url(#lmArch4-edge)" stroke="#8d8e91" stroke-width="1"/>
    <path d="M15 48L55 69V97L15 93Z" fill="url(#lmArch4-face)" stroke="#b2b3b6" stroke-width="1.15"/>
    <path d="M16 50L54 71V95" fill="none" stroke="#ffffff" stroke-width="1.5"/>
    <path d="M15 74L55 77 M34.2 58.08V95" fill="none" stroke="#bcbdc0" stroke-width="0.58"/>
    <path d="M74 99V80L114 83V103Z" fill="#838383" stroke="none" stroke-width="1"/>
    <path d="M78 99V84L109 86V102Z" fill="url(#lmArch4-glazing)" stroke="none" stroke-width="1"/>
    <path d="M93 85V101 M78 92L109 94" fill="none" stroke="#7e7e7e" stroke-width="1.3"/>
    <path d="M90 93V97 M96 93V97" fill="none" stroke="#e5e6e9" stroke-width="1.05"/>
    <path d="M10 94L166 109L209 91" fill="none" stroke="#656669" stroke-width="1"/>
    </symbol>
  </defs>
</svg>`);
  function building(model) {
    return '<svg class="model hallDrawing" viewBox="0 0 222 120" aria-hidden="true"><use href="#building-' + model + '"/></svg>';
  }
  // A fresh Demo starts empty without erasing the previous prototype's progress.
  const key = 'life-museum-campus-v2';
  function readPark() {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (valid(saved?.personal)) return saved.personal;
    } catch { /* Storage can be disabled in private browsing. */ }
    return [];
  }
  function valid(halls) {
    return Array.isArray(halls) && halls.length<=4 && halls.every(hall=>
      typeof hall?.name==='string' && Number.isInteger(hall.model) && models[hall.model] &&
      Array.isArray(hall.items) && hall.items.every(item=>typeof item==='string'));
  }
  // Model numbers are permanent plot and shelf IDs, even with vacant plots between halls.
  const halls = readPark();
  const at=model=>halls.find(hall=>hall.model===model);
  const next=()=>models.findIndex((_,index)=>!at(index));
  return {key,models,building,valid,halls,at,next};
})();
