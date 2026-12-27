const art=[
 '<circle cx="39" cy="24" r="14"/><circle cx="57" cy="24" r="14" fill="var(--gold)"/><path d="M48 13Q59 24 48 35Q37 24 48 13Z" fill="var(--flag)"/>',
 '<path d="M48 10V20M33 30V20H63V30M23 40V30H40V40M56 40V30H73V40" fill="none"/><circle cx="48" cy="10" r="5" fill="var(--flag)"/><circle cx="33" cy="27" r="5"/><circle cx="63" cy="27" r="5"/><path d="M19 37H26V44H19ZM36 37H43V44H36ZM52 37H59V44H52ZM69 37H76V44H69Z" fill="var(--gold)"/>',
 '<path d="M31 33 43 11 65 22 53 40Z M31 33 65 22" fill="none"/><circle cx="31" cy="33" r="6"/><circle cx="43" cy="11" r="6" fill="var(--gold)"/><circle cx="65" cy="22" r="6" fill="var(--flag)"/><circle cx="53" cy="40" r="5"/>',
 '<path d="M23 41V24M71 41V12M23 24H71" fill="none"/><path d="M23 22 36 33 48 14 56 22 71 12" fill="none" stroke-width="4"/><path d="M70 13V3L85 7 70 12Z" fill="var(--flag)"/><circle cx="23" cy="22" r="5" fill="var(--gold)"/><circle cx="48" cy="14" r="4"/>',
 '<rect x="27" y="10" width="42" height="31" rx="4"/><path d="M28 20H68M28 31H68"/><g fill="var(--flag)"><rect x="32" y="14" width="6" height="12" rx="3"/><rect x="42" y="14" width="6" height="12" rx="3"/></g><g fill="var(--gold)"><rect x="50" y="25" width="6" height="12" rx="3"/><rect x="59" y="25" width="6" height="12" rx="3"/></g>',
 '<g transform="rotate(-12 48 26)"><rect x="31" y="8" width="34" height="34" rx="7"/><g fill="var(--inkart)" stroke="none"><circle cx="39" cy="16" r="3"/><circle cx="57" cy="16" r="3"/><circle cx="39" cy="34" r="3"/><circle cx="57" cy="34" r="3"/><circle cx="48" cy="25" r="4" fill="var(--flag)"/></g></g>',
 '<path d="M20 39C36 39 36 10 48 10S60 39 76 39Z"/><path d="M48 10V39" stroke-dasharray="3 4"/><path d="M26 43H70" fill="none"/>',
 '<path d="M35 10H61M39 10V19L28 38Q26 43 32 43H64Q70 43 68 38L57 19V10Z"/><path d="M34 29Q44 23 51 29T62 29L68 40Q66 43 63 43H33Q26 43 28 39Z" fill="var(--a2)"/><circle cx="46" cy="21" r="2" fill="var(--gold)"/><circle cx="52" cy="34" r="3"/>',
 '<path d="M27 9V40H71M32 37C60 36 62 19 65 9" fill="none" stroke-width="3"/><circle cx="56" cy="28" r="5" fill="var(--flag)"/><circle cx="65" cy="9" r="4" fill="var(--gold)"/>',
 '<path d="M22 10Q45 71 74 12" stroke-width="3.5" fill="none"/><path d="M27 44 74 12" fill="none" stroke-width="2"/><circle cx="60" cy="21.5" r="5" fill="var(--flag)"/>',
 '<path d="M19 36H77 M22 31V42M35 31V42M48 31V42M61 31V42M74 31V42" fill="none"/><circle cx="48" cy="17" r="12"/><path d="M56 26 65 35" stroke-width="5"/><path d="M44 13V21M51 13V21"/>',
 '<path d="M18 39 34 15 49 34 62 8 78 39Z" fill="var(--milk)"/><path d="M35 15 49 34 61 10" fill="none" stroke-width="3"/><circle cx="49" cy="34" r="6" fill="var(--flag)"/>',
 '<path d="M28 41 48 7 69 41Z"/><path d="M48 7 56 41H69Z" fill="var(--gold)"/><path d="M28 41 56 41M41 41A12 12 0 0 0 35 31" fill="none"/>',
 '<path d="M48 5 68 16 68 36 48 46 28 36 28 16Z"/><path d="M28 16 48 26 68 16 68 36 48 46 28 36Z" fill="var(--a3)"/><path d="M48 26V46L68 36 68 16Z" fill="var(--a0)"/><path d="M48 5V25M28 35 48 25" stroke-dasharray="3 4" fill="none"/>',
 '<path d="M26 40H64M45 9V40M26 9H64M45 9 26 29" stroke-width="3" fill="none"/><path d="M26 29Q44 48 67 29" fill="none" stroke-dasharray="3 4"/><circle cx="26" cy="29" r="7" fill="var(--flag)"/><circle cx="45" cy="9" r="3"/>',
 '<rect x="23" y="10" width="50" height="29" rx="5"/><path d="M27 25H34L41 15 49 35 56 19 61 25H69" stroke="var(--forest)" stroke-width="3" fill="none"/><path d="M38 40V44M58 40V44"/>'
 ];
 function island(i){
  const col='var(--a'+Math.floor(i/4)+')';
  const tree=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0v-9" stroke="var(--inkart)" stroke-width="2.4"/><path d="M-7-5 0-22 7-5Z" fill="var(--forest)"/><path d="M-7-5 0-22 0-5Z" fill="var(--leaf)"/></g>`;
  return `<svg class="ct-isle" aria-hidden="true" viewBox="0 0 96 62">
    <ellipse cx="48" cy="49" rx="46" ry="12" fill="var(--foam)"/>
    <path d="M5 42 15 34 38 31 66 32 87 38 92 43 89 51 71 57 30 58 11 53Z" fill="var(--hull)"/>
    <path d="M5 42 17 35 44 31 61 33 83 36 92 43 87 48 63 54 37 54 12 50Z" fill="var(--gold)" />
    <path d="M5 41 16 34 32 30 60 29 80 33 92 41 86 46 68 50 33 51 10 46Z" fill="${col}" stroke="var(--hull)" stroke-width=".9"/>
    <path d="M13 43 29 47H49M77 36 84 40 M55 47h8" stroke="var(--milk)" stroke-width="1.5" fill="none" opacity=".75"/>
    ${tree(16,41,.74)}${tree(22,43,.5)}${tree(80,43,.65)}
    <g stroke="var(--inkart)" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" fill="var(--milk)">${art[i]}</g>
    <g class="ct-pin"><path d="M81 38V11" stroke="var(--inkart)" stroke-width="2.5"/><path d="M81 8 96 12 81 20Z" fill="var(--flag)" stroke="var(--inkart)" stroke-width="1.4"/></g>
  </svg>`
 }
