import source from '../reference/svg/sf-symbols.json'

// 卡片SVG。界面功能使用固定版本的 SF Symbols Regular，按语义登记默认和填充轮廓。
const symbols = source.symbols
export const interfaceSymbols = {
  mailbox: 'Envelope',
  account: 'PersonCropCircle',
  admin: 'LockShield',
  light: 'SunMax',
  dark: 'Moon',
  status: 'WaveformPathEcgRectangle',
  language: 'Globe',
  menu: 'Line3HorizontalCircle',
  more: 'EllipsisMessage',
  details: 'ListBulletRectangle',
  refresh: 'ArrowClockwiseCircle',
  date: 'CalendarCircle',
  copy: 'DocumentOnDocument',
  switchMailbox: 'ArrowLeftArrowRightSquare',
  newMailbox: 'EnvelopeBadgePlus',
  send: 'Paperplane',
  passkey: 'Key',
  redeem: 'Gift',
  prefix: 'Tag',
  success: 'CheckmarkCircle',
  reply: 'ArrowshapeTurnUpLeft',
  forward: 'ArrowshapeTurnUpRight',
  attachment: 'PaperclipCircle',
  download: 'IcloudAndArrowDown',
  image: 'Photo',
  delete: 'Trash',
  read: 'EnvelopeOpen',
  unread: 'EnvelopeBadge',
  text: 'TextDocument',
  summary: 'SparklesRectangleStack',
  translate: 'CharacterBubble',
  fullscreen: 'ArrowUpLeftAndArrowDownRightRectangle',
  compact: 'ArrowDownRightAndArrowUpLeftRectangle',
  settings: 'Gearshape',
  add: 'PlusCircle',
  cleanup: 'Eraser',
  code: 'NumberSignSquare',
  link: 'LinkCircle',
} as const satisfies Record<string, keyof typeof symbols>

export type InterfaceSymbolName = keyof typeof interfaceSymbols

export function resolveInterfaceSymbol(role: InterfaceSymbolName, filled = false) {
  const base = interfaceSymbols[role]
  const name = filled ? `${base}Fill` as const : base
  return { name, symbol: symbols[name] }
}
