// An unmeasured item is assumed to be the average size of the measured ones.
module.exports = class ListMetrics {
  constructor() {
    this._sizes = []
    this._offsets = [0]
    this._indices = null
    this._measured = 0
    this._sum = 0
    this._average = 0
    this._count = 0
    this._stale = true
  }

  get measured() {
    return this._measured
  }

  get total() {
    return this.offset(this._count)
  }

  resize(count) {
    if (count === this._count) return false

    if (count < this._count) {
      const end =
        this._indices === null ? Math.min(count, this._measured) : search(this._indices, count)

      for (let i = end; i < this._measured; i++) this._sum -= this._sizes[i]

      this._sizes.length = end
      this._measured = end
      this._stale = true

      if (this._indices !== null) {
        this._indices.length = end + 1
        if (this._indices[end] === end) this._indices = null
      }
    }

    this._count = count

    return true
  }

  measure(index, size) {
    if (this._indices !== null || index > this._measured) index = this._insert(index)

    const previous = this._sizes[index]

    if (previous === size) return false

    if (previous === undefined) this._measured++
    else this._sum -= previous

    this._sizes[index] = size
    this._sum += size

    // Appending to a measured prefix leaves all of its offsets in place.
    if (this._indices === null && previous === undefined && this._stale === false) {
      this._offsets.push(this._offsets[index] + size)
      this._average = this._sum / this._measured
    } else this._stale = true

    return true
  }

  offset(index) {
    if (this._stale) this._resolve()

    index = Math.min(Math.max(index, 0), this._count)

    if (this._indices === null && index <= this._measured) return this._offsets[index]

    const at = this._indices === null ? this._measured : search(this._indices, index)
    const start = this._indices === null ? at : this._indices[at]

    return this._offsets[at] + (index - start) * this._average
  }

  // The last item starting at or before `offset`.
  find(offset) {
    if (this._stale) this._resolve()

    if (this._measured === this._count) return search(this._offsets, offset, this._count)

    const at = search(this._offsets, offset)

    if (this._indices === null && at < this._measured) return at
    if (offset < 0) return 0

    const start = this._indices === null ? at : this._indices[at]
    const end = at === this._measured ? this._count - 1 : this._indices[at + 1] - 1

    if (start >= end || this._average === 0) return end

    // Check the nearest boundary so fractional estimates map back to their row.
    const base = this._offsets[at]
    const distance = Math.min(Math.round((offset - base) / this._average), end - start)

    return base + distance * this._average > offset ? start + distance - 1 : start + distance
  }

  // Each offset marks the end of a measured item. We only need to store its
  // corresponding row boundary once a jump leaves a gap between measurements.
  _insert(index) {
    if (this._indices === null) {
      this._indices = []
      for (let i = 0; i <= this._measured; i++) this._indices.push(i)
    }

    const at = search(this._indices, index)

    if (at === this._measured) this._indices.push(index + 1)
    else if (this._indices[at + 1] !== index + 1) {
      this._indices.splice(at + 1, 0, index + 1)
      this._sizes.splice(at, 0, undefined)
    }

    return at
  }

  _resolve() {
    this._average = this._measured === 0 ? 0 : this._sum / this._measured

    if (this._measured === this._count) this._indices = null

    for (let i = 0; i < this._measured; i++) {
      const gap = this._indices === null ? 0 : this._indices[i + 1] - this._indices[i] - 1
      this._offsets[i + 1] = this._offsets[i] + gap * this._average + this._sizes[i]
    }

    this._offsets.length = this._measured + 1
    this._stale = false
  }
}

// The last boundary at or below the target, or the first if it precedes the list.
function search(values, target, length = values.length) {
  let low = 0

  while (length > 1) {
    const half = length >>> 1

    if (values[low + half] <= target) low += half
    length -= half
  }

  return low
}
