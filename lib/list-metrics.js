// An unmeasured item is assumed to be the average size of the measured ones.
module.exports = class ListMetrics {
  constructor() {
    this._sizes = []
    this._offsets = [0]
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

    if (count < this._sizes.length) {
      for (let i = count; i < this._sizes.length; i++) this._forget(i)

      let end = count
      while (end > 0 && this._sizes[end - 1] === undefined) end--

      this._sizes.length = end
      this._stale = true
    }

    this._count = count

    return true
  }

  measure(index, size) {
    if (this._sizes[index] === size) return false

    this._forget(index)

    this._sizes[index] = size
    this._sum += size
    this._measured++
    this._stale = true

    return true
  }

  offset(index) {
    this._resolve()

    index = Math.min(Math.max(index, 0), this._count)

    const end = this._sizes.length

    if (index <= end) return this._offsets[index]

    return this._offsets[end] + (index - end) * this._average
  }

  // The last item starting at or before `offset`.
  find(offset) {
    this._resolve()

    const end = this._sizes.length
    const start = this._offsets[end]

    if (end < this._count && offset >= start) {
      if (this._average === 0) return this._count - 1

      // Compare the nearest boundary to avoid rounding down at an exact offset.
      const nearest = end + Math.round((offset - start) / this._average)
      const index = Math.min(nearest, this._count - 1)

      return this.offset(index) > offset ? index - 1 : index
    }

    let low = 0
    let high = Math.min(end, this._count - 1)

    while (low < high) {
      const middle = (low + high + 1) >> 1

      if (this._offsets[middle] <= offset) low = middle
      else high = middle - 1
    }

    return Math.max(low, 0)
  }

  _forget(index) {
    const size = this._sizes[index]

    if (size === undefined) return

    this._sizes[index] = undefined
    this._sum -= size
    this._measured--
  }

  // Beyond the last measurement every item has the same estimated size.
  _resolve() {
    if (this._stale === false) return

    this._average = this._measured === 0 ? 0 : this._sum / this._measured

    for (let i = 0; i < this._sizes.length; i++) {
      const size = this._sizes[i]

      this._offsets[i + 1] = this._offsets[i] + (size === undefined ? this._average : size)
    }

    this._offsets.length = this._sizes.length + 1
    this._stale = false
  }
}
