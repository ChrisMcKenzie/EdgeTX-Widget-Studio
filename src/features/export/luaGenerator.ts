import type { Align, FontSize, WidgetElement, WidgetProject } from '../../types/project'

export interface ValidationIssue {
  level: 'error' | 'warning'
  message: string
}

export function validateProject(project: WidgetProject): ValidationIssue[] {
  const issues: ValidationIssue[] = []

  if (!project.folderName || project.folderName.length > 8) {
    issues.push({
      level: 'error',
      message: 'Widget folder name must be 1–8 characters (A–Z, 0–9).',
    })
  } else if (!/^[A-Za-z0-9]+$/.test(project.folderName)) {
    issues.push({
      level: 'error',
      message: 'Widget folder name may only contain letters and digits.',
    })
  }

  if (!project.displayName || project.displayName.length > 10) {
    issues.push({
      level: 'error',
      message: 'Widget display name must be 1–10 characters.',
    })
  }

  if (project.zone.w < 16 || project.zone.h < 16) {
    issues.push({ level: 'error', message: 'Widget zone is too small (min 16×16).' })
  }

  if (project.elements.length === 0) {
    issues.push({
      level: 'warning',
      message: 'Widget has no elements — export will draw an empty zone.',
    })
  }

  if (project.elements.length > 40) {
    issues.push({
      level: 'warning',
      message: 'Many elements may increase Lua memory use on the radio. Prefer fewer modules.',
    })
  }

  for (const img of project.elements.filter((e) => e.type === 'image')) {
    if (!img.path.trim()) {
      issues.push({ level: 'warning', message: `Image "${img.name}" has an empty SD path.` })
    }
  }

  for (const custom of project.elements.filter((e) => e.type === 'custom')) {
    if (!custom.code.trim() && !custom.createCode.trim()) {
      issues.push({
        level: 'warning',
        message: `Custom Lua "${custom.name}" has no code — open Edit custom Lua to add it.`,
      })
    }
  }

  const sources = new Set<string>()
  for (const el of project.elements) {
    if ('source' in el && typeof el.source === 'string') sources.add(el.source)
    if (el.type === 'elrsLink') sources.add(el.metric)
    if (el.type === 'custom') {
      for (const src of parseCustomSources(el.sources)) sources.add(src)
    }
  }
  if (sources.size > 12) {
    issues.push({
      level: 'warning',
      message: 'Many telemetry sources — ensure sensors are discovered on the radio.',
    })
  }

  return issues
}

export function hasBlockingErrors(issues: ValidationIssue[]): boolean {
  return issues.some((i) => i.level === 'error')
}

/** Escape a string for Lua double-quoted literals. */
export function luaEscape(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n')
    .replace(/\0/g, '\\0')
}

export function colorToLua(hex: string): string {
  const cleaned = hex.replace('#', '').trim()
  if (/^[0-9A-Fa-f]{6}$/.test(cleaned)) {
    const r = parseInt(cleaned.slice(0, 2), 16)
    const g = parseInt(cleaned.slice(2, 4), 16)
    const b = parseInt(cleaned.slice(4, 6), 16)
    return `lcd.RGB(${r},${g},${b})`
  }
  return 'WHITE'
}

function fontFlags(font: FontSize, bold: boolean, align: Align, colorExpr: string): string {
  const parts: string[] = [colorExpr]
  if (font === 'SMLSIZE') parts.push('SMLSIZE')
  else if (font === 'MIDSIZE') parts.push('MIDSIZE')
  else if (font === 'DBLSIZE') parts.push('DBLSIZE')
  if (bold) parts.push('BOLD')
  if (align === 'CENTER') parts.push('CENTER')
  else if (align === 'RIGHT') parts.push('RIGHT')
  return parts.join('+')
}

function collectSources(elements: WidgetElement[]): string[] {
  const set = new Set<string>()
  for (const el of elements) {
    switch (el.type) {
      case 'telemetry':
      case 'hbar':
      case 'vbar':
      case 'gauge':
        set.add(el.source)
        break
      case 'elrsLink':
        set.add(el.metric)
        break
      case 'timer':
        set.add(`Tmr${el.timerIndex + 1}`)
        break
      case 'custom':
        for (const src of parseCustomSources(el.sources)) set.add(src)
        break
      default:
        break
    }
  }
  return [...set].sort()
}

/** Parse comma / whitespace separated telemetry source names. */
export function parseCustomSources(raw: string): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const part of raw.split(/[\s,]+/)) {
    const src = part.trim()
    if (!src || seen.has(src)) continue
    seen.add(src)
    out.push(src)
  }
  return out
}

/** Indent a user Lua snippet; blank lines preserved. */
export function indentLua(code: string, indent: string): string[] {
  const trimmed = code.replace(/\r\n/g, '\n').replace(/\s+$/, '')
  if (!trimmed.trim()) return []
  return trimmed.split('\n').map((line) => (line.length ? `${indent}${line}` : ''))
}

function textX(align: Align, ox: number, w: number): string {
  if (align === 'CENTER') return `zx+${ox}+math.floor(${w}/2)`
  if (align === 'RIGHT') return `zx+${ox}+${w}`
  return `zx+${ox}`
}

function emitElement(el: WidgetElement, indent: string): string[] {
  const lines: string[] = []
  const x = `zx+${el.x}`
  const y = `zy+${el.y}`

  switch (el.type) {
    case 'text':
      lines.push(
        `${indent}lcd.drawText(${textX(el.align, el.x, el.w)}, ${y}, "${luaEscape(el.text)}", ${fontFlags(el.font, el.bold, el.align, colorToLua(el.color))})`,
      )
      break
    case 'rect':
      if (el.filled) {
        lines.push(
          `${indent}lcd.drawFilledRectangle(${x}, ${y}, ${el.w}, ${el.h}, ${colorToLua(el.fill)})`,
        )
      }
      if (el.strokeWidth > 0) {
        lines.push(
          `${indent}lcd.drawRectangle(${x}, ${y}, ${el.w}, ${el.h}, ${colorToLua(el.stroke)}, ${el.strokeWidth})`,
        )
      }
      break
    case 'line':
      lines.push(
        `${indent}lcd.drawLine(${x}, ${y}, zx+${el.x + el.w}, ${y}, SOLID, ${colorToLua(el.color)})`,
      )
      break
    case 'image':
      if (el.path.startsWith('/')) {
        lines.push(
          `${indent}if lcd.drawBitmap then lcd.drawBitmap("${luaEscape(el.path)}", ${x}, ${y}) end`,
        )
      } else {
        lines.push(
          `${indent}if lcd.drawBitmap then lcd.drawBitmap("/WIDGETS/" .. name .. "/${luaEscape(el.path)}", ${x}, ${y}) end`,
        )
      }
      lines.push(
        `${indent}lcd.drawText(${x}, ${y}, "${luaEscape(el.label || 'IMG')}", SMLSIZE+${colorToLua('#94a3b8')})`,
      )
      break
    case 'telemetry':
    case 'elrsLink': {
      const source = el.type === 'elrsLink' ? el.metric : el.source
      if (el.showLabel && el.label) {
        lines.push(
          `${indent}lcd.drawText(${textX(el.align, el.x, el.w)}, ${y}, "${luaEscape(el.label)}", SMLSIZE+${colorToLua(el.color)}${el.align === 'CENTER' ? '+CENTER' : el.align === 'RIGHT' ? '+RIGHT' : ''})`,
        )
      }
      const valueY = el.showLabel && el.label ? el.y + 12 : el.y
      lines.push(`${indent}do`)
      lines.push(`${indent}  local v = val("${luaEscape(source)}")`)
      if (el.type === 'telemetry' && el.warnBelow !== undefined && el.warnBelow !== null) {
        lines.push(
          `${indent}  local col = (v ~= nil and v < ${el.warnBelow}) and ${colorToLua(el.warnColor)} or ${colorToLua(el.color)}`,
        )
      } else {
        lines.push(`${indent}  local col = ${colorToLua(el.color)}`)
      }
      lines.push(`${indent}  local text = "--"`)
      lines.push(`${indent}  if v ~= nil then`)
      lines.push(
        `${indent}    text = ${
          el.decimals > 0
            ? `string.format("%0.${el.decimals}f", v)`
            : `string.format("%d", math.floor(v + 0.5))`
        }`,
      )
      if (el.units) lines.push(`${indent}    text = text .. "${luaEscape(el.units)}"`)
      lines.push(`${indent}  end`)
      lines.push(
        `${indent}  lcd.drawText(${textX(el.align, el.x, el.w)}, zy+${valueY}, text, ${el.font === 'SMLSIZE' ? 'SMLSIZE' : el.font === 'MIDSIZE' ? 'MIDSIZE' : el.font === 'DBLSIZE' ? 'DBLSIZE' : '0'}+col${el.bold ? '+BOLD' : ''}${el.align === 'CENTER' ? '+CENTER' : el.align === 'RIGHT' ? '+RIGHT' : ''})`,
      )
      lines.push(`${indent}end`)
      break
    }
    case 'timer': {
      const source = `Tmr${el.timerIndex + 1}`
      if (el.showLabel && el.label) {
        lines.push(
          `${indent}lcd.drawText(${textX(el.align, el.x, el.w)}, ${y}, "${luaEscape(el.label)}", SMLSIZE+${colorToLua(el.color)}${el.align === 'CENTER' ? '+CENTER' : el.align === 'RIGHT' ? '+RIGHT' : ''})`,
        )
      }
      const valueY = el.showLabel && el.label ? el.y + 12 : el.y
      lines.push(`${indent}do`)
      lines.push(`${indent}  local v = val("${source}")`)
      lines.push(`${indent}  local text = "--:--"`)
      lines.push(`${indent}  if v ~= nil then`)
      lines.push(`${indent}    v = math.max(0, math.floor(v))`)
      lines.push(`${indent}    text = string.format("%d:%02d", math.floor(v / 60), v % 60)`)
      lines.push(`${indent}  end`)
      lines.push(
        `${indent}  lcd.drawText(${textX(el.align, el.x, el.w)}, zy+${valueY}, text, ${fontFlags(el.font, el.bold, el.align, colorToLua(el.color))})`,
      )
      lines.push(`${indent}end`)
      break
    }
    case 'hbar': {
      lines.push(`${indent}do`)
      lines.push(`${indent}  local v = val("${luaEscape(el.source)}") or ${el.min}`)
      lines.push(`${indent}  local min, max = ${el.min}, ${el.max}`)
      lines.push(`${indent}  if max <= min then max = min + 1 end`)
      lines.push(`${indent}  local pct = (v - min) / (max - min)`)
      lines.push(`${indent}  if pct < 0 then pct = 0 elseif pct > 1 then pct = 1 end`)
      lines.push(
        `${indent}  lcd.drawFilledRectangle(${x}, ${y}, ${el.w}, ${el.h}, ${colorToLua(el.background)})`,
      )
      lines.push(
        `${indent}  lcd.drawFilledRectangle(${x}, ${y}, math.floor(${el.w} * pct), ${el.h}, ${colorToLua(el.color)})`,
      )
      if (el.showLabel && el.label) {
        lines.push(`${indent}  lcd.drawText(${x}+2, ${y}+2, "${luaEscape(el.label)}", SMLSIZE+WHITE)`)
      }
      if (el.showValue) {
        lines.push(
          `${indent}  lcd.drawText(zx+${el.x + el.w - 2}, ${y}+2, string.format("%d", math.floor(v + 0.5)), SMLSIZE+WHITE+RIGHT)`,
        )
      }
      lines.push(`${indent}end`)
      break
    }
    case 'vbar': {
      lines.push(`${indent}do`)
      lines.push(`${indent}  local v = val("${luaEscape(el.source)}") or ${el.min}`)
      lines.push(`${indent}  local min, max = ${el.min}, ${el.max}`)
      lines.push(`${indent}  if max <= min then max = min + 1 end`)
      lines.push(`${indent}  local pct = (v - min) / (max - min)`)
      lines.push(`${indent}  if pct < 0 then pct = 0 elseif pct > 1 then pct = 1 end`)
      lines.push(
        `${indent}  lcd.drawFilledRectangle(${x}, ${y}, ${el.w}, ${el.h}, ${colorToLua(el.background)})`,
      )
      lines.push(`${indent}  local fh = math.floor(${el.h} * pct)`)
      lines.push(
        `${indent}  lcd.drawFilledRectangle(${x}, zy+${el.y} + ${el.h} - fh, ${el.w}, fh, ${colorToLua(el.color)})`,
      )
      if (el.showLabel && el.label) {
        lines.push(
          `${indent}  lcd.drawText(${x}, zy+${el.y + el.h + 1}, "${luaEscape(el.label)}", SMLSIZE+WHITE)`,
        )
      }
      lines.push(`${indent}end`)
      break
    }
    case 'gauge': {
      lines.push(`${indent}do`)
      lines.push(`${indent}  local v = val("${luaEscape(el.source)}") or ${el.min}`)
      lines.push(`${indent}  local min, max = ${el.min}, ${el.max}`)
      lines.push(`${indent}  if max <= min then max = min + 1 end`)
      lines.push(`${indent}  local pct = (v - min) / (max - min)`)
      lines.push(`${indent}  if pct < 0 then pct = 0 elseif pct > 1 then pct = 1 end`)
      lines.push(
        `${indent}  lcd.drawFilledRectangle(${x}, ${y}, ${el.w}, ${el.h}, ${colorToLua(el.background)})`,
      )
      lines.push(
        `${indent}  lcd.drawFilledRectangle(${x}, ${y}, math.floor(${el.w} * pct), ${el.h}, ${colorToLua(el.color)})`,
      )
      lines.push(
        `${indent}  lcd.drawText(zx+${el.x}+math.floor(${el.w}/2), zy+${el.y}+math.floor(${el.h}/2)-6, "${luaEscape(el.label)}", SMLSIZE+WHITE+CENTER)`,
      )
      if (el.showValue) {
        lines.push(
          `${indent}  lcd.drawText(zx+${el.x}+math.floor(${el.w}/2), zy+${el.y}+math.floor(${el.h}/2)+4, string.format("%d", math.floor(v + 0.5)), SMLSIZE+WHITE+CENTER)`,
        )
      }
      lines.push(`${indent}end`)
      break
    }
    case 'custom': {
      if (!el.code.trim()) break
      lines.push(`${indent}do`)
      lines.push(`${indent}  local ox, oy, ow, oh = ${el.x}, ${el.y}, ${el.w}, ${el.h}`)
      lines.push(...indentLua(el.code, `${indent}  `))
      lines.push(`${indent}end`)
      break
    }
    default:
      break
  }
  return lines
}

/** Generate deterministic EdgeTX 2.10+ widget main.lua from a project. */
export function generateLua(project: WidgetProject): string {
  const elements = [...project.elements].sort(
    (a, b) => a.zIndex - b.zIndex || a.id.localeCompare(b.id),
  )
  const sources = collectSources(elements)
  const name = project.displayName.slice(0, 10)
  const L: string[] = []

  L.push(`-- Generated by EdgeTX Widget Studio`)
  L.push(`-- Project: ${luaEscape(project.name)}`)
  L.push(`-- Install: /WIDGETS/${project.folderName}/main.lua`)
  L.push(`-- Requires: EdgeTX 2.10+ color LCD`)
  L.push(``)
  L.push(`local name = "${luaEscape(name)}"`)
  L.push(``)
  L.push(`local options = {`)
  L.push(`  { "BgColor", COLOR, ${colorToLua(project.options.backgroundColor)} },`)
  L.push(`}`)
  L.push(``)
  L.push(`local function resolveField(source)`)
  L.push(`  local info = getFieldInfo(source)`)
  L.push(`  return info and info.id or nil`)
  L.push(`end`)
  L.push(``)
  L.push(`local function readNumber(id)`)
  L.push(`  if not id then return nil end`)
  L.push(`  local v = getValue(id)`)
  L.push(`  if type(v) ~= "number" then return nil end`)
  L.push(`  return v`)
  L.push(`end`)
  L.push(``)
  L.push(`local function create(zone, opts)`)
  L.push(`  local widget = { zone = zone, options = opts, fields = {} }`)
  for (const src of sources) {
    L.push(`  widget.fields["${luaEscape(src)}"] = resolveField("${luaEscape(src)}")`)
  }
  for (const el of elements.filter((e) => e.type === 'custom')) {
    if (!el.createCode.trim()) continue
    L.push(`  -- custom create: ${luaEscape(el.name)}`)
    L.push(`  do`)
    L.push(...indentLua(el.createCode, '    '))
    L.push(`  end`)
  }
  L.push(`  return widget`)
  L.push(`end`)
  L.push(``)
  L.push(`local function update(widget, opts)`)
  L.push(`  widget.options = opts`)
  L.push(`end`)
  L.push(``)
  L.push(`local function refresh(widget, event, touchState)`)
  L.push(`  local z = widget.zone`)
  L.push(`  local zx, zy, zw, zh = z.x, z.y, z.w, z.h`)
  if (project.options.showBackground) {
    L.push(
      `  local bg = (widget.options and widget.options.BgColor) or ${colorToLua(project.options.backgroundColor)}`,
    )
    L.push(`  lcd.drawFilledRectangle(zx, zy, zw, zh, bg)`)
  }
  L.push(`  local function val(source)`)
  L.push(`    return readNumber(widget.fields[source])`)
  L.push(`  end`)

  for (const el of elements) {
    L.push(`  -- ${el.type}: ${luaEscape(el.name)}`)
    L.push(...emitElement(el, '  '))
  }

  L.push(`end`)
  L.push(``)
  L.push(`return {`)
  L.push(`  name = name,`)
  L.push(`  options = options,`)
  L.push(`  create = create,`)
  L.push(`  update = update,`)
  L.push(`  refresh = refresh,`)
  L.push(`}`)
  L.push(``)

  return L.join('\n')
}
