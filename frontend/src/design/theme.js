// 展示信息模块 / 填写框。沿用 Naive UI 的表单校验、禁用与深色模式。
export function mailTheme(dark) {
  const ink = dark ? '#fff' : '#000'
  const bg = dark ? '#101010' : '#fff'
  const secondary = dark ? '#ccc' : '#383838'
  const line = dark ? '#414141' : '#e5e5e5'
  const card = dark ? '#1c1c1e' : '#fafafa'
  const track = dark ? '#303032' : '#f0f0f0'
  const hover = dark ? '#d6d6d6' : '#292929'
  return {
    common: {
      fontFamily: 'Inter, "IBM Plex Sans SC", system-ui, sans-serif',
      primaryColor: ink, primaryColorHover: hover, primaryColorPressed: hover, primaryColorSuppl: ink,
      infoColor: secondary, infoColorHover: ink, infoColorPressed: secondary, infoColorSuppl: secondary,
      errorColor: '#ff383c', warningColor: '#ff8d28', successColor: '#34c759',
      bodyColor: bg, baseColor: bg, cardColor: card, modalColor: bg, popoverColor: bg,
      textColorBase: ink, textColor1: ink, textColor2: secondary, textColor3: dark ? '#b8b8b8' : '#606060', dividerColor: line,
      borderColor: line, hoverColor: track, borderRadius: '18px', borderRadiusSmall: '8px',
    },
    Button: { borderRadiusMedium: '8px', textColorPrimary: bg, textColorHoverPrimary: bg, textColorPressedPrimary: bg },
    Card: { borderRadius: '18px', colorEmbedded: card },
    Input: {
      color: bg, colorFocus: bg, border: '1px solid ' + (dark ? '#555' : '#d1cfc5'),
      borderHover: '1px solid ' + secondary, borderFocus: '1px solid ' + ink,
      boxShadowFocus: 'inset 0 0 0 1px ' + ink, caretColor: ink,
    },
    Radio: { buttonColorActive: ink, buttonTextColorActive: bg, dotColorActive: bg, colorActive: ink },
    Checkbox: { borderRadius: '8px', colorChecked: ink, checkMarkColor: bg },
    Switch: { railColorActive: ink, buttonColor: dark ? '#737373' : '#fff' },
    Tabs: { tabTextColorActiveLine: ink, tabTextColorActiveBar: ink, barColor: ink, tabTextColorActiveCard: ink },
    DataTable: { thColor: dark ? '#252526' : '#f2f2f7', tdColor: bg, tdColorHover: bg, thTextColor: ink },
    Pagination: { itemBorderRadius: '8px', itemColorActive: ink, itemTextColorActive: bg },
  }
}
