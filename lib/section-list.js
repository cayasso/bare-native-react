const { createElement, Fragment, useMemo } = require('react')

const identify = require('./list-key')
const VirtualizedList = require('./virtualized-list')

// Section headers, items and footers share a single window.
module.exports = exports = function SectionList(props) {
  const {
    sections = [],
    renderItem = null,
    renderSectionHeader = null,
    renderSectionFooter = null,
    keyExtractor = identify,
    ItemSeparatorComponent = null,
    SectionSeparatorComponent = null,
    ...rest
  } = props

  const eager = typeof rest.getItemLayout === 'function'
  const entries = useMemo(() => indexSections(sections, eager), [sections, eager])

  return createElement(VirtualizedList, {
    ...rest,
    data: entries,

    getItem,

    getItemCount: (data) => data.length,

    keyExtractor: (entry) =>
      entry.kind === 'item'
        ? `${entry.key}:${(entry.section.keyExtractor || keyExtractor)(entry.item, entry.index)}`
        : entry.key,

    renderItem({ item: entry }) {
      const { section } = entry

      switch (entry.kind) {
        case 'header':
          return renderSectionHeader === null ? null : renderSectionHeader({ section })

        case 'footer':
          return join(
            renderSectionFooter === null ? null : renderSectionFooter({ section }),
            entry.last ? null : separator(SectionSeparatorComponent)
          )

        default: {
          const draw = section.renderItem || renderItem

          return join(
            draw === null ? null : draw({ item: entry.item, index: entry.index, section }),
            entry.last ? null : separator(ItemSeparatorComponent)
          )
        }
      }
    }
  })
}

function indexSections(sections, eager) {
  const entries = []
  let length = 0

  for (let i = 0; i < sections.length; i++) {
    const section = sections[i]
    const key = section.key === undefined ? String(i) : String(section.key)
    const items = section.data || []
    const group = { section, key, items, start: length, last: i === sections.length - 1 }

    // A custom getItemLayout receives the full array of entries.
    if (eager) {
      for (let j = 0; j < items.length + 2; j++) entries.push(entry(group, j))
    } else entries.push(group)

    length += items.length + 2
  }

  return eager ? entries : { groups: entries, length }
}

function getItem(data, index) {
  if (Array.isArray(data)) return data[index]

  const { groups } = data
  let low = 0
  let high = groups.length - 1

  while (low < high) {
    const middle = (low + high + 1) >> 1

    if (groups[middle].start <= index) low = middle
    else high = middle - 1
  }

  const group = groups[low]

  return entry(group, index - group.start)
}

function entry(group, offset) {
  const { section, key, items, last } = group

  if (offset === 0) return { kind: 'header', key: `${key}:header`, section }
  if (offset === items.length + 1) return { kind: 'footer', key: `${key}:footer`, section, last }

  const index = offset - 1

  return { kind: 'item', key, section, item: items[index], index, last: index === items.length - 1 }
}

function separator(Component) {
  return Component === null ? null : createElement(Component)
}

function join(content, trailing) {
  return trailing === null ? content : createElement(Fragment, null, content, trailing)
}
