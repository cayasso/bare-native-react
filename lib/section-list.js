const { createElement, Fragment, useMemo } = require('react')

const identify = require('./list-key')
const VirtualizedList = require('./virtualized-list')

// Section headers, items and footers share a single window.
module.exports = exports = function SectionList(props) {
  const {
    sections = [],
    renderItem = null,
    getItemLayout = null,
    renderSectionHeader = null,
    renderSectionFooter = null,
    keyExtractor = identify,
    ItemSeparatorComponent = null,
    SectionSeparatorComponent = null,
    ...rest
  } = props

  const data = useMemo(() => indexSections(sections), [sections])

  return createElement(VirtualizedList, {
    ...rest,
    data,

    getItem,

    getItemCount: (data) => data.length,

    getItemLayout:
      getItemLayout === null
        ? null
        : (data, index) => getItemLayout(data.entries || flatten(data), index),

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

function indexSections(sections) {
  const groups = []
  let length = 0

  for (let i = 0; i < sections.length; i++) {
    const section = sections[i]
    const key = section.key === undefined ? String(i) : String(section.key)
    const items = section.data || []

    groups.push({ section, key, items, start: length, last: i === sections.length - 1 })
    length += items.length + 2
  }

  return { groups, length, entries: null }
}

// Only a call to getItemLayout needs the complete array. Updating the
// section data without changing the count does not call it.
function flatten(data) {
  const entries = new Array(data.length)

  for (const group of data.groups) {
    const { start, items } = group
    entries[start] = header(group)

    for (let i = 0; i < items.length; i++) entries[start + 1 + i] = item(group, i)

    entries[start + 1 + items.length] = footer(group)
  }

  data.entries = entries

  return entries
}

function getItem(data, index) {
  if (data.entries !== null) return data.entries[index]

  const { groups } = data
  let low = 0
  let high = groups.length - 1

  while (low < high) {
    const middle = (low + high + 1) >> 1

    if (groups[middle].start <= index) low = middle
    else high = middle - 1
  }

  const group = groups[low]
  const offset = index - group.start

  if (offset === 0) return header(group)
  if (offset === group.items.length + 1) return footer(group)

  return item(group, offset - 1)
}

function header({ section, key }) {
  return { kind: 'header', key: `${key}:header`, section }
}

function footer({ section, key, last }) {
  return { kind: 'footer', key: `${key}:footer`, section, last }
}

function item({ section, key, items }, index) {
  return { kind: 'item', key, section, item: items[index], index, last: index === items.length - 1 }
}

function separator(Component) {
  return Component === null ? null : createElement(Component)
}

function join(content, trailing) {
  return trailing === null ? content : createElement(Fragment, null, content, trailing)
}
